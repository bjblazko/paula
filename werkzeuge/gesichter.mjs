// Überträgt gemalte Gesichter auf Paulas Köpfe. Nur das Gesicht wandert, Frisur und Umriss bleiben gleich.
import { inside } from '../src/figur/ansichten.js';
import { sample, cutOut } from './raster.mjs';

const mirrored = (poly, sum) => poly.map(([x, y]) => [sum - x, y]);
const quarter = [[52, 41], [60, 39], [92, 39], [92, 59], [86, 69], [77, 74], [66, 72], [54, 62]];
const profile = [[65, 40], [99, 40], [99, 74.5], [66, 74.5]];
// Gesichtsfläche je Ansicht im 130x270-Feld; beim Profil gehört der Umriss dazu, weil der Mund aufgeht.
export const FACE_AREA = {
  0: { poly: [[47, 40], [83, 40], [84, 58], [76, 68], [65, 73], [54, 68], [46, 58]] },
  1: { poly: quarter },
  2: { poly: profile, outline: true },
  6: { poly: mirrored(profile, 128), outline: true },
  7: { poly: mirrored(quarter, 125) },
};

// Zwei Bögen: der große ist schärfer, der neue hat mehr Stimmungen. cell = Vorlagenpixel je Kunstpixel.
const LARGE = { file: 'gross', cell: 3.2, head: 230, x: { 0: 330, 1: 870, 2: 1932 }, y: (row) => 180 + row * 290.5 };
const SMALL = { file: 'neu', cell: 1.87, head: 130, x: { 0: 618, 1: 1035, 2: 1465, 6: 2208, 7: 1825 }, y: (row) => 194 + row * 153.3 };
export const FACES = {
  froehlich: [LARGE, 0], konzentriert: [LARGE, 1], idee: [LARGE, 2], ueberrascht: [LARGE, 3], gruebeln: [LARGE, 4],
  stolz: [SMALL, 2], angestrengt: [SMALL, 5], lachanfall: [SMALL, 7], augenzu: [SMALL, 8],
};

function points(poly) {
  const out = [];
  for (let y = 0; y < 90; y++) for (let x = 0; x < 130; x++) if (inside(poly, x + .5, y + .5)) out.push([x, y]);
  return out;
}

// Sucht Lage und Größe, bei der das fremde Gesicht am besten auf den Kopf passt.
function align(head, image, area, guess) {
  const cloud = points(area.poly).filter((_, i) => i % 3 === 0), [ax, ay] = centre(area.poly);
  const cost = (sx, sy, cell) => {
    let sum = 0;
    for (const [x, y] of cloud) {
      const px = Math.round(sx + (x + .5 - ax) * cell), py = Math.round(sy + (y + .5 - ay) * cell);
      const i = (py * image.w + px) * 3, k = (y * head.w + x) * 4;
      let d = 0;
      for (let c = 0; c < 3; c++) d += Math.abs(image.data[i + c] - (head.data[k + 3] ? head.data[k + c] : [247, 240, 222][c]));
      sum += Math.min(d, 160);
    }
    return sum / cloud.length;
  };
  let best = { cost: Infinity };
  const scan = (from, range, step, cells) => {
    for (const cell of cells) for (let dy = -range; dy <= range; dy += step) for (let dx = -range; dx <= range; dx += step) {
      const c = cost(from.x + dx, from.y + dy, cell);
      if (c < best.cost) best = { cost: c, x: from.x + dx, y: from.y + dy, cell };
    }
  };
  const cells = [.95, .98, 1.01].map((f) => guess.cell * f);
  scan(guess, 40, 4, cells);
  scan({ ...best }, 4, 1, [.99, 1, 1.01].map((f) => best.cell * f));
  return best;
}

function centre(poly) {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}

// Abstand zum Rand der Fläche: Dort blendet das neue Gesicht in das alte über.
const SEAM = 2.5;
function toEdge(poly, x, y) {
  return Math.min(...poly.map(([ax, ay], i) => {
    const [bx, by] = poly[(i + 1) % poly.length], dx = bx - ax, dy = by - ay, t = Math.min(Math.max(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0), 1);
    return Math.hypot(x - ax - dx * t, y - ay - dy * t);
  }));
}

// Setzt das Gesicht auf eine Kopie des Kopfs. Beim Grübeln endet es über dem gemalten Handschuh.
export function withFace(head, image, area, guess, { keepAbove = Infinity } = {}) {
  const fit = align(head, image, area, guess), [ax, ay] = centre(area.poly);
  const patch = cutOut(sample(image, fit.x - ax * fit.cell, fit.y - ay * fit.cell, 130, 92, fit.cell), { fringe: Boolean(area.outline) });
  const out = { ...head, data: new Uint8ClampedArray(head.data) };
  for (const [x, y] of points(area.poly)) {
    const from = (y * 130 + x) * 4, to = (y * head.w + x) * 4;
    if (y >= keepAbove) continue;
    const k = area.outline || !head.data[to + 3] ? 1 : Math.min(toEdge(area.poly, x + .5, y + .5) / SEAM, 1);
    if (patch.data[from + 3]) for (let c = 0; c < 4; c++) out.data[to + c] = head.data[to + c] * (1 - k) + patch.data[from + c] * k;
    else if (area.outline) out.data.fill(0, to, to + 4);
  }
  return { head: out, fit };
}

// Im Profil fehlen dem Bogen die zusammengebissenen Zähne; hier sind sie von Hand gesetzt.
const TEETH = ['..ddddd', '.dwwgww', '.dwwgww', '..ddddd'], INK = { d: [92, 40, 28], w: [250, 246, 236], g: [214, 200, 190] };
export function addTeeth({ data, w }, x0, y0) {
  TEETH.forEach((line, dy) => [...line].forEach((key, dx) => INK[key] && data.set([...INK[key], 255], ((y0 + dy) * w + x0 + dx) * 4)));
}
