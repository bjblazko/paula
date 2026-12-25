// Pip rollt hinter Paula her. Er folgt ihrer Spur, sonst würde er neben der Brücke abkürzen.
import { newState, stopAtWalls, turnTowards } from './journey.js';

const BEHIND = 2.6, CLOSE = 1.7, CRUMB = .25, TOP_SPEED = 7.5, DROP = 1.2; // so tief fährt er freiwillig nicht hinunter

export function createFollower() {
  const state = newState(0, 0, 0);
  let trail = [];

  // Der Punkt der Spur, der BEHIND hinter Paula liegt. Was dahinter liegt, wird vergessen.
  function goalBehind(leader) {
    const last = trail.at(-1);
    if (!last || Math.hypot(leader.x - last.x, leader.z - last.z) > CRUMB) trail.push({ x: leader.x, z: leader.z });
    let reach = 0, at = leader;
    for (let i = trail.length - 1; i >= 0; i--) {
      reach += Math.hypot(at.x - trail[i].x, at.z - trail[i].z);
      at = trail[i];
      if (reach >= BEHIND) return i;
    }
    return -1;
  }
  // Er fährt die Spur Punkt für Punkt ab, höchstens bis goal.
  function nextCrumb(goal) {
    let nearest = 0, best = Infinity;
    for (let i = 0; i <= goal; i++) { const d = Math.hypot(trail[i].x - state.position.x, trail[i].z - state.position.z); if (d <= best) { best = d; nearest = i; } }
    trail = trail.slice(nearest);
    return trail[Math.min(goal - nearest, 3)];
  }

  function makeRoom(leader, dt, groundAt) {
    const { position } = state, dx = position.x - leader.x, dz = position.z - leader.z, gap = Math.hypot(dx, dz) || 1;
    if (gap >= CLOSE) return;
    const x = position.x + dx / gap * 3 * dt, z = position.z + dz / gap * 3 * dt;
    if (Math.abs(groundAt(x, z) - position.y) < .5) { position.x = x; position.z = z; }
  }

  return {
    state,
    place({ x, y = 0, z, yaw }) { Object.assign(state, newState(x, z, yaw)); state.position.y = y; trail = [{ x, z }]; },
    update(leader, dt, groundAt, moving = true) {
      const { position } = state, before = position.clone(), goal = moving ? goalBehind(leader) : -1, crumb = goal >= 0 ? nextCrumb(goal) : null;
      state.dt = dt;
      const dx = crumb ? crumb.x - position.x : 0, dz = crumb ? crumb.z - position.z : 0, left = Math.hypot(dx, dz), rolling = left > .3;
      const heading = rolling ? Math.atan2(dx, dz) : Math.atan2(leader.x - position.x, leader.z - position.z), off = Math.cos(heading - state.yaw);
      const behind = Math.max(Math.hypot(leader.x - position.x, leader.z - position.z) - BEHIND, 0);
      const wanted = rolling ? Math.min(TOP_SPEED, 1 + behind * 3) * Math.max(off, 0) : 0;
      state.speed += (wanted - state.speed) * Math.min(dt * 5, 1);
      if (moving) state.yaw = turnTowards(state.yaw, heading, dt * (rolling ? 7 : 2.5));
      const nose = [position.x + Math.sin(state.yaw) * .9, position.z + Math.cos(state.yaw) * .9];
      if (position.y - groundAt(...nose) > DROP) state.speed = Math.min(state.speed, 0);
      position.x += Math.sin(state.yaw) * state.speed * dt;
      position.z += Math.cos(state.yaw) * state.speed * dt;
      stopAtWalls(state, before, groundAt);
      if (moving) makeRoom(leader, dt, groundAt);
    },
  };
}
