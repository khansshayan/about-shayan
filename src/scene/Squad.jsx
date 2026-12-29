import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { useFrame, useThree } from '@react-three/fiber';
import { SQUAD } from '../data/portfolio';
import { hexGeometry } from './Comb';
import { world, reducedMotion } from './state';

const INK = '#1b1a22';
const HOP = 0.75; // seconds a task takes to fly between two bots

export function botSpot(i, mobile) {
  return mobile
    ? [(i - 1.5) * 0.43, 0, 0.15 - (i % 2) * 0.3]
    : [0.36 + i * 0.6, 0, 0.3 - (i % 2) * 0.6];
}

// Each bot carries the tool of its job.
function Tool({ kind, color }) {
  const mat = <meshPhysicalMaterial color={color} roughness={0.25} clearcoat={1} />;
  const ink = <meshStandardMaterial color={INK} roughness={0.4} />;
  if (kind === 'orchestrator')
    return (
      <group name="spin" position={[0, 0.62, 0]}>
        <mesh rotation={[1.3, 0, 0]} castShadow><torusGeometry args={[0.24, 0.026, 12, 48]} />{mat}</mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[Math.cos(i * 2.09) * 0.24, 0, Math.sin(i * 2.09) * 0.24]} castShadow>
            <sphereGeometry args={[0.055, 20, 20]} />{ink}
          </mesh>
        ))}
      </group>
    );
  if (kind === 'architect')
    return (
      <group position={[-0.32, 0.12, 0.2]} rotation={[0, 0.3, 0.35]}>
        <mesh castShadow><cylinderGeometry args={[0.035, 0.035, 0.44, 6]} />{mat}</mesh>
        <mesh position={[0, -0.26, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.035, 0.09, 6]} />{ink}</mesh>
        <mesh position={[0, 0.24, 0]}><cylinderGeometry args={[0.037, 0.037, 0.05, 12]} /><meshStandardMaterial color="#ff9ecb" /></mesh>
      </group>
    );
  if (kind === 'executioner')
    return (
      <group position={[-0.34, 0.12, 0.2]} rotation={[0, 0, 0.35]}>
        <mesh castShadow><cylinderGeometry args={[0.024, 0.024, 0.42, 12]} />{ink}</mesh>
        <mesh position={[0, 0.22, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.075, 0.075, 0.24, 20]} />{mat}</mesh>
      </group>
    );
  return (
    <group position={[0.3, 0.16, 0.24]} rotation={[0, 0, -0.5]}>
      <mesh castShadow><torusGeometry args={[0.12, 0.024, 12, 40]} />{ink}</mesh>
      <mesh><circleGeometry args={[0.115, 32]} /><meshPhysicalMaterial color="#ffffff" transparent opacity={0.45} roughness={0} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, -0.23, 0]} castShadow><cylinderGeometry args={[0.022, 0.03, 0.2, 12]} />{mat}</mesh>
    </group>
  );
}

