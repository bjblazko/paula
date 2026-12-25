// Eine einzelne Lampe im Raum. Gerechnet wird im Bildraum: x rechts, y nach unten, z zum Betrachter.
const { hypot, max, sqrt } = Math;
const REACH = 210, WRAP = .22;
const normalCache = new WeakMap();

// Wölbt ein gemaltes Teil: Jede Zeile und Spalte gilt als rund, daraus folgt, wohin die Oberfläche zeigt.
export function normalsOf(image) {
  const known = normalCache.get(image);
  if (known) return known;
  const { data, w, h } = image, out = new Float32Array(w * h * 2), solid = (x, y) => data[(y * w + x) * 4 + 3] > 0;
  const spread = (count, across, at, write) => {
    for (let line = 0; line < across; line++) {
      let first = -1, last = -1;
      for (let i = 0; i < count; i++) if (at(i, line)) { if (first < 0) first = i; last = i; }
      const middle = (first + last) / 2, half = max((last - first + 1) / 2, 1);
      if (first >= 0) for (let i = first; i <= last; i++) write(i, line, (i - middle) / half);
    }
  };
  spread(w, h, (x, y) => solid(x, y), (x, y, k) => { out[(y * w + x) * 2] = k * .88; });
  spread(h, w, (y, x) => solid(x, y), (y, x, k) => { out[(y * w + x) * 2 + 1] = k * Math.abs(k) * .6; });
  const soft = soften(soften(out, w, h), w, h);
  normalCache.set(image, soft);
  return soft;
}

// Mittelt die Wölbung mit den Nachbarn, damit ausgefranste Ränder keine Streifen ins Licht ziehen.
function soften(field, w, h, reach = 4) {
  const out = new Float32Array(field.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 2; c++) {
    let sum = 0, count = 0;
    for (let d = -reach; d <= reach; d++) {
      const value = y + d >= 0 && y + d < h ? field[((y + d) * w + x) * 2 + c] : 0;
      if (value) { sum += value; count++; }
    }
    out[(y * w + x) * 2 + c] = count ? sum / count : 0;
  }
  return out;
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export function createLamp({ x, y, z, helligkeit, umgebung, farbe }, cam, [ox, oy]) {
  const color = rgb(farbe).map((c) => c * helligkeit), [sx, sy] = cam.project([x, y, z]), at = [sx + ox, sy + oy, cam.depth([x, y, z])];
  const strength = (dot, distance) => max(0, (dot / distance + WRAP) / (1 + WRAP)) * 2 / (1 + (distance / REACH) ** 2);
  return {
    world: [x, y, z], color, ambient: [umgebung, umgebung, umgebung],
    // Stärke auf einer Stelle mit Richtung (nx, ny); der Rest der Richtung zeigt zum Betrachter.
    onSurface(px, py, pz, nx, ny) {
      const dx = at[0] - px, dy = at[1] - py, dz = at[2] - pz;
      return strength(dx * nx + dy * ny + dz * sqrt(max(0, 1 - nx * nx - ny * ny)), hypot(dx, dy, dz) + 1);
    },
    onPlane(point, normal) {
      const d = [x - point[0], y - point[1], z - point[2]];
      return strength(d[0] * normal[0] + d[1] * normal[1] + d[2] * normal[2], hypot(...d) + 1);
    },
    onFloor(fx, fz) {
      const dx = x - fx, dz = z - fz, d = sqrt(dx * dx + y * y + dz * dz) + 1;
      return max(0, y / d) * 2 / (1 + (d / REACH) ** 2);
    },
    tint: (light) => color.map((c) => umgebung + c * light),
  };
}
