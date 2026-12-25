import { fileUrl } from '../technik/files.js';
import { normalsOf } from './licht.js';

// Pixelfläche mit den Zeichenschritten, die Figur und Requisiten brauchen.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16);
export const threshold = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

export async function loadImage(path) {
  const image = new Image();
  image.src = fileUrl(path);
  await image.decode();
  const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, image.width, image.height);
  return { data, w: image.width, h: image.height };
}

export function crop({ data, w }, x0, y0, cw, ch) {
  const out = new Uint8ClampedArray(cw * ch * 4);
  for (let y = 0; y < ch; y++) out.set(data.subarray(((y0 + y) * w + x0) * 4, ((y0 + y) * w + x0 + cw) * 4), y * cw * 4);
  return { data: out, w: cw, h: ch };
}

const sampled = new Float32Array(4); // Farbe und Deckung der letzten Abtastung

function sampleNearest({ data, w, h }, u, v) {
  const x = Math.floor(u), y = Math.floor(v), i = (y * w + x) * 4;
  sampled[3] = x < 0 || y < 0 || x >= w || y >= h || !data[i + 3] ? 0 : 1;
  if (sampled[3]) { sampled[0] = data[i]; sampled[1] = data[i + 1]; sampled[2] = data[i + 2]; }
}

// Mischt die vier nächsten Pixel. Das glättet Kanten und verhindert Flimmern bei kleinen Bewegungen.
function sampleSmooth({ data, w, h }, u, v) {
  const x0 = Math.floor(u - .5), y0 = Math.floor(v - .5), fx = u - .5 - x0, fy = v - .5 - y0;
  let r = 0, g = 0, b = 0, sum = 0;
  for (let k = 0; k < 4; k++) {
    const x = x0 + (k & 1), y = y0 + (k >> 1), i = (y * w + x) * 4;
    if (x < 0 || y < 0 || x >= w || y >= h || !data[i + 3]) continue;
    const weight = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy);
    r += data[i] * weight; g += data[i + 1] * weight; b += data[i + 2] * weight; sum += weight;
  }
  sampled[3] = sum < .02 ? 0 : Math.min(Math.max((sum - .5) * 1.5 + .5, 0), 1);
  if (sum) { sampled[0] = r / sum; sampled[1] = g / sum; sampled[2] = b / sum; }
}

// Zeichnet ein Teil so, dass seine gemalte Strecke a-b auf der Bildstrecke pa-pb liegt.
// bend(u, v) verschiebt die Abtaststelle (leichte Drehung), cover ist die Deckkraft beim Überblenden,
// wet(anteil, y) sagt, ob ein Pixel unter Wasser liegt, lamp beleuchtet, depths nennt die Tiefe beider Enden.
export function stampLimb(frame, part, pa, pb, { minStretch = .35, maxStretch = 1.15, width = 1, bend, fade, cover = 1, shade = 1, wet, smooth = false, lamp, depths = [0, 0] } = {}) {
  const { image, a, b } = part, [ox, oy] = part.at, normals = lamp && normalsOf(image), sample = smooth ? sampleSmooth : sampleNearest;
  const lx = b[0] - a[0], ly = b[1] - a[1], length = Math.hypot(lx, ly), dx = pb[0] - pa[0], dy = pb[1] - pa[1], now = Math.hypot(dx, dy);
  const stretch = Math.min(Math.max(now / length, minStretch), maxStretch), ex = now > .5 ? dx / now : 0, ey = now > .5 ? dy / now : 1;
  const ix = lx / length, iy = ly / length;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [cx, cy] of [[ox, oy], [ox + image.w, oy], [ox, oy + image.h], [ox + image.w, oy + image.h]]) {
    const along = ((cx - a[0]) * ix + (cy - a[1]) * iy) * stretch, across = ((cx - a[0]) * -iy + (cy - a[1]) * ix) * width;
    const x = pa[0] + along * ex - across * ey, y = pa[1] + along * ey + across * ex;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  x0 = Math.max(0, Math.floor(x0) - 2); y0 = Math.max(0, Math.floor(y0) - 2); x1 = Math.min(frame.w, Math.ceil(x1) + 2); y1 = Math.min(frame.h, Math.ceil(y1) + 2);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const qx = x + .5 - pa[0], qy = y + .5 - pa[1], along = (qx * ex + qy * ey) / stretch, across = (qy * ex - qx * ey) / width;
    let u = a[0] + along * ix - across * iy - ox, v = a[1] + along * iy + across * ix - oy;
    if (u < -20 || v < -20 || u > image.w + 20 || v > image.h + 20) continue;
    if (bend) u -= bend(u + ox, v + oy);
    sample(image, u, v);
    const alpha = sampled[3] * cover * (fade ? fade(v + oy) : 1);
    if (alpha < .01) continue;
    let r = sampled[0] * shade, g = sampled[1] * shade, b2 = sampled[2] * shade;
    if (lamp) {
      const n = (Math.min(Math.max(Math.floor(v), 0), image.h - 1) * image.w + Math.min(Math.max(Math.floor(u), 0), image.w - 1)) * 2;
      const na = normals[n] * ix + normals[n + 1] * iy, nc = normals[n + 1] * ix - normals[n] * iy, t = Math.min(Math.max(along / length, 0), 1);
      const light = lamp.onSurface(x, y, depths[0] + (depths[1] - depths[0]) * t + 8, na * ex - nc * ey, na * ey + nc * ex);
      r *= lamp.ambient[0] + lamp.color[0] * light; g *= lamp.ambient[1] + lamp.color[1] * light; b2 *= lamp.ambient[2] + lamp.color[2] * light;
    }
    if (wet?.(along / length, y)) { r = r * .5 + 12; g = g * .5 + 52; b2 = b2 * .5 + 74; }
    const to = (y * frame.w + x) * 4;
    frame.data[to] += (r - frame.data[to]) * alpha;
    frame.data[to + 1] += (g - frame.data[to + 1]) * alpha;
    frame.data[to + 2] += (b2 - frame.data[to + 2]) * alpha;
    frame.data[to + 3] += (255 - frame.data[to + 3]) * alpha;
  }
}

