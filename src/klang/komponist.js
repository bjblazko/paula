// Schreibt die Musik Takt für Takt, passend zur Lage im Spiel. Reine Zahlen, ohne Ton: { at, length, pitch, voice, loud } mit Zeiten in Schlägen.
import { BARS, MOTIF, SCALES, THEMES } from './themen.js';

const TENSE = .4;
export const degree = (root, scale, step) => root + 12 * Math.floor(step / 7) + SCALES[scale][((step % 7) + 7) % 7];
const chordSteps = (chord) => [chord, chord + 2, chord + 4, chord + 7, chord + 9];
export const scaleOf = (theme, { regen = 0 } = {}) => (regen > .3 && THEMES[theme].wet) || THEMES[theme].scale;
export const tempoOf = (theme, { nacht = 0, spannung = 0 } = {}) => THEMES[theme].tempo * (1 - .1 * nacht + .12 * spannung);

// Lange Töne rutschen auf den nächsten Akkordton, damit Melodie und Begleitung zusammenpassen.
function settle(step, chord) {
  for (const off of [0, -1, 1, -2, 2]) if ([0, 2, 4].includes((((step + off - chord) % 7) + 7) % 7)) return step + off;
  return step;
}

function melodyOf({ beats }, chord, cycle, bar, rnd) {
  const pair = Math.floor(bar / 2), half = bar % 2;
  // Nicht jede Runde singt: ganz, gar nicht, eine Oktave höher, nur die Antworten.
  const part = [[1, 1, 1, 1], [0, 0, 0, 0], [1, 1, 0, 1], [0, 1, 0, 1]][cycle % 4][pair];
  if (!part) return [];
  const line = MOTIF[beats][pair % 2 ? 'antwort' : 'frage'], shift = pair === 2 ? 2 : 0, last = bar === BARS - 1;
  return line.filter(([at]) => Math.floor(at / beats) === half).flatMap(([at, length, step]) => {
    if (length < 1 && rnd() < .25) return [];
    return [{ at: at - half * beats, length, step: last && length > 2 ? 0 : length >= 1 ? settle(step + shift, chord) : step + shift }];
  });
}

// Im Lied steht jede Note fest. Spieluhr und Flöte wechseln sich ab, ab der zweiten Runde spielen sie zusammen.
function addSong({ song, beats }, bar, cycle, add) {
  const both = cycle > 1, lead = cycle % 2 ? 'floete' : 'spieluhr';
  for (const [at, length, step] of song[cycle % song.length].line) {
    if (Math.floor(at / beats) !== bar) continue;
    if (both || lead === 'spieluhr') add('spieluhr', step + 14, at - bar * beats, length, .62);
    if (both || lead === 'floete') add('floete', step + 7, at - bar * beats, length, both ? .4 : .6);
  }
}

