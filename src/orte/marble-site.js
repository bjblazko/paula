// Die sichtbare Kugelbahn: Gestell, eingerastete Latten, Kugeln und Glocke. Die Bewegung kommt aus der Physik.
import * as THREE from 'three/webgpu';
import { BALL, BELL, DROP, HEIGHT, nodeAt, PLACE, WIDTH } from '../kern/track.js';
import { terrainHeight } from '../kern/terrain.js';
import { WATER } from '../kern/truss.js';
import { BELL_SIZE, createMarbleWorld, SLAT } from '../physik/marble-world.js';
import { block, mesh, newId, paint, toon, wood } from '../technik/look.js';

export const SITE = new THREE.Vector3(PLACE.x, terrainHeight(PLACE.x, PLACE.z), PLACE.z);
const BACK = -.46, POST = .16, BURIED = 1.3; // Brett hinter den Latten; die Pfosten stecken im unebenen Boden
const BALL_COLORS = [['#e4572e', '#ffd9a0'], ['#2f7fb8', '#d6f0ff'], ['#f0b429', '#7a4a12'], ['#4b9a5b', '#e6f7c8']];
const DARK = '#6a3f20', BRASS = '#d9a02f';

// Zweifarbig, damit man sieht, wie die Kugel rollt.
const ballLooks = BALL_COLORS.map(([main, stripe], i) => paint(32, 16, (dot) => { dot(main, 0, 0, 32, 16); dot(stripe, 0, 6, 32, 4); dot(stripe, 6, 0, 4, 16); dot(stripe, 22, 0, 4, 16); }, 40 + i));

function createBoard() {
  const board = new THREE.Group(), half = WIDTH / 2 + .3, top = HEIGHT + .35;
  for (const x of [-half, 0, half]) board.add(block(POST, top + BURIED, POST, wood, x, (top - BURIED) / 2, BACK - .1));
  for (let y = 1; y < top; y += 1.6) board.add(block(half * 2 + .3, .14, .1, wood, 0, y, BACK - .02));
  // Einwurf über dem ersten Zapfen
  for (const side of [-1, 1]) {
    const flap = block(.08, .5, .6, wood, DROP.x + side * .4, DROP.y + .1, 0);
    flap.rotation.z = -side * .35;
    board.add(flap);
  }
  board.add(block(.12, .12, .5, DARK, DROP.x, DROP.y + .1, BACK + .1));
  return board;
}

function createBell() {
  const object = new THREE.Group(), brass = toon(BRASS), { radius, height, rope } = BELL_SIZE;
  const shape = [[.02, height / 2], [radius * .45, height / 2], [radius * .62, height * .2], [radius * .7, -height * .25], [radius, -height / 2]].map(([x, y]) => new THREE.Vector2(x, y));
  brass.side = THREE.DoubleSide;
  object.add(mesh(new THREE.LatheGeometry(shape, 14), brass), mesh(new THREE.CylinderGeometry(.03, .03, rope, 5), toon(DARK), 0, (height + rope) / 2, 0), mesh(new THREE.SphereGeometry(.09, 8, 6), toon(DARK), 0, -height / 2, 0));
  return object;
}
function createGallows() {
  const gallows = new THREE.Group(), x = BELL.x + BELL_SIZE.radius + .55;
  gallows.add(block(POST, BELL.y + BURIED + .2, POST, wood, x, (BELL.y + .2 - BURIED) / 2, BACK), block(x - BELL.x + .4, .12, .12, wood, (x + BELL.x) / 2 - .1, BELL.y + .06, BACK), block(.1, .1, -BACK + .1, wood, BELL.x, BELL.y + .06, BACK / 2));
  return gallows;
}

function createSlat({ a, b }) {
  const slat = new THREE.Group(), length = Math.hypot(b.x - a.x, b.y - a.y), turn = Math.atan2(b.y - a.y, b.x - a.x), up = Math.abs(turn) > Math.PI / 2 ? -1 : 1;
  slat.add(block(length, SLAT.floor * 2, SLAT.inner * 2, wood, 0, 0, 0));
  for (const side of [-1, 1]) slat.add(block(length, SLAT.lip * 2, SLAT.wall * 2, wood, 0, (SLAT.lip - SLAT.floor) * up, side * (SLAT.inner + SLAT.wall)));
  slat.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0);
  slat.rotation.z = turn;
  return slat;
}
const dispose = (object) => object.traverse((part) => part.geometry?.dispose());

export function createMarbleSite() {
  const object = new THREE.Group(), slats = new THREE.Group(), bell = createBell(), shown = new Map(), geometry = new THREE.SphereGeometry(BALL, 16, 12), looks = ballLooks.map((look) => [toon(look, newId()), toon(look, newId()), toon(look, newId())]);
  let world = null, plan = [], count = 0, newest = null;
  object.position.copy(SITE);
  object.add(createBoard(), createGallows(), slats, bell);
  bell.position.set(BELL.x, BELL.y - BELL_SIZE.rope - BELL_SIZE.height / 2, 0);
  const corners = () => plan.map((slat) => { const [a, b] = slat.map(nodeAt); return { a, b }; });
  const follow = (target, body) => { target.position.copy(body.translation()).sub(SITE); target.quaternion.copy(body.rotation()); };
  function hide(body) {
    const ball = shown.get(body);
    ball?.removeFromParent();
    shown.delete(body);
    if (newest === ball) newest = null;
  }

  return {
    object,
    // Ort der jüngsten Kugel, damit Paula ihr nachschauen kann.
    get newest() { return newest?.getWorldPosition(new THREE.Vector3()) ?? null; },
    get balls() { return shown.size; },
    // Die Physik lädt erst, wenn jemand die Baustelle besucht.
    async open() { world ??= await createMarbleWorld(terrainHeight, SITE); world.lay(corners()); },
    show(next) {
      plan = next;
      dispose(slats);
      slats.clear();
      slats.add(...corners().map(createSlat));
      world?.lay(corners());
    },
    clearBalls() { for (const body of [...shown.keys()]) { world.remove(body); hide(body); } },
    drop() {
      if (!world) return;
      const { body, gone } = world.drop(DROP), family = looks[count % looks.length];
      hide(gone);
      newest = mesh(geometry, family[(count / looks.length | 0) % family.length]);
      count++;
      shown.set(body, newest);
      object.add(newest);
      follow(newest, body);
    },
    // onRing: Glocke getroffen. onSplash(x, z): Kugel ist in den Bach gerollt.
    update(dt, { onRing, onSplash }) {
      if (!world) return;
      if (world.advance(dt)) onRing();
      follow(bell, world.bell);
      for (const [body, ball] of [...shown]) {
        follow(ball, body);
        const { x, y, z } = body.translation(), wet = y < WATER;
        if (wet) onSplash(x, z);
        if (wet || world.isOutside(body)) { world.remove(body); hide(body); }
      }
    },
  };
}
