import * as THREE from 'three';

// A photo studio to reflect: a pale room, big softboxes and two coloured gels.
export function makeStudio(renderer) {
  const room = new THREE.Scene();
  const panel = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: '#8f979c', side: THREE.BackSide })));
  panel('#ffffff', 5, 7, 5, 3, 9, 6);
  panel('#ffffff', 3, 2, 9, -8, 3, 7);
  panel('#ff6a3d', 4.5, 4, 10, -11, 0, 1);
  panel('#2f8cff', 4.5, 4, 10, 11, 1, 0);
  panel('#ffd23f', 2.2, 12, 2, 0, -8, 6);
  panel('#ffffff', 2, 10, 3, 0, 3, -12);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(room, 0.015).texture;
  pm.dispose();
  return env;
}
