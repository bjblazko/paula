// Figurenbühne im Studio: eine Figur frei drehen, Bewegungen, Gefühle, Kleidung und Licht ansehen.
import { createFigure } from '../figur/figur.js';
import { POSES } from '../figur/posen.js';
import { createStage } from '../figur/buehne.js';
import { createCamera } from '../figur/skelett.js';
import { createFilters } from '../figur/filter.js';
import { createLamp } from '../figur/licht.js';
import { loadFigures, loadIndex } from '../figur/teile.js';
import { buildPanel } from './figure-panel.js';

// Ein Gefühl ist Gesicht und Geste zusammen.
const FEELINGS = {
  neutral: ['Neutral', 'neutral', 'stehen'], froehlich: ['Fröhlich', 'froehlich', 'winken'], stolz: ['Stolz', 'stolz', 'stolz'], idee: ['Geistesblitz', 'idee', 'idee'],
  konzentriert: ['Konzentriert', 'konzentriert', 'tuefteln'], gruebeln: ['Grübeln', 'gruebeln', 'nachdenken'], angestrengt: ['Angestrengt', 'angestrengt', 'anstrengen'],
  ueberrascht: ['Überrascht', 'ueberrascht', 'erschrecken'], lachanfall: ['Lachanfall', 'lachanfall', 'lachen'], jubeln: ['Jubeln', 'lachanfall', 'jubeln'], schlafen: ['Schlafen', 'augenzu', 'schlafen'],
};
// Sichtbare Bildzeilen je Größe. aufKopf folgt dem Gesicht statt dem Stand.
const STUDIOS = {
  bewegung: { zeilen: { gross: 362, mittel: 540, klein: 800 }, aufKopf: { gross: 0, mittel: 0, klein: 0 }, start: 'gross' },
  gefuehle: { zeilen: { gross: 122, mittel: 220, klein: 362 }, aufKopf: { gross: 1, mittel: .8, klein: 0 }, start: 'mittel' },
};
const TILT = { start: .36, min: .16, max: .72 }, TOUR_TIME = 2.2, LAMP_GRAB = 26;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

