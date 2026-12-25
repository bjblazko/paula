// Lädt Kopf, Outfits und Schichten und schneidet Outfits nach dem Schnittmuster in bewegliche Teile.
import { EMOTIONS, HEAD, VIEW, inside } from './ansichten.js';
import { crop, loadImage } from './bild.js';
import { loadJson } from '../technik/files.js';
import { CUTS, HEM_ROW, NECK_ROW, WAIST_ROW } from './schnitt.js';

const NECK_GAP = 5, ROOT = 'assets/figuren/', LIMBS = ['armR', 'handR', 'armL', 'handL', 'beinR', 'fussR', 'beinL', 'fussL'];
const at = (image, x, y) => (y * image.w + x) * 4;

// Behält nur die Pixel, für die keep gilt, und schneidet auf den belegten Bereich zu.
function select(image, keep) {
  let x0 = image.w, y0 = image.h, x1 = 0, y1 = 0;
  const out = { data: new Uint8ClampedArray(image.data.length), w: image.w, h: image.h };
  for (let y = 0; y < image.h; y++) for (let x = 0; x < image.w; x++) {
    const i = at(image, x, y);
    if (!image.data[i + 3] || !keep(x, y)) continue;
    out.data.set(image.data.subarray(i, i + 4), i);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
  }
  return x1 > x0 ? { image: crop(out, x0, y0, x1 - x0, y1 - y0), at: [x0, y0] } : { image: { data: new Uint8ClampedArray(4), w: 1, h: 1 }, at: [0, 0] };
}

function pullUp(image, row, to, x0, x1, force = false) {
  for (let y = to; y < row; y++) for (let x = x0; x <= x1; x++) {
    const i = at(image, x, y), from = at(image, x, row);
    if ((force || !image.data[i + 3]) && image.data[from + 3]) image.data.set(image.data.subarray(from, from + 4), i);
  }
}

// Entfernt lose Randpixel, die beim Ausschneiden der Arme stehen blieben: einzelne Punkte und dünne Fäden.
function tidyEdges(image) {
  for (let pass = 0; pass < 3; pass++) {
    const loose = [];
    for (let y = 95; y < 190; y++) for (let x = 1; x < image.w - 1; x++) {
      if (!image.data[at(image, x, y) + 3]) continue;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && image.data[at(image, x + dx, y + dy) + 3]) count++;
      if (count < 4) loose.push(at(image, x, y));
    }
    for (const i of loose) image.data[i + 3] = 0;
  }
}

// Entfernt Haut, die neben dem ausgeschnittenen Arm am Rumpf hängen blieb. Unterhalb des Ausschnitts zeigt der Rumpf keine Haut.
// Verglichen wird mit der hellsten Stelle am Hals: Leder ist deutlich dunkler, Gold deutlich gelber.
const NECKLINE = 104, SPECK = 12, SKIN_RANGE = 70, SKIN_BLUE = 115;
function removeSkin(torso, { row, x: [left, right] }) {
  let skin = [0, 0, 0];
  for (let x = left; x <= right; x++) { const i = at(torso, x, row); if (torso.data[i + 3] && torso.data[i + 2] > skin[2]) skin = [...torso.data.subarray(i, i + 3)]; }
  for (let i = NECKLINE * torso.w * 4; i < torso.data.length; i += 4) if (torso.data[i + 2] > SKIN_BLUE && Math.hypot(...skin.map((c, k) => c - torso.data[i + k])) < SKIN_RANGE) torso.data[i + 3] = 0;
}

// Entfernt lose Inseln aus wenigen Pixeln.
function removeSpecks(image) {
  const seen = new Uint8Array(image.w * image.h);
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || !image.data[start * 4 + 3]) continue;
    const island = [start];
    seen[start] = 1;
    for (const p of island) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = p % image.w + dx, y = Math.floor(p / image.w) + dy, q = y * image.w + x;
      if (x < 0 || y < 0 || x >= image.w || y >= image.h || seen[q] || !image.data[q * 4 + 3]) continue;
      seen[q] = 1;
      island.push(q);
    }
    if (island.length < SPECK) for (const p of island) image.data[p * 4 + 3] = 0;
  }
}

