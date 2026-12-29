import { Component, Suspense, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Comb } from './Comb';
import { Portrait } from './Portrait';
import { Squad } from './Squad';
import { world, isStacked } from './state';

function Studio() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.55;
    scene.fog = new THREE.Fog(world.color, 5.6, 10.5);
    return () => { env.dispose(); pmrem.dispose(); };
  }, [gl, scene]);
  return (
    <>
      <hemisphereLight args={['#ffffff', '#ffd9b8', 0.9]} />
      <directionalLight
        position={[3.2, 5.5, 4]} intensity={2.1} castShadow shadow-mapSize={[1024, 1024]} shadow-radius={6} shadow-bias={-0.0006}
        shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={4} shadow-camera-bottom={-4}
      />
    </>
  );
}

const look = new THREE.Vector3();
function Rig({ mobile, floor }) {
  const target = useRef(new THREE.Vector3(0, 0.85, 0));
  useFrame(({ camera, scene, size }, delta) => {
    const dt = Math.min(delta, 0.05);
    const ease = 1 - Math.pow(0.006, dt);
    const w = world.weights;
    const p = world.pointer;
    const dist = mobile ? 6.4 : Math.max(5.1, 9.07 / (size.width / size.height)); // hold the framing on squarer windows
    camera.position.x += (p.x * 0.35 - w.lore * 0.3 - camera.position.x) * ease;
    camera.position.y += (1.35 + p.y * 0.12 + w.hive * 0.75 + w.work * 0.6 - camera.position.y) * ease;
    camera.position.z += (dist + w.hive * 0.15 - camera.position.z) * ease;
    look.set(0, 0.85 - w.hive * (mobile ? -0.12 : 0.25), 0);
    target.current.lerp(look, ease);
    camera.lookAt(target.current);
    // The comb steps back while there is text to read.
    const y = -0.18 - w.lore * 0.42 - w.work * 1.2 - w.contact * 0.2;
    floor.current.position.y += (y - floor.current.position.y) * ease;
    scene.fog?.color.set(world.color);
  });
  return null;
}

class Fallback extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <img className="scene-fallback" src="./images/shayan-cutout.webp" alt="" /> : this.props.children;
  }
}

export function SceneCanvas({ onReady }) {
  const floor = useRef();
  const [mobile, setMobile] = useState(() => isStacked());
  useEffect(() => {
    const f = () => setMobile(isStacked());
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);

  return (
    <div className="scene" aria-hidden="true">
      <Fallback>
        <Canvas
          shadows dpr={[1, mobile ? 1.5 : 1.75]} resize={{ scroll: false }}
          camera={{ position: [0, 1.35, 5.1], fov: 34, near: 0.1, far: 40 }}
          gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
        >
          <Studio />
          <Rig mobile={mobile} floor={floor} />
          <Comb groupRef={floor} />
          <Squad mobile={mobile} />
          <Suspense fallback={null}>
            <Portrait mobile={mobile} />
            <Ready onReady={onReady} />
          </Suspense>
        </Canvas>
      </Fallback>
    </div>
  );
}

function Ready({ onReady }) {
  useEffect(() => { onReady?.(); }, [onReady]);
  return null;
}
