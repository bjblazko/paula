// Dauergeräusche aus gefiltertem Rauschen (Wind, Regen, Bach, Feuer, Maschine) und Tiere, die ab und zu rufen.
const SECONDS = 5, LOOPS = {
  // Name: [Filter, Frequenz, Güte, Lautstärke, dunkles Rauschen]
  wind: ['bandpass', 380, .8, .85, true], laub: ['highpass', 2600, .3, .05, false], regen: ['bandpass', 3200, .35, .19, false], guss: ['lowpass', 700, .3, .2, true], bach: ['bandpass', 900, .7, .22, false], feuer: ['lowpass', 240, .4, .22, true],
};
const clamp = (v) => Math.min(Math.max(v, 0), 1);

export function makeNoise(ctx, dark) {
  const { sampleRate: rate } = ctx, length = rate * SECONDS, blend = rate / 2, raw = new Float32Array(length + blend), buffer = ctx.createBuffer(1, length, rate), data = buffer.getChannelData(0);
  let low = 0;
  for (let i = 0; i < raw.length; i++) { const white = Math.random() * 2 - 1; low = low * .985 + white * .06; raw[i] = dark ? low * 1.7 : white * .5; }
  // Anfang und Ende gehen ineinander über, damit die Schleife nicht knackt.
  for (let i = 0; i < length; i++) data[i] = i < blend ? raw[i] * Math.sqrt(i / blend) + raw[length + i] * Math.sqrt(1 - i / blend) : raw[i];
  return buffer;
}

export function createAmbience(ctx, out, effect, noises, rnd = Math.random) {
  const loops = {}, waits = {};
  for (const [name, [type, frequency, q, , dark]] of Object.entries(LOOPS)) {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), volume = ctx.createGain();
    Object.assign(source, { buffer: noises[dark ? 'dunkel' : 'hell'], loop: true });
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    volume.gain.value = 0;
    source.connect(filter).connect(volume).connect(out);
    source.start(0, rnd() * SECONDS);
    loops[name] = { filter, volume };
  }
  // Das Summen der Zeitmaschine steigt mit ihrer Kraft.
  const hum = ctx.createGain(), tones = [1, 1.5, 2.01].map((ratio, i) => { const tone = ctx.createOscillator(); tone.type = i ? 'sine' : 'triangle'; tone.frequency.value = 55 * ratio; tone.connect(hum); tone.start(); return [tone, ratio]; });
  hum.gain.value = 0;
  hum.connect(out);

  const level = (name, amount, now, frequency) => {
    loops[name].volume.gain.setTargetAtTime(clamp(amount) * LOOPS[name][3], now, .5);
    if (frequency) loops[name].filter.frequency.setTargetAtTime(frequency, now, .4);
  };
  // Ruft im Schnitt alle every Sekunden, aber nie im gleichen Takt.
  function sometimes(name, wanted, every, now, options) {
    if (!wanted) { waits[name] = 0; return; }
    waits[name] ||= now + every * rnd();
    if (now < waits[name]) return;
    waits[name] = now + every * (.4 + rnd() * 1.2);
    effect(name, options?.() ?? {});
  }

  return {
    // draussen 0 oder 1, wald 0 oder 1, dazu wind, regen, schnee, nacht, bach (Nähe), feuer, kraft, drehen (Zahnräder)
    update(now, { draussen, wald = 0, wind = 0, regen = 0, schnee = 0, nacht = 0, bach = 0, feuer = 0, kraft = 0, drehen = 0 }) {
      const gust = .55 + .3 * Math.sin(now * .31) + .25 * Math.sin(now * .83 + 1) * Math.sin(now * .13), muffled = 1 - .5 * schnee;
      level('wind', draussen * (.05 + wind * .75) * gust, now, 240 + 420 * wind * gust);
      level('laub', draussen * (.15 + wind) * gust * gust * muffled, now);
      level('regen', regen * (draussen ? 1 : .12), now, 2200 + 1800 * regen);
      level('guss', regen * regen * (draussen ? .8 : .3), now);
      level('bach', bach * muffled, now, 800 + 160 * Math.sin(now * 1.7) + 110 * Math.sin(now * 4.1));
      level('feuer', feuer * (.7 + .3 * Math.sin(now * 3.1) * Math.sin(now * 1.7)), now);
      hum.gain.setTargetAtTime(kraft * .05, now, .3);
      for (const [tone, ratio] of tones) tone.frequency.setTargetAtTime(55 * ratio * (1 + kraft * 1.2), now, .8);
      const quiet = draussen && regen < .15, day = nacht < .4;
      sometimes('vogel', quiet && day && schnee < .3, wald ? 5 : 7, now, () => ({ weit: rnd() }));
      sometimes('grille', quiet && nacht > .5 && schnee < .3, 2.4, now, () => ({ weit: rnd() }));
      sometimes('eule', quiet && wald && nacht > .5, 24, now);
      sometimes('gluckern', bach > .35, .9, now, () => ({ laut: bach }));
      sometimes('tropfen', regen > .1, .22 / Math.max(regen, .2), now, () => ({ laut: regen * (draussen ? 1 : .3) }));
      sometimes('knistern', feuer > .1, .45, now, () => ({ laut: feuer }));
      sometimes('zahn', drehen > 0, .5 / (1 + drehen * 6), now, () => ({ laut: .3 + .5 * drehen }));
    },
  };
}
