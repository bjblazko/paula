// Die Kameras: Bauansicht (isometrisch), Fahransicht und die freie Filmkamera der Geschichte.
import * as THREE from 'three/webgpu';
import { GRID, PPU } from './look.js';

const halfW = GRID.w / PPU / 2, halfH = GRID.h / PPU / 2;
const ISO = new THREE.Vector3(1, Math.tan(Math.PI / 6) * Math.SQRT2, 1).normalize().multiplyScalar(60);
export const isoCamera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, .1, 160);
export const driveCamera = new THREE.PerspectiveCamera(50, GRID.w / GRID.h, .1, 160);
export const filmCamera = new THREE.PerspectiveCamera(40, GRID.w / GRID.h, .1, 200);
isoCamera.position.copy(ISO);
isoCamera.lookAt(0, 0, 0);
isoCamera.updateMatrixWorld();
const isoAxes = [0, 1].map((i) => new THREE.Vector3().setFromMatrixColumn(isoCamera.matrixWorld, i));

// Das Bild füllt den Bildschirm. Hohe Bilder haben mehr Zeilen, schmale einen weiteren Blickwinkel, damit in der Breite genug zu sehen ist.
const WIDE_ENOUGH = 1.3, opening = (fov, aspect) => 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * Math.max(1, WIDE_ENOUGH / aspect)));
export function setAspect(aspect, rows = GRID.h) {
  const half = rows / PPU / 2;
  Object.assign(isoCamera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
  isoCamera.updateProjectionMatrix();
  for (const [camera, fov] of [[driveCamera, 50], [filmCamera, 40]]) { Object.assign(camera, { aspect, fov: Math.min(opening(fov, aspect), 80) }); camera.updateProjectionMatrix(); }
}
export const isoRows = () => (isoCamera.top - isoCamera.bottom) * PPU;

export function fitIsoCamera(zoom = 1) {
  isoCamera.zoom = zoom;
  isoCamera.updateProjectionMatrix();
}

// Wandert nur in ganzen Pixeln, sonst flimmern die Texturen.
export function placeIsoCamera(target) {
  isoCamera.position.copy(target).add(ISO);
  for (const axis of isoAxes) {
    const along = target.dot(axis);
    isoCamera.position.addScaledVector(axis, Math.round(along * PPU) / PPU - along);
  }
  isoCamera.updateMatrixWorld();
}

let chaseYaw = null, chaseY = 0;
export function placeDriveCamera({ position, yaw, dt }) {
  if (chaseYaw === null) { chaseYaw = yaw; chaseY = position.y; }
  chaseYaw += Math.atan2(Math.sin(yaw - chaseYaw), Math.cos(yaw - chaseYaw)) * Math.min(dt * 5, 1);
  chaseY += (position.y - chaseY) * Math.min(dt * 5, 1);
  const forward = new THREE.Vector3(Math.sin(chaseYaw), 0, Math.cos(chaseYaw));
  const base = new THREE.Vector3(position.x, chaseY, position.z);
  driveCamera.position.copy(base).addScaledVector(forward, -14.5).add(new THREE.Vector3(0, 6.8, 0));
  driveCamera.lookAt(base.addScaledVector(forward, 1.5).add(new THREE.Vector3(0, 1.4, 0)));
  driveCamera.updateMatrixWorld();
}