// Ein Glied mit Gelenk als Kurve: gerade, um das Gelenk gerundet, gerade. t läuft von 0 (Ansatz) über 1 (Gelenk) bis 2 (Ende).
const HAND_SCALE = .8, ROUND = .42, OVER = .45, ARC = 8;
const KNOTS = [-OVER, 1 - ROUND, ...Array.from({ length: ARC - 1 }, (_, i) => 1 - ROUND + 2 * ROUND * (i + 1) / ARC), 1 + ROUND, 2 + OVER];
function pointOn([a, b, c], t) {
  const line = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  if (t <= 1 - ROUND) return line(a, b, t);
  if (t >= 1 + ROUND) return line(b, c, t - 1);
  const w = (t - 1 + ROUND) / (2 * ROUND);
  return line(line(line(a, b, 1 - ROUND), b, w), line(b, line(b, c, ROUND), w), w);
}
const ramp = (from, to, v) => { const k = Math.min(Math.max((v - from) / (to - from), 0), 1); return k * k * (3 - 2 * k); };

// Biegt ein gemaltes Glied wie Gummi über das Gelenk. half 'oben' zeichnet die Hälfte am Körper, 'unten' die
// äußere; beide laufen am Gelenk ineinander aus, auch wenn sie verschiedene Ansichten zeigen.
export function stampChain(frame, part, target, half, { cover = 1, shade = 1, wet, smooth = false, lamp, depths, reach = 26 } = {}) {
  const { image, at: [ox, oy], points } = part, normals = lamp && normalsOf(image), sample = smooth ? sampleSmooth : sampleNearest, upper = half === 'oben';
  // Zeigt das äußere Stück auf uns zu, behalten Hand oder Stiefel ihre Größe; nur das Stück davor verschwindet dahinter.
  const far = (p) => Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]), keep = upper ? 1 : Math.min(far(target) / far(points) / HAND_SCALE, 1);
  const goal = KNOTS.map((t) => pointOn(target, t)), source = KNOTS.map((t) => pointOn(points, 2 - (2 - t) * keep)), first = upper ? 0 : 1, last = upper ? KNOTS.length - 1 : KNOTS.length;
  const legs = [];
  for (let k = 1; k < KNOTS.length; k++) {
    const [ax, ay] = goal[k - 1], dx = goal[k][0] - ax, dy = goal[k][1] - ay, l = Math.hypot(dx, dy) || 1e-3, sx = source[k][0] - source[k - 1][0], sy = source[k][1] - source[k - 1][1], sl = Math.hypot(sx, sy);
    legs.push({ ax, ay, ex: dx / l, ey: dy / l, l, sx, sy, ix: sx / sl, iy: sy / sl });
  }
  // Richtung der Vorlage an jedem Stützpunkt, damit sich das Bild in der Rundung nicht knickt.
  const tangents = KNOTS.map((_, k) => { const p = legs[Math.max(k - 1, 0)], q = legs[Math.min(k, legs.length - 1)], x = p.ix + q.ix, y = p.iy + q.iy, l = Math.hypot(x, y); return [x / l, y / l]; });
  const used = goal.slice(first, last + 1), xs = used.map((p) => p[0]), ys = used.map((p) => p[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs) - reach)), x1 = Math.min(frame.w, Math.ceil(Math.max(...xs) + reach)), y0 = Math.max(0, Math.floor(Math.min(...ys) - reach)), y1 = Math.min(frame.h, Math.ceil(Math.max(...ys) + reach));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    let best = reach * reach, at = -1, share = 0, side = 1;
    for (let k = 0; k < legs.length; k++) {
      const g = legs[k], qx = x + .5 - g.ax, qy = y + .5 - g.ay, along = Math.min(Math.max(qx * g.ex + qy * g.ey, 0), g.l), px = qx - along * g.ex, py = qy - along * g.ey, d = px * px + py * py;
      if (d < best) { best = d; at = k; share = along / g.l; side = qy * g.ex - qx * g.ey < 0 ? -1 : 1; }
    }
    if (at < 0) continue;
    const g = legs[at], t = KNOTS[at] + (KNOTS[at + 1] - KNOTS[at]) * share, ending = upper ? 1 - ramp(.89, .93, t) : ramp(.83, .89, t);
    if (ending < .01) continue;
    const off = Math.sqrt(best) * side, [tx, ty] = tangents[at], [ux, uy] = tangents[at + 1], nx = tx + (ux - tx) * share, ny = ty + (uy - ty) * share;
    const u = source[at][0] + g.sx * share - off * ny - ox, v = source[at][1] + g.sy * share + off * nx - oy;
    if (u < -1 || v < -1 || u > image.w + 1 || v > image.h + 1) continue;
    sample(image, u, v);
    const alpha = sampled[3] * cover * ending;
    if (alpha < .01) continue;
    let r = sampled[0] * shade, gr = sampled[1] * shade, b = sampled[2] * shade;
    if (lamp) {
      const n = (Math.min(Math.max(Math.floor(v), 0), image.h - 1) * image.w + Math.min(Math.max(Math.floor(u), 0), image.w - 1)) * 2;
      const na = normals[n] * nx + normals[n + 1] * ny, nc = normals[n + 1] * nx - normals[n] * ny, i = Math.min(Math.floor(Math.max(t, 0)), 1), k = Math.min(Math.max(t - i, 0), 1);
      const light = lamp.onSurface(x, y, depths[i] + (depths[i + 1] - depths[i]) * k + 8, na * g.ex - nc * g.ey, na * g.ey + nc * g.ex);
      r *= lamp.ambient[0] + lamp.color[0] * light; gr *= lamp.ambient[1] + lamp.color[1] * light; b *= lamp.ambient[2] + lamp.color[2] * light;
    }
    if (wet?.(t, y)) { r = r * .5 + 12; gr = gr * .5 + 52; b = b * .5 + 74; }
    const to = (y * frame.w + x) * 4;
    frame.data[to] += (r - frame.data[to]) * alpha;
    frame.data[to + 1] += (gr - frame.data[to + 1]) * alpha;
    frame.data[to + 2] += (b - frame.data[to + 2]) * alpha;
    frame.data[to + 3] += (255 - frame.data[to + 3]) * alpha;
  }
}

