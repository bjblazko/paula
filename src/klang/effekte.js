// Einzelne Geräusche, jedes ein kleines Rezept aus Tönen und Rauschen. { laut, weit } sind von 0 bis 1.
export function createEffects(ctx, out, noises, rnd = Math.random) {
  const between = (a, b) => a + rnd() * (b - a);
  function place(pan) { const side = ctx.createStereoPanner?.(); if (!side) return out; side.pan.value = pan; side.connect(out); return side; }
  // Ein Ton: Tonhöhe von f nach to, klingt in length aus.
  function tone(f, length, loud, { at = 0, to = f, type = 'sine', attack = .003, target = out } = {}) {
    const osc = ctx.createOscillator(), volume = ctx.createGain(), start = ctx.currentTime + at;
    osc.type = type;
    osc.frequency.setValueAtTime(f, start);
    if (to !== f) osc.frequency.exponentialRampToValueAtTime(to, start + length);
    volume.gain.setValueAtTime(.0001, start);
    volume.gain.exponentialRampToValueAtTime(Math.max(loud, .0002), start + attack);
    volume.gain.exponentialRampToValueAtTime(.0001, start + attack + length);
    osc.connect(volume).connect(target);
    osc.start(start);
    osc.stop(start + attack + length + .02);
  }
  // Ein Stoß Rauschen durch einen Filter, der von f nach to wandert.
  function hiss(f, length, loud, { at = 0, to = f, q = 1, type = 'bandpass', attack = .003, dark = false, target = out } = {}) {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), volume = ctx.createGain(), start = ctx.currentTime + at;
    Object.assign(source, { buffer: noises[dark ? 'dunkel' : 'hell'], loop: true });
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(f, start);
    if (to !== f) filter.frequency.exponentialRampToValueAtTime(to, start + length);
    volume.gain.setValueAtTime(.0001, start);
    volume.gain.exponentialRampToValueAtTime(Math.max(loud, .0002), start + attack);
    volume.gain.exponentialRampToValueAtTime(.0001, start + attack + length);
    source.connect(filter).connect(volume).connect(target);
    source.start(start, rnd() * 4);
    source.stop(start + attack + length + .02);
  }
  const wood = (f, loud, at = 0) => { tone(f, .09, loud, { at }); tone(f * 2.7, .04, loud * .4, { at }); hiss(f * 5, .025, loud * .8, { at }); };
  const metal = (f, loud, at = 0, length = .5) => [[1, 1, 1], [2.41, .5, .6], [3.9, .3, .35], [6.7, .15, .2]].forEach(([ratio, share, long]) => tone(f * ratio, length * long, loud * share, { at }));

  const RECIPES = {
    klick() { wood(900, .16); tone(2400, .03, .06, { at: .05 }); },
    // Hebel: Raste, Raste, Feder, schwerer Anschlag
    hebel() { for (const at of [0, .07, .13]) metal(between(620, 700), .05, at, .06); hiss(500, .22, .1, { at: .05, to: 1400, q: 3 }); tone(95, .3, .4, { at: .24, to: 55 }); metal(210, .12, .24, .5); hiss(180, .15, .3, { at: .24, dark: true }); },
    zahnrad() { metal(480, .14, 0, .35); wood(260, .2, .02); for (let i = 0; i < 7; i++) metal(between(900, 1100), .035, .22 + i * .09, .05); },
    zahn({ laut = .5 }) { metal(between(1250, 1500), .022 * laut, 0, .05); wood(420, .02 * laut); },
    klack() { wood(320, .28); metal(700, .07, .03, .2); wood(240, .2, .12); },
    plumps() { hiss(900, .3, .12, { to: 200 }); tone(120, .3, .5, { at: .38, to: 48 }); hiss(300, .25, .35, { at: .38, dark: true }); wood(300, .12, .52); },
    piep() { [620, 780, 1040].forEach((f, i) => { tone(f, .16, .1, { at: i * .16, to: f * 1.12, type: 'triangle' }); tone(f * 2, .1, .02, { at: i * .16 }); }); },
    sprung() { for (const ratio of [1, 1.51, 2.02]) tone(90 * ratio, 4.4, .13, { to: 810 * ratio, attack: .6 }); hiss(200, 4.2, .22, { to: 5200, q: 1.5, attack: 1.8 }); },
    balken() { wood(between(330, 400), .3); wood(between(250, 290), .22, .1); },
    weg() { wood(between(420, 480), .18); hiss(1200, .12, .08, { at: .03, to: 600 }); },
    knacks() { hiss(2400, .09, .5, { to: 700, q: .6 }); hiss(1500, .14, .35, { at: .05, to: 300 }); tone(170, .18, .3, { to: 70 }); wood(between(220, 420), .25, .13); },
    // Knarren: viele kleine Rucke, die durch das Holz klingen
    knarren({ laut = .5 }) { let at = 0; const f = between(380, 620); for (let i = 0; i < 16; i++) { hiss(f * (1 + i * .02), .018, .16 * laut, { at, q: 14 }); at += between(.012, .03) * (1 + Math.abs(i - 8) * .08); } },
    platsch() { hiss(900, .5, .5, { to: 350, q: .5 }); hiss(3500, .7, .2, { at: .05, to: 1200, q: .5 }); tone(150, .25, .3, { to: 60 }); for (let i = 0; i < 9; i++) { const f = between(350, 900); tone(f, .07, .07, { at: .25 + rnd() * .7, to: f * 1.7 }); } },
    gluckern({ laut = .5 }) { const f = between(300, 760); tone(f, .09, .035 * laut, { to: f * between(1.3, 1.9), attack: .012, target: place(between(-.6, .6)) }); },
    tropfen({ laut = .5 }) { const f = between(1300, 3600); tone(f, .025, .03 * laut, { to: f * 1.4, target: place(between(-.8, .8)) }); },
    knistern({ laut = .5 }) { hiss(between(1400, 4200), .012, between(.04, .16) * laut, { q: 2 }); if (rnd() < .3) hiss(900, .02, .12 * laut, { at: .03 }); },
    schritt({ boden = 'gras', laut = 1 }) {
      if (boden === 'holz') { wood(between(170, 215), .13 * laut); return; }
      if (boden === 'stein') { hiss(between(700, 900), .04, .08 * laut); tone(110, .05, .08 * laut); return; }
      hiss(between(1700, 2400), .07, .035 * laut, { q: .7, attack: .015 }); tone(85, .05, .06 * laut);
    },
    // Das Licht eines Baums zischt und knistert wie eine nasse Wunderkerze.
    zischen({ laut = .5 }) { hiss(5200, .4, .62 * laut, { to: 1700, q: .8, attack: .02 }); hiss(8200, .16, .36 * laut, { to: 5000, q: 1.4 }); for (let i = 0; i < 7; i++) hiss(between(2400, 6400), .014, .3 * laut * rnd(), { at: rnd() * .4, q: 2 }); tone(1500, .3, .05 * laut, { to: 420, type: 'triangle' }); },
    // Ein letztes Aufzischen, der Ton sinkt weg, dann ein dumpfer Schlag und fallende Funken.
    erloeschen() {
      hiss(6500, 1.7, .5, { to: 240, q: .7, attack: .05 });
      for (const [f, loud] of [[880, .1], [1108, .07], [1318, .06]]) tone(f, 1.5, loud, { to: f / 7, type: 'triangle', attack: .03 });
      tone(76, 1.7, .55, { at: .5, to: 32, attack: .02 }); hiss(170, 1.1, .35, { at: .5, to: 60, dark: true, type: 'lowpass' });
      for (let i = 0; i < 13; i++) { const f = between(1900, 3900); tone(f, .3, .022 * (1 - i / 15), { at: .8 + i * .17 + rnd() * .1, to: f * .8, target: place(between(-.7, .7)) }); }
    },
    // Die Maschine läuft an: tiefes Brummen, das steigt, dazu Rütteln.
    anlaufen() { for (const ratio of [1, 1.5, 2.01]) tone(42 * ratio, 8, .16, { to: 250 * ratio, attack: 2.4, type: 'triangle' }); hiss(120, 8, .2, { to: 1400, q: 1.2, attack: 3 }); for (let i = 0; i < 26; i++) metal(between(300, 700), .03 + i * .001, .8 + i * .26 + rnd() * .08, .06); },
    // Der Wirbel im Baum: ein kreisendes Rauschen, das steigt, und eine Tonleiter, die immer schneller wird.
    wirbel() {
      hiss(260, 3, .3, { to: 2600, q: 1.6, attack: 1.4 });
      for (let i = 0, at = 0; i < 20; i++) { hiss(700 + i * 90, .16, .05 + i * .008, { at, q: 3, attack: .05, target: place(i % 2 ? .7 : -.7) }); tone(330 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + (i / 5 | 0) * .5), .3, .05, { at, type: 'triangle' }); at += .26 * (1 - i * .035); }
      tone(70, 2.6, .2, { to: 210, attack: 1.2 });
    },
    donner({ nah = .5 }) { const at = .3 + (1 - nah) * 2.4; if (nah > .6) hiss(1600, .25, .4 * nah, { at, to: 300, q: .4 }); hiss(260, 3.4, .9 * (.4 + nah * .6), { at: at + .04, to: 60, type: 'lowpass', dark: true, attack: .08 }); hiss(150, 2.8, .7 * (.3 + nah * .5), { at: at + between(.6, 1.1), to: 50, type: 'lowpass', dark: true, attack: .4 }); },
    vogel({ weit = .5 }) {
      const target = place(between(-.8, .8)), loud = .035 * (1.1 - weit), f = between(2300, 3700), kind = rnd() * 3 | 0;
      if (kind === 0) for (let i = 0; i < 3 + rnd() * 4; i++) tone(f, .07, loud, { at: i * .13, to: f * 1.25, attack: .01, target });
      else if (kind === 1) { tone(f, .22, loud, { to: f * .78, attack: .03, target }); tone(f * .84, .3, loud, { at: .3, to: f * .7, attack: .03, target }); }
      else for (let i = 0; i < 9; i++) tone(f * (i % 2 ? 1.12 : 1), .035, loud * .8, { at: i * .055, attack: .008, target });
    },
    grille({ weit = .5 }) { const target = place(between(-.9, .9)), f = between(3900, 4600); for (let i = 0; i < 4; i++) tone(f, .035, .011 * (1.2 - weit), { at: i * .06, attack: .012, target }); },
    eule() { const target = place(between(-.7, .7)); for (const [at, length] of [[0, .3], [.75, .14], [1, .5]]) tone(390, length, .045, { at, to: 350, attack: .07, target }); },
    glocke() { for (const [ratio, share, length] of [[1, .5, 1.6], [2.01, .28, 1.1], [2.76, .2, .8], [5.4, .08, .4]]) tone(880 * ratio, length, share * .22); },
  };
  return (name, options = {}) => RECIPES[name](options);
}