function Bot({ i, bot, mobile, shared }) {
  const root = useRef();
  const head = useRef();
  const eyes = useRef();
  const spin = useRef();
  const still = useMemo(reducedMotion, []);
  const [x, , z] = botSpot(i, mobile);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const show = world.weights.hive;
    const local = THREE.MathUtils.clamp(show * 1.75 - i * 0.2, 0, 1);
    const busy = world.run.step === i && (performance.now() - world.run.at) / 1000 > HOP;
    const ease = 1 - Math.pow(0.003, dt);
    const g = root.current;
    const bob = still ? 0 : busy ? Math.abs(Math.sin(t * 7)) * 0.12 : Math.sin(t * 1.6 + i) * 0.02;
    const y = -2.2 + local * 2.32 + bob + (world.run.step === i ? 0.14 : 0);
    g.position.y += (y - g.position.y) * ease * 1.2;
    g.visible = g.position.y > -1.7;
    const lx = world.pointer.x * 0.5 - (x / 3) * 0.45;
    head.current.rotation.y += (lx - head.current.rotation.y) * ease;
    head.current.rotation.x += (-world.pointer.y * 0.22 - head.current.rotation.x) * ease;
    const blink = !still && (t * 0.7 + i * 1.3) % 3 < 0.07 ? 0.1 : busy ? 0.55 : 1;
    eyes.current.scale.y += (blink - eyes.current.scale.y) * 0.45;
    if (!still) spin.current?.getObjectByName('spin')?.rotateY(dt * (busy ? 5 : 0.9));
  });

  return (
    <group ref={root} position={[x, -2.2, z]} scale={mobile ? 0.54 : 0.86} userData={{ bot: i }}>
      <mesh geometry={shared.plinth} castShadow receiveShadow>
        <meshPhysicalMaterial color={bot.color} roughness={0.3} clearcoat={0.8} />
      </mesh>
      <group position={[0, 0.42, 0]} ref={spin}>
        <mesh position={[0, -0.18, 0]} castShadow><cylinderGeometry args={[0.13, 0.22, 0.24, 6]} /><meshStandardMaterial color={INK} roughness={0.45} /></mesh>
        <group ref={head} position={[0, 0.2, 0]}>
          <mesh geometry={shared.head} castShadow><meshPhysicalMaterial color="#ffffff" roughness={0.22} clearcoat={1} /></mesh>
          <mesh geometry={shared.face} position={[0, 0, 0.17]}><meshPhysicalMaterial color={INK} roughness={0.12} clearcoat={1} /></mesh>
          <group ref={eyes} position={[0, 0.01, 0.245]}>
            {[-0.095, 0.095].map((ex) => (
              <mesh key={ex} position={[ex, 0, 0]} scale={[1, 1.5, 0.4]}><sphereGeometry args={[0.04, 20, 20]} /><meshBasicMaterial color={bot.color} toneMapped={false} /></mesh>
            ))}
          </group>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.3, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.08, 0.08, 0.06, 24]} /><meshPhysicalMaterial color={bot.color} roughness={0.3} clearcoat={1} /></mesh>
          ))}
        </group>
        <Tool kind={bot.id} color={bot.color} />
      </group>
    </group>
  );
}

// The task itself: a small cell that hops from bot to bot.
function Task({ mobile }) {
  const ref = useRef();
  const geo = useMemo(() => hexGeometry(0.1, 0.07, 0.02), []);
  useFrame((_, delta) => {
    const { step, from, at } = world.run;
    const g = ref.current;
    g.visible = step >= 0 && world.weights.hive > 0.4;
    if (!g.visible) return;
    const k = THREE.MathUtils.clamp((performance.now() - at) / 1000 / HOP, 0, 1);
    const b = botSpot(Math.min(step, 3), mobile);
    const a = from < 0 ? [b[0] - 1.6, 0, b[2] + 0.6] : botSpot(from, mobile);
    const e = k * k * (3 - 2 * k);
    const top = mobile ? 0.8 : 1.35;
    g.position.set(a[0] + (b[0] - a[0]) * e, top + Math.sin(Math.PI * k) * 0.55, a[2] + (b[2] - a[2]) * e);
    g.rotation.x = Math.PI / 2 + k * Math.PI * 2;
    g.rotation.z += delta * 1.5;
  });
  return (
    <mesh ref={ref} geometry={geo} castShadow visible={false}>
      <meshPhysicalMaterial color="#ff5fa8" roughness={0.2} clearcoat={1} emissive="#ff5fa8" emissiveIntensity={0.25} />
    </mesh>
  );
}

export function Squad({ mobile }) {
  const { camera } = useThree();
  const group = useRef();
  const shared = useMemo(
    () => ({
      plinth: hexGeometry(0.36, 1.6, 0.05),
      head: new RoundedBoxGeometry(0.58, 0.44, 0.42, 6, 0.14),
      face: new RoundedBoxGeometry(0.44, 0.28, 0.14, 6, 0.065),
    }),
    []
  );

  // The canvas ignores the pointer so the page stays scrollable; the page forwards clicks here instead.
  useMemo(() => {
    const ray = new THREE.Raycaster();
    world.pickBot = (x, y) => {
      if (!group.current || world.weights.hive < 0.5) return -1;
      ray.setFromCamera(new THREE.Vector2(x, y), camera);
      let o = ray.intersectObjects(group.current.children, true)[0]?.object;
      while (o && o.userData.bot === undefined) o = o.parent;
      return o ? o.userData.bot : -1;
    };
  }, [camera]);

  return (
    <>
      <group ref={group}>
        {SQUAD.map((b, i) => <Bot key={b.id} i={i} bot={b} mobile={mobile} shared={shared} />)}
      </group>
      <Task mobile={mobile} />
    </>
  );
}
