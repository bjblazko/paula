import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSavegame, writeSavegame } from '../src/kern/savegame.js';
import { EXAMPLE } from '../src/kern/truss.js';
import { EXAMPLE as TRACK } from '../src/kern/track.js';

const altered = (change) => JSON.stringify({ ...JSON.parse(writeSavegame({ bruecke: EXAMPLE })), ...change });
test('Spielstand übersteht Schreiben und Lesen', () => assert.deepEqual(readSavegame(writeSavegame({ bruecke: EXAMPLE })), { bruecke: EXAMPLE }));
test('Leere Brücke ist ein gültiger Stand', () => assert.deepEqual(readSavegame(writeSavegame({ bruecke: [] })), { bruecke: [] }));
test('Stand mit dem früheren Namen bleibt lesbar', () => assert.deepEqual(readSavegame(altered({ spiel: 'wald-magasti' })), { bruecke: EXAMPLE }));
test('Kaputtes und Fremdes wird abgewiesen', () => {
  for (const text of ['', 'null', '{}', '<html>', altered({ spiel: 'anderes' }), altered({ version: 99 }), altered({ bruecke: 'x' })]) assert.equal(readSavegame(text), null);
});
test('Unmögliche Balken werden abgewiesen', () => {
  for (const beam of [[0, 999], [-1, 0], [0, 0], [0, 6], [0, '1'], [0], null]) assert.equal(readSavegame(altered({ bruecke: [beam] })), null);
});
test('Kugelbahn wird mitgespeichert, unmögliche Latten werden abgewiesen', () => {
  const stand = { bruecke: EXAMPLE, kugelbahn: TRACK };
  assert.deepEqual(readSavegame(writeSavegame(stand)), stand);
  for (const kugelbahn of ['x', null, [[0, 5]], [[0]], [null]]) assert.equal(readSavegame(altered({ kugelbahn })), null);
});
