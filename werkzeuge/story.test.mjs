import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { chapterAt, CHAPTERS, LINES, STEPS, TASKS } from '../src/geschichte/script.js';
import { TEXTS } from '../src/spiel/texts.js';
import { hasGlyph } from '../src/technik/pixel-font.js';

const file = (path) => new URL(`../${path}`, import.meta.url), spoken = JSON.parse(readFileSync(file('quellen/stimme/texte.json'), 'utf8'));

test('Jeder Satz der Geschichte ist gesprochen, und zwar genau so, wie er im Bild steht', () => {
  assert.deepEqual(spoken.map(({ id }) => id), LINES);
  for (const { id, text } of spoken) { assert.equal(TEXTS.de[`satz_${id}`], text); assert.ok(existsSync(file(`assets/stimme/de/${id}.mp3`)), id); }
});
test('Jede Aufgabe hat einen Text', () => { for (const id of TASKS) for (const texts of Object.values(TEXTS)) assert.ok(texts[`aufgabe_${id}`], id); });
test('Die Pixelschrift kennt jedes Zeichen des Spiels', () => {
  for (const texts of Object.values(TEXTS)) for (const [key, value] of Object.entries(texts)) for (const char of value) assert.ok(hasGlyph(char), `${key}: ${char}`);
});
test('Schritte haben eindeutige Namen und eine Kamera', () => {
  assert.equal(new Set(STEPS.map(({ id }) => id)).size, STEPS.length);
  for (const step of STEPS) assert.ok(step.kamera && (step.dauer || step.aufgabe), step.id);
});
test('Jedes Kapitel hat einen Namen, und jeder Schritt gehört zu seinem Kapitel', () => {
  for (const id of CHAPTERS) for (const texts of Object.values(TEXTS)) assert.ok(texts[`kapitel_${id}`], id);
  assert.deepEqual(['titel', 'wald', 'hin', 'rad', 'steinzeit', null].map(chapterAt), [null, 'wald', 'wald', 'schlaeft', 'steinzeit', 'steinzeit']);
});
