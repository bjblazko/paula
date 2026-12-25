import assert from 'node:assert/strict';
import { test } from 'node:test';
import { terrainHeight } from '../src/kern/terrain.js';
import { canLay, DROP, EXAMPLE, nodeAt, PLACE, START } from '../src/kern/track.js';
import { createMarbleWorld } from '../src/physik/marble-world.js';

const ORIGIN = { ...PLACE, y: terrainHeight(PLACE.x, PLACE.z) };
const corners = (plan) => plan.map((slat) => { const [a, b] = slat.map(nodeAt); return { a, b }; });

async function run(plan, { drops = 1, seconds = 12 } = {}) {
  const world = await createMarbleWorld(terrainHeight, ORIGIN);
  world.lay(corners(plan));
  let rings = 0, first = null;
  for (let i = 0; i < seconds * 60; i++) {
    if (i % 40 === 0 && i / 40 < drops) world.drop(DROP);
    if (world.advance(1 / 60)) { rings++; first ??= i / 60; }
    for (const ball of world.balls) { const { x, y, z } = ball.translation(); assert.ok(Number.isFinite(x + y + z), 'Kugel bleibt im Raum'); assert.ok(y > terrainHeight(x, z) - .3, 'Kugel fällt nicht durch den Boden'); }
  }
  return { rings, first, balls: world.balls.length };
}
const report = (t, r) => { t.diagnostic(JSON.stringify(r)); return r; };

test('Beispielbahn führt zur Glocke', async (t) => assert.ok(report(t, await run(EXAMPLE)).rings > 0));
test('Der Anfang allein reicht nicht bis zur Glocke', async (t) => assert.equal(report(t, await run(START)).rings, 0));
test('Beispielbahn klappt gespiegelt gezogen genauso', async (t) => assert.ok(report(t, await run(EXAMPLE.map(([a, b]) => [b, a]))).rings > 0));
test('Es liegen nie mehr als zwölf Kugeln im Tal', async (t) => assert.equal(report(t, await run(EXAMPLE, { drops: 15, seconds: 14 })).balls, 12));
test('Latten sind begrenzt lang und steil', () => {
  assert.ok(EXAMPLE.every((slat) => canLay(...slat)));
  for (const slat of [[0, 0], [0, 5], [0, 30], [-1, 0], [0, 70], [0, '1']]) assert.equal(canLay(...slat), false);
});
