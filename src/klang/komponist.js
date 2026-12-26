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
  angekommen: [['zupfe', 0, 0], ['zupfe', 2, .25], ['zupfe', 4, .5], ['spieluhr', 7, .75], ['spieluhr', 9, 1], ['spieluhr', 11, 1.25], ['spieluhr', 14, 1.75], ['flaeche', 7, .75, 3], ['flaeche', 11, .75, 3]],
  platsch: [['zupfe', 9, 0], ['zupfe', 7, .25], ['zupfe', 5, .5], ['zupfe', 2, .75], ['zupfe', 0, 1.25], ['zupfe', -7, 1.5]],
  geloest: [['spieluhr', 7, 0], ['spieluhr', 11, .25], ['spieluhr', 14, .5]],
};
export const composePhrase = (what, name, lage) => PHRASES[what].map(([voice, step, at, length = 1]) => ({ voice, at, length, pitch: degree(THEMES[name].root, scaleOf(name, lage), step), loud: .6 }));
