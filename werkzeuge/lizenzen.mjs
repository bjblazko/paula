// Sammelt die Lizenzen aller fremden Bestandteile für das Spiel: assets/lizenzen.json. Aufruf nach jeder neuen Bibliothek oder Version.
import { readFileSync, writeFileSync } from 'node:fs';

const file = (path) => new URL(`../${path}`, import.meta.url), read = (path) => readFileSync(file(path), 'utf8');
const { dependencies } = JSON.parse(read('package.json'));
const USED = { three: ['three.js', 'MIT', 'https://threejs.org'], '@dimforge/rapier3d-compat': ['Rapier', 'Apache-2.0', 'https://rapier.rs'] };
const clean = (text) => text.trim().replace(/\r/g, '');

const direct = Object.keys(dependencies).map((name) => {
  if (!USED[name]) throw new Error(`${name}: in werkzeuge/lizenzen.mjs eintragen`);
  const [title, license, home] = USED[name];
  return { name: title, package: name, version: JSON.parse(read(`node_modules/${name}/package.json`)).version, license, home, text: read(`node_modules/${name}/LICENSE`) };
});
// Die Rust-Bibliotheken stecken in der Rapier-Datei. quellen/lizenzen/rust.json entstand aus deren Quellen.
const all = [...direct, ...JSON.parse(read('quellen/lizenzen/rust.json'))].map((entry) => ({ ...entry, text: clean(entry.text) }));
// Gleiche Texte stehen nur einmal in der Datei.
const texts = [...new Set(all.map(({ text }) => text))];
writeFileSync(file('assets/lizenzen.json'), JSON.stringify({ entries: all.map(({ text, ...entry }) => ({ ...entry, text: texts.indexOf(text) })), texts }, null, 1));
console.log(`${all.length} Bestandteile, ${texts.length} Lizenztexte`);
