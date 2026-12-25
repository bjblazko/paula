// Goldener Ring am Boden: Dorthin läuft Paula gerade.
import * as THREE from 'three/webgpu';
import { idOutput } from '../technik/look.js';

export function createWalkMarker(calm) {
  const material = new THREE.MeshBasicNodeMaterial({ color: '#ffd27a', fog: false, depthTest: false, transparent: true });
  material.mrtNode = idOutput(0);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.34, .5, 8).rotateX(-Math.PI / 2), material);
  ring.renderOrder = 5;
  ring.visible = false;
  return {
    show(scene, goal, height, time) {
      ring.visible = Boolean(goal);
      if (!goal) return;
      if (ring.parent !== scene) scene.add(ring);
      ring.position.set(goal.x, height + .08, goal.z);
      ring.scale.setScalar(calm ? 1 : 1 + .18 * Math.sin(time * 7));
    },
  };
}
