import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTruss, EXAMPLE, HALF_SPAN, PLAIN_DECK, WEIGHT } from '../src/kern/truss.js';

function cross(beams, speed = 3) {
  const truss = createTruss(beams), dt = 1 / 60;
  let peak = 0, broken = 0;
  // Paula geht voraus, Pip rollt hinterher.
  for (let x = -7; x < 10; x += speed * dt) {
    const loads = [{ x, weight: WEIGHT.paula }, { x: x - 2.6, weight: WEIGHT.pip }].filter((load) => Math.abs(load.x) <= HALF_SPAN);
    broken += truss.advance(dt, loads).length;
    peak = Math.max(peak, ...truss.links.map((l) => Math.abs(l.force)));
    assert.ok(truss.nodes.every((n) => Number.isFinite(n.x + n.y)), 'Simulation bleibt stabil');
  }
  return { broken, peak: Math.round(peak) };
}
const report = (t, r) => { t.diagnostic(JSON.stringify(r)); return r; };

test('nackte Fahrbahn bricht', (t) => assert.ok(report(t, cross(PLAIN_DECK)).broken > 0));
test('Beispielbrücke hält', (t) => assert.equal(report(t, cross(EXAMPLE)).broken, 0));
test('Beispielbrücke hält auch bei Tempo', (t) => assert.equal(report(t, cross(EXAMPLE, 6)).broken, 0));
test('Lücke in den Streben lässt sie brechen', (t) => assert.ok(report(t, cross(EXAMPLE.slice(0, 10))).broken > 0));
test('Fachwerk über der Fahrbahn hält', (t) => {
  const up = (c) => 14 + c, deck = (c) => 7 + c;
  const above = [...PLAIN_DECK, ...[1, 2, 3, 4].map((c) => [up(c), up(c + 1)]), ...[1, 2, 3, 4, 5].map((c) => [up(c), deck(c)]),
    [deck(0), up(1)], [up(1), deck(2)], [up(2), deck(3)], [deck(3), up(4)], [deck(4), up(5)], [up(5), deck(6)]];
  assert.equal(report(t, cross(above)).broken, 0);
});
test('leere Brücke steht ohne Last', (t) => {
  const truss = createTruss(EXAMPLE);
  assert.equal(truss.advance(2, []).length, 0);
});
