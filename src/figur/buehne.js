// Die Bühne: schwarzer Raum, Lichtkegel von oben, Dielenboden oder Wasser, Schatten unter der Figur.
import { threshold } from './bild.js';
import { headingMatrix } from './skelett.js';

const { sin, cos, max, min, floor, abs, hypot, sqrt } = Math;
const TILE = 512, POOL = 165, SHADE = { size: 200, scale: 3 };
const hash = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };

// Dielen mit Maserung, Fugen und Nägeln, nahtlos kachelbar. x quer, y längs zur Diele.
function planks() {
  const out = new Uint8ClampedArray(TILE * TILE * 3), width = 32, length = 256;
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const row = floor(x / width), shift = floor(hash(row, 3) * 8) * 32, along = (y + shift) % TILE, board = floor(along / length), u = x % width, v = along % length;
    const tone = .82 + .3 * hash(row, board + 7), knot = hypot((u - 8 - 16 * hash(row, board)) * 2.2, v - 40 - 170 * hash(board, row + 5));
    const wave = u + 2.4 * sin(v * .035 + row * 2) + (knot < 26 ? (26 - knot) * .35 : 0), grain = .9 + .16 * hash(floor(wave), row * 9 + board) - (hash(floor(wave * .7), floor(v / 23) + row * 5) > .86 ? .14 : 0);
    const seam = u === 0 || v < 1 ? .32 : u === 1 || v < 2 ? .7 : u === 2 ? 1.12 : 1, nail = (v === 7 || v === length - 7) && (u === 8 || u === 24) ? .4 : 1;
    const k = tone * grain * seam * nail * (knot < 4 ? .55 : 1), i = (y * TILE + x) * 3;
    out[i] = 150 * k; out[i + 1] = 98 * k; out[i + 2] = 60 * k;
  }
  return out;
}

