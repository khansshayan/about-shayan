import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader } from '@react-three/fiber';
import { world, reducedMotion } from './state';

const vertex = `
  uniform sampler2D uDepth; uniform float uTime; uniform float uWind; uniform vec2 uMouse;
  varying vec2 vUv; varying float vDepth;
  void main() {
    vUv = uv;
    float d = texture2D(uDepth, uv).r; vDepth = d;
    vec3 pos = position;
    pos.z += d * 0.52 - (uv.x - .5) * (uv.x - .5) * .42 * step(.02, d);
    pos.x += uMouse.x * d * .04; pos.y += uMouse.y * d * .025;
    float f = sin(pos.y * 6. + uTime * 2.8) * .6 + sin(pos.x * 8. + uTime * 1.9) * .4;
    pos.x += f * uWind * smoothstep(.68, .9, uv.y) * d;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.);
  }`;

const fragment = `
  uniform sampler2D uMap; uniform sampler2D uDepth; uniform vec2 uMouse; uniform vec3 uTint;
  varying vec2 vUv; varying float vDepth;
  void main() {
    vec4 tex = texture2D(uMap, vUv);
    float hair = smoothstep(.36, .5, vUv.y);
    float a = smoothstep(mix(.7, .35, hair), mix(1., .9, hair), tex.a);
    if (a < .03) discard;
    vec2 e = vec2(2.5 / 768., 2.5 / 1024.);
    float dx = texture2D(uDepth, vUv - vec2(e.x, 0.)).r - texture2D(uDepth, vUv + vec2(e.x, 0.)).r;
    float dy = texture2D(uDepth, vUv - vec2(0., e.y)).r - texture2D(uDepth, vUv + vec2(0., e.y)).r;
    vec3 N = normalize(vec3(dx * 2.6, dy * 2.6, 1.));
    float key = max(dot(N, normalize(vec3(.5 + uMouse.x * .5, .6 + uMouse.y * .3, .8))), 0.);
    // Grey studio wall still clings to semi-transparent hair: darken it to hair colour.
    float solid = smoothstep(.55, .98, tex.a);
    vec3 col = mix(tex.rgb * mix(1., .42, hair), tex.rgb, solid);
    col = pow(col, vec3(.88)) * (.82 + key * .34);
    // Light bounced up from the comb.
    col += uTint * .10 * (1. - smoothstep(.1, .55, vUv.y));
    gl_FragColor = vec4(col, a);
  }`;

export function Portrait({ mobile }) {
  const [map, depth] = useLoader(THREE.TextureLoader, ['./images/shayan-cutout.webp', './images/shayan-depth.webp']);
  const group = useRef();
  const still = useMemo(reducedMotion, []);
  const uniforms = useMemo(() => {
    map.anisotropy = 8;
    return {
      uMap: { value: map }, uDepth: { value: depth }, uTime: { value: 0 }, uWind: { value: still ? 0 : 0.012 },
      uMouse: { value: new THREE.Vector2() }, uTint: { value: new THREE.Color() },
    };
  }, [map, depth, still]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const w = world.weights;
    const ease = 1 - Math.pow(0.004, dt);
    const g = group.current;
    if (!still) uniforms.uTime.value += dt;
    uniforms.uMouse.value.x += (world.pointer.x - uniforms.uMouse.value.x) * ease;
    uniforms.uMouse.value.y += (world.pointer.y - uniforms.uMouse.value.y) * ease;
    uniforms.uTint.value.set(world.color);

    // He sinks into the comb whenever the Hive squad or the work takes the stage.
    const up = Math.min(1, w.hero + (mobile ? 0 : w.lore) + w.contact);
    const side = mobile ? w.hero * 0.16 : w.hero * 0.3 + w.lore * 1.25 + w.contact * 1.15;
    const y = (mobile ? 0.7 - w.contact * 0.74 : 0.98 - w.lore * 0.42 - w.contact * 0.22) - (1 - up) * 3.4;
    g.position.x += (side - g.position.x) * ease;
    g.position.y += (y - g.position.y) * ease;
    g.rotation.y += (uniforms.uMouse.value.x * 0.16 - (side - w.hero * 0.3) * 0.16 - g.rotation.y) * ease;
    g.rotation.x += (-uniforms.uMouse.value.y * 0.07 - g.rotation.x) * ease;
    g.visible = g.position.y > -1.9;
  });

  return (
    <group ref={group} position={[0, -1.4, 0.1]} scale={mobile ? 0.9 : 1}>
      <mesh>
        <planeGeometry args={[2.05, 2.733, 192, 256]} />
        <shaderMaterial transparent uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} />
      </mesh>
    </group>
  );
}
