import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const json = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')), { entries, texts } = json('assets/lizenzen.json');

test('Jede Bibliothek steht in der Lizenzliste, mit der benutzten Version', () => {
  for (const [name, version] of Object.entries(json('package.json').dependencies)) assert.equal(entries.find((e) => e.package === name)?.version, version, `${name}: node werkzeuge/lizenzen.mjs ausführen`);
});
test('Jeder Eintrag hat Lizenz, Herkunft und Text', () => { for (const { name, license, home, text } of entries) assert.ok(license && home && texts[text]?.length > 300, name); });
