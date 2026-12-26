// Der Dirigent, nach dem Vorbild von iMUSE: Er lässt den laufenden Takt zu Ende spielen und wechselt dann erst Ort, Tonart und Besetzung.
import { composeBar, composeBridge, composeEnd, composeFanfare, composePhrase, tempoOf } from './komponist.js';
import { BARS, THEMES } from './themen.js';

const AHEAD = .5, PLAY = 130, REST = [45, 75], BREATH = 1.2, BEFORE = .22; // Sekunden: Vorlauf, so lange Musik, so lange Pause, Luft holen am Anfang und vor einem großen Moment

// solo spielt die großen Momente, hush(von, bis) lässt so lange alles andere schweigen, hush(null) hebt das auf.
export function createBand(instruments, rnd = Math.random, solo = instruments, hush = () => {}) {
  let theme = null, bar = 0, cycle = 0, next = 0, resting = 0, playedSince = 0, beat = .7;
  const perform = (notes, at, players = instruments) => { for (const note of notes) players[note.voice]({ ...note, at: at + note.at * beat + rnd() * .008, length: note.length * beat }); };
  function begin(wanted, at, from = 0) { theme = wanted; bar = 0; cycle = from; next = at; playedSince = at; resting = 0; }

  return {
    get theme() { return theme; },
    get resting() { return resting > 0; },
    // Jedes Bild: schreibt den nächsten Takt, sobald er fast dran ist. lage siehe komponist.js, dazu thema und film (ohne Pausen).
    update(now, lage) {
      const { thema, film } = lage;
      if (!thema) return;
      if (!theme) begin(thema, now + (THEMES[thema].song ? .15 : BREATH));
      if (resting) {
        if (now < resting && thema === theme && !film) return;
        begin(thema, now + .2, 1 + (cycle % 3));
      }
      // Der Zeitsprung wartet nicht auf den nächsten Takt, nur auf den nächsten Schlag.
      if (thema !== theme && THEMES[thema].rushing) { hush(null); begin(thema, next > now ? next - Math.floor((next - now - .02) / beat) * beat : now + .05); }
      if (next < now) next = now + .05; // nach einem Aussetzer nicht aufholen
      if (now < next - AHEAD) return;
      const at = next;
      if (thema !== theme) {
        beat = 60 / tempoOf(theme, lage);
        const { beats } = THEMES[theme];
        perform(composeBridge(theme, thema, lage), at);
        begin(thema, at + beats * beat);
        return;
      }
      beat = 60 / tempoOf(theme, lage);
      const { beats } = THEMES[theme];
      if (!film && bar === 0 && at - playedSince > PLAY && !(lage.spannung > 0)) {
        perform(composeEnd(theme, lage), at);
        resting = at + beats * beat + REST[0] + rnd() * (REST[1] - REST[0]);
        return;
      }
      perform(composeBar(theme, bar, cycle, lage, rnd), at);
      next = at + beats * beat;
      if (++bar === BARS) { bar = 0; cycle++; }
    },
    // Ein großer Moment. Danach beginnt das Thema des Ortes von vorn. Liefert, nach wie vielen Sekunden er ausklingt.
    fanfare(what, now, lage) {
      const { tempo, total, notes } = composeFanfare(what, lage.thema, lage), at = now + BEFORE, before = beat;
      beat = 60 / tempo;
      const end = at + total * beat;
      perform(notes, at, solo);
      beat = before;
      hush(now, end - .1);
      begin(lage.thema, end);
      return end - now;
    },
    // Kommentar zum Geschehen, auf der nächsten halben Zählzeit.
    phrase(what, now, lage) {
      if (!theme) return;
      const half = beat / 2, playing = !resting && next > now, at = playing ? next - Math.floor((next - now - .02) / half) * half : now + .03;
      perform(composePhrase(what, theme, lage), at);
    },
  };
}
