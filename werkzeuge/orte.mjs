// Rechnet gemalte Vorlagen auf ihr Pixelraster zurück.
//   node werkzeuge/orte.mjs ort <kennung> <vorlage>    Kulisse, 480 x 270 Kunstpixel
//   node werkzeuge/orte.mjs symbol <figur>             App-Symbole aus dem Kopf der Figur
import { mkdirSync } from 'node:fs';
import { HEAD } from '../src/figur/ansichten.js';
import { blank, readImage, sample, writePng } from './raster.mjs';

const ROOT = new URL('../assets/', import.meta.url).pathname, SCENE = { w: 480, h: 270 }, BACK = [47, 91, 72, 255], ICON = 96;

function icon(head, size) {
  const out = blank(size, size), k = ICON / size, x0 = Math.round((HEAD.w - ICON) / 2), y0 = 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = ((Math.floor(y * k) + y0) * head.w + Math.floor(x * k) + x0) * 4, color = Math.floor(y * k) + y0 < HEAD.h && head.data[i + 3] > 127 ? head.data.subarray(i, i + 3) : BACK;
    out.data.set([...color.slice(0, 3), 255], (y * size + x) * 4);
  }
  return out;
}

const commands = {
  ort([id, file]) {
    const source = readImage(file);
    mkdirSync(`${ROOT}orte`, { recursive: true });
    writePng(`${ROOT}orte/${id}.png`, sample(source, 0, 0, SCENE.w, SCENE.h, source.w / SCENE.w));
  },
  symbol([figure]) {
    const head = readImage(`${ROOT}figuren/${figure}/kopf.png`, 'rgba');
    mkdirSync(`${ROOT}app`, { recursive: true });
    for (const size of [192, 512]) writePng(`${ROOT}app/symbol-${size}.png`, icon(head, size));
  },
};
const [command, ...args] = process.argv.slice(2);
if (!commands[command]) throw new Error(`Unbekannt: ${command}. Möglich: ${Object.keys(commands).join(', ')}`);
commands[command](args);
