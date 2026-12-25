// Bedienfeld der Welt im Studio: Ort, Uhrzeit, Wetter, Licht und Bild.
import { element } from './figure-panel.js';
import { REGLER, WETTER } from '../landschaft/stimmung.js';
import { QUALITAET } from '../landschaft/wetter.js';

const TIMES = [['Morgen', 6.8], ['Mittag', 12], ['Abend', 17.4], ['Nacht', 23]];
const NAMES = { wolken: 'Wolken', regen: 'Regen', schnee: 'Schnee', nebel: 'Nebel', wind: 'Wind' };
const LIGHT = { schatten: 'Schatten', weich: 'Weiche Schatten', wolkenschatten: 'Wolkenschatten', ecken: 'Dunkle Ecken', leuchten: 'Leuchten', stufen: 'Licht in Stufen' };
const PICTURE = { kontur: 'Konturen', glatt: 'Kanten glätten', dunst: 'Dunst in der Ferne', sparsam: 'Paula halb so oft zeichnen' };
const QUALITY = { voll: 'Voll', sparsam: 'Sparsam' };
const clock = (h) => { const m = Math.round(h * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

// orte: { kennung: Name }, place: liest und setzt den aktuellen Ort.
export function buildControls(root, { settings, view, orte, place, onChange }) {
  const updates = [], change = (values) => { Object.assign(settings, values); refresh(); onChange(); };
  const button = (label, act, isOn) => {
    const el = element('button', { type: 'button', textContent: label });
    el.addEventListener('click', act);
    updates.push(() => el.setAttribute('aria-pressed', isOn()));
    return el;
  };
  const toggle = (target) => ([key, label]) => button(label, () => { target[key] = !target[key]; change({}); }, () => target[key]);
  function section(title, ...content) {
    const id = `titel-${title}`, box = element('div', {}, element('h2', { id, textContent: title }), ...content);
    box.setAttribute('role', 'group');
    box.setAttribute('aria-labelledby', id);
    root.append(box);
  }
  const choices = (...buttons) => element('div', { className: 'choices' }, ...buttons);
  function slider(label, max, step, read, write, format) {
    const input = element('input', { type: 'range', min: 0, max, step }), output = element('output');
    input.addEventListener('input', () => write(+input.value));
    updates.push(() => { input.value = read(); output.textContent = format(read()); });
    return element('label', {}, label, input, output);
  }

  section('Ort', choices(...Object.entries(orte).map(([id, name]) => button(name, () => { place.set(id); change({}); }, () => place.get() === id))));
  section('Tageszeit', choices(...TIMES.map(([label, stunde]) => button(label, () => change({ stunde }), () => Math.abs(settings.stunde - stunde) < .01)), toggle(view)(['ablauf', 'Zeit läuft'])),
    element('div', { className: 'sliders' }, slider('Uhrzeit', 23.95, .05, () => settings.stunde, (stunde) => change({ stunde }), clock)));
  section('Wetter', choices(...Object.entries(WETTER).map(([wetter, preset]) => button(preset.name, () => change({ wetter, ...Object.fromEntries(REGLER.map((k) => [k, preset[k]])) }), () => settings.wetter === wetter))),
    element('div', { className: 'sliders' }, ...REGLER.map((key) => slider(NAMES[key], 1, .01, () => settings[key], (v) => change({ [key]: v }), (v) => `${Math.round(v * 100)} %`))));
  section('Qualität', choices(...Object.entries(QUALITY).map(([id, name]) => button(name, () => change(QUALITAET[id]), () => Object.entries(QUALITAET[id]).every(([k, v]) => settings[k] === v)))));
  section('Licht', choices(...Object.entries(LIGHT).map(toggle(settings))));
  section('Bild', choices(...Object.entries(PICTURE).map(toggle(settings))));

  function refresh() { updates.forEach((update) => update()); }
  refresh();
  return { refresh };
}
