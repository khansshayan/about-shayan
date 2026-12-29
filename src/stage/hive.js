import * as THREE from 'three';
import { SQUAD } from '../data/portfolio';
import { world } from './world';

function hexShape(r) {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath();
  return s;
}
const prism = (r, h, b) => {
  const g = new THREE.ExtrudeGeometry(hexShape(r), { depth: h, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 });
  g.translate(0, 0, -h / 2); g.rotateX(Math.PI / 2);
  return g;
};

// Each role is a precise little instrument sealed in glass.
function core(id, mat) {
  const g = new THREE.Group();
  const add = (geo, m = mat) => { const x = new THREE.Mesh(geo, m); g.add(x); return x; };
  if (id === 'orchestrator') {
    add(new THREE.SphereGeometry(0.075, 48, 32));
    [0, 1, 2].forEach((i) => { const t = add(new THREE.TorusGeometry(0.13 + i * 0.035, 0.0055, 12, 90)); t.rotation.set(1.1 + i * 0.9, i * 0.7, 0); });
  } else if (id === 'architect') {
    [0.27, 0.17].forEach((s, i) => {
      const e = new THREE.EdgesGeometry(new THREE.BoxGeometry(s, s, s)).attributes.position;
      const h = new THREE.Group(); h.rotation.set(0.6 + i * 0.5, 0.75, 0); g.add(h);
      for (let k = 0; k < e.count; k += 2) {
        const a = new THREE.Vector3().fromBufferAttribute(e, k), b = new THREE.Vector3().fromBufferAttribute(e, k + 1);
        h.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, 0.007, 8), mat));
      }
    });
  } else if (id === 'executioner') {
    const o = add(new THREE.OctahedronGeometry(0.14)); o.scale.set(0.7, 1.75, 0.7); o.material = mat.clone(); o.material.flatShading = true; g.userData.facet = o.material;
  } else {
    [-1, 0, 1].forEach((i) => { const d = add(new THREE.CylinderGeometry(0.15 - Math.abs(i) * 0.035, 0.15 - Math.abs(i) * 0.035, 0.014, 64)); d.rotation.z = Math.PI / 2 - 0.5; d.position.set(i * 0.07, i * -0.038, 0); });
  }
  return g;
}

