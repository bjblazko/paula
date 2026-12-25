// Gehen per Antippen: plant den Weg zu einem Punkt, um den Bach herum und über die Brücke, und lenkt Paula dorthin.
import { streamX } from '../kern/terrain.js';
import { HALF_SPAN } from '../kern/truss.js';
import { stroll, turnTowards } from './journey.js';

const SHORE = 5.2, RAMP = HALF_SPAN + 1.6, DECK = 1.2, ARRIVED = .35, AHEAD = 1.4, STUCK = .8;
const bankOf = ({ x, z }) => (x < streamX(z) ? -1 : 1), onBridge = ({ x, z }) => Math.abs(x) < HALF_SPAN + .3 && Math.abs(z) < DECK + .3;
const ramp = (side) => ({ x: side * RAMP, z: 0 });

// Liefert die Punkte, die Paula nacheinander anläuft. Wer ins Wasser tippt, landet am nächsten Ufer.
export function planRoute(from, to) {
  const side = bankOf(from), wet = Math.abs(to.x - streamX(to.z)) < SHORE;
  if (onBridge(to)) return onBridge(from) ? [{ x: to.x, z: 0 }] : [ramp(side), { x: to.x, z: 0 }];
  const goal = wet ? { x: streamX(to.z) + bankOf(to) * SHORE, z: to.z } : { x: to.x, z: to.z }, other = bankOf(goal);
  if (onBridge(from)) return [ramp(other), goal];
  return side === other ? [goal] : [ramp(side), ramp(other), goal];
}

// Der nächste Schritt weicht dem Ufer aus, außer auf dem Weg zur Brücke.
function headingTo({ x, z }, goal) {
  const far = Math.hypot(goal.x - x, goal.z - z), reach = Math.min(AHEAD, far) / (far || 1), next = { x: x + (goal.x - x) * reach, z: z + (goal.z - z) * reach }, side = bankOf({ x, z });
  if (Math.abs(next.z) > DECK && side * (next.x - streamX(next.z)) < SHORE) next.x = streamX(next.z) + side * SHORE;
  return Math.atan2(next.x - x, next.z - z);
}

// Findet die Stelle, an der ein Strahl den Boden trifft, oder null.
export function groundPoint({ origin, direction }, groundAt, far = 160) {
  const at = (t) => ({ x: origin.x + direction.x * t, y: origin.y + direction.y * t, z: origin.z + direction.z * t }), above = (p) => p.y > groundAt(p.x, p.z);
  for (let t = 0; t < far; t += .4) {
    if (above(at(t))) continue;
    let low = Math.max(t - .4, 0), high = t;
    for (let i = 0; i < 7; i++) { const middle = (low + high) / 2; if (above(at(middle))) low = middle; else high = middle; }
    return at(high);
  }
  return null;
}

export function createWalker() {
  let route = [], best = Infinity, waited = 0;
  const forget = () => { best = Infinity; waited = 0; };
  return {
    get goal() { return route.at(-1) ?? null; },
    go(next) { route = next; forget(); },
    stop() { route = []; },
    // around: in der Landschaft Ufer meiden. Drinnen geht es geradeaus.
    step(state, dt, speed, around = true) {
      const { position } = state, distance = () => Math.hypot(route[0].x - position.x, route[0].z - position.z);
      while (route.length && distance() < ARRIVED) { route.shift(); forget(); }
      if (!route.length) return stroll(state, { gas: 0, turn: 0 }, dt, speed);
      const far = distance(), [goal] = route, heading = around ? headingTo(position, goal) : Math.atan2(goal.x - position.x, goal.z - position.z);
      if (far < best - .05) { best = far; waited = 0; } else waited += dt;
      state.yaw = turnTowards(state.yaw, heading, dt * 9);
      const aligned = Math.max(Math.cos(heading - state.yaw), 0), gas = route.length > 1 ? aligned : aligned * Math.min(1, .25 + far / speed * 3);
      stroll(state, { gas, turn: 0 }, dt, speed);
      if (waited > STUCK) route = []; // ein Hang oder ein Baum steht im Weg
    },
  };
}
