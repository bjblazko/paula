// Spielt das Spiel auf nachgestellten Handys und Tablets durch: nur mit dem Finger, in einem unsichtbaren Chrome.
// Aufruf: node werkzeuge/geraete.mjs [Bilderordner] [Gerät ...]. Braucht Google Chrome und den laufenden Server (npm start).
// Es ersetzt keinen Test auf dem echten Gerät: Safari und langsame Grafikkarten lassen sich so nicht nachstellen.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', PAGE = process.env.SEITE ?? 'http://127.0.0.1:8123/', LANGUAGE = process.env.SPRACHE ?? 'de';
// Sichtbare Fläche im Browser in CSS-Pixeln, ohne Adressleiste. slow: Bremse für den Prozessor.
const DEVICES = {
  'iphone-hoch': { width: 390, height: 664, scale: 3, slow: 2, gl: true }, 'iphone-quer': { width: 750, height: 340, scale: 3, slow: 2, gl: true },
  'edge60-hoch': { width: 407, height: 780, scale: 3, slow: 2 }, 'fire8-quer': { width: 961, height: 520, scale: 1.33, slow: 4, gl: true }, 'fire8-hoch': { width: 601, height: 880, scale: 1.33, slow: 4, gl: true },
  'ipad-quer': { width: 1080, height: 740, scale: 2, slow: 1, gl: true }, 'ipad-hoch': { width: 810, height: 1010, scale: 2, slow: 1, gl: true }, macbook: { width: 1440, height: 800, scale: 1, slow: 1 },
};
const [folder = join(tmpdir(), 'paula-geraete'), ...wanted] = process.argv.slice(2), pause = (ms) => new Promise((done) => setTimeout(done, ms));
mkdirSync(folder, { recursive: true });

async function openBrowser(profile) {
  const port = 9300 + Math.floor(Math.random() * 600), chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    await pause(250);
    try { return { chrome, page: (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(({ type }) => type === 'page') }; } catch { /* startet noch */ }
  }
  throw new Error('Chrome antwortet nicht');
}

async function connect(url, errors) {
  const socket = new WebSocket(url), waiting = new Map();
  let number = 0;
  await new Promise((done) => { socket.onopen = done; });
  socket.onmessage = ({ data }) => {
    const { id, result, method, params } = JSON.parse(data);
    if (id) waiting.get(id)(result);
    else if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    else if (method === 'Runtime.consoleAPICalled' && params.type === 'error') errors.push(params.args.map((a) => a.description ?? a.value).join(' '));
  };
  return (method, params = {}) => new Promise((done) => { waiting.set(++number, done); socket.send(JSON.stringify({ id: number, method, params })); });
}