// Grundton des Rocks, eher aus den Schatten. Er kommt aus der Rückansicht, dort liegt der Rock ohne Schürze frei.
const BACK = 4, SKIRT = { rows: [172, 188], half: 28, shade: .35 };
function skirtTone(figure, axis) {
  const found = [];
  for (let y = SKIRT.rows[0]; y < SKIRT.rows[1]; y++) for (let x = axis - SKIRT.half; x < axis + SKIRT.half; x++) found.push([...figure.data.subarray(at(figure, x, y), at(figure, x, y) + 3)]);
  const light = ([r, g, b]) => r + g + b;
  return found.sort((a, b) => light(a) - light(b))[Math.floor(found.length * SKIRT.shade)];
}

// Malt den Rumpf dort weiter, wo im Bild ein Arm davor hing: mit der Farbe des nächsten Stoffs in der Zeile.
function fillBehindArms(torso, body, skirt) {
  const sources = new Map(), solid = new Uint8Array(torso.w * torso.h).map((_, p) => torso.data[p * 4 + 3] ? 1 : 0);
  const cloth = (x, y) => x >= 3 && x < torso.w - 3 && solid[y * torso.w + x] && solid[y * torso.w + x - 2] && solid[y * torso.w + x + 2];
  for (let y = 78; y < 190; y++) for (let x = 0; x < torso.w; x++) {
    const i = at(torso, x, y);
    if (solid[y * torso.w + x] || !inside(body, x + .5, y + .5)) continue;
    let from = -1;
    for (let d = 1; d < 60 && from < 0; d++) from = cloth(x - d, y) ? x - d : cloth(x + d, y) ? x + d : -1;
    if (from >= 0) sources.set(i / 4, at(torso, from, y));
  }
  // Oberteil, Gürtel und Rock bekommen je einen Grundton. Nur ähnliche Farben bleiben, das verhindert Flecken.
  const zoneOf = (p) => { const y = Math.floor(p / torso.w); return y < WAIST_ROW - 6 ? 0 : y < WAIST_ROW + 8 ? 1 : 2; };
  const light = (i) => torso.data[i] + torso.data[i + 1] + torso.data[i + 2], tones = [0, 1, 2].map((zone) => {
    if (zone === 2) return skirt; // sonst färben Tasche und Schürze den Rock braun
    const near = [...sources].filter(([p]) => zoneOf(p) === zone).map(([, i]) => i).sort((a, b) => light(a) - light(b));
    return near.length ? [...torso.data.subarray(near[near.length >> 1], near[near.length >> 1] + 3)] : [0, 0, 0];
  });
  const painted = [...sources].map(([p, source]) => {
    const x = p % torso.w, y = (p - x) / torso.w, edge = !inside(body, x - .9, y + .5) || !inside(body, x + 1.9, y + .5), tone = tones[zoneOf(p)];
    const gap = Math.hypot(...[0, 1, 2].map((c) => torso.data[source + c] - tone[c])), own = Math.max(0, 1 - gap / 45) * .5;
    return [p * 4, [0, 1, 2].map((c) => (tone[c] * (1 - own) + torso.data[source + c] * own) * (edge ? .6 : .94))];
  });
  for (const [i, color] of painted) torso.data.set([...color, 255], i);
}

// Rockstoff, der zwischen den Fingern hängen blieb, gehört nicht zur Hand.
function withoutSkirt(figure, poly, axis) {
  const tone = (i) => { const sum = figure.data[i] + figure.data[i + 1] + figure.data[i + 2] + 1; return [figure.data[i] / sum, figure.data[i + 1] / sum]; };
  const [red, green] = tone(at(figure, axis, 193)), skirt = (x, y) => { const [r, g] = tone(at(figure, x, y)); return Math.hypot(r - red, g - green) < .1; };
  let all = 0, hits = 0;
  for (let y = 140; y < 190; y++) for (let x = 0; x < figure.w; x++) if (figure.data[at(figure, x, y) + 3] && inside(poly, x + .5, y + .5)) { all++; hits += skirt(x, y); }
  return (x, y) => y < 140 || hits > all * .4 || !skirt(x, y);
}

