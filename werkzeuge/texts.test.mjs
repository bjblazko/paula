import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { chooseLanguage, TEXTS } from '../src/spiel/texts.js';

test('Beide Sprachen haben dieselben Texte', () => assert.deepEqual(Object.keys(TEXTS.de).sort(), Object.keys(TEXTS.en).sort()));
test('Kein Text ist leer', () => { for (const texts of Object.values(TEXTS)) for (const [key, value] of Object.entries(texts)) assert.ok(value.trim(), key); });
test('Jeder Text auf der Seite ist übersetzt', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const [, key] of page.matchAll(/data-(?:text|label)="([^"]+)"/g)) assert.ok(key in TEXTS.de, key);
});
test('Sprachwahl: eigene Wahl, dann Gerät, sonst Englisch', () => {
  assert.equal(chooseLanguage('en', ['de-DE']), 'en');
  assert.equal(chooseLanguage(null, ['fr-FR', 'de-AT']), 'de');
  assert.equal(chooseLanguage('xx', ['fr']), 'en');
});
