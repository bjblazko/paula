// Zeichnet Texte in Pixelschrift, Hinweise und Überblendungen auf eine eigene Fläche über dem Bild.
import { drawLine, LINE, textWidth, wrap } from '../technik/pixel-font.js';

const H = 270, MARGIN = 14, WIDE = 330, PAD = 7, LETTERS = 34; // Buchstaben je Sekunde
const PAPER = 'rgba(20, 16, 14, .86)', LIGHT = '#F4F4F0', GOLD = '#FFD27A', RAINBOW = ['#FF5A5F', '#FF9F1C', '#FFE14D', '#5FE36B', '#3FD8E8', '#6C8CFF', '#D36BFF'];

export function createCaptions(canvas) {
  let W = 480;
  Object.assign(canvas, { width: W, height: H });
  const ctx = canvas.getContext('2d');
  let shown = '';

  function box(text, { count = Infinity, color = LIGHT, top = false }) {
    const lines = wrap(text, Math.min(WIDE, W - 40)), wide = Math.max(...lines.map(textWidth)), high = lines.length * LINE, x = Math.round((W - wide) / 2), y = top ? MARGIN + PAD : H - MARGIN - PAD - high + 2;
    ctx.fillStyle = PAPER;
    ctx.fillRect(x - PAD - 2, y - PAD, wide + 2 * PAD + 4, high + 2 * PAD - 3);
    let left = count;
    lines.forEach((line, i) => { if (left > 0) drawLine(ctx, line, x, y + i * LINE + 1, { color, count: left }); left -= line.length + 1; });
  }

  function ring(x, y, radius) {
    for (const [r, color] of [[radius + 1, '#14100E'], [radius, GOLD]]) {
      ctx.fillStyle = color;
      for (let a = 0; a < 40; a++) if (a % 5 < 4) ctx.fillRect(Math.round(x + Math.cos(a / 40 * 6.283) * r) - 1, Math.round(y + Math.sin(a / 40 * 6.283) * r) - 1, 2, 2);
    }
  }

  // Leuchtende Pixelarme, die sich in den Baum hineindrehen. Erst dünn, dann füllen sie das Bild.
  const DOTS = 170, ARMS = ['#FFE9A0', '#FFB45C', '#FF8FC4', '#6FF0D2', '#FFE9A0', '#D36BFF'];
  function whirl([x, y], t, turn) {
    const reach = Math.hypot(W, H) * .62, full = Math.min(t * 2.2, 1), fading = 1 - Math.max(0, t - .85) / .15;
    ctx.globalAlpha = Math.min(t * 5, 1) * fading * .85;
    ARMS.forEach((color, arm) => {
      ctx.fillStyle = color;
      for (let i = 0; i < DOTS; i++) {
        const along = (i / DOTS + 1 - turn * .55 % 1) % 1, r = 7 + (along ** 1.5) * reach * full, a = arm / ARMS.length * 6.283 + along * 5.2 + turn * (2.2 + t * 3), size = Math.max(1, Math.round((1.5 + along * 12 * full) * (i % 3 ? .55 : 1)));
        ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * .8), size, size);
      }
    });
    ctx.globalAlpha = 1;
  }

  return {
    setAspect(aspect) { const next = Math.round(H * aspect); if (next !== W) canvas.width = W = next; },
    // Positionen liegen zwischen -1 und 1 wie auf der Grafikkarte. fade: { color, amount }.
    // small: Das Bild ist zu klein für Schrift, die Seite zeigt den Text darunter.
    draw({ title, text, seconds, stamp, swirl, task, marks = [], path, fade, small }) {
      ctx.clearRect(0, 0, W, H);
      const at = ({ x, y }) => [(x + 1) / 2 * W, (1 - y) / 2 * H];
      if (path) {
        const [a, b] = path.map(at), steps = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9);
        for (let i = 1; i < steps; i++) for (const [size, color] of [[4, '#14100E'], [2, GOLD]]) { ctx.fillStyle = color; ctx.fillRect(Math.round(a[0] + (b[0] - a[0]) * i / steps) - size / 2, Math.round(a[1] + (b[1] - a[1]) * i / steps) - size / 2, size, size); }
      }
      for (const { place, radius } of marks) ring(...at(place), radius);
      if (swirl) whirl(at(swirl.place), swirl.t, swirl.turn);
      if (fade?.amount > 0) { ctx.globalAlpha = Math.min(fade.amount, 1); ctx.fillStyle = fade.color; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      if (title) for (const [line, y, wanted, stripes] of [[title[0], 52, 6, RAINBOW], [title[1], 108, 2, null]]) { const scale = Math.max(1, Math.min(wanted, Math.floor((W - 16) / textWidth(line)))); drawLine(ctx, line, Math.round((W - textWidth(line) * scale) / 2), y, { scale, color: LIGHT, stripes }); }
      if (stamp) { // das Jahr, wie es die Uhr der Zeitmaschine zeigt
        const wide = textWidth(stamp) * 2, x = Math.round((W - wide) / 2);
        ctx.fillStyle = '#6a3f20'; ctx.fillRect(x - 14, 20, wide + 28, 34);
        ctx.fillStyle = '#d9a02f'; ctx.fillRect(x - 14, 20, wide + 28, 3); ctx.fillRect(x - 14, 51, wide + 28, 3);
        ctx.fillStyle = '#0d1a1c'; ctx.fillRect(x - 10, 25, wide + 20, 24);
        drawLine(ctx, stamp, x, 30, { scale: 2, color: GOLD, edge: '#33230f' });
      }
      if (text && !small) box(text, { count: Math.floor(seconds * LETTERS) });
      if (task && !small) box(task, { color: GOLD });
      shown = task ?? text ?? '';
    },
    get text() { return shown; },
  };
}
