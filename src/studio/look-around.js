// Freie Kamera zum Umsehen in der Landschaft: ziehen, Mausrad, Pfeiltasten.
import * as THREE from 'three/webgpu';
import { terrainHeight } from '../kern/terrain.js';

const LIMITS = { low: .06, high: 1.35, near: 7, far: 34 }, { clamp } = THREE.MathUtils;

export function createLookAround(canvas, isActive, start = {}) {
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, .1, 160), view = { turn: .55, tilt: .3, distance: 17, ...start }, centre = new THREE.Vector3();
  const move = (dx, dy) => { view.turn -= dx * .006; view.tilt = clamp(view.tilt + dy * .005, LIMITS.low, LIMITS.high); };
  const zoom = (factor) => { view.distance = clamp(view.distance * factor, LIMITS.near, LIMITS.far); };
  const keys = { ArrowLeft: () => move(20, 0), ArrowRight: () => move(-20, 0), ArrowUp: () => move(0, 14), ArrowDown: () => move(0, -14), '+': () => zoom(.9), '-': () => zoom(1.1) };
  let at = null;
  canvas.addEventListener('pointerdown', (event) => { if (isActive()) { canvas.setPointerCapture(event.pointerId); at = [event.clientX, event.clientY]; } });
  canvas.addEventListener('pointermove', ({ clientX, clientY }) => { if (at) { move(clientX - at[0], clientY - at[1]); at = [clientX, clientY]; } });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { at = null; });
  canvas.addEventListener('wheel', (event) => { if (isActive()) { event.preventDefault(); zoom(Math.exp(event.deltaY * .001)); } }, { passive: false });
  canvas.addEventListener('keydown', (event) => { if (isActive() && keys[event.key]) { event.preventDefault(); keys[event.key](); } });

  return {
    camera,
    setAspect(aspect) { camera.aspect = aspect; camera.updateProjectionMatrix(); },
    place(target) {
      centre.copy(target).add(new THREE.Vector3(2.6, 1, 0));
      const flat = Math.cos(view.tilt) * view.distance, x = centre.x + Math.sin(view.turn) * flat, z = centre.z + Math.cos(view.turn) * flat;
      camera.position.set(x, Math.max(centre.y + Math.sin(view.tilt) * view.distance, terrainHeight(x, z) + .8), z);
      camera.lookAt(centre);
      camera.updateMatrixWorld();
      return camera;
    },
  };
}
