// Freie Physik der Kugelbahn: Kugeln, feste Latten, Gelände und eine Glocke am Gelenk. Ohne Grafik.
import RAPIER from '@dimforge/rapier3d-compat';
import { BALL, BELL } from '../kern/track.js';

const GRAVITY = -12, SUBSTEP = 1 / 120, MAX_BALLS = 12;
const FIELD = { size: 44, cells: 88 }; // Geländeausschnitt rund um die Baustelle
export const SLAT = { inner: .28, floor: .05, lip: .13, wall: .04 }; // halbe Breite, halbe Dicke, Randhöhe, halbe Randdicke
export const BELL_SIZE = { radius: .3, height: .5, rope: .3 };
const RING = { speed: .5, pause: .25 };
let ready = null;

// ground(x, z) liefert die Geländehöhe, origin die Mitte der Baustelle am Boden.
export async function createMarbleWorld(ground, origin) {
  await (ready ??= RAPIER.init());
  const world = new RAPIER.World({ x: 0, y: GRAVITY, z: 0 }), events = new RAPIER.EventQueue(true), balls = [];
  world.timestep = SUBSTEP;
  let slats = [], left = 0, sinceRing = Infinity;
  const fixed = (x, y, z) => world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z));

  function layGround() {
    const { size, cells } = FIELD, heights = new Float32Array((cells + 1) ** 2);
    for (let c = 0; c <= cells; c++) for (let r = 0; r <= cells; r++) heights[c * (cells + 1) + r] = ground(origin.x + (c / cells - .5) * size, origin.z + (r / cells - .5) * size);
    world.createCollider(RAPIER.ColliderDesc.heightfield(cells, cells, heights, { x: size, y: 1, z: size }).setFriction(.9), fixed(origin.x, 0, origin.z));
  }

  function hangBell() {
    const x = origin.x + BELL.x, y = origin.y + BELL.y, reach = BELL_SIZE.rope + BELL_SIZE.height / 2, hook = fixed(x, y, origin.z);
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y - reach, origin.z).setAngularDamping(.8));
    const collider = world.createCollider(RAPIER.ColliderDesc.cylinder(BELL_SIZE.height / 2, BELL_SIZE.radius).setDensity(1.2).setRestitution(.4).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), body);
    world.createImpulseJoint(RAPIER.JointData.revolute({ x: 0, y: 0, z: 0 }, { x: 0, y: reach, z: 0 }, { x: 0, y: 0, z: 1 }), hook, body, true);
    return { body, handle: collider.handle };
  }

  layGround();
  const bell = hangBell();

  function createSlat({ a, b }) {
    const dx = b.x - a.x, dy = b.y - a.y, half = Math.hypot(dx, dy) / 2, turn = Math.atan2(dy, dx), up = Math.abs(turn) > Math.PI / 2 ? -1 : 1;
    const body = fixed(origin.x + (a.x + b.x) / 2, origin.y + (a.y + b.y) / 2, origin.z);
    body.setRotation({ x: 0, y: 0, z: Math.sin(turn / 2), w: Math.cos(turn / 2) }, false);
    const add = (hx, hy, hz, y, z) => world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(0, y * up, z).setFriction(.7).setRestitution(.2), body);
    add(half, SLAT.floor, SLAT.inner, 0, 0);
    for (const side of [-1, 1]) add(half, SLAT.lip, SLAT.wall, SLAT.lip - SLAT.floor, side * (SLAT.inner + SLAT.wall));
    return body;
  }

  // Meldet einen Treffer nur, wenn die Kugel mit Schwung kommt, sonst klingelt eine angelehnte Kugel dauernd.
  function heardRing() {
    let rang = false;
    events.drainCollisionEvents((one, two, started) => {
      if (!started || (one !== bell.handle && two !== bell.handle)) return;
      const other = world.getCollider(one === bell.handle ? two : one)?.parent(), swing = bell.body.linvel();
      if (!other?.isDynamic()) return;
      const v = other.linvel();
      if (Math.hypot(v.x - swing.x, v.y - swing.y, v.z - swing.z) > RING.speed || Math.hypot(swing.x, swing.y) > RING.speed) rang = true;
    });
    if (!rang || sinceRing < RING.pause) return false;
    sinceRing = 0;
    return true;
  }

  return {
    balls, bell: bell.body,
    // slats: Paare von Punkten, gemessen von der Mitte der Baustelle.
    lay(plan) {
      for (const body of slats) world.removeRigidBody(body);
      slats = plan.map(createSlat);
      for (const ball of balls) ball.wakeUp();
    },
    // Liefert auch die Kugel zurück, die dafür weichen musste.
    drop({ x, y }) {
      const oldest = balls.length >= MAX_BALLS ? balls[0] : null, body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(origin.x + x, origin.y + y, origin.z).setCcdEnabled(true).setAngularDamping(.15));
      if (oldest) this.remove(oldest);
      world.createCollider(RAPIER.ColliderDesc.ball(BALL).setDensity(2).setFriction(.8).setRestitution(.3), body);
      balls.push(body);
      return { body, gone: oldest };
    },
    remove(body) {
      const i = balls.indexOf(body);
      if (i < 0) return;
      balls.splice(i, 1);
      world.removeRigidBody(body);
    },
    isOutside: (body) => { const { x, z } = body.translation(), edge = FIELD.size / 2 - 1; return Math.abs(x - origin.x) > edge || Math.abs(z - origin.z) > edge; },
    // Liefert true, wenn die Glocke gerade getroffen wurde.
    advance(dt) {
      let rang = false;
      for (left += dt; left >= SUBSTEP; left -= SUBSTEP) {
        sinceRing += SUBSTEP;
        world.step(events);
        rang = heardRing() || rang;
      }
      return rang;
    },
  };
}
