// Die Instrumente: Spieluhr, gezupfte Saite, Flöte, Fläche, Bass und Ticken. Alles wird im Browser berechnet.
const hertz = (pitch) => 440 * 2 ** ((pitch - 69) / 12);

export function createInstruments(ctx, out) {
  const strings = new Map();
  const envelope = (at, loud, attack, length) => {
    const node = ctx.createGain();
    node.gain.setValueAtTime(.0001, at);
    node.gain.exponentialRampToValueAtTime(Math.max(loud, .0002), at + attack);
    node.gain.exponentialRampToValueAtTime(.0001, at + attack + length);
    node.connect(out);
    return node;
  };
  function wave(type, frequency, at, until, to, detune = 0) {
    const tone = ctx.createOscillator();
    tone.type = type;
    tone.frequency.value = frequency;
    tone.detune.value = detune;
    tone.connect(to);
    tone.start(at);
    tone.stop(until);
    return tone;
  }
  // Eine Saite: ein kurzes Rauschen kreist und wird bei jeder Runde weicher (Karplus und Strong).
  function string(pitch) {
    if (strings.has(pitch)) return strings.get(pitch);
    const rate = ctx.sampleRate, exact = rate / hertz(pitch) - .5, period = Math.floor(exact), slide = exact - period, buffer = ctx.createBuffer(1, Math.floor(rate * 1.7), rate), data = buffer.getChannelData(0);
    let soft = 0;
    for (let i = 0; i < period; i++) data[i] = soft = soft * .55 + (Math.random() * 2 - 1) * .45;
    for (let i = period + 2; i < data.length; i++) { const near = (k) => data[i - period - k]; data[i] = .4985 * ((near(0) + near(1)) * (1 - slide) + (near(1) + near(2)) * slide); }
    for (let i = 0; i < 2000; i++) data[data.length - 1 - i] *= i / 2000;
    strings.set(pitch, buffer);
    return buffer;
  }

  return {
    spieluhr({ at, pitch, loud }) {
      const f = hertz(pitch);
      for (const [ratio, share, length] of [[1, .3, 1.9], [2, .05, .9], [6.27, .035, .16]]) if (f * ratio < 15000) wave('sine', f * ratio, at, at + length + .02, envelope(at, share * loud, .003, length));
    },
    zupfe({ at, pitch, loud }) {
      const source = ctx.createBufferSource(), volume = ctx.createGain();
      source.buffer = string(pitch);
      volume.gain.value = loud * .75;
      source.connect(volume).connect(out);
      source.start(at);
    },
    floete({ at, length, pitch, loud }) {
      const f = hertz(pitch), long = Math.max(length * .95, .2), node = ctx.createGain(), shake = ctx.createOscillator(), depth = ctx.createGain();
      node.gain.setValueAtTime(0, at);
      node.gain.linearRampToValueAtTime(loud * .2, at + .09);
      node.gain.setTargetAtTime(0, at + long, .09);
      node.connect(out);
      shake.frequency.value = 4.6;
      depth.gain.setValueAtTime(0, at);
      depth.gain.linearRampToValueAtTime(f * .005, at + .6);
      shake.connect(depth);
      shake.start(at);
      shake.stop(at + long + .6);
      depth.connect(wave('triangle', f, at, at + long + .6, node).frequency);
    },
    flaeche({ at, length, pitch, loud }) {
      const filter = ctx.createBiquadFilter(), node = ctx.createGain(), until = at + length + 1.6;
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      node.gain.setValueAtTime(0, at);
      node.gain.linearRampToValueAtTime(loud * .075, at + Math.min(length * .4, 1));
      node.gain.setTargetAtTime(0, at + length, .4);
      filter.connect(node).connect(out);
      for (const detune of [-7, 6]) wave('sawtooth', hertz(pitch), at, until, filter, detune);
    },
    bass({ at, length, pitch, loud }) { wave('triangle', hertz(pitch), at, at + length + .5, envelope(at, loud * .3, .015, length + .4)); },
    tick({ at, pitch, loud }) { wave('sine', hertz(pitch + 36), at, at + .07, envelope(at, loud * .13, .001, .05)); },
  };
}