function cutLimb(figure, name, cut, axis) {
  const layer = { ...figure, data: new Uint8ClampedArray(figure.data) };
  if (name.startsWith('bein')) {
    const top = Math.max(...cut.poly.map((p) => p[1])) - 18, xs = cut.poly.map((p) => p[0]);
    const picked = select(layer, (x, y) => inside(cut.poly, x + .5, y + .5)), row = Math.max(Math.min(...cut.poly.map((p) => p[1])) + 2, top);
    const full = { data: new Uint8ClampedArray(figure.data.length), w: figure.w, h: figure.h };
    for (let y = 0; y < picked.image.h; y++) for (let x = 0; x < picked.image.w; x++) {
      const i = at(picked.image, x, y);
      if (picked.image.data[i + 3]) full.data.set(picked.image.data.subarray(i, i + 4), at(full, x + picked.at[0], y + picked.at[1]));
    }
    pullUp(full, row, 177, Math.floor(Math.min(...xs)), Math.ceil(Math.max(...xs)));
    return { ...select(full, () => true), a: cut.a, b: cut.b };
  }
  if (name.startsWith('arm')) {
    const i = at(figure, Math.round(cut.a[0]), Math.round(cut.a[1]) + 6);
    return { ...select(layer, (x, y) => inside(cut.poly, x + .5, y + .5)), a: cut.a, b: cut.b, cloth: [...figure.data.subarray(i, i + 3)] };
  }
  const clean = name.startsWith('hand') ? withoutSkirt(figure, cut.poly, Math.round(axis)) : () => true;
  return { ...select(layer, (x, y) => inside(cut.poly, x + .5, y + .5) && clean(x, y)), a: cut.a, b: cut.b };
}

// Arm und Bein als ein durchgehendes Stück mit Gelenk in der Mitte, damit es sich biegen lässt.
const CHAINS = { armR: 'handR', armL: 'handL', beinR: 'fussR', beinL: 'fussL' };
function joinLimb(figure, upper, lower) {
  const whole = { data: new Uint8ClampedArray(figure.data.length), w: figure.w, h: figure.h };
  for (const { image, at: [ox, oy] } of [upper, lower]) for (let y = 0; y < image.h; y++) for (let x = 0; x < image.w; x++) {
    const i = at(image, x, y);
    if (image.data[i + 3]) whole.data.set(image.data.subarray(i, i + 4), at(whole, x + ox, y + oy));
  }
  removeSpecks(whole);
  return { ...select(whole, () => true), points: [upper.a, upper.b, lower.b], cloth: upper.cloth };
}

function cutView(figure, cut, skirt) {
  const parts = {}, other = cut.borrow;
  for (const name of LIMBS) {
    if (other && name.endsWith(other)) continue;
    parts[name] = cutLimb(figure, name, cut[name], cut.axis);
  }
  for (const [upper, lower] of Object.entries(CHAINS)) if (parts[upper]) parts[upper] = joinLimb(figure, parts[upper], parts[lower]);
  if (other) for (const name of LIMBS.filter((n) => n.endsWith(other))) parts[name] = { ...parts[name.replace(/.$/, other === 'L' ? 'R' : 'L')], far: true };

  const polys = LIMBS.map((name) => cut[name]?.poly).filter(Boolean);
  const { image, at: [ox, oy] } = select(figure, (x, y) => y < HEM_ROW + 3 && !polys.some((poly) => inside(poly, x + .5, y + .5)));
  const torso = { data: new Uint8ClampedArray(figure.data.length), w: figure.w, h: figure.h };
  for (let y = 0; y < image.h; y++) torso.data.set(image.data.subarray(y * image.w * 4, (y + 1) * image.w * 4), at(torso, ox, y + oy));
  removeSkin(torso, cut.neck);
  tidyEdges(torso);
  removeSpecks(torso);
  fillBehindArms(torso, cut.body, skirt);
  pullUp(torso, cut.neck.row, 66, ...cut.neck.x, true); // Hals ohne Kinnlinie; die bringt der Kopf mit
  // Neben dem Hals ist im Bild ein Spalt bis zum Kragen. Neigt sich der Kopf, darf man dort nicht durchsehen.
  const [left, right] = cut.neck.x, gaps = new Set();
  for (let y = cut.neck.row - 4; y < cut.neck.row + 2; y++) for (let x = left - NECK_GAP, slope = NECK_GAP * (cut.neck.row + 1 - y) / 6; x <= right + NECK_GAP; x++) {
    if (x < left - NECK_GAP + slope || x > right + NECK_GAP - slope) continue; // läuft schräg zur Schulter aus
    const i = at(torso, x, y), from = at(torso, Math.min(Math.max(x, left + 2), right - 2), cut.neck.row);
    if (torso.data[i + 3] || !torso.data[from + 3]) continue;
    torso.data.set([0, 1, 2].map((c) => torso.data[from + c] * .72).concat(255), i);
    gaps.add(y * torso.w + x);
  }
  // Der Halsstumpf ist ein eigenes Teil: Er liegt immer unter dem Kopf, auch wenn der Rumpf davor liegt.
  const stub = (x, y) => (y < cut.neck.row && x >= left && x <= right) || gaps.has(y * torso.w + x);
  parts.hals = { ...select(torso, stub), a: [cut.axis, WAIST_ROW], b: [cut.axis, NECK_ROW] };
  parts.rumpf = { ...select(torso, (x, y) => y < (cut.belt ?? WAIST_ROW + 8) && !stub(x, y)), a: [cut.axis, WAIST_ROW], b: [cut.axis, NECK_ROW] };
  // Vorn gehört der ganze Gürtel samt Schnalle zum Rumpf. Darunter läuft die Schürze weiter, sonst blitzen Schnallenreste hervor.
  if (cut.belt) for (let y = WAIST_ROW - 7; y < cut.belt; y++) for (let x = 0; x < torso.w; x++) {
    const i = at(torso, x, y), from = at(torso, x, cut.belt + 1);
    if (torso.data[i + 3] && torso.data[from + 3]) torso.data.set(torso.data.subarray(from, from + 4), i);
  }
  parts.rock = { ...select(torso, (x, y) => y >= WAIST_ROW - 7), a: [cut.axis, WAIST_ROW], b: [cut.axis, HEM_ROW] };
  return parts;
}

