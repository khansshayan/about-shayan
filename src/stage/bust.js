import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const v3 = (p) => new THREE.Vector3(...p);

function lensGeometry(loop) {
  const pts = loop.map(v3);
  const c = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(pts.length);
  const n = new THREE.Vector3();
  pts.forEach((p, i) => n.add(p.clone().sub(c).cross(pts[(i + 1) % pts.length].clone().sub(c))));
  n.normalize(); if (n.z < 0) n.negate();
  const R = 14, N = pts.length, pos = [], idx = [];
  for (let r = 0; r <= R; r++) for (let i = 0; i < N; i++) {
    const k = r / R;
    const p = c.clone().lerp(pts[i], k).addScaledVector(n, 0.006 + (1 - k * k) * 0.022);
    pos.push(p.x, p.y, p.z);
  }
  for (let r = 0; r < R; r++) for (let i = 0; i < N; i++) {
    const a = r * N + i, b = r * N + ((i + 1) % N);
    idx.push(a, a + N, b, b, a + N, b + N);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return { g, c, n };
}

export async function loadBust() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [gltf, map, spec] = await Promise.all([
    loader.loadAsync('./bust/bust.glb'),
    new THREE.TextureLoader().loadAsync('./bust/bust.webp'),
    fetch('./bust/bust.json').then((r) => r.json()),
  ]);
  map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 16;

  const u = {
    uSculpt: { value: 0 }, uPeel: { value: new THREE.Vector3(9, 9, 9) }, uPeelR: { value: 0 }, uTime: { value: 0 },
    uPortal: { value: null }, uPortalMix: { value: 0 }, uPortalBg: { value: new THREE.Color() }, uRes: { value: new THREE.Vector2(1, 1) },
  };
  const skin = (side) => {
    const m = new THREE.MeshPhysicalMaterial({ map, alphaTest: 0.5, alphaToCoverage: true, premultipliedAlpha: true, roughness: 0.62, clearcoat: 0, envMapIntensity: 0.55, side });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vAt; uniform float uSculpt, uPeelR, uTime; uniform vec3 uPeel; float vClay; vec3 vPhoto;
          float wob(vec3 p){ return sin(p.x*9.+uTime*.7)*sin(p.y*11.-uTime*.5)*.5 + sin(p.x*23.+p.y*17.+uTime)*.22; }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          float d = distance(vAt.xy, uPeel.xy) + wob(vAt) * .06;
          float peel = 1. - smoothstep(uPeelR - .012, uPeelR + .012, d);
          float rise = smoothstep(-.03, .03, uSculpt * 3.4 - 1.5 - vAt.y + wob(vAt) * .05);
          vClay = max(peel * step(.01, uPeelR), rise);
          float rim = smoothstep(.05, 0., abs(d - uPeelR)) * step(.03, uPeelR) * (1. - rise);
          // The photo already holds its own light; it is only relit faintly further down, so skin keeps its true tone.
          vPhoto = diffuseColor.rgb;
          diffuseColor.rgb = mix(vPhoto, vec3(.88, .875, .865), vClay);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .36, .2), rim * .8);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .42, vClay);')
        .replace('#include <opaque_fragment>', `outgoingLight = mix(vPhoto * .98 + outgoingLight * .26, outgoingLight, vClay);
          #include <opaque_fragment>`);
    };
    return m;
  };

  const group = new THREE.Group();
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.material = skin(THREE.DoubleSide); o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
  });
  group.add(gltf.scene);

  const steel = new THREE.MeshPhysicalMaterial({ color: '#d9dcdf', metalness: 1, roughness: 0.16 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0b0c10', roughness: 0.03, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [240, 420], envMapIntensity: 1.25, side: THREE.DoubleSide });
  glass.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uPortal; uniform float uPortalMix; uniform vec3 uPortalBg; uniform vec2 uRes;')
      .replace('#include <opaque_fragment>', `vec4 inside = texture2D(uPortal, gl_FragCoord.xy / uRes);
        vec3 through = inside.rgb + uPortalBg * (1. - inside.a);
        float edge = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.);
        outgoingLight = mix(outgoingLight, through + outgoingLight * edge * .25, uPortalMix);
        #include <opaque_fragment>`);
  };
  const lenses = [spec.lensL, spec.lensR].map((loop) => {
    const l = lensGeometry(loop);
    const mesh = new THREE.Mesh(l.g, glass); mesh.castShadow = true; group.add(mesh);
    const rim = new THREE.CatmullRomCurve3(loop.map(v3), true);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(rim, 160, 0.0068, 10, true), steel));
    return l;
  });
  for (const [k, r] of [['bridge', 0.0068], ['armL', 0.0085], ['armR', 0.0085]]) {
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spec[k].map(v3)), 40, r, 10), steel));
  }
  return { group, u, lens: lenses[0], anchors: Object.fromEntries(Object.entries(spec.anchors).map(([k, p]) => [k, v3(p)])) };
}
