import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moveStorage } from '../src/umzug.js';

const METHODS = {
  getItem(key) { return Object.hasOwn(this, key) ? this[key] : null; },
  setItem(key, value) { this[key] = value; },
  removeItem(key) { delete this[key]; },
};
const storage = (content) => Object.assign(Object.create(METHODS), content);

test('Alte Einträge ziehen um, fremde bleiben', () => {
  const store = storage({ 'wald-magasti-spielstand': 'x', anderes: 'y' });
  moveStorage(store);
  assert.deepEqual({ ...store }, { 'paula-spielstand': 'x', anderes: 'y' });
});
test('Ein neuer Eintrag wird nicht überschrieben', () => {
  const store = storage({ 'wald-magasti-sprache': 'en', 'paula-sprache': 'de' });
  moveStorage(store);
  assert.deepEqual({ ...store }, { 'paula-sprache': 'de' });
});
