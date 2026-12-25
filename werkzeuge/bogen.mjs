// Liest einen Figurenbogen mit acht Ansichten im Aufbau von paula3 und richtet jede Figur an der Schablone aus.
import { VIEW, SHEET_ORDER, inside } from '../src/figur/ansichten.js';
import { FACE_AREA } from './gesichter.mjs';
import { readImage, sample, cutOut, components, dropNeighbours } from './raster.mjs';

const CELL = 3.2; // Vorlagenpixel je Kunstpixel in paula3
// Schablone aus paula3: Mitte der Füße und tiefster Punkt je Figur im 130x270-Feld, dazu die Höhe der ersten Figur.
const TEMPLATE = { feet: [64.4, 67.5, 66.3, 63.8, 64.7, 64.7, 61.3, 56.9], bottom: [262.2, 265.9, 263.4, 263.4, 260.9, 263.4, 263.4, 265.9], height: 258.8 };

function findFigures(source) {
  const step = 4, small = cutOut(sample(source, 0, 0, Math.floor(source.w / step), Math.floor(source.h / step), step), { shadowFromY: 0 });
  const figures = components(small).filter((p) => p.y1 - p.y0 > small.h * .25).slice(0, VIEW.count).sort((a, b) => a.x0 - b.x0);
  if (figures.length !== VIEW.count) throw new Error(`Acht einzelne Figuren erwartet, gefunden: ${figures.length}`);
  return figures.map((part) => {
    const limit = part.y1 - (part.y1 - part.y0) * .12, xs = part.pixels.filter((p) => p / small.w > limit).map((p) => p % small.w);
    return { feet: (Math.min(...xs) + Math.max(...xs) + 1) / 2 * step, bottom: part.y1 * step, height: (part.y1 - part.y0) * step };
  });
}

// Augenweiß sieht aus wie Papier, darum bleibt das Gesicht beim Freistellen außen vor.
const outsideFace = (view) => (x, y) => y > 57 || !FACE_AREA[view] || !inside(FACE_AREA[view].poly, x + .5, y + .5);

export function readSheet(path) {
  const source = readImage(path), figures = findFigures(source), cell = CELL * figures[0].height / (TEMPLATE.height * CELL);
  return SHEET_ORDER.map((slot, view) => {
    const f = figures[slot], x0 = f.feet - TEMPLATE.feet[slot] * cell, y0 = f.bottom - TEMPLATE.bottom[slot] * cell;
    return dropNeighbours(cutOut(sample(source, x0, y0, VIEW.w, VIEW.h, cell), { pocket: outsideFace(view), shadowFromY: 225 }));
  });
}
