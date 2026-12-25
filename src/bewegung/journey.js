// Gehen, Rollen und Fallen: bewegt Paula und Pip über das Gelände.
import * as THREE from 'three/webgpu';
import { WATER } from '../kern/truss.js';

const UP = new THREE.Vector3(0, 1, 0), EDGE = 48, MAX_STEP = 1.2;
const { clamp } = THREE.MathUtils;

export const newState = (x, z, yaw) => ({ position: new THREE.Vector3(x, 0, z), yaw, speed: 0, fall: 0, dt: 0 });

// Paula geht oder rennt. Sie kann sich auch im Stehen umdrehen.
export function stroll(state, { gas, turn }, dt, maxSpeed) {
  state.dt = dt;
  state.speed += (gas * maxSpeed - state.speed) * Math.min(dt * 6, 1);
  state.yaw += turn * dt * 2.6;
  advance(state, dt);
}
function advance({ position, yaw, speed }, dt) {
  position.x = clamp(position.x + Math.sin(yaw) * speed * dt, -EDGE, EDGE);
  position.z = clamp(position.z + Math.cos(yaw) * speed * dt, -EDGE, EDGE);
}
export const turnTowards = (from, to, amount) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(amount, 1);

// Eine steile Böschung hält auf, statt hinaufzuheben.
export function stopAtWalls(state, before, groundAt) {
  const { position } = state, nose = Math.sign(state.speed) * .9;
  const ahead = groundAt(position.x + Math.sin(state.yaw) * nose, position.z + Math.cos(state.yaw) * nose);
  if (ahead - position.y < MAX_STEP) return;
  position.x = before.x;
  position.z = before.z;
  state.speed = 0;
}

// Fällt frei, folgt am Boden dem Gelände und hebt über Kuppen kurz ab.
export function rideTerrain(state, object, groundAt) {
  const { position, dt } = state, ground = groundAt(position.x, position.z), wasDry = position.y > WATER;
  state.fall -= 20 * dt;
  position.y += state.fall * dt;
  if (position.y <= ground) {
    state.fall = clamp((ground - position.y) / Math.max(dt, .001) * .4, state.fall, 5);
    if (ground - position.y < .02) state.fall = Math.max(state.fall, 0);
    position.y = ground;
  }
  const slope = (dx, dz) => clamp(groundAt(position.x - dx, position.z - dz) - groundAt(position.x + dx, position.z + dz), -1.6, 1.6);
  const normal = new THREE.Vector3(slope(.9, 0), 1.8, slope(0, .9)).normalize();
  const target = new THREE.Quaternion().setFromUnitVectors(UP, normal)
    .multiply(new THREE.Quaternion().setFromAxisAngle(UP, state.yaw));
  object.quaternion.slerp(target, dt ? Math.min(dt * 10, 1) : 1);
  object.position.copy(position);
  return wasDry && position.y <= WATER;
}