async function check(name) {
  const { width, height, scale, slow, gl } = DEVICES[name], errors = [], problems = [], profile = mkdtempSync(join(tmpdir(), 'paula-')), { chrome, page } = await openBrowser(profile), began = Date.now();
  try {
    const send = await connect(page.webSocketDebuggerUrl, errors), read = async (expression) => { const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (exceptionDetails) throw new Error(`${expression}: ${exceptionDetails.exception?.description}`); return result.value; };
    const until = async (what, expression, seconds = 25) => { for (let i = 0; i < seconds * 10; i++) { if (await read(expression)) return true; await pause(100); } problems.push(`wartet vergeblich: ${what}`); return false; };
    const touch = (type, x, y) => send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const tapAt = async (x, y) => { await touch('touchStart', x, y); await pause(60); await touch('touchEnd'); await pause(150); };
    const drag = async ([x, y], [toX, toY]) => { await touch('touchStart', x, y); for (let i = 1; i <= 8; i++) { await pause(30); await touch('touchMove', x + (toX - x) * i / 8, y + (toY - y) * i / 8); } await pause(60); await touch('touchEnd'); await pause(150); };
    // Hält ein Ding kurz über das Ziel, macht ein Bild und lässt es dann daneben los.
    const hold = async ([x, y], [toX, toY], title) => { await touch('touchStart', x, y); await pause(60); await touch('touchMove', toX - 40, toY + 25); await pause(300); await picture(title); await touch('touchMove', x, y); await pause(60); await touch('touchEnd'); await pause(150); };
    const tap = async (selector) => { const at = await read(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e||e.disabled)return null;e.scrollIntoView({block:'nearest'});const b=e.getBoundingClientRect();return b.width?[b.x+b.width/2,b.y+b.height/2]:null})()`); if (at) await tapAt(...at); else problems.push(`nicht antippbar: ${selector}`); };
    const picture = async (title) => writeFileSync(join(folder, `${name}-${title}.png`), Buffer.from((await send('Page.captureScreenshot')).data, 'base64'));
    const layout = async (where) => { for (const text of await read(`[...document.querySelectorAll('main button, main a, #menue[open] button')].filter(e=>e.getClientRects().length&&(!document.querySelector('#menue').open||e.closest('#menue'))).flatMap(e=>{const b=e.getBoundingClientRect(),out=[],n=e.id||e.textContent;if(b.left<-1||b.right>innerWidth+1||(!e.closest('#menue')&&(b.top<-1||b.bottom>innerHeight+1)))out.push(n+' außerhalb');if(b.height<43)out.push(n+' zu niedrig: '+b.height);if(e.scrollWidth>e.clientWidth+1)out.push(n+' abgeschnitten');return out})`)) problems.push(`${where}: ${text}`); };
    const onStage = (hands) => read(`(()=>{const b=document.querySelector('.stage').getBoundingClientRect();return ${JSON.stringify(hands)}.map(([x,y])=>[b.x+x*b.width,b.y+y*b.height])})()`);

    await send('Runtime.enable'); await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: name !== 'macbook' });
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Emulation.setCPUThrottlingRate', { rate: slow });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `${gl ? 'Object.defineProperty(navigator,"gpu",{value:undefined});' : ''}try{localStorage.setItem('paula-sprache','${LANGUAGE}')}catch{}` });
    await send('Page.navigate', { url: `${PAGE}?pruefung` });
    await until('Start', 'document.body?.dataset.ready==="true"', 60);
    const start = Date.now() - began;
    await pause(1500); await layout('Titel'); await picture('1-titel');
    await tap('#menue-auf'); await layout('Menü'); await picture('2-menue');
    await tap('[data-seite=einstellungen]'); await layout('Einstellungen'); await picture('3-einstellungen');
    await tap('#menue-zurueck'); await tap('#seite-haupt [data-schliessen]');
    await tap('#begin'); await until('Film', 'paula.story.step==="wald"'); await pause(2500); await layout('Film'); await picture('4-film');

    // Alle Aufgaben mit dem Finger lösen.
    for (const task of ['hin', 'lampe', 'rad', 'zahnrad', 'hebel']) {
      if (await read('paula.story.isFilm')) await tap('#skip');
      if (!await until(`Aufgabe ${task}`, `paula.story.step===${JSON.stringify(task)}`)) break;
      await pause(900);
      if (task === 'rad') { await layout('Aufgabe'); await picture('5-aufgabe'); }
      const hands = await onStage(await read('paula.story.hands'));
      if (hands.length > 1) { if (task === 'zahnrad') await hold(...hands, '5b-in-der-hand'); await drag(...hands); } else await tapAt(...hands[0]);
      await until(`${task} gelöst`, `paula.story.step!==${JSON.stringify(task)}`, 12);
    }
    await tap('#skip');
    await until('Tal', '!paula.story.active'); await pause(2500); await layout('Tal'); await picture('6-bauen');

    // Einen Balken ziehen, dann Beispiel, losgehen, drüben umhergehen.
    const beams = await read('paula.game.design.length'), nodes = await read(`[...document.querySelectorAll('#plan .node')].map(e=>{const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})`), gap = nodes.length > 9 ? Math.hypot(nodes[8][0] - nodes[7][0], nodes[8][1] - nodes[7][1]) : 0;
    if (gap) { await drag(nodes[9], nodes[16]); if (await read('paula.game.design.length') !== beams + 1) problems.push('Balken ließ sich nicht ziehen'); } else problems.push('kein Bauplan');
    await tap('#example'); await pause(500); await picture('7-beispiel');
    // Von allein geht niemand los, erst ein Tippen ans andere Ufer schickt Paula hinüber.
    const home = await read('paula.game.position.x'); await pause(700); if (Math.abs(await read('paula.game.position.x') - home) > .1) problems.push('Paula geht ohne Antippen los');
    const [across] = await onStage([await read('paula.game.onScreen(7.7,0)')]); if (across[0] < 0 || across[0] > width || across[1] < 0 || across[1] > height) problems.push('das andere Ufer liegt außerhalb des Bildes');
    await tapAt(...across); await pause(1600); await picture('7b-unterwegs');
    await until('drüben', 'paula.game.phase==="geschafft"', 30); await picture('8-drueben');
    const before = await read('[paula.game.position.x,paula.game.position.z]'); await tapAt(...(await onStage([[.62, .3]]))[0]); await pause(300); await picture('9-antippen'); await pause(2200);
    const after = await read('[paula.game.position.x,paula.game.position.z]'), walked = Math.hypot(after[0] - before[0], after[1] - before[1]);
    if (walked < 1) problems.push(`Antippen bewegt Paula nicht (${walked.toFixed(2)})`);

    // Ein Kapitel zurück, erst mit Brücke, dann alles zurücksetzen.
    await tap('#menue-auf'); await tap('#zurueck'); await layout('Sprung'); await picture('10-sprung'); await tap('#sprung-behalten'); await until('voriges Kapitel', 'paula.story.step==="maschine"', 5);
    if (await read('paula.game.design.length') < 10) problems.push('Brücke ging beim Springen verloren');
    await tap('#menue-auf'); await tap('#zurueck'); await tap('#sprung-neu'); await until('noch ein Kapitel zurück', 'paula.story.step==="schlaeft"', 5);
    if (await read('paula.game.design.length') !== 6) problems.push('Zurücksetzen wirkte nicht');
    const speed = await read(`new Promise(d=>{let n=0;const a=performance.now(),f=()=>{n++;performance.now()-a<3000?requestAnimationFrame(f):d(Math.round(n/3))};requestAnimationFrame(f)})`);

    // Entwicklermodus vom Menü aus.
    await tap('#menue-auf'); await tap('[data-seite=einstellungen]'); await tap('[data-entwicklung=an]'); await tap('#menue [data-schliessen]'); await pause(800); await layout('Studio'); await picture('11-studio');
    const wide = await read('document.documentElement.scrollWidth-innerWidth'); if (wide > 1) problems.push(`Seite ${wide}px zu breit`);
    for (const area of ['landschaft', 'figur']) { await read(`location.hash='studio/${area}'`); await pause(1800); await picture(`12-${area}`); }
    return { name, start, gap: Math.round(gap), speed, quality: await read('paula.settings.stufe'), problems, errors };
  } catch (error) { return { name, problems: [...problems, error.stack], errors }; } finally {
    chrome.kill();
    await pause(400);
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}

let failed = false;
for (const name of wanted.length ? wanted : Object.keys(DEVICES)) {
  const { start, gap, speed, quality, problems, errors } = await check(name);
  failed ||= Boolean(problems.length + errors.length);
  console.log(`${problems.length + errors.length ? '✖' : '✔'} ${name}: Start ${start} ms, Punktabstand ${gap} px, ${speed} Bilder/s, Qualität ${quality}`);
  for (const text of [...problems, ...new Set(errors)]) console.log(`    ${text}`);
}
process.exit(failed ? 1 : 0);
