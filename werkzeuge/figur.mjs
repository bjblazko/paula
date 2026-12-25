// Baut die Bausteine einer Figur aus ihren gemalten Vorlagen in quellen/figuren/<figur>/. Aufrufe:
//   node werkzeuge/figur.mjs paula kopf                            Kopf und Gesichter aus figurenbogen, gesichter-klein, gesichter-gross
//   node werkzeuge/figur.mjs paula outfit <kennung> <bogen> "Name" ein Outfit aus einem Figurenbogen
//   node werkzeuge/figur.mjs paula schichten                       Brille und Helm (gezeichnet, ohne Vorlage)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { EMOTIONS, HEAD, VIEW } from '../src/figur/ansichten.js';
import { readSheet } from './bogen.mjs';
import { addTeeth, FACE_AREA, FACES, withFace } from './gesichter.mjs';
import { blank, cutOut, dropNeighbours, mirrorImage, paste, readImage, sample, writePng } from './raster.mjs';
import { layerViews } from './schichten.mjs';
import { CUTS } from '../src/figur/schnitt.js';

const [figure, command, ...args] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(figure ?? '')) throw new Error('Zuerst die Kennung der Figur angeben, zum Beispiel paula.');
const OUT = new URL(`../assets/figuren/${figure}/`, import.meta.url).pathname, SOURCE = new URL(`../quellen/figuren/${figure}/`, import.meta.url).pathname, INDEX = `${OUT}index.json`;
mkdirSync(OUT, { recursive: true });
const index = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, 'utf8')) : { outfits: [], schichten: [] };

function row(images) {
  const out = blank(images[0].w * images.length, images[0].h);
  images.forEach((image, i) => paste(out, image, i * image.w, 0));
  return out;
}

const PAPER_POCKET = { view: 1, x: [49, 55], y: [63, 75] }; // Papierrest zwischen Haarsträhne und Hals

// Kopf samt Kinnlinie und Hals. Unterhalb des Schnitts kommt nur der Hals mit, nicht der Kragen.
function headOf(figure, view) {
  const out = blank(HEAD.w, HEAD.h);
  for (let y = 0; y < HEAD.cut; y++) out.data.set(figure.data.subarray(y * VIEW.w * 4, (y + 1) * VIEW.w * 4), (y - HEAD.top) * HEAD.w * 4);
  const [from, to] = CUTS[view].neck.x;
  for (let y = HEAD.cut; y < HEAD.h + HEAD.top; y++) for (let x = from; x <= to; x++) {
    const i = (y * VIEW.w + x) * 4, [r, g, b, a] = figure.data.subarray(i, i + 4), skin = r > 150 && r - g > 25 && b > 70;
    if (a && (skin || y < HEAD.cut + 3)) out.data.set([r, g, b, 255], ((y - HEAD.top) * HEAD.w + x) * 4);
  }
  if (view === PAPER_POCKET.view) for (let y = PAPER_POCKET.y[0]; y < PAPER_POCKET.y[1]; y++) for (let x = PAPER_POCKET.x[0]; x < PAPER_POCKET.x[1]; x++) {
    const i = ((y - HEAD.top) * HEAD.w + x) * 4;
    if (out.data[i + 2] > 165 && out.data[i] - out.data[i + 2] < 60) out.data.fill(0, i, i + 4);
  }
  return out;
}

// Helle Papierreste, etwa in den Schlaufen der Schleife. Die zwei Nieten der Schürze (Zeilen 174 bis 186) bleiben.
function dropPaper({ data, w, h }, id) {
  const paper = (i) => data[i + 3] && data[i] > 195 && data[i + 1] > 185 && data[i + 2] > 150 && data[i] - data[i + 2] > 12 && data[i] - data[i + 2] < 40;
  for (let y = HEAD.cut; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if ((y > 173 && y < 187) || y < 126 || !paper(i)) continue;
    console.log(`${id}: Papierrest bei ${x},${y} (${data.subarray(i, i + 3).join(' ')})`);
    data.fill(0, i, i + 4);
  }
}

function faceOn(figure, view, emotion, sheets) {
  const area = FACE_AREA[view];
  if (emotion === 'neutral' || !area) return figure;
  if (emotion === 'angestrengt' && view === 6) return mirrorImage(faceOn(mirrorImage(figure), 2, emotion, sheets));
  const [source, line] = FACES[emotion], flip = !(view in source.x), column = flip ? 8 - view : view, sheet = sheets[source.file];
  const guess = { x: source.x[column], y: source.y(line) + source.head * .08, cell: source.cell };
  const base = flip ? mirrorImage(figure) : figure, own = flip ? { ...area, poly: area.poly.map(([x, y]) => [VIEW.w - x, y]) } : area;
  const { head, fit } = withFace(base, sheet, own, guess, emotion === 'gruebeln' && view ? { keepAbove: view === 1 || view === 7 ? 67 : 64 } : {});
  if (emotion === 'angestrengt' && view === 2) addTeeth(head, 82, 60);
  console.log(emotion.padEnd(13), 'Ansicht', view, 'Abweichung', fit.cost.toFixed(1), 'Maßstab', (fit.cell / source.cell).toFixed(2), 'Versatz', fit.x - guess.x, (fit.y - guess.y).toFixed(0));
  return flip ? mirrorImage(head) : head;
}

const commands = {
  kopf() {
    const views = readSheet(`${SOURCE}figurenbogen.jpeg`), sheets = { neu: readImage(`${SOURCE}gesichter-klein.jpeg`), gross: readImage(`${SOURCE}gesichter-gross.jpeg`) };
    const out = blank(HEAD.w * VIEW.count, HEAD.h * EMOTIONS.length);
    EMOTIONS.forEach((emotion, line) => views.forEach((figure, view) => paste(out, headOf(faceOn(figure, view, emotion, sheets), view), view * HEAD.w, line * HEAD.h)));
    writePng(`${OUT}kopf.png`, out);
    writePng(`${OUT}gluehbirne.png`, cutOut(sample(sheets.gross, 420, 634, 24, 28, 3.2)));
  },
  outfit([id, sheet, title]) {
    const views = readSheet(sheet);
    for (const view of views) { view.data.fill(0, 0, HEAD.cut * VIEW.w * 4); dropPaper(view, id); }
    writePng(`${OUT}outfits/${id}.png`, row(views));
    index.outfits = [...index.outfits.filter((o) => o.id !== id), { id, name: title ?? id }];
  },
  schichten() {
    index.schichten = [{ id: 'brille', name: 'Schweißerbrille' }, { id: 'helm', name: 'Schutzhelm' }];
    for (const { id } of index.schichten) writePng(`${OUT}schichten/${id}.png`, row(layerViews(id)));
  },
};

if (!commands[command]) throw new Error(`Unbekannt: ${command}. Möglich: ${Object.keys(commands).join(', ')}`);
commands[command](args);
writeFileSync(INDEX, `${JSON.stringify(index, null, 2)}\n`);
