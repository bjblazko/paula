// Der Ton des Spiels an einer Stelle: Ausgang, Mischpult, Musik und Geräusche. Browser erlauben Ton erst nach einem Klick oder Tastendruck.
import { createEffects } from './effekte.js';
import { createAmbience, makeNoise } from './geraeusche.js';
import { createInstruments } from './instrumente.js';
import { createBand } from './kapelle.js';

const STORE = 'paula-klang', LEVELS = { an: 1, leise: .4, aus: 0 }, MIX = { musik: .55, geraeusche: .8, effekte: .8, stimme: 1 }, UNDER_VOICE = .38;
const wishes = { musik: 'an', geraeusche: 'an' };
try { Object.assign(wishes, JSON.parse(localStorage.getItem(STORE) ?? '{}')); } catch { /* unlesbar oder privater Modus: Vorgabe */ }

// Nachhall aus ausklingendem Rauschen, damit nichts trocken im Raum steht.
function createRoom(ctx) {
  const room = ctx.createConvolver(), length = Math.floor(ctx.sampleRate * 1.8), buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (const side of [0, 1]) { const data = buffer.getChannelData(side); let soft = 0; for (let i = 0; i < length; i++) data[i] = (soft = soft * .6 + (Math.random() * 2 - 1) * .4) * (1 - i / length) ** 3; }
  room.buffer = buffer;
  return room;
}

// Läuft auch in einem OfflineAudioContext, so prüft werkzeuge/klangprobe.mjs die Mischung.
export function createDesk(ctx, rnd = Math.random) {
  const master = ctx.createDynamicsCompressor(), warmth = ctx.createBiquadFilter(), room = createRoom(ctx), send = ctx.createGain(), noises = { hell: makeNoise(ctx, false), dunkel: makeNoise(ctx, true) }, bus = {};
  Object.assign(master.threshold, { value: -10 });
  master.ratio.value = 8;
  master.connect(ctx.destination);
  for (const [name, loud] of Object.entries(MIX)) { bus[name] = ctx.createGain(); bus[name].gain.value = loud; bus[name].connect(master); }
  warmth.type = 'lowpass';
  warmth.frequency.value = 5200;
  warmth.connect(bus.musik);
  send.gain.value = .3;
  warmth.connect(send).connect(room).connect(bus.musik);
  const effect = createEffects(ctx, bus.effekte, noises, rnd), ambience = createAmbience(ctx, bus.geraeusche, createEffects(ctx, bus.geraeusche, noises, rnd), noises, rnd), bed = ctx.createGain();
  bed.connect(warmth);
  const hush = (from, to) => { bed.gain.cancelScheduledValues(0); if (from === null) { bed.gain.value = 1; return; } bed.gain.setTargetAtTime(0, from, .05); bed.gain.setValueAtTime(1, to); };
  const band = createBand(createInstruments(ctx, bed), rnd, createInstruments(ctx, warmth), hush);
  return {
    ctx, bus, band, effect,
    update(now, lage, { musik, geraeusche, speaking = false, paused = false }) {
      const under = speaking ? UNDER_VOICE : 1, set = (name, loud, time) => bus[name].gain.setTargetAtTime(loud, now, time);
      set('musik', lage.stille ? 0 : MIX.musik * musik * under, lage.stille ? .5 : .25);
      set('geraeusche', MIX.geraeusche * geraeusche * (speaking ? .6 : 1) * (paused ? .5 : 1), .25);
      set('effekte', MIX.effekte * geraeusche, .05);
      warmth.frequency.setTargetAtTime(5200 - 2600 * (lage.nacht ?? 0) - 1200 * (lage.regen ?? 0), now, 1.5); // nachts und bei Regen klingt alles weicher
      ambience.update(now, lage);
      if (musik) band.update(now, paused ? { ...lage, film: true } : lage); // im Menü macht die Musik keine Pause
    },
  };
}

let desk = null, now = {}, talking = 0;
export function output() {
  if (!globalThis.AudioContext) return null;
  desk ??= createDesk(new AudioContext());
  if (desk.ctx.state !== 'running' && !document.hidden) desk.ctx.resume();
  return desk.ctx;
}
export function unlockSound() {
  for (const type of ['pointerup', 'touchend', 'keydown']) addEventListener(type, output, { capture: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) desk?.ctx.suspend(); else desk?.ctx.resume(); });
}
export const sound = {
  get desk() { return desk; },
  get: (name) => wishes[name],
  set(name, value) { wishes[name] = value; try { localStorage.setItem(STORE, JSON.stringify(wishes)); } catch { /* privater Modus: gilt bis zum Neuladen */ } },
  // Jedes Bild: lage beschreibt Ort, Wetter und Geschehen, siehe kapelle.js und geraeusche.js.
  update(lage, paused) {
    now = lage;
    if (desk?.ctx.state !== 'running') return;
    const { currentTime } = desk.ctx;
    desk.update(currentTime, lage, { musik: LEVELS[wishes.musik], geraeusche: LEVELS[wishes.geraeusche], speaking: currentTime < talking, paused });
  },
};
const ready = (wish) => desk?.ctx.state === 'running' && LEVELS[wishes[wish]] > 0;
// Ein Geräusch aus effekte.js.
export function ton(name, options) { if (ready('geraeusche')) desk.effect(name, options); }
// Ein kurzer Kommentar der Musik aus komponist.js.
export function phrase(name) { if (ready('musik')) desk.band.phrase(name, desk.ctx.currentTime, now); }
// Ein großer Moment (FANFARES in komponist.js) im Thema eines Ortes. Liefert seine Dauer in Sekunden, 0 ohne Musik.
export const fanfare = (what, thema) => (ready('musik') ? desk.band.fanfare(what, desk.ctx.currentTime, { ...now, thema }) : 0);
// Spielt eine gesprochene Zeile, solange tritt der Rest zurück. Liefert die Funktion zum Anhalten.
export function say(clip) {
  if (!output()) return null;
  const source = desk.ctx.createBufferSource();
  source.buffer = clip;
  source.connect(desk.bus.stimme);
  source.start();
  talking = desk.ctx.currentTime + clip.duration;
  return () => { source.stop(); talking = 0; };
}
