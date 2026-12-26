import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBand } from '../src/klang/kapelle.js';
import { composeBar, composeBridge, composeEnd, composeFanfare, composePhrase, FANFARES, scaleOf } from '../src/klang/komponist.js';
import { BARS, SCALES, THEMES } from '../src/klang/themen.js';
import { STEPS } from '../src/geschichte/script.js';
import { readFileSync } from 'node:fs';

const seeded = (seed) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
const LAGEN = [{}, { nacht: 1 }, { regen: 1 }, { bauen: 1 }, { spannung: 1 }, { nacht: 1, regen: .6, bauen: 1 }], VOICES = ['spieluhr', 'zupfe', 'floete', 'flaeche', 'bass', 'tick', 'blech', 'pauke'];
const inScale = (theme, lage, { pitch }) => SCALES[scaleOf(theme, lage)].includes((((pitch - THEMES[theme].root) % 12) + 12) % 12);

test('Jeder Takt bleibt in der Leiter, im Takt und in hörbarer Lage', () => {
  for (const theme of Object.keys(THEMES)) for (const lage of LAGEN) for (let cycle = 0; cycle < 4; cycle++) for (let bar = 0; bar < BARS; bar++) for (const note of composeBar(theme, bar, cycle, lage, seeded(cycle * 9 + bar))) {
    assert.ok(VOICES.includes(note.voice)); assert.ok(inScale(theme, lage, note), `${theme} ${note.voice} ${note.pitch}`);
    assert.ok(note.at >= 0 && note.at < THEMES[theme].beats && note.length > 0 && note.loud > 0 && note.loud <= 1); assert.ok(note.pitch >= 36 && note.pitch <= 100, `${theme} ${note.voice} ${note.pitch}`);
  }
});
test('Übergang, Schluss und Kommentare passen zur Tonart', () => {
  for (const to of Object.keys(THEMES)) { for (const from of Object.keys(THEMES)) for (const note of composeBridge(from, to, {})) assert.ok(inScale(to, {}, note)); for (const note of [...composeEnd(to, {}), ...['platsch', 'geloest'].flatMap((what) => composePhrase(what, to, {}))]) assert.ok(inScale(to, {}, note)); }
});
test('Beim Bauen spielt die Musik weniger, auf der ächzenden Brücke schweigt die Melodie', () => {
  const count = (lage) => { let sum = 0; for (let bar = 0; bar < BARS; bar++) sum += composeBar('tal', bar, 0, lage, seeded(bar)).length; return sum; };
  assert.ok(count({ bauen: 1 }) < count({})); assert.ok(composeBar('tal', 0, 0, { spannung: 1 }, seeded(1)).every(({ voice }) => !['floete', 'spieluhr'].includes(voice)));
});
function perform(lageAt, seconds) {
  const heard = [], band = createBand(Object.fromEntries(VOICES.map((voice) => [voice, (note) => heard.push(note)])), seeded(5)), rests = [];
  for (let t = 0; t < seconds; t += .05) { band.update(t, lageAt(t)); if (band.resting) rests.push(t); }
  return { heard, rests, band };
}
test('Die Musik macht Pausen und kommt wieder, im Film spielt sie durch', () => {
  const { heard, rests } = perform(() => ({ thema: 'tal' }), 400);
  assert.ok(rests.length * .05 > 40 && rests[0] > 100 && rests[0] < 200); assert.ok(heard.some(({ at }) => at > rests.at(-1)) || rests.at(-1) > 395);
  assert.equal(perform(() => ({ thema: 'wald', film: true }), 400).rests.length, 0);
});
test('Ein neuer Ort übernimmt spätestens nach zwei Takten, auch aus einer Pause heraus', () => { const { band } = perform((t) => ({ thema: t < 20 ? 'wald' : 'werkstatt' }), 27); assert.equal(band.theme, 'werkstatt'); const { rests } = perform(() => ({ thema: 'tal' }), 200), start = rests[0]; assert.equal(perform((t) => ({ thema: t < start + 2 ? 'tal' : 'wald' }), start + 3).band.theme, 'wald'); });
test('Große Momente passen in jede Tonart, enden rechtzeitig und führen zurück ins Thema', () => {
  for (const what of Object.keys(FANFARES)) for (const theme of Object.keys(THEMES)) { const { notes, total } = composeFanfare(what, theme, {}); for (const note of notes) assert.ok(VOICES.includes(note.voice) && inScale(theme, {}, note) && note.at < total && note.pitch >= 36 && note.pitch <= 100, `${what} ${theme} ${note.voice} ${note.pitch}`); }
  const { band } = perform(() => ({ thema: 'werkstatt' }), 10), long = band.fanfare('staunen', 10, { thema: 'werkstatt' });
  assert.ok(long > 3 && long < 6); assert.equal(band.theme, 'werkstatt');
  for (const { tusch } of STEPS) if (tusch) assert.ok(FANFARES[tusch], tusch);
});
test('Der Zeitsprung setzt sofort ein', () => { const { band } = perform((t) => ({ thema: t < 20 ? 'werkstatt' : 'zeit', film: true }), 20.2); assert.equal(band.theme, 'zeit'); });
test('Jedes Geräusch, das irgendwo gerufen wird, gibt es auch', () => {
  const source = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8'), recipes = [...source('klang/effekte.js').matchAll(/^ {4}(\w+)\(/gm)].map(([, name]) => name);
  const called = [...['spiel/bridge-game.js', 'spiel/marble-game.js', 'landschaft/wetter.js', 'klang/lage.js', 'klang/geraeusche.js'].flatMap((path) => [...source(path).matchAll(/\b(?:ton|sometimes)\('(\w+)'/g)].map(([, name]) => name)), 'balken', ...STEPS.flatMap(({ ton, aufgabe, toene = [] }) => [ton, aufgabe?.ton, ...toene.map(([, name]) => name)].filter(Boolean))];
  for (const name of called) assert.ok(recipes.includes(name), name);
});