export function createStage() {
  const wood = planks(), shade = new Float32Array(SHADE.size ** 2);
  let water = 0;

  // Wirft den Schatten jedes Körperteils auf den Boden, von oben oder von der Lampe aus.
  function castShadow(s, lamp) {
    shade.fill(0);
    const drop = (p, radius) => {
      let [px, , pz] = p, grow = 1;
      if (lamp) {
        const [lx, ly, lz] = lamp.world, k = ly / (ly - p[1]);
        if (ly <= p[1] + 4 || k > 6) return;
        px = lx + (p[0] - lx) * k; pz = lz + (p[2] - lz) * k; grow = k;
      }
      const r = (radius * grow + p[1] * (lamp ? .03 : .1)) / SHADE.scale, x = px / SHADE.scale + SHADE.size / 2, z = pz / SHADE.scale + SHADE.size / 2;
      const dark = lamp ? .85 : .62 / (1 + max(p[1], 0) / 170);
      for (let j = max(0, floor(z - r)); j <= min(SHADE.size - 1, z + r); j++) for (let i = max(0, floor(x - r)); i <= min(SHADE.size - 1, x + r); i++) {
        const d = hypot(i - x, j - z) / r;
        if (d < 1) shade[j * SHADE.size + i] = max(shade[j * SHADE.size + i], dark * min(1, (1 - d) * 2.2));
      }
    };
    const line = (a, b, r) => { for (let t = 0; t <= 1; t += .125) drop(a.map((v, k) => v + (b[k] - v) * t), r); };
    line(s.hip, s.neck, 24); drop(s.skull, 32);
    for (const l of [s.armR, s.armL]) { line(l.root, l.elbow, 8); line(l.elbow, l.end, 8); }
    for (const l of [s.beinR, s.beinL]) { line(l.root, l.elbow, 11); line(l.elbow, l.end, 12); }
  }

  function shadowAt(x, z, soft) {
    const u = x / SHADE.scale + SHADE.size / 2 - .5, v = z / SHADE.scale + SHADE.size / 2 - .5, i = floor(u), j = floor(v);
    if (i < 0 || j < 0 || i >= SHADE.size - 1 || j >= SHADE.size - 1) return 0;
    const p = j * SHADE.size + i;
    if (!soft) return shade[p];
    const a = u - i, b = v - j;
    return (shade[p] * (1 - a) + shade[p + 1] * a) * (1 - b) + (shade[p + SHADE.size] * (1 - a) + shade[p + SHADE.size + 1] * a) * b;
  }

  return {
    get water() { return water; },
    // smooth mittelt den Boden über die Fläche eines Bildpixels, dots rastert Verläufe zu Punkten.
    draw(frame, [ox, oy], cam, heading, travel, clock, dt, kind, { smooth, dots, lamp }) {
      water += ((kind === 'wasser' ? 1 : 0) - water) * (1 - Math.exp(-dt * 7));
      if (water < .01) water = 0;
      const { data, w, h } = frame, H = headingMatrix(heading), top = -330, edge = lamp ? 2 : 1.35, taps = smooth ? [-.375, -.125, .125, .375] : [0], tone = [0, 0, 0];
      const step = (value, count, t) => dots ? floor(value * count + t) / count : value;
      new Uint32Array(data.buffer).fill(0xff000000);
      const x0 = max(0, floor(ox - POOL * edge)), x1 = min(w, ox + POOL * edge), y0 = max(0, floor(oy + (lamp ? -POOL * edge * cam.s : top))), y1 = min(h, oy + POOL * edge * cam.s);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const sx = x + .5 - ox, sy = y + .5 - oy, z = sy / cam.s, i = (y * w + x) * 4, t = threshold(x, y), d = hypot(sx, z) / POOL;
        let r = 0, g = 0, b = 0;
        if (d < edge) {
          floorTone(sx, sy);
          const dark = step(shadowAt(sx, z, smooth) * (water > .5 ? .35 : 1), 8, t);
          if (lamp) {
            const light = step(lamp.onFloor(sx, z), 14, t) * (1 - dark), rim = max(0, 1 - (d / edge) ** 4), around = lamp.ambient[0] * max(0, 1 - d / edge);
            r = tone[0] * (around + lamp.color[0] * light) * rim; g = tone[1] * (around + lamp.color[1] * light) * rim; b = tone[2] * (around + lamp.color[2] * light) * rim;
          } else {
            const k = step(d < .82 ? 1.12 - d * .3 : max(0, 1 - (d - .82) / .5) ** 1.8 * .87, 14, t) * (1 - dark);
            r = tone[0] * k * 1.12; g = tone[1] * k * 1.04; b = tone[2] * k * .94;
          }
        }
        // Lichtkegel: nach unten breiter und schwächer, endet am Rand der Lichtinsel.
        const low = sqrt(max(0, 1 - (sx / POOL) ** 2)) * POOL * cam.s, fall = (sy - top) / (low - top), half = 34 + (POOL - 34) * fall;
        if (!lamp && sy < low && fall > 0 && abs(sx) < half) {
          const beam = step((1 - (abs(sx) / half) ** 3) * (.55 - .3 * fall) * min(1, fall * 4), 9, t);
          r += 44 * beam; g += 39 * beam; b += 30 * beam;
        }
        data[i] = r; data[i + 1] = g; data[i + 2] = b;
      }

      function floorTone(sx, sy) {
        tone[0] = tone[1] = tone[2] = 0;
        for (const tap of taps) {
          const z = (sy + tap) / cam.s, x = sx + tap * .9, side = H[0][0] * x + H[0][2] * z, front = H[2][0] * x + H[2][2] * z + travel;
          const j = ((floor(front) & 511) * TILE + (floor(side) & 511)) * 3;
          tone[0] += wood[j]; tone[1] += wood[j + 1]; tone[2] += wood[j + 2];
        }
        for (let k = 0; k < 3; k++) tone[k] /= taps.length;
        if (!water) return;
        const z = sy / cam.s, side = H[0][0] * sx + H[0][2] * z, front = H[2][0] * sx + H[2][2] * z + travel;
        const wave = sin(side * .11 + sin(front * .06 + clock) * 2 + clock * 1.6) + sin(front * .13 - side * .05 - clock * 2.1), crest = min(max((wave - 1.45) * 5, 0), 1), deep = .75 + .12 * wave;
        const sea = [26 * deep + 120 * crest, 96 * deep + 110 * crest, 130 * deep + 90 * crest];
        for (let k = 0; k < 3; k++) tone[k] += (sea[k] - tone[k]) * water;
      }
    },
    castShadow,
  };
}
