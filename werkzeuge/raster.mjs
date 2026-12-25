// Gemeinsame Werkzeuge: Bild lesen, auf das Pixelraster abtasten, freistellen, PNG schreiben.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

// format rgba nur für fertige Bausteine mit Transparenz, Vorlagen sind rgb24.
export function readImage(path, format = 'rgb24') {
  const size = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path]);
  const [w, h] = String(size).trim().split(',').map(Number);
  const data = execFileSync('ffmpeg', ['-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', format, '-'], { maxBuffer: 1 << 29 });
  return { data, w, h };
}

export function writePng(path, { data, w, h }) {
  mkdirSync(dirname(path), { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-frames:v', '1', path],
    { input: Buffer.from(data) });
}

const median = (values) => values.sort((a, b) => a - b)[values.length >> 1];

// Tastet einen Ausschnitt ab: x0/y0 in Vorlagenpixeln, cell = Vorlagenpixel je Kunstpixel.
export function sample({ data, w, h }, x0, y0, cw, ch, cell) {
  const out = new Uint8ClampedArray(cw * ch * 4).fill(255);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) for (let c = 0; c < 3; c++) {
    const cx = Math.round(x0 + (x + .5) * cell), cy = Math.round(y0 + (y + .5) * cell), v = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const px = Math.min(Math.max(cx + dx, 0), w - 1), py = Math.min(Math.max(cy + dy, 0), h - 1);
      v.push(data[(py * w + px) * 3 + c]);
    }
    out[(y * cw + x) * 4 + c] = median(v);
  }
  return { data: out, w: cw, h: ch };
}

const PAPER = [247, 240, 222];

// Entfernt Papier, Bodenlinien und Schatten vom Rand her; wo pocket(x, y) gilt, auch eingeschlossene Lücken.
export function cutOut(img, { pocket = () => false, shadowFromY = Infinity, fringe = true } = {}) {
  const { data, w, h } = img, gone = new Uint8Array(w * h), queue = [];
  const far = (i) => Math.hypot(data[i] - PAPER[0], data[i + 1] - PAPER[1], data[i + 2] - PAPER[2]);
  const isPaper = (p) => {
    const i = p * 4, r = data[i], b = data[i + 2];
    return far(i) < 30 || (b > 165 && r - b < 52 && r - b > 12 && r > 205) || (p / w >= shadowFromY && r > 150 && r - b < 62 && r - b > 8);
  };
  const visit = (x, y) => {
    const p = y * w + x;
    if (x < 0 || y < 0 || x >= w || y >= h || gone[p] || !isPaper(p)) return;
    gone[p] = 1;
    queue.push(p);
  };
  for (let x = 0; x < w; x++) { visit(x, 0); visit(x, h - 1); }
  for (let y = 0; y < h; y++) { visit(0, y); visit(w - 1, y); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (far((y * w + x) * 4) < 20 && pocket(x, y)) visit(x, y);
  }
  while (queue.length) {
    const p = queue.pop(), x = p % w, y = (p - x) / w;
    visit(x + 1, y); visit(x - 1, y); visit(x, y + 1); visit(x, y - 1);
  }
  gone.forEach((isGone, p) => isGone && data.fill(0, p * 4, p * 4 + 4));
  return fringe ? removeFringe(img) : img;
}

// Nimmt den hellen Papiersaum weg, der auf dunklem Grund leuchten würde.
function removeFringe(img, passes = 2) {
  const { data, w, h } = img;
  for (let pass = 0; pass < passes; pass++) {
    const drop = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (!data[i + 3]) continue;
      const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
        const nx = x + dx, ny = y + dy;
        return nx >= 0 && ny >= 0 && nx < w && ny < h && !data[(ny * w + nx) * 4 + 3];
      });
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const pale = r + g + b > 440 && r - b < 88 && r - b > 0 && g > 140, grey = r + g + b > 330 && r - b > 8 && r - b < 62;
      if (open && (pale || grey)) drop.push(i);
    }
    for (const i of drop) data.fill(0, i, i + 4);
  }
  return img;
}

// Zerlegt ein freigestelltes Bild in zusammenhängende Flächen, die größte zuerst.
export function components({ data, w, h }) {
  const label = new Int32Array(w * h), found = [];
  for (let start = 0; start < w * h; start++) {
    if (label[start] || !data[start * 4 + 3]) continue;
    const part = { pixels: [], x0: w, y0: h, x1: 0, y1: 0 }, stack = [start];
    label[start] = found.length + 1;
    while (stack.length) {
      const p = stack.pop(), x = p % w, y = (p - x) / w;
      part.pixels.push(p);
      part.x0 = Math.min(part.x0, x); part.x1 = Math.max(part.x1, x + 1);
      part.y0 = Math.min(part.y0, y); part.y1 = Math.max(part.y1, y + 1);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, n = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || label[n] || !data[n * 4 + 3]) continue;
        label[n] = found.length + 1;
        stack.push(n);
      }
    }
    found.push(part);
  }
  return found.sort((a, b) => b.pixels.length - a.pixels.length);
}

// Entfernt Reste der Nachbarfiguren: alles, was am Bildrand hängt und nicht die Hauptfigur ist.
export function dropNeighbours(img, smallest = 5) {
  const [main, ...rest] = components(img);
  for (const part of rest) {
    if (part.x0 > main.x1 + 1 || part.x1 < main.x0 - 1 || part.x0 === 0 || part.x1 === img.w || part.pixels.length < smallest) for (const p of part.pixels) img.data.fill(0, p * 4, p * 4 + 4);
  }
  return img;
}

export function mirrorImage({ data, w, h }) {
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.set(data.subarray((y * w + x) * 4, (y * w + x) * 4 + 4), (y * w + w - 1 - x) * 4);
  return { data: out, w, h };
}

export function paste(target, source, ox, oy) {
  for (let y = 0; y < source.h; y++) for (let x = 0; x < source.w; x++) {
    const from = (y * source.w + x) * 4, tx = x + ox, ty = y + oy;
    if (source.data[from + 3] && tx >= 0 && ty >= 0 && tx < target.w && ty < target.h) target.data.set(source.data.subarray(from, from + 4), (ty * target.w + tx) * 4);
  }
}

export const blank = (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), w, h });
