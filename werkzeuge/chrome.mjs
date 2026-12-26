// Startet ein unsichtbares Chrome und spricht mit ihm. Für geraete.mjs und klangprobe.mjs.
import { spawn } from 'node:child_process';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', pause = (ms) => new Promise((done) => setTimeout(done, ms));

export async function openBrowser(profile) {
  const port = 9300 + Math.floor(Math.random() * 600), chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    await pause(250);
    try { return { chrome, page: (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(({ type }) => type === 'page') }; } catch { /* startet noch */ }
  }
  throw new Error('Chrome antwortet nicht');
}

export async function connect(url, errors) {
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
