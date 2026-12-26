// Die Themen des Spiels als Noten: eigene Melodien, keine Tondateien. Stufen zählen ab dem Grundton der Leiter (0 = Grundton, 7 = eine Oktave höher).
export const SCALES = { dur: [0, 2, 4, 5, 7, 9, 11], mixolydisch: [0, 2, 4, 5, 7, 9, 10], dorisch: [0, 2, 3, 5, 7, 9, 10], lydisch: [0, 2, 4, 6, 7, 9, 11] };

// Paulas Motiv in Frage und Antwort, je zwei Takte: [Beginn, Länge, Stufe] in Schlägen. Alle Orte spielen es, jeder auf seine Art.
export const MOTIF = {
  3: { frage: [[0, 1.5, 2], [1.5, .5, 3], [2, 1, 4], [3, 2, 1], [5, 1, 2]], antwort: [[0, 1.5, 4], [1.5, .5, 3], [2, 1, 1], [3, 3, 0]] },
  4: { frage: [[0, 1.5, 2], [1.5, .5, 3], [2, 2, 4], [4, 1.5, 1], [5.5, .5, 2], [6, 2, 3]], antwort: [[0, 1.5, 4], [1.5, .5, 3], [2, 1, 1], [3, 1, 2], [4, 4, 0]] },
};

// chords: Stufe des Akkords je Takt. arp: Akkordton je halbem Schlag, null = Pause. melody: Instrument am Tag und in der Nacht.
// Das Titellied, ein Walzer aus zwei Teilen zu je acht Takten. Es beginnt mit Paulas Motiv. Zeiten in Schlägen ab Beginn des Teils.
const TITLE_SONG = [
  { chords: [0, 4, 5, 3, 0, 2, 3, 4], line: [[0, 1.5, 2], [1.5, .5, 3], [2, 1, 4], [3, 2, 1], [5, 1, 2], [6, 2, 5], [8, 1, 4], [9, 3, 3], [12, 1.5, 2], [13.5, .5, 3], [14, 1, 4], [15, 2, 6], [17, 1, 5], [18, 1.5, 5], [19.5, .5, 4], [20, 1, 3], [21, 3, 1]] },
  { chords: [3, 4, 2, 5, 3, 4, 0, 0], line: [[0, 2, 7], [2, 1, 5], [3, 2, 8], [5, 1, 6], [6, 1.5, 9], [7.5, .5, 8], [8, 1, 6], [9, 3, 7], [12, 1, 5], [13, 1, 7], [14, 1, 5], [15, 1.5, 4], [16.5, .5, 3], [17, 1, 1], [18, 5, 0]] },
];
export const THEMES = {
  titel: { root: 50, scale: 'dur', tempo: 96, beats: 3, song: TITLE_SONG, chords: TITLE_SONG[0].chords, arp: [0, 2, 3, 4, 3, 2], melody: ['spieluhr', 'spieluhr'], tick: false },
  wald: { root: 50, scale: 'dorisch', tempo: 84, beats: 3, chords: [0, 6, 2, 3, 0, 2, 6, 0], arp: [0, 1, 2, 3, 2, 1], melody: ['spieluhr', 'spieluhr'], tick: false },
  werkstatt: { root: 53, scale: 'dur', tempo: 98, beats: 4, chords: [0, 5, 3, 4, 0, 2, 3, 4], arp: [0, 2, 1, 2, 0, 3, 1, 2], melody: ['spieluhr', 'spieluhr'], tick: true },
  // Bei Regen wechselt das Tal in die dunklere Leiter.
  tal: { root: 55, scale: 'mixolydisch', wet: 'dorisch', tempo: 76, beats: 4, chords: [0, 3, 0, 6, 3, 0, 6, 0], arp: [0, null, 2, 1, 3, null, 2, null], melody: ['floete', 'spieluhr'], tick: false },
  // Gleicher Grundton wie die Werkstatt: Der Zeitsprung darf mitten im Takt einsetzen.
  zeit: { root: 53, scale: 'lydisch', tempo: 126, beats: 4, chords: [0, 1, 0, 1, 2, 1, 2, 1], arp: [0, 1, 2, 3, 4, 3, 2, 1], melody: ['spieluhr', 'spieluhr'], tick: true, rushing: true },
};
export const BARS = 8;
