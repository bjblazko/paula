// Macht aus der Pixelschrift in src/technik/pixel-font.js eine Schriftdatei für Knöpfe und Menü. Aufruf: node werkzeuge/schrift.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { glyphs, SPACE } from '../src/technik/pixel-font.js';

const PIXEL = 100, EM = 1000, BASE = 7, UP = 900, DOWN = 300; // zehn Pixel je Geviert: bei 20px Schriftgröße ist ein Pixel genau 2px
const u16 = (v) => [v >> 8 & 255, v & 255], u32 = (v) => [...u16(v >>> 16), ...u16(v & 65535)], list16 = (...values) => values.flatMap(u16), pad = (bytes) => { while (bytes.length % 4) bytes.push(0); return bytes; };

// Waagerechte Pixelreihen werden je ein Rechteck.
function rectangles({ dots }) {
  const rows = new Map();
  for (const [x, y] of dots) rows.set(y, (rows.get(y) ?? new Set()).add(x));
  return [...rows].flatMap(([y, set]) => [...set].filter((x) => !set.has(x - 1)).map((x) => { let end = x; while (set.has(end + 1)) end++; return [x, BASE - y - 1, end + 1, BASE - y]; }));
}
function outline(glyph) {
  const boxes = rectangles(glyph).map((box) => box.map((v) => v * PIXEL));
  if (!boxes.length) return { bytes: [], box: [0, 0, 0, 0], points: 0, contours: 0 };
  const points = boxes.flatMap(([l, b, r, t]) => [[l, b], [l, t], [r, t], [r, b]]), xs = points.map(([x]) => x), ys = points.map(([, y]) => y), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], steps = (values) => values.flatMap((v, i) => u16(v - (values[i - 1] ?? 0)));
  return { box, points: points.length, contours: boxes.length, bytes: pad([...list16(boxes.length, ...box), ...boxes.flatMap((_, i) => u16(i * 4 + 3)), ...u16(0), ...points.map(() => 1), ...steps(xs), ...steps(ys)]) };
}

const chars = [...glyphs].map(([char, glyph]) => ({ code: char.codePointAt(0), w: glyph.w, glyph })).sort((a, b) => a.code - b.code);
const box = { dots: [0, 1, 2, 3, 4, 5, 6].flatMap((y) => [0, 1, 2, 3, 4].filter((x) => x % 4 === 0 || y % 6 === 0).map((x) => [x, y])) };
const all = [{ w: 5, glyph: box }, { code: 32, w: SPACE, glyph: { dots: [] } }, ...chars], shapes = all.map(({ glyph }) => outline(glyph)), widths = all.map(({ w }) => (w + 1) * PIXEL);
const bounds = [0, 1, 2, 3].map((i) => Math[i < 2 ? 'min' : 'max'](...shapes.map((s) => s.box[i]))), coded = all.map(({ code }, id) => ({ code, id })).filter(({ code }) => code);

function cmap() {
  const ends = [...coded.map(({ code }) => code), 65535], starts = ends, deltas = [...coded.map(({ code, id }) => id - code), 1], n = ends.length, power = Math.floor(Math.log2(n));
  const table = [...list16(...ends), 0, 0, ...list16(...starts), ...list16(...deltas), ...list16(...ends.map(() => 0))];
  return [...list16(0, 1, 3, 1), ...u32(12), ...list16(4, 14 + table.length, 0, n * 2, 2 ** (power + 1), power, n * 2 - 2 ** (power + 1)), ...table];
}
function names() {
  const entries = [[1, 'Paula Pixel'], [2, 'Regular'], [3, 'Paula Pixel 1'], [4, 'Paula Pixel'], [5, 'Version 1.0'], [6, 'PaulaPixel']], text = entries.map(([, value]) => [...value].flatMap((c) => u16(c.charCodeAt(0))));
  let at = 0;
  return [...list16(0, entries.length, 6 + entries.length * 12), ...entries.flatMap(([id], i) => { const record = list16(3, 1, 0x409, id, text[i].length, at); at += text[i].length; return record; }), ...text.flat()];
}
const offsets = shapes.reduce((sum, { bytes }) => [...sum, sum.at(-1) + bytes.length], [0]);
const tables = {
  'OS/2': [...list16(4, 500, 400, 5, 0, 650, 700, 0, 140, 650, 700, 0, 480, 50, 300, 0), ...Array(10).fill(0), ...u32(3), ...u32(0), ...u32(0), ...u32(0), ...[..."PAUL"].map((c) => c.charCodeAt(0)), ...list16(64, coded[0].code, Math.min(coded.at(-1).code, 65535), UP, -DOWN, 0, UP, DOWN), ...u32(1), ...u32(0), ...list16(500, 700, 0, 32, 1)],
  cmap: cmap(), glyf: shapes.flatMap(({ bytes }) => bytes),
  head: [...u32(0x10000), ...u32(0x10000), ...u32(0), ...u32(0x5F0F3CF5), ...list16(3, EM), ...Array(16).fill(0), ...list16(...bounds, 0, 8, 2, 1, 0)],
  hhea: [...u32(0x10000), ...list16(UP, -DOWN, 0, Math.max(...widths), 0, 0, bounds[2], 1, 0, 0, 0, 0, 0, 0, 0, all.length)],
  hmtx: widths.flatMap((w, i) => list16(w, shapes[i].box[0])), loca: offsets.flatMap(u32),
  maxp: [...u32(0x10000), ...list16(all.length, Math.max(...shapes.map((s) => s.points)), Math.max(...shapes.map((s) => s.contours)), 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)],
  name: names(), post: [...u32(0x30000), ...u32(0), ...list16(-100, 100), ...Array(20).fill(0)],
};
const sum = (bytes) => { let total = 0; for (let i = 0; i < bytes.length; i += 4) total = (total + ((bytes[i] << 24 | bytes[i + 1] << 16 | bytes[i + 2] << 8 | bytes[i + 3]) >>> 0)) >>> 0; return total; };
const tags = Object.keys(tables), power = Math.floor(Math.log2(tags.length));
let at = 12 + tags.length * 16;
const directory = [], body = [];
for (const tag of tags) { const { length } = tables[tag], bytes = pad([...tables[tag]]); directory.push(...[...tag].map((c) => c.charCodeAt(0)), ...u32(sum(bytes)), ...u32(at), ...u32(length)); at += bytes.length; body.push(bytes); }
const file = Uint8Array.from([...u32(0x10000), ...list16(tags.length, 16 * 2 ** power, power, tags.length * 16 - 16 * 2 ** power), ...directory, ...body.flat()]);
const head = 12 + tags.length * 16 + tags.slice(0, tags.indexOf('head')).reduce((n, tag) => n + Math.ceil(tables[tag].length / 4) * 4, 0);
file.set(u32((0xB1B0AFBA - sum([...file])) >>> 0), head + 8);
const folder = new URL('../assets/schrift/', import.meta.url);
mkdirSync(folder, { recursive: true });
writeFileSync(new URL('paula.ttf', folder), file);
console.log(`${all.length} Zeichen, ${file.length} Bytes`);
