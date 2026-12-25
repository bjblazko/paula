import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newState } from '../src/bewegung/journey.js';
import { createWalker, groundPoint, planRoute } from '../src/bewegung/walk-to.js';
import { streamX, terrainHeight } from '../src/kern/terrain.js';

const WATERLINE = 4.6;
function walk(from, to) {
  const state = newState(from.x, from.z, 0), walker = createWalker(), path = [];
  walker.go(planRoute(from, to));
  for (let i = 0; i < 60 * 40 && walker.goal; i++) { walker.step(state, 1 / 60, 6.4); path.push(state.position.clone()); }
  return { end: state.position, path };
}
const isDry = ({ x, z }) => Math.abs(x - streamX(z)) > WATERLINE || Math.abs(z) < 1.4;

test('Am selben Ufer geht es ohne Umweg', () => assert.deepEqual(planRoute({ x: -8, z: 0 }, { x: -12, z: 5 }), [{ x: -12, z: 5 }]));
test('Ans andere Ufer geht es über die Brücke', () => { const route = planRoute({ x: -8, z: 9 }, { x: 14, z: -9 }); assert.equal(route.length, 3); assert.ok(route[0].x < 0 && route[1].x > 0 && route[0].z === 0 && route[1].z === 0); });
test('Sie kommt an und bleibt trocken, auch an den Biegungen des Bachs', () => {
  for (const [from, to] of [[{ x: -8, z: 0 }, { x: 14, z: -12 }], [{ x: 12, z: 20 }, { x: -12, z: -20 }], [{ x: -6, z: -24 }, { x: -6, z: 24 }], [{ x: 9, z: 24 }, { x: 9, z: -24 }]]) {
    const { end, path } = walk(from, to), wet = path.find((p) => !isDry(p));
    assert.ok(Math.hypot(end.x - to.x, end.z - to.z) < 3, `Ziel ${JSON.stringify(to)}, angekommen bei ${end.x.toFixed(1)} ${end.z.toFixed(1)}`);
    assert.equal(wet, undefined, wet && `nass bei ${wet.x.toFixed(1)} ${wet.z.toFixed(1)}`);
  }
});
test('Ein Tipp ins Wasser führt ans Ufer', () => { for (const z of [-20, 8, 15]) { const goal = planRoute({ x: -9, z: 0 }, { x: streamX(z) + .5, z }).at(-1); assert.ok(isDry(goal)); } });
test('Der Strahl findet den Boden', () => {
  const hit = groundPoint({ origin: { x: -10, y: 30, z: 10 }, direction: { x: 0, y: -1, z: 0 } }, terrainHeight);
  assert.ok(Math.abs(hit.y - terrainHeight(-10, 10)) < .02);
  assert.equal(groundPoint({ origin: { x: 0, y: 30, z: 0 }, direction: { x: 0, y: 1, z: 0 } }, terrainHeight), null);
});
