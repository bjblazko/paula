import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTempoWatch } from '../src/technik/tempo.js';

const run = (watch, fps, seconds) => { let alarms = 0; for (let i = 0; i < fps * seconds; i++) alarms += watch.count(1 / fps); return alarms; };
test('Flüssige Geräte behalten ihr Bild', () => assert.equal(run(createTempoWatch(), 60, 60), 0));
test('Auf 30 Bilder gebremste Geräte gelten nicht als langsam', () => assert.equal(run(createTempoWatch(), 30, 60), 0));
test('Langsame Geräte werden gemeldet, aber nicht sofort', () => { const watch = createTempoWatch(); assert.equal(run(watch, 20, 5), 0); assert.equal(run(watch, 20, 2), 1); });
test('Lange Aussetzer zählen nicht', () => { const watch = createTempoWatch(); for (let i = 0; i < 40; i++) assert.equal(watch.count(2), false); });
