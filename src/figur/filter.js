// Filter über das fertige Bild: Zeitglättung gegen Flimmern und grobe Pixel wie im Spiel.
import { halve } from './pixels.js';

export function createFilters() {
  let past = null, key = '';
  return {
    // Kleine Farbwechsel folgen träge, große sofort: Flimmern verschwindet, Bewegung bleibt scharf.
    calm(frame, dt) {
      const { data, w, h } = frame, size = `${w}x${h}`;
      if (key !== size) { past = Float32Array.from(data); key = size; return; }
      const slow = 1 - Math.exp(-dt * 26);
      for (let i = 0; i < data.length; i += 4) {
        const change = Math.abs(data[i] - past[i]) + Math.abs(data[i + 1] - past[i + 1]) + Math.abs(data[i + 2] - past[i + 2]);
        if (change < .5) continue;
        const k = Math.min(slow + change / 170, 1);
        for (let c = i; c < i + 3; c++) data[c] = past[c] += (data[c] - past[c]) * k;
      }
    },
    forget() { key = ''; },
    coarse: (frame) => halve(frame),
  };
}
