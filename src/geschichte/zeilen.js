// Legt fest, wann welche Zeile der Erzählung kommt. satz ist eine Liste aus Kennungen und Pausen in Sekunden: [1, 'wald_1', .8, 'wald_2'].
const BREATH = .45, READING = 17, AFTER_READING = 1.1; // ohne Stimme: Zeichen je Sekunde und Nachklang
export const idsOf = (satz = []) => satz.filter((part) => typeof part === 'string');
export const readingTime = (text) => text.length / READING + AFTER_READING;

// lengthOf(id): Dauer der Aufnahme oder 0, textOf(id): Text im Bild, start: so lange spielt erst die Musik.
export function planLines(satz = [], { lengthOf, textOf, start = 0 }) {
  let at = start, pause = 0;
  const lines = [];
  for (const part of satz) {
    if (typeof part === 'number') { pause = part; continue; }
    at += pause;
    const length = lengthOf(part) || readingTime(textOf(part));
    lines.push({ id: part, at, end: at + length });
    at += length;
    pause = BREATH;
  }
  return { lines, end: lines.length ? at + (typeof satz.at(-1) === 'number' ? pause : 0) : 0 };
}
// Die Zeile, die gerade im Bild steht. In kurzen Pausen bleibt sie stehen, in langen verschwindet sie.
export const lineAt = (lines, time, stay = 1.1) => lines.findLast(({ at, end }) => time >= at && time < end + stay) ?? null;