// lage: nacht, regen, spannung (die Brücke ächzt), bauen (wenig Noten), alles von 0 bis 1.
export function composeBar(name, bar, cycle, lage, rnd) {
  const theme = THEMES[name], { nacht = 0, regen = 0, spannung = 0, bauen = 0 } = lage, scale = scaleOf(name, lage), chord = (theme.song?.[cycle % theme.song.length] ?? theme).chords[bar], steps = chordSteps(chord), notes = [], { beats } = theme;
  const add = (voice, step, at, length, loud) => notes.push({ voice, pitch: degree(theme.root, scale, step), at, length, loud: loud * (.9 + rnd() * .2) });
  const tense = spannung > TENSE;
  for (const step of steps.slice(0, 3)) add('flaeche', step, 0, beats, .5 + .2 * spannung);
  add('bass', chord - 7, 0, beats * .6, .7);
  if (!tense && beats === 4 && !bauen) add('bass', chord - 3, 2.5, 1, .4);
  if (tense) {
    // Ein leises Pochen statt einer Melodie.
    for (let i = 0; i < beats * 2; i++) add('zupfe', i % 4 === 3 ? chord - 6 : chord - 7, i / 2, .5, .35 + .35 * spannung * (i / beats / 2));
    return notes;
  }
  const thin = theme.song ? 0 : .12 + .3 * bauen + .25 * nacht;
  theme.arp.forEach((index, i) => { if (index !== null && (i === 0 || rnd() > thin)) add('zupfe', steps[index], i / 2, .5, i ? .4 : .55); });
  if (regen > .3) for (let i = 0; i < 2; i++) add('spieluhr', 14 + steps[rnd() * 3 | 0], Math.floor(rnd() * beats * 4) / 4, .25, .16); // Tropfen
  if (theme.rushing) for (let i = 0; i < beats * 4; i++) add('spieluhr', 7 + steps[i % 5], i / 4, .25, .14 + .02 * bar);
  if (theme.tick) for (let i = 0; i < beats; i++) add('tick', i % 2 ? 0 : 4, i, .1, i % 2 ? .22 : .32);
  if (theme.song) { addSong(theme, bar, cycle, add); return notes; }
  const voice = theme.melody[nacht > .5 ? 1 : 0], lift = (voice === 'spieluhr' && nacht < .5) || cycle % 4 === 2 ? 14 : 7;
  for (const { at, length, step } of melodyOf(theme, chord, cycle, bar, rnd)) add(voice, step + lift, at, length, .62 - .15 * bauen);
  return notes;
}

// Ein Takt zwischen zwei Orten: Er steht schon auf der fünften Stufe des neuen Themas und läuft hinauf.
export function composeBridge(from, to, lage) {
  const { root } = THEMES[to], scale = scaleOf(to, lage), { beats } = THEMES[from], note = (voice, step, at, length, loud) => ({ voice, pitch: degree(root, scale, step), at, length, loud });
  return [...[4, 6, 8].map((step) => note('flaeche', step, 0, beats, .5)), note('bass', -3, 0, beats, .6), ...Array.from({ length: beats * 2 }, (_, i) => note('zupfe', 7 + 4 - beats * 2 + i, i / 2, .5, .3 + i * .03))];
}
// Der Schluss vor einer Pause.
export function composeEnd(name, lage) {
  const { root, beats } = THEMES[name], scale = scaleOf(name, lage), note = (voice, step, at, length, loud) => ({ voice, pitch: degree(root, scale, step), at, length, loud });
  return [...[0, 2, 4].map((step) => note('flaeche', step, 0, beats * 1.5, .5)), note('bass', -7, 0, beats, .6), ...[0, 2, 4, 7].map((step, i) => note('zupfe', step, i / 2, 1, .4)), note('spieluhr', 14, 2, 2, .4)];
}

// Kleine Kommentare zum Geschehen, in der Tonart, die gerade klingt. Zeiten in Schlägen.
const PHRASES = {
  platsch: [['zupfe', 9, 0], ['zupfe', 7, .25], ['zupfe', 5, .5], ['zupfe', 2, .75], ['zupfe', 0, 1.25], ['zupfe', -7, 1.5]],
  geloest: [['spieluhr', 7, 0], ['spieluhr', 11, .25], ['spieluhr', 14, .5]],
};
export const composePhrase = (what, name, lage) => PHRASES[what].map(([voice, step, at, length = 1]) => ({ voice, at, length, pitch: degree(THEMES[name].root, scaleOf(name, lage), step), loud: .6 }));

