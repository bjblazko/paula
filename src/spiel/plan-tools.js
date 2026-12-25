// Gemeinsames Werkzeug der Baupläne: Welt auf das Bild rechnen, Punkte und Linien finden und zeichnen.
import * as THREE from 'three/webgpu';

export const VIEW = { w: 1600, h: 900 };
// reach: Greifweite um einen Punkt. Auf kleinen Bildern wächst sie, damit ein Finger trifft.
const REACH = 26, FINGER = 17, MAX_REACH = 48, ON_LINE = 14, point = new THREE.Vector3();
let reach = REACH;
export function setPlanSize(aspect, height) { VIEW.w = VIEW.h * aspect; reach = THREE.MathUtils.clamp(FINGER * VIEW.h / height, REACH, MAX_REACH); }

export function project(camera, x, y, z) {
  point.set(x, y, z).project(camera);
  return { x: (point.x + 1) * VIEW.w / 2, y: (1 - point.y) * VIEW.h / 2, visible: point.z < 1 };
}
export function locate(stage, event) {
  const box = stage.getBoundingClientRect();
  return { x: (event.clientX - box.left) / box.width * VIEW.w, y: (event.clientY - box.top) / box.height * VIEW.h };
}
// Nummer des nächsten Punktes in Reichweite oder null.
export function nearest(spots, p) {
  const distances = spots.map((n) => Math.hypot(n.x - p.x, n.y - p.y)), best = Math.min(...distances);
  return best < reach ? distances.indexOf(best) : null;
}
function distanceToLine(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, t = THREE.MathUtils.clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}
// Welches Teil (Punktpaar) liegt unter dem Finger? Nummer oder -1.
export function partAt(parts, spots, p) {
  const distances = parts.map(([a, b]) => distanceToLine(p, spots[a], spots[b])), best = Math.min(...distances);
  return best < ON_LINE * reach / REACH ? distances.indexOf(best) : -1;
}
export const samePart = ([a, b], [c, d]) => (a === c && b === d) || (a === d && b === c);
export const line = (kind, a, b, width) => `<line class="${kind}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke-width="${width}"/>`;
export const dot = (kind, p, r) => `<circle class="${kind}" cx="${p.x}" cy="${p.y}" r="${r}"/>`;
