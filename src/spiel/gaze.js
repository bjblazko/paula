// Wohin Paula im Spiel schaut: rechnet ein Ziel in eine Blickrichtung von -1 bis 1 um.
import * as THREE from 'three/webgpu';

const HEAD = 3.1, REACH = .45, STRAIGHT = { x: 0, y: 0 };
const clamp = (v) => THREE.MathUtils.clamp(v / REACH, -1, 1);

export function createGaze(stage) {
  let pointer = null;
  addEventListener('pointermove', ({ clientX, clientY }) => {
    const box = stage.getBoundingClientRect();
    pointer = { x: (clientX - box.left) / box.width * 2 - 1, y: 1 - (clientY - box.top) / box.height * 2 };
  });
  document.documentElement.addEventListener('pointerleave', () => { pointer = null; });

  function towards(target, sprite, camera) {
    if (!target) return STRAIGHT;
    const head = sprite.position.clone().add(new THREE.Vector3(0, HEAD, 0)).project(camera);
    return { x: clamp((target.x - head.x) * stage.clientWidth / stage.clientHeight), y: clamp(head.y - target.y) };
  }

  return {
    atPointer: (sprite, camera) => towards(pointer, sprite, camera),
    atPlace: (place, sprite, camera) => towards(place.clone().project(camera), sprite, camera),
  };
}