// onFigure: andere Figur gewünscht. signal beendet alle Lauscher, wenn die Bühne abgebaut wird.
export async function createFigureStudio({ canvas, params, figureId, signal, onFigure, onHint }) {
  const ctx = canvas.getContext('2d');
  const pick = (key, table, fallback) => (params.get(key) in table ? params.get(key) : fallback);
  const state = {
    figur: figureId, studio: pick('studio', STUDIOS, 'bewegung'), pose: pick('pose', POSES, 'stehen'), gefuehl: pick('gefuehl', FEELINGS, 'neutral'), outfit: null, schichten: [],
    groesse: '', licht: 'rundum', gesten: true, reihum: false, langsam: false, glatt: true, ruhig: true, punkte: false, weich: false, grob: false,
  };
  state.groesse = STUDIOS[state.studio].start;
  const lampState = { x: -110, y: 230, z: 130, helligkeit: .85, umgebung: .2, farbe: '#ffd9a0' };
  let heading = (+params.get('winkel') || 0) * Math.PI / 180, tilt = TILT.start, spin = 0, drag = null, clock = 0, tour = 0, travel = 0, image = null, lampSpot = null;

  const [index, figures, figure] = await Promise.all([loadIndex(figureId), loadFigures(), createFigure(figureId)]), stage = createStage(), filters = createFilters();
  state.outfit = index.outfits[0].id;
  await figure.wear(state.outfit);

  const currentPose = () => state.studio === 'bewegung' ? state.pose : state.gesten ? FEELINGS[state.gefuehl][2] : 'stehen';
  const view = () => ({ rows: STUDIOS[state.studio].zeilen[state.groesse], head: STUDIOS[state.studio].aufKopf[state.groesse] });
  const shown = view(), focus = { x: 0, y: -210 };

  const panel = buildPanel({ state, lampState, poses: POSES, feelings: FEELINGS, index, figures, signal, onChange: change });
  function apply() {
    figure.play(currentPose());
    onHint(state.licht === 'lampe' ? 'Ziehen dreht die Figur, der helle Punkt ist die Lampe' : 'Ziehen zum Drehen');
    panel.refresh();
  }
  async function change(group, value) {
    if (group === 'figur') { onFigure(value); return; }
    if (group === 'schalter') state[value] = !state[value];
    else if (group === 'schichten') {
      state.schichten = index.schichten.map((l) => l.id).filter((l) => state.schichten.includes(l) !== (l === value));
      await figure.setLayers(state.schichten);
    } else if (group === 'studio') {
      if (value !== state.studio) Object.assign(state, { studio: value, groesse: STUDIOS[value].start, reihum: false });
    } else {
      if (group === 'outfit') await figure.wear(value);
      if (group === 'gefuehl') state.reihum = false;
      state[group] = value;
    }
    tour = 0;
    apply();
  }

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    const box = canvas.getBoundingClientRect(), near = lampSpot && Math.hypot(event.clientX - box.left - lampSpot[0], event.clientY - box.top - lampSpot[1]) < LAMP_GRAB;
    drag = { x: event.clientX, y: event.clientY, at: performance.now(), lamp: near };
    spin = 0;
  }, { signal });
  canvas.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y, now = performance.now();
    if (drag.lamp) {
      const perPixel = devicePixelRatio / image.scale;
      lampState.x = clamp(lampState.x + dx * perPixel, -250, 250);
      lampState.y = clamp(lampState.y - dy * perPixel, 10, 340);
      panel.refresh();
    } else {
      heading += dx * .009;
      spin = dx * .009 / Math.max((now - drag.at) / 1000, .004);
      tilt = clamp(tilt + dy * .004, TILT.min, TILT.max);
    }
    drag = { ...drag, x: event.clientX, y: event.clientY, at: now };
  }, { signal });
  const release = () => { if (drag && performance.now() - drag.at > 80) spin = 0; drag = null; };
  canvas.addEventListener('pointerup', release, { signal });
  canvas.addEventListener('pointercancel', release, { signal });
  canvas.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: [-.13, 0], ArrowRight: [.13, 0], ArrowUp: [0, -.05], ArrowDown: [0, .05] }[event.key];
    if (!step) return;
    event.preventDefault();
    heading += step[0];
    tilt = clamp(tilt + step[1], TILT.min, TILT.max);
  }, { signal });

  const buffer = document.createElement('canvas'), pixels = buffer.getContext('2d');
  function frameFor(rows, settled) {
    const box = canvas.parentElement.getBoundingClientRect(), W = Math.round(box.width * devicePixelRatio), H = Math.round(box.height * devicePixelRatio);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const scale = settled ? Math.max(1, Math.round(H / rows)) : Math.max(1, H / rows), even = (v) => Math.ceil(v / 2) * 2, w = even(W / scale), h = even(H / scale);
    if (image?.w !== w || image?.h !== h) image = { data: new Uint8ClampedArray(w * h * 4), w, h };
    image.scale = scale;
    return image;
  }

  function present(frame) {
    const out = state.grob ? filters.coarse(frame) : frame, scale = frame.scale * frame.w / out.w;
    if (buffer.width !== out.w || buffer.height !== out.h) { buffer.width = out.w; buffer.height = out.h; }
    pixels.putImageData(new ImageData(out.data, out.w, out.h), 0, 0);
    ctx.imageSmoothingEnabled = state.weich;
    ctx.drawImage(buffer, 0, 0, out.w * scale, out.h * scale);
  }

  // Griff für die Lampe. Liegt sie außerhalb des Bildes, bleibt der Griff am Rand erreichbar.
  function drawLamp(cam, origin, frame) {
    lampSpot = null;
    if (state.licht !== 'lampe') return;
    const [x, y] = cam.project([lampState.x, lampState.y, lampState.z]), ratio = devicePixelRatio, margin = 22 * ratio;
    const px = clamp((x + origin[0]) * frame.scale, margin, canvas.width - margin), py = clamp((y + origin[1]) * frame.scale, margin, canvas.height - margin);
    ctx.beginPath();
    ctx.arc(px, py, 9 * ratio, 0, 7);
    ctx.fillStyle = lampState.farbe;
    ctx.fill();
    ctx.lineWidth = 2 * ratio;
    ctx.strokeStyle = '#1E1F21';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, 13 * ratio, 0, 7);
    ctx.strokeStyle = '#F4F4F0';
    ctx.stroke();
    lampSpot = [px / ratio, py / ratio];
  }

  function nextFeeling() {
    const names = Object.keys(FEELINGS);
    state.gefuehl = names[(names.indexOf(state.gefuehl) + 1) % names.length];
    apply();
  }

  let last = performance.now();
  function draw(now) {
    const real = clamp((now - last) / 1000, 0, .05), dt = real * (state.langsam ? .25 : 1), goal = view(), ease = 1 - Math.exp(-real * 9);
    last = now;
    clock += dt;
    if (!drag) { heading += spin * real; spin *= Math.exp(-real * 4); }
    if (state.reihum && state.studio === 'gefuehle' && (tour += real) > TOUR_TIME) { tour = 0; nextFeeling(); }
    const settled = Math.abs(goal.rows - shown.rows) < goal.rows * .01;
    shown.rows = settled ? goal.rows : shown.rows + (goal.rows - shown.rows) * ease;
    shown.head += (goal.head - shown.head) * ease;

    const frame = frameFor(shown.rows, settled), cam = createCamera(tilt), snap = state.glatt ? (v) => v : Math.round, k = shown.head;
    const origin = [snap(frame.w / 2 - focus.x * k), snap(frame.h / 2 + 128 * (1 - k) - (focus.y + 4) * k)];
    const lamp = state.licht === 'lampe' ? createLamp(lampState, cam, origin) : null, look = { smooth: state.glatt, dots: state.punkte, lamp };
    stage.draw(frame, origin, cam, heading, travel, clock, dt, POSES[currentPose()].buehne, look);
    const seen = figure.draw(frame, origin, heading, cam, dt, { ...look, gesicht: state.studio === 'gefuehle' ? FEELINGS[state.gefuehl][1] : null, wasser: stage.water });
    stage.castShadow(seen.skeleton, lamp);
    travel = seen.travel;
    // Die Kamera folgt dem Kopf träge, damit das Bild beim Wippen ruhig bleibt.
    const follow = 1 - Math.exp(-real * 3.5);
    focus.x += (seen.headAt[0] - origin[0] - focus.x) * follow;
    focus.y += (seen.headAt[1] - origin[1] - focus.y) * follow;
    if (state.ruhig) filters.calm(frame, real); else filters.forget();
    present(frame);
    drawLamp(cam, origin, frame);
  }
  apply();
  return { draw, showHint: apply };
}