// Große Momente: Das laufende Stück hält inne und diese Takte übernehmen. notes: [Stimme, Stufe, Beginn, Länge, Lautstärke], total in Schlägen.
const chord = (voice, steps, at, length, loud) => steps.map((step) => [voice, step, at, length, loud]), run = (voice, from, count, at, gap, loud) => Array.from({ length: count }, (_, i) => [voice, from + i, at + i * gap, .5, loud * (.6 + .4 * i / count)]);
export const FANFARES = {
  // Ta-ta-ta-taaa! Etwas ist gelungen.
  tusch: { tempo: 116, total: 6, notes: [
    ...[0, 1 / 3, 2 / 3].flatMap((at) => chord('blech', [0, 4, 7], at, .25, .6)), ...chord('blech', [0, 4, 9], 1, .9, .8), ...chord('blech', [3, 5, 10], 2, .9, .8), ...chord('blech', [0, 4, 7, 11], 3, 2.4, .9),
    ['pauke', -7, 0, .5, .6], ['pauke', -7, 1, .5, .8], ['pauke', -4, 2, .5, .7], ['pauke', -7, 3, 1, 1], ...[7, 9, 11, 14, 16, 18].map((step, i) => ['spieluhr', step, 3 + i * .25, 1, .6])] },
  // Das Licht geht an, und da steht eine ganze Werkstatt.
  staunen: { tempo: 104, total: 9, notes: [
    ...run('zupfe', -7, 22, 0, .09, .8), ...chord('flaeche', [0, 4, 9], 0, 3.6, .9), ['pauke', -7, 2, 2, 1], ...chord('blech', [-7, 0, 4, 9], 2, 1.9, .7), ['floete', 9, 2, 1.5, .8], ['floete', 10, 3.5, .5, .7],
    ['pauke', -4, 4, 2, .8], ...chord('blech', [-4, 3, 5, 10], 4, 1.9, .75), ...chord('flaeche', [3, 5, 7], 4, 2, .9), ['floete', 11, 4, 2, .85], ...run('zupfe', 3, 12, 5, .08, .6),
    ['pauke', -7, 6, 2, 1], ...chord('blech', [-7, 0, 4, 11], 6, 2.2, .85), ...chord('flaeche', [0, 4, 7], 6, 2.5, 1), ['floete', 14, 6, 2.4, .8], ...[7, 11, 14, 16, 18, 21].map((step, i) => ['spieluhr', step, 6 + i * .2, 2, .6])] },
  // Etwas leuchtet unter der Wurzel.
  geheimnis: { tempo: 84, total: 4.5, notes: [...chord('flaeche', [0, 4, 8], 0, 3.6, .9), ['pauke', -7, 0, 1, .4], ...[0, 4, 8, 9, 11, 15].map((step, i) => ['zupfe', step, .3 + i * .3, 1, .6]), ['spieluhr', 15, 2.2, 2, .5], ['spieluhr', 18, 2.7, 2, .5], ['spieluhr', 16, 3.2, 2, .4]] },
  // Pip ist wach.
  froh: { tempo: 138, total: 4.5, notes: [...[[4, 0], [4, .5], [5, .75], [7, 1], [9, 1.5], [7, 2], [11, 2.5]].flatMap(([step, at]) => [['spieluhr', step + 7, at, .5, .7], ['zupfe', step, at, .5, .7]]), ...chord('blech', [0, 4, 9], 2.5, 1.2, .6), ['pauke', -7, 1, .5, .5], ['pauke', -7, 2.5, .5, .8]] },
  // Ein weites Tal am Morgen.
  ankunft: { tempo: 96, total: 6.5, notes: [...chord('flaeche', [0, 4, 7], 0, 3, .9), ['floete', 4, 0, 1, .7], ['floete', 7, 1, 1.5, .8], ['floete', 8, 2.5, .5, .7], ...chord('flaeche', [3, 5, 7], 3, 1.6, .9), ['floete', 10, 3, 1.4, .8], ...chord('blech', [-7, 0, 4, 7], 4.5, 1.8, .7), ['pauke', -7, 4.5, 2, .9], ['floete', 9, 4.5, 1.9, .8], ...run('zupfe', 0, 14, 4.5, .08, .6)] },
};
export function composeFanfare(what, name, lage) {
  const { tempo, total, notes } = FANFARES[what], { root } = THEMES[name], scale = scaleOf(name, lage);
  return { tempo, total, notes: notes.map(([voice, step, at, length, loud]) => ({ voice, at, length, loud, pitch: degree(root, scale, step) })) };
}
