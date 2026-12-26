// Rechnet Musik und Geräusche ohne Lautsprecher aus, misst die Lautstärke und schreibt Hörproben.
// Aufruf: node werkzeuge/klangprobe.mjs [Ordner] [Probe ...]. Braucht Google Chrome und den laufenden Server (npm start).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { connect, openBrowser } from './chrome.mjs';

const [folder = join(tmpdir(), 'paula-klang'), ...wanted] = process.argv.slice(2), PAGE = process.env.SEITE ?? 'http://127.0.0.1:8123/', RATE = 44100;
const OUT = { draussen: 1, wind: .3 }, IN = { draussen: 0, feuer: .8 };
// Je Probe: [ab Sekunde, Lage, Geräusch oder Kommentar]
const PROBEN = {
  titel: [[0, { ...OUT, thema: 'titel', wald: 1, nacht: .6, bach: .4, film: true }]],
  wald: [[0, { ...OUT, thema: 'wald', wald: 1, nacht: .8, bach: .4, film: true }]],
  werkstatt: [[0, { ...IN, thema: 'werkstatt', nacht: 1 }], [10, { ...IN, thema: 'werkstatt', nacht: 0, drehen: .15 }, 'klick'], [18, null, 'zahnrad'], [22, null, 'hebel'], [23, { ...IN, thema: 'zeit', kraft: 1, drehen: 1.15 }, 'sprung']],
  erloeschen: [[0, { ...OUT, thema: 'wald', wald: 1, nacht: .8, bach: .4, film: true }], [6, null, 'zischen'], [8, { ...OUT, thema: 'wald', wald: 1, nacht: .8, bach: .3, film: true, stille: true }, 'zischen'], [9, null, 'zischen'], [11, null, 'erloeschen']],
  zeitsprung: [[0, { ...IN, thema: 'werkstatt', nacht: 0, film: true }], [4, { ...IN, thema: 'zeit', kraft: 1, drehen: 1.15, film: true }, 'anlaufen'], [14, { draussen: 0, thema: 'zeit', film: true }, 'sprung']],
  momente: [[0, { ...IN, thema: 'werkstatt', nacht: 0, film: true }], [5, null, '!staunen'], [13, null, '!tusch'], [19, null, '!froh'], [24, { ...OUT, thema: 'tal' }, '!ankunft']],
  tal: [[0, { ...OUT, thema: 'tal', bach: .6, bauen: 1 }, 'balken'], [12, { ...OUT, thema: 'tal', bach: .8, spannung: .8 }, 'knarren'], [20, { ...OUT, thema: 'tal', bach: .8 }, 'knacks'], [21, null, 'platsch'], [24, null, 'schritt']],
  gewitter: [[0, { ...OUT, thema: 'tal', wind: 1, regen: 1, bach: .5 }], [8, null, 'donner'], [18, null, 'donner']],
  nur_geraeusche: [[0, { ...OUT, wind: .3, bach: .5 }]],
};
const render = async (plan, seconds, rate, music) => {
  const { createDesk } = await import(new URL('src/klang/klang.js', document.baseURI)), ctx = new OfflineAudioContext(2, seconds * rate, rate), desk = createDesk(ctx), queue = [...plan];
  let lage = plan[0][1];
  const tick = (t) => {
    while (queue.length && queue[0][0] <= t) { const [, next, name] = queue.shift(); lage = next ?? lage; if (name?.startsWith('!')) desk.band.fanfare(name.slice(1), t, lage); else if (name) desk.effect(name, { nah: .8 }); }
    desk.update(t, lage, { musik: music, geraeusche: 1 });
  };
  for (let t = 0; t < seconds; t += .1) ctx.suspend(t).then(() => { tick(ctx.currentTime); ctx.resume(); });
  const sound = await ctx.startRendering(), channels = [0, 1].map((i) => sound.getChannelData(i)), loud = [];
  for (let s = 0; s < seconds; s++) { let sum = 0; for (let i = s * rate; i < (s + 1) * rate; i++) sum += channels[0][i] ** 2; loud.push(Math.round(10 * Math.log10(sum / rate + 1e-9))); }
  let peak = 0, text = '';
  const pcm = new Int16Array(channels[0].length * 2);
  for (let i = 0; i < channels[0].length; i++) for (const c of [0, 1]) { const v = channels[c][i]; peak = Math.max(peak, Math.abs(v)); pcm[i * 2 + c] = Math.max(-1, Math.min(1, v)) * 32767; }
  const bytes = new Uint8Array(pcm.buffer);
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return { peak, loud, pcm: btoa(text) };
};
function wav(pcm) {
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36); head.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([head, pcm]);
}

mkdirSync(folder, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'paula-')), { chrome, page } = await openBrowser(profile), errors = [];
let failed = false;
try {
  const send = await connect(page.webSocketDebuggerUrl, errors);
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: `${PAGE}?ort=werkstatt` });
  await new Promise((done) => setTimeout(done, 3000));
  for (const name of wanted.length ? wanted : Object.keys(PROBEN)) {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: `(${render})(${JSON.stringify(PROBEN[name])}, ${name === 'titel' ? 45 : 30}, ${RATE}, ${name === 'nur_geraeusche' ? 0 : 1})`, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) { failed = true; console.log(`✖ ${name}: ${exceptionDetails.exception?.description}`); continue; }
    const { peak, loud, pcm } = result.value, bad = peak > .98 || Math.max(...loud) > -10;
    failed ||= bad;
    writeFileSync(join(folder, `${name}.wav`), wav(Buffer.from(pcm, 'base64')));
    console.log(`${bad ? '✖' : '✔'} ${name}: Spitze ${peak.toFixed(2)}, Lautstärke je Sekunde in dB ${loud.join(' ')}`);
  }
  for (const text of errors) { failed = true; console.log(text); }
} finally { chrome.kill(); await new Promise((done) => setTimeout(done, 400)); rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); }
process.exit(failed ? 1 : 0);
