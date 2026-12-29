import * as THREE from 'three';
import { makeStudio } from './studio';
import { loadBust } from './bust';
import { buildHive } from './hive';
import { world, isStacked, reducedMotion } from './world';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const HIVE_BG = new THREE.Color('#e3edf4');

// Final pass: a real lens. Focus falls off with depth, then tone mapping. Alpha survives so the page shows through.
const FINISH = {
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
    varying vec2 v; uniform sampler2D tC, tD; uniform vec2 px; uniform float near, far, focus, ap, maxR, fade;
    float Z(vec2 p){ float d = texture2D(tD, p).r; return near * far / (far - d * (far - near)); }
    float coc(float z){ return clamp(abs(z - focus) / z * ap, 0., 1.) * maxR; }
    vec3 tone(vec3 c){ // rolls off highlights only, so skin stays true to the photo
      float p = max(c.r, max(c.g, c.b)); if (p < .76) return c;
      float d = .24; float n = 1. - d * d / (p + d - .76); c *= n / p; float g = 1. - 1. / (.15 * (p - n) + 1.); return mix(c, vec3(n), g); }
    void main(){
      float z0 = Z(v), r0 = coc(z0); vec4 sum = texture2D(tC, v); float w = 1.;
      if (maxR > .5) for (int i = 1; i < TAPS; i++) {
        float k = sqrt(float(i) / float(TAPS)); float a = float(i) * 2.39996;
        float r = k * maxR; vec2 q = v + vec2(cos(a), sin(a)) * r * px;
        float zs = Z(q), rs = coc(zs); if (zs > z0) rs = min(rs, r0 * 2.);
        float m = smoothstep(r - 1.5, r + 1.5, max(rs, r0 * step(z0, zs + .02)));
        sum += texture2D(tC, q) * m; w += m; }
      vec4 c = sum / w; float al = clamp(c.a, 0., 1.);
      vec3 col = al > .001 ? tone(c.rgb / al) : vec3(0.);
      col = mix(col * 12.92, 1.055 * pow(max(col, 0.), vec3(1. / 2.4)) - .055, step(.0031308, col));
      gl_FragColor = vec4(col * al, al) * fade; }`,
};

export function createStage(canvas, onReady) {
  const still = reducedMotion();
  let stacked = isStacked();
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0, 0);

  const env = makeStudio(renderer);
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = 0.6;
  const cam = new THREE.PerspectiveCamera(26, 1, 0.02, 40);
  const hiveCam = new THREE.PerspectiveCamera(26, 1, 0.02, 40);
  const key = new THREE.DirectionalLight('#fff6ee', 1.9); key.position.set(1.6, 3.4, 3.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0012; key.shadow.normalBias = 0.012;
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 9 });
  const gelL = new THREE.DirectionalLight('#ff6a3d', 0), gelR = new THREE.DirectionalLight('#2f8cff', 0);
  gelL.position.set(-3.2, 0.6, 0.5); gelR.position.set(3.4, 0.9, 0.1);
  scene.add(key, gelL, gelR);

  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const portal = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    ...FINISH, defines: { TAPS: stacked ? 26 : 48 }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending,
    uniforms: { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, px: { value: new THREE.Vector2() }, near: { value: cam.near }, far: { value: cam.far }, focus: { value: 5 }, ap: { value: 0 }, maxR: { value: 0 }, fade: { value: 1 } },
  }));
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const F = quad.material.uniforms;

  let quality = 1, slow = 0, frames = 0, bust = null, dead = false, raf = 0, track = [], H = 1, sy = window.scrollY, last = performance.now(), t = 0, peelR = 0;
  const hive = buildHive(env, stacked);
  const el = (id) => document.getElementById(id);
  const top = (e) => e.getBoundingClientRect().top + window.scrollY;

  // Where the camera stands for each moment on the page.
  function plan() {
    if (!bust) return;
    H = window.innerHeight;
    const a = bust.anchors, L = bust.lens, s = stacked;
    const wide = s ? clamp(0.62 / cam.aspect, 1.25, 1.6) : clamp(1.62 / cam.aspect, 1, 1.4);
    const key = (y, pos, look, o = {}) => ({ y, pos, look, ap: 0.8, gel: 1, sculpt: 0, yaw: 0, hold: 0.12, ...o });
    const out = (k) => L.c.clone().addScaledVector(L.n, k);
    const hiveTop = top(el('hive'));
    const beats = [...document.querySelectorAll('.beat')].map((b) => top(b) + b.offsetHeight / 2 - H / 2);
    track = [
      key(0, V(s ? 0.02 : -0.2, s ? 0.32 : 0.45, 5.1 * wide), V(s ? 0.02 : -0.2, s ? 0.72 : 0.43, 0), { ap: 0.5 }),
      key(hiveTop - H * 0.25, V(0.25, 0.78, s ? 2.7 : 1.9), V(-0.02, 0.63, 0.3), { ap: 2.2, yaw: -0.1 }),
      key(hiveTop + H * 0.15, out(0.42), L.c, { ap: 1 }),
      key(hiveTop + H * 0.6, out(0.028), out(-1), { ap: 0, hold: 0 }),
    ];
    const loreIn = beats[0] - H * 0.75;
    track.cross = hiveTop + H * 0.6; track.leave = loreIn;
    const side = s ? 0 : 1;
    track.push(
      key(loreIn, V(1.2, 0.42, 1.7), a.earring.clone().add(V(-0.2 * side, -0.05, 0)), { ap: 9, yaw: -0.2, hold: 0 }),
      key(beats[0], V(0.62, 0.46, s ? 1.75 : 1.45), a.earring.clone().add(V(-0.2 * side, s ? -0.14 : 0.04, 0)), { ap: 2.6, yaw: -0.2 }),
      key(beats[1], V(-0.42, 0.3, s ? 1.75 : 1.5), a.mouth.clone().add(V(0.2 * side, s ? -0.12 : 0, 0)), { ap: 3, yaw: 0.16 }),
      key(beats[2], V(s ? -0.6 : -0.9, 0.62, s ? 5.6 : 4.3), V(s ? 0 : -0.62, s ? -0.02 : 0.45, 0), { ap: 0.7, yaw: 0.3, sculpt: 1, gel: 0.7 }),
      key(top(el('work')), V(-0.4, 0.6, s ? 5.6 : 4.6), V(s ? 0 : -0.62, s ? -0.02 : 0.45, 0), { ap: 0.7, yaw: 0.1, sculpt: 1, gel: 0.7 }),
      key(top(el('contact')) - H * 0.4, V(0.3, 0.6, 5.2 * wide), V(-0.8 * side, s ? 1.28 : 0.55, 0), { ap: 0.6, yaw: -0.25, sculpt: 1, gel: 0.7 }),
      key(top(el('contact')) + H * 0.1, V(0, 0.5, 5.2 * wide), V(-0.8 * side, s ? 1.28 : 0.55, 0), { ap: 0.6, yaw: -0.12, sculpt: 0 }),
    );
  }

  function size() {
    const w = window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, stacked ? 1.6 : 1.5) * quality;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    const W = Math.round(w * dpr), Hh = Math.round(h * dpr);
    rt.setSize(W, Hh); portal.setSize(W, Hh);
    F.px.value.set(1 / W, 1 / Hh);
    if (bust) bust.u.uRes.value.set(W, Hh);
    cam.aspect = hiveCam.aspect = w / h; cam.updateProjectionMatrix(); hiveCam.updateProjectionMatrix();
    if (stacked !== isStacked()) { stacked = !stacked; hive.layout(stacked); }
    plan();
  }

  const at = { pos: V(0, 0.45, 5.1), look: V(0, 0.45, 0), ap: 0, gel: 0, sculpt: 0, yaw: 0 };
  function sample(y) {
    let i = 0; while (i < track.length - 2 && y > track[i + 1].y) i++;
    const A = track[i], B = track[i + 1];
    const k = smoothstep(clamp((y - A.y) / Math.max(1, B.y - A.y), 0, 1), A.hold, 1 - B.hold);
    at.pos.lerpVectors(A.pos, B.pos, k); at.look.lerpVectors(A.look, B.look, k);
    for (const n of ['ap', 'gel', 'sculpt', 'yaw']) at[n] = lerp(A[n], B[n], k);
  }

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(V(0, 0, 1), -0.2), hit = V(0, 0, 0), m = { x: 0, y: 0 };
  world.pick = (x, y) => (sy > track.cross && sy < track.leave ? hive.hit(ndc.set(x, y), hiveCam) : -1);

  function frame(now) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    const prev = last, dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (!bust || document.hidden || !track.length) return;
    if (!still) t += dt;
    // Keep it fluid: if this device falls behind, draw fewer pixels rather than fewer frames.
    if (++frames > 40) { slow = slow * 0.95 + (now - prev) * 0.05; if (slow > 27 && quality > 0.5) { quality = Math.max(0.5, quality * 0.8); frames = 0; slow = 0; size(); } }
    const gap = window.scrollY - sy; sy = still || Math.abs(gap) > H * 3 ? window.scrollY : sy + gap * (1 - Math.pow(0.0015, dt));
    // Opaque project panels cover the canvas: no need to draw behind them.
    const work = el('work').getBoundingClientRect();
    if (work.top <= 0 && work.bottom >= H) return;
    m.x += (world.pointer.x - m.x) * (1 - Math.pow(0.02, dt)); m.y += (world.pointer.y - m.y) * (1 - Math.pow(0.02, dt));
    sample(sy);
    const inHive = sy > track.cross && sy < track.leave;

    let fade = 1;
    if (inHive) {
      const p = (sy - track.cross) / (track.leave - track.cross);
      fade = 1 - smoothstep(p, 0.88, 1);
      const push = 1.5 * smoothstep(p, 0, 0.3) + 2.6 * smoothstep(p, 0.8, 1);
      hiveCam.position.set(m.x * 0.22, m.y * 0.12, -push);
      hiveCam.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(hiveCam.position, V(m.x * 0.05, 0, -8), cam.up));
      hive.tick(t, dt, still);
      F.focus.value = 5.7 - smoothstep(p, 0.8, 1) * 2.4; F.ap.value = 0.5 + smoothstep(p, 0.8, 1) * 3;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(hive.scene, hiveCam);
    } else {
      const near = smoothstep(cam.position.distanceTo(at.look), 0, 3);
      const sway = still ? 0 : Math.sin(t * 0.5) * 0.006;
      cam.position.copy(at.pos).add(V(m.x * 0.16 * near, m.y * 0.1 * near + sway, 0)); cam.lookAt(at.look);
      const cross = smoothstep(sy, track.cross - H * 0.3, track.cross);
      bust.group.rotation.set(-m.y * 0.05 * (1 - cross) * near, (at.yaw + m.x * 0.13 * near) * (1 - cross), 0);
      if (sy > track.leave) fade = smoothstep(sy, track.leave, track.leave + H * 0.3);
      gelL.intensity = at.gel * 1.5; gelR.intensity = at.gel * 1.7; key.intensity = 1.9 + at.sculpt * 0.9; scene.environmentIntensity = 0.6 - at.sculpt * 0.25;
      bust.u.uTime.value = t; bust.u.uSculpt.value = at.sculpt;

      // The pointer peels the photo away; touch screens and idle visitors see it breathe on its own.
      const hero = 1 - smoothstep(sy, H * 0.15, H * 0.6);
      if (world.pointer.seen) { ndc.set(world.pointer.x, world.pointer.y); ray.setFromCamera(ndc, cam); ray.ray.intersectPlane(plane, hit); }
      else hit.set(0.02 + Math.sin(t * 0.5) * 0.38, 0.62 + Math.cos(t * 0.37) * 0.5, 0.2);
      bust.u.uPeel.value.lerp(hit, still ? 1 : 1 - Math.pow(0.004, dt));
      peelR += (hero * 0.36 - peelR) * (1 - Math.pow(0.03, dt)); bust.u.uPeelR.value = peelR;

      const look = smoothstep(sy, H * 0.35, track.cross - H * 0.35);
      bust.u.uPortalMix.value = sy < track.leave ? look : 0;
      if (look > 0.001 && sy < track.leave) {
        hiveCam.quaternion.copy(cam.quaternion);
        hiveCam.position.copy(cam.position).sub(bust.lens.c).multiplyScalar(1.4);
        hive.tick(t, dt, still);
        renderer.setRenderTarget(portal); renderer.clear(); renderer.render(hive.scene, hiveCam);
        bust.u.uPortal.value = portal.texture; bust.u.uPortalBg.value.copy(HIVE_BG);
      }
      F.focus.value = Math.max(0.05, cam.position.distanceTo(at.look) - (at.sculpt > 0.5 || sy < H * 0.4 ? 0.3 : 0)); F.ap.value = at.ap;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    }
    F.maxR.value = rt.height * 0.017; F.fade.value = fade;
    renderer.setRenderTarget(null); renderer.render(quad, flat);
  }

  loadBust().then((b) => {
    if (dead) return;
    bust = b; scene.add(b.group); size();
    renderer.compile(scene, cam); renderer.compile(hive.scene, hiveCam);
    sy = window.scrollY; raf = requestAnimationFrame(frame); onReady(true);
  }).catch((e) => { console.error(e); onReady(false); });
  const ro = new ResizeObserver(() => plan()); ro.observe(document.body);
  window.addEventListener('resize', size); size();
  return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('resize', size); renderer.dispose(); };
}