const viewsOf = (sheet, line = 0) => CUTS.map((cut, v) => ({
  image: crop(sheet, v * HEAD.w, line * HEAD.h, HEAD.w, HEAD.h), at: [0, HEAD.top], a: [cut.axis, HEAD.cut + 1], b: [cut.axis, HEAD.cut - 71],
}));

// Geschlossene Augen für jede Stimmung: die Augenzeilen aus dem Bild "Augen zu".
function withLids(open, closed) {
  return open.map((head, v) => {
    if (v > 2 && v < 6) return head;
    const data = new Uint8ClampedArray(head.image.data), from = (40 - HEAD.top) * HEAD.w * 4, to = (56 - HEAD.top) * HEAD.w * 4;
    data.set(closed[v].image.data.subarray(from, to), from);
    return { ...head, image: { ...head.image, data } };
  });
}

export async function loadHead(id) {
  const [sheet, bulb] = await Promise.all([loadImage(`${ROOT}${id}/kopf.png`), loadImage(`${ROOT}${id}/gluehbirne.png`)]);
  const open = Object.fromEntries(EMOTIONS.map((name, line) => [name, viewsOf(sheet, line)]));
  return { open, closed: Object.fromEntries(EMOTIONS.map((name) => [name, withLids(open[name], open.augenzu)])), bulb };
}
export const loadLayer = async (id, layer) => viewsOf(await loadImage(`${ROOT}${id}/schichten/${layer}.png`));
// Schräg gesehen verdeckt der Körper den hinteren Arm zur Hälfte. Greift er nach vorn, fehlte diese Hälfte.
// Darum kommt er vollständig aus der Vorder- oder Rückansicht: [Ansicht, Arm, Ansicht mit ganzem Arm].
const HALF_HIDDEN = [[1, 'L', 0], [7, 'R', 0], [3, 'L', 4], [5, 'R', 4]];
export async function loadOutfit(id, outfit) {
  const sheet = await loadImage(`${ROOT}${id}/outfits/${outfit}.png`);
  const views = CUTS.map((_, v) => crop(sheet, v * VIEW.w, 0, VIEW.w, VIEW.h)), skirt = skirtTone(views[BACK], CUTS[BACK].axis);
  const parts = CUTS.map((cut, v) => cutView(views[v], cut, skirt));
  for (const [view, arm, whole] of HALF_HIDDEN) for (const name of [`arm${arm}`, `hand${arm}`]) parts[view][name] = parts[whole][name];
  return parts;
}
export const loadFigures = () => loadJson(`${ROOT}index.json`);
export const loadIndex = (id) => loadJson(`${ROOT}${id}/index.json`);