export function buildHive(env, stacked) {
  const scene = new THREE.Scene();
  scene.environment = env; scene.environmentIntensity = 0.9;
  const sun = new THREE.DirectionalLight('#fff4e8', 2.4); sun.position.set(3, 6, 5); scene.add(sun);
  const gelA = new THREE.PointLight('#ff8a62', 9, 14); gelA.position.set(-4, 1.5, -7); scene.add(gelA);
  const gelB = new THREE.PointLight('#5aa6ff', 14, 14); gelB.position.set(4.5, -1, -8); scene.add(gelB);

  // The comb: a vault of fine frames curving around the viewer.
  const ring = hexShape(0.5); ring.holes.push(new THREE.Path(hexShape(0.455).getPoints()));
  const frame = new THREE.ExtrudeGeometry(ring, { depth: 0.34, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 });
  const spots = [];
  const w = Math.sqrt(3) * 0.5;
  for (let r = -9; r <= 9; r++) for (let c = -15; c <= 15; c++) spots.push([(c + (r & 1) / 2) * w, r * 0.75]);
  const vault = new THREE.InstancedMesh(frame, new THREE.MeshPhysicalMaterial({ color: '#eef3f7', roughness: 0.6 }), spots.length);
  const m = new THREE.Object3D();
  spots.forEach(([x, y], i) => {
    const a = x / 9, b = y / 9;
    m.position.set(Math.sin(a) * Math.cos(b) * 9, Math.sin(b) * 9, -Math.cos(a) * Math.cos(b) * 9 - 3);
    m.lookAt(0, 0, -3); m.updateMatrix(); vault.setMatrixAt(i, m.matrix);
  });
  vault.position.y = 0.2; scene.add(vault);

  const cells = SQUAD.map((b, i) => {
    const g = new THREE.Group();
    const color = new THREE.Color(b.color);
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#ffffff', roughness: 0.03, transmission: 1, thickness: 0.32, ior: 1.3, dispersion: 9,
      attenuationColor: color.clone().lerp(new THREE.Color('#ffffff'), 0.35), attenuationDistance: 2.6, clearcoat: 1, envMapIntensity: 1.6, iridescence: 0.6, iridescenceIOR: 1.35,
    });
    const body = new THREE.Mesh(prism(0.27, 1.25, 0.018), glass); body.userData.i = i; g.add(body);
    const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, metalness: 0.15, clearcoat: 1, emissive: color, emissiveIntensity: 0.1 });
    const c = core(b.id, mat); c.scale.setScalar(1.12); g.add(c);
    const cap = new THREE.MeshPhysicalMaterial({ color: '#c9cdd1', metalness: 1, roughness: 0.2 });
    [-1, 1].forEach((s) => { const k = new THREE.Mesh(prism(0.285, 0.035, 0.008), cap); k.position.y = s * 0.67; g.add(k); });
    scene.add(g);
    return { g, c, body, mats: [mat, c.userData.facet].filter(Boolean), glow: 0.1 };
  });
  const place = (st) => cells.forEach(({ g }, i) => {
    g.position.set(st ? (i - 1.5) * 0.27 : 0.4 + i * 0.5, st ? -0.47 + (i % 2) * 0.05 : 0.06 + (i % 2) * 0.12, -7 - (i % 2) * 0.35);
    g.scale.setScalar(st ? 0.42 : 0.84); g.userData.y = g.position.y;
  });
  place(stacked);

  // The task: one ribbon of light threading the four cells.
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, uniforms: { h: { value: -1 }, c: { value: new THREE.Color('#ff4a26') } },
    vertexShader: 'varying float k; void main(){ k = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying float k; uniform float h; uniform vec3 c; void main(){ float t = smoothstep(h - .34, h, k) * step(k, h); float a = max(t, .28 * step(k, h)); if (a < .01) discard; gl_FragColor = vec4(c * (1. + t * 1.6) * a, a); }',
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const beam = new THREE.Mesh(new THREE.BufferGeometry(), beamMat); beam.renderOrder = 5; scene.add(beam);
  const thread = () => {
    const p = cells.map(({ g }) => g.position.clone());
    const s = p[0].clone().add(new THREE.Vector3(-1.4, 0.7, 1.2)), e = p[3].clone().add(new THREE.Vector3(0.9, 0.5, 0.6));
    const pts = [s]; p.forEach((q, i) => { pts.push(q); if (i < 3) pts.push(q.clone().lerp(p[i + 1], 0.5).add(new THREE.Vector3(0, i % 2 ? -0.22 : 0.22, 0.25))); }); pts.push(e);
    beam.geometry.dispose(); beam.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.012, 10);
  };
  thread();

  const ray = new THREE.Raycaster();
  return {
    scene,
    layout(st) { place(st); thread(); },
    hit(ndc, cam) { ray.setFromCamera(ndc, cam); return ray.intersectObjects(cells.map((c) => c.body), false)[0]?.object.userData.i ?? -1; },
    tick(t, dt, still) {
      const { step, at } = world.run;
      const since = (performance.now() - at) / 1000;
      const stops = [0.14, 0.38, 0.62, 0.86];
      const goal = step < 0 ? -1 : step > 3 ? 1.35 : stops[step];
      if (goal < 0) beamMat.uniforms.h.value = world.landed ? beamMat.uniforms.h.value : -1;
      else beamMat.uniforms.h.value = Math.max(0, beamMat.uniforms.h.value) + (goal - Math.max(0, beamMat.uniforms.h.value)) * (1 - Math.pow(0.03, dt));
      cells.forEach((c, i) => {
        const on = step === i && since > 0.35 ? 1 : world.picked === i && step < 0 ? 0.55 : 0;
        c.glow += ((on ? 0.15 + on * 1.1 : 0.06) - c.glow) * (1 - Math.pow(0.02, dt));
        c.mats.forEach((mm) => { mm.emissiveIntensity = c.glow; });
        if (!still) { c.c.rotation.y += dt * (0.25 + c.glow * 1.6); c.g.position.y = c.g.userData.y + Math.sin(t * 0.6 + i * 1.4) * 0.018; }
        c.g.rotation.y += ((world.pointer.x * 0.35 + i * 0.22) - c.g.rotation.y) * (1 - Math.pow(0.05, dt));
      });
    },
  };
}
