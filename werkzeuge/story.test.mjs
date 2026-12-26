import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { chapterAt, CHAPTERS, LINES, STEPS, TASKS } from '../src/geschichte/script.js';
import { lineAt, planLines } from '../src/geschichte/zeilen.js';
import { clockText } from '../src/geschichte/zeitrechnung.js';
import { TEXTS } from '../src/spiel/texts.js';
import { hasGlyph } from '../src/technik/pixel-font.js';

const file = (path) => new URL(`../${path}`, import.meta.url), spoken = JSON.parse(readFileSync(file('quellen/stimme/texte.json'), 'utf8'));

test('Jeder Satz der Geschichte ist gesprochen, und zwar genau so, wie er im Bild steht', () => {
  for (const language of Object.keys(TEXTS)) {
    assert.deepEqual(spoken[language].map(({ id }) => id), LINES);
    for (const { id, text } of spoken[language]) { assert.equal(TEXTS[language][`satz_${id}`], text); assert.ok(existsSync(file(`assets/stimme/${language}/${id}.mp3`)), `${language}/${id}`); }
  }
});
test('Pausen verschieben die nächste Zeile, der Text bleibt in kurzen Pausen stehen', () => {
  const { lines, end } = planLines([1, 'a', 2, 'b', .5], { lengthOf: () => 3, textOf: () => '', start: 2 });
  assert.deepEqual(lines, [{ id: 'a', at: 3, end: 6 }, { id: 'b', at: 8, end: 11 }]); assert.equal(end, 11.5);
  assert.deepEqual([2, 4, 6.5, 7.5, 9].map((time) => lineAt(lines, time)?.id), [undefined, 'a', 'a', undefined, 'b']);
});
test('Die Zeituhr beginnt heute, läuft rückwärts und endet in der Steinzeit', () => {
  const today = new Date(2026, 11, 26), at = (way, language = 'de') => clockText(way, language, today);
  assert.equal(at(0), '26.12.2026'); assert.equal(at(0, 'en'), '26/12/2026'); assert.equal(at(1), '10000 V. CHR.'); assert.equal(at(1, 'en'), '10000 BC');
  const year = (way) => { const shown = at(way), n = +shown.match(/\d+(?= V)|\d+$/)[0]; return shown.includes('V.') ? 1 - n : n; };
  for (let way = 0, last = Infinity; way <= 1.0001; way += .02) { const now = year(Math.min(way, 1)); assert.ok(now <= last, `${way}: ${now}`); last = now; }
  for (let way = 0; way <= 1; way += .01) for (const language of ['de', 'en']) for (const char of at(way, language)) assert.ok(hasGlyph(char), char);
});
test('Jede Aufgabe hat einen Text', () => { for (const id of TASKS) for (const texts of Object.values(TEXTS)) assert.ok(texts[`aufgabe_${id}`], id); });
test('Die Pixelschrift kennt jedes Zeichen des Spiels', () => {
  for (const texts of Object.values(TEXTS)) for (const [key, value] of Object.entries(texts)) for (const char of value) assert.ok(hasGlyph(char), `${key}: ${char}`);
});
test('Schritte haben eindeutige Namen und eine Kamera', () => {
  assert.equal(new Set(STEPS.map(({ id }) => id)).size, STEPS.length);
  for (const step of STEPS) assert.ok(step.kamera && (step.dauer || step.satz || step.aufgabe), step.id);
});
test('Jedes Kapitel hat einen Namen, und jeder Schritt gehört zu seinem Kapitel', () => {
  for (const id of CHAPTERS) for (const texts of Object.values(TEXTS)) assert.ok(texts[`kapitel_${id}`], id);
  assert.deepEqual(['titel', 'wald', 'hin', 'rad', 'steinzeit', null].map(chapterAt), [null, 'wald', 'wald', 'schlaeft', 'steinzeit', 'steinzeit']);
});
