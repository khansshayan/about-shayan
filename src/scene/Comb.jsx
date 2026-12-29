import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { world, reducedMotion } from './state';

const R = 0.34;
const COLS = 34;
const ROWS = 17;
const PALETTE = ['#ffc21a', '#ffd65c', '#ff7a59', '#ff9ecb', '#4d9bff', '#8fc4ff', '#2fc98f', '#ffffff', '#fff3cf'];
const WEIGHTS = [5, 4, 3, 3, 2, 3, 2, 3, 3];

export function hexGeometry(r, depth, bevel) {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -depth, 0);
  return g;
}

function rand(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// The floor of the world: a field of hexagonal cells that rises under the pointer.
export function Comb({ groupRef }) {
  const mesh = useRef();
  const { camera } = useThree();
  const geo = useMemo(() => hexGeometry(R * 0.86, 1.5, 0.05), []);
  const still = useMemo(reducedMotion, []);

  const cells = useMemo(() => {
    const bag = PALETTE.flatMap((c, i) => Array(WEIGHTS[i]).fill(c));
    const w = Math.sqrt(3) * R;
    const out = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        out.push({
          x: (c - COLS / 2 + (r % 2) / 2) * w,
          z: 2.1 - r * R * 1.5,
          base: rand(i) * 0.24,
          phase: rand(i + 999) * 6.28,
          color: new THREE.Color(bag[Math.floor(rand(i + 55) * bag.length)]),
          y: 0,
        });
      }
    }
    return out;
  }, []);

  const tmp = useMemo(
    () => ({
      m: new THREE.Matrix4(), c: new THREE.Color(), wc: new THREE.Color(),
      ray: new THREE.Raycaster(), v2: new THREE.Vector2(), plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      hit: new THREE.Vector3(99, 0, 99), aim: new THREE.Vector3(),
    }),
    []
  );

  useLayoutEffect(() => {
    cells.forEach((c, i) => mesh.current.setColorAt(i, c.color));
    mesh.current.instanceColor.needsUpdate = true;
  }, [cells]);

  const waved = useRef(false);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const floorY = groupRef.current?.position.y ?? 0;

    if (world.pointer.seen) {
      tmp.v2.set(world.pointer.x, world.pointer.y);
      tmp.ray.setFromCamera(tmp.v2, camera);
      tmp.plane.constant = -floorY;
      if (tmp.ray.ray.intersectPlane(tmp.plane, tmp.aim)) tmp.hit.lerp(tmp.aim, 1 - Math.pow(0.0005, dt));
    }

    const wave = world.wave;
    const age = wave ? (performance.now() - wave.at) / 1000 : 9;
    const waving = age < 2.6 && !still;
    if (waving) tmp.wc.set(wave.color);

    const k = 1 - Math.pow(0.002, dt);
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      let y = c.base;
      if (!still) y += Math.sin(t * 0.8 + c.phase + c.x * 0.6) * 0.035;
      const d = Math.hypot(c.x - tmp.hit.x, c.z - tmp.hit.z);
      y += Math.exp(-d * d * 1.5) * 0.42;
      if (waving) {
        const front = Math.exp(-Math.pow(Math.hypot(c.x - wave.x, c.z - wave.z) - age * 4.2, 2) * 3);
        y += front * 0.6 * (1 - age / 2.6);
        tmp.c.copy(c.color).lerp(tmp.wc, front);
        mesh.current.setColorAt(i, tmp.c);
      } else if (waved.current) mesh.current.setColorAt(i, c.color);
      c.y += (y - c.y) * k;
      tmp.m.makeTranslation(c.x, c.y, c.z);
      mesh.current.setMatrixAt(i, tmp.m);
    }
    if (waving || waved.current) mesh.current.instanceColor.needsUpdate = true;
    waved.current = waving;
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={groupRef}>
      <instancedMesh ref={mesh} args={[geo, undefined, cells.length]} frustumCulled={false} receiveShadow castShadow>
        <meshPhysicalMaterial roughness={0.34} clearcoat={0.55} clearcoatRoughness={0.3} />
      </instancedMesh>
    </group>
  );
}
