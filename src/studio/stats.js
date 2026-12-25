// Messwerte im Studio: Bilder pro Sekunde, Rechenzeit und was die Grafikkarte zu tun bekommt.
import { element } from './figure-panel.js';

const number = new Intl.NumberFormat('de-DE'), one = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const ROWS = { fps: 'Bilder pro Sekunde', worst: 'Längstes Bild', cpu: 'Rechenzeit je Bild', calls: 'Zeichenaufrufe', triangles: 'Dreiecke je Bild', vertices: 'Eckpunkte in der Szene', textures: 'Texturen', size: 'Auflösung', backend: 'Grafik' };

function countVertices(scene) {
  let sum = 0;
  scene.traverseVisible((object) => { if (object.isMesh) sum += object.geometry.attributes.position.count * (object.count ?? 1); });
  return sum;
}

export function createStats(root, { renderer, isWebGPU }) {
  const cells = {}, list = element('dl', { className: 'stats' });
  for (const [key, label] of Object.entries(ROWS)) list.append(element('dt', { textContent: label }), cells[key] = element('dd'));
  root.append(element('h2', { textContent: 'Messwerte' }), list);
  let since = performance.now(), last = since, frames = 0, busy = 0, worst = 0;

  return {
    // start: Beginn dieses Bildes. scene fehlt, wenn die Figur ohne Grafikkarte gezeichnet wird.
    count(start, scene, canvas) {
      const now = performance.now(), { info } = renderer;
      frames++;
      busy += now - start;
      worst = Math.max(worst, start - last);
      last = start;
      if (now - since < 1000) return;
      const values = {
        fps: number.format(Math.round(frames * 1000 / (now - since))), worst: `${one.format(worst)} ms`, cpu: `${one.format(busy / frames)} ms`,
        calls: scene ? number.format(info.render.drawCalls) : '–', triangles: scene ? number.format(Math.round(info.render.triangles)) : '–',
        vertices: scene ? number.format(countVertices(scene)) : '–', textures: scene ? number.format(info.memory.textures) : '–',
        size: `${canvas.width} × ${canvas.height}`, backend: scene ? isWebGPU ? 'WebGPU' : 'WebGL 2' : 'Prozessor',
      };
      for (const [key, value] of Object.entries(values)) cells[key].textContent = value;
      since = now;
      frames = busy = worst = 0;
    },
  };
}