export function fillQuad(frame, points, [r, g, b], outline, smooth) {
  const area = points.reduce((sum, [x, y], i) => { const [nx, ny] = points[(i + 1) % points.length]; return sum + x * ny - nx * y; }, 0) > 0 ? 1 : -1;
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(frame.w, Math.ceil(Math.max(...xs))), y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(frame.h, Math.ceil(Math.max(...ys)));
  const edges = points.map(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length], l = Math.hypot(bx - ax, by - ay) || 1;
    return [ax, ay, area * (bx - ax) / l, area * (by - ay) / l];
  });
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    let inner = Infinity;
    for (const [ax, ay, ex, ey] of edges) inner = Math.min(inner, ex * (y + .5 - ay) - ey * (x + .5 - ax));
    const alpha = smooth ? Math.min(Math.max(inner + .5, 0), 1) : inner >= 0 ? 1 : 0;
    if (!alpha) continue;
    const i = (y * frame.w + x) * 4, k = outline && inner < 1.2 ? .4 : 1;
    frame.data[i] += (r * k - frame.data[i]) * alpha;
    frame.data[i + 1] += (g * k - frame.data[i + 1]) * alpha;
    frame.data[i + 2] += (b * k - frame.data[i + 2]) * alpha;
    frame.data[i + 3] += (255 - frame.data[i + 3]) * alpha;
  }
}
