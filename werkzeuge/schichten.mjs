// Demo-Schichten: Schutzhelm und Schweißerbrille, einmal räumlich beschrieben und für alle acht Ansichten gerechnet.
import { HEAD, VIEW } from '../src/figur/ansichten.js';
import { blank } from './raster.mjs';

const { sin, cos, hypot, abs, PI, min, max } = Math;
const TILT = .1, CENTRE_X = [64.5, 63, 62, 63, 64.5, 64.7, 65.5, 62]; // Kopfmitte je Ansicht
const ball = (p, [cr, cu, cf], [rr, ru, rf]) => hypot((p[0] - cr) / rr, (p[1] - cu) / ru, (p[2] - cf) / rf);

// Kopfraum: rechts, oben (0 = Halsgelenk), vorn. Rückgabe: Farbstufen von dunkel nach hell oder null.
const YELLOW = ['#8a4a10', '#c9781a', '#eda41f', '#ffcb45', '#ffe68c'], LEATHER = ['#3a1d12', '#5c301c', '#7c4526', '#94562f', '#a8683a'];
const BRASS = ['#5a3a12', '#8d621c', '#c08f2e', '#e2b94c', '#f8e08d'], GLASS = ['#0c1c1a', '#12302b', '#1b463c', '#2c6a56', '#8fd0a8'];
const headSolid = (p) => ball(p, [0, 37, 0], [31, 36, 30]) < 1;

export const LAYERS = {
  helm: (p) => {
    const dome = ball(p, [0, 42, -1], [36, 35, 37]), brim = hypot(p[0] / 40, (p[2] - (p[2] > 0 ? 3 : 0)) / (p[2] > 0 ? 45 : 39));
    if (p[1] > 45 && p[1] < 48.5 && brim < 1 && dome > .9) return YELLOW;
    if (p[1] < 47) return null;
    const ridge = abs(p[0]) < 4 || abs(abs(p[0]) - 13) < 2.2;
    return dome < (ridge ? 1.05 : 1) ? YELLOW : null;
  },
  brille: (p) => {
    for (const side of [-1, 1]) {
      const d = hypot(p[0] - side * 12, p[1] - 27);
      if (p[2] > 16 && p[2] < 34 && d < 11) return d < 7.6 && p[2] > 31 ? GLASS : p[2] > 21 && p[2] < 23.5 || p[2] < 18 ? LEATHER : BRASS;
    }
    if (abs(p[0]) < 4 && abs(p[1] - 28) < 2 && p[2] > 24 && p[2] < 32) return BRASS;
    const shell = ball(p, [0, 37, 0], [33.5, 38, 33]);
    return abs(p[1] - 28 - max(0, -p[2]) * .1) < 3.6 && shell < 1.02 && shell > .9 && p[2] < 26 ? LEATHER : null;
  },
};

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

export function renderLayer(solid, view) {
  const out = blank(HEAD.w, HEAD.h), depth = new Float32Array(HEAD.w * HEAD.h).fill(-99), ramps = [], a = view * PI / 4;
  const right = [-cos(a), 0, sin(a)], up = [-sin(TILT) * sin(a), cos(TILT), -sin(TILT) * cos(a)], toCam = [cos(TILT) * sin(a), sin(TILT), cos(TILT) * cos(a)];
  for (let y = 0; y < HEAD.h; y++) for (let x = 0; x < HEAD.w; x++) {
    const sx = x + .5 - CENTRE_X[view], sy = HEAD.cut - (y + HEAD.top + .5) - 37;
    const point = (t) => [0, 1, 2].map((k) => right[k] * sx + up[k] * sy + toCam[k] * t + (k === 1 ? 37 : 0));
    const refine = (t) => { let low = t, high = t + .5; for (let i = 0; i < 6; i++) { const mid = (low + high) / 2; if (solid(point(mid))) low = mid; else high = mid; } return low; };
    for (let t = 60; t > -50; t -= .5) {
      const p = point(t);
      const ramp = solid(p);
      if (ramp) { depth[y * HEAD.w + x] = refine(t); ramps[y * HEAD.w + x] = ramp; break; }
      if (headSolid(p)) break;
    }
  }
  const at = (x, y) => x < 0 || y < 0 || x >= HEAD.w || y >= HEAD.h ? -99 : depth[y * HEAD.w + x];
  for (let y = 0; y < HEAD.h; y++) for (let x = 0; x < HEAD.w; x++) {
    const i = y * HEAD.w + x, d = depth[i];
    if (d === -99) continue;
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) < d - 5);
    const nx = min(max(at(x - 1, y), d - 3), d + 3) - min(max(at(x + 1, y), d - 3), d + 3), ny = min(max(at(x, y + 1), d - 3), d + 3) - min(max(at(x, y - 1), d - 3), d + 3);
    const length = hypot(nx, ny, 2), light = (-nx * .45 + ny * .75 + 2 * .5) / length; // Licht von links oben
    const glint = ramps[i] === GLASS && (x + y) % 11 < 2;
    const step = edge ? 0 : glint ? 4 : min(max(Math.round(light * 2.6 + 1), 1), 4);
    out.data.set([...hex(ramps[i][ramps[i] === GLASS && !glint ? min(step, 2) : step]), 255], i * 4);
  }
  return out;
}
export const layerViews = (name) => Array.from({ length: VIEW.count }, (_, v) => renderLayer(LAYERS[name], v));
