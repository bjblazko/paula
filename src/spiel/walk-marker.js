// Goldener Ring am Boden: Dorthin geht Paula gerade. Er schmiegt sich ans Gelände, liegt immer ganz auf dem Boden und immer unter den Figuren.
import * as THREE from 'three/webgpu';
import { mrt, vec4 } from 'three/tsl';
import { idOutput, ON_GROUND } from '../technik/look.js';

const COLOR = '#ffd27a', LIFT = .06, BEHIND = .4;

export function createWalkMarker(calm) {
  const geometry = new THREE.RingGeometry(.36, .54, 20).rotateX(-Math.PI / 2), { position } = geometry.attributes, flat = position.clone();
  // Zuerst der Boden, dann der Ring ohne Tiefenprüfung, danach alles, was auf dem Boden steht.
  const paint = new THREE.MeshBasicNodeMaterial({ color: COLOR, fog: false, depthTest: false, depthWrite: false });
  paint.mrtNode = idOutput(0);
  // Steht etwas davor, scheint der verdeckte Teil schwach durch.
  const veil = new THREE.MeshBasicNodeMaterial({ color: COLOR, fog: false, transparent: true, opacity: BEHIND, depthFunc: THREE.GreaterDepth, depthWrite: false });
  veil.mrtNode = mrt({ objectId: vec4(0), normal: vec4(0) });
  const ring = new THREE.Mesh(geometry, paint), ghost = new THREE.Mesh(geometry, veil), object = new THREE.Group();
  ring.renderOrder = ON_GROUND + 1;
  ring.frustumCulled = ghost.frustumCulled = false;
  object.add(ring, ghost);
  object.visible = false;
  let stage = null;
  // Auf der Brücke zählt sie zum Boden, sonst läge der Ring unter ihren Brettern.
  function setGround(next) {
    stage?.traverse((part) => { part.renderOrder = 0; });
    stage = next;
    stage?.traverse((part) => { part.renderOrder = ON_GROUND; });
  }
  return {
    show(scene, goal, heightAt, time, bridge = null) {
      object.visible = Boolean(goal);
      if (bridge || stage) setGround(goal && bridge ? bridge : null);
      if (!goal) return;
      if (object.parent !== scene) scene.add(object);
      const size = calm ? 1 : 1 + .14 * Math.sin(time * 5);
      for (let i = 0; i < position.count; i++) { const x = goal.x + flat.getX(i) * size, z = goal.z + flat.getZ(i) * size; position.setXYZ(i, x, heightAt(x, z) + LIFT, z); }
      position.needsUpdate = true;
    },
  };
}
