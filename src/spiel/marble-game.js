// Das Spiel auf der Kugelbahn: Latten legen, Kugeln loslassen, Glocke treffen. Hier gibt es keine Phasen, bauen geht immer.
import * as THREE from 'three/webgpu';
import { EXAMPLE, HEIGHT, START } from '../kern/track.js';
import { createMarbleSite, SITE } from '../orte/marble-site.js';
import { ton } from '../klang/klang.js';
import { createTrackPlan } from './track-plan.js';

const VIEW = SITE.clone().add(new THREE.Vector3(-.6, HEIGHT / 2 - .2, .6)), JOY = 3;
export const PARKED = { x: SITE.x - 5.6, z: SITE.z + 2, yaw: Math.atan2(5.6, -2) };
export const PIP_PARKED = { x: PARKED.x - 1.6, z: PARKED.z + 1.9, yaw: PARKED.yaw };
const AWAY = 10.5; // so weit weg endet der Versuch
export const leaves = ({ x, z }) => Math.hypot(x - SITE.x, z - SITE.z) > AWAY;

export function createMarbleGame({ stage, layer, camera, isActive, start, onChange, onSplash }) {
  const site = createMarbleSite();
  const game = { plan: start ?? START, history: [], joy: 0, rang: false };
  const plan = createTrackPlan(stage, layer, { camera, isActive, getPlan: () => game.plan, setPlan, getHint: () => (game.plan.length < 2 ? EXAMPLE[1] : null) });
  site.show(game.plan);

  function setPlan(next, remember = true) {
    if (remember) game.history.push(game.plan);
    game.plan = next;
    game.rang = false;
    site.show(next);
    onChange();
  }
  function ring() {
    ton('glocke');
    game.joy = JOY;
    if (!game.rang) { game.rang = true; onChange(); }
  }

  return {
    object: site.object, view: VIEW,
    get plan() { return game.plan; },
    get canUndo() { return game.history.length > 0; },
    get note() { return game.rang ? 'kling' : game.plan.length < 2 ? 'kugelbahn' : 'kugelprobe'; },
    get watched() { return site.newest; },
    get mood() { return game.joy > 0 ? { pose: 'jubeln', gesicht: null } : { pose: 'stehen', gesicht: site.balls ? 'froehlich' : null }; },
    open: () => site.open(),
    drop: () => site.drop(),
    undo() { if (game.history.length) setPlan(game.history.pop(), false); },
    example: () => setPlan(EXAMPLE),
    // Zurück auf Anfang, auch die Kugeln verschwinden.
    reset() { site.clearBalls(); game.joy = 0; setPlan(START); },
    load: (next) => setPlan(next),
    update(dt) {
      game.joy = Math.max(game.joy - dt, 0);
      site.update(dt, { onRing: ring, onSplash });
    },
    drawPlan: plan.draw,
  };
}
