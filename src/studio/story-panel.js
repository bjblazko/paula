// Studio: springt zu einem Kapitel der Geschichte und öffnet Versuchsaufbauten, die nicht zum Spiel gehören.
import { element } from './figure-panel.js';

export function buildStoryPanel(root, chapters, onPlay) {
  const buttons = chapters.map(([id, name]) => {
    const button = element('button', { type: 'button', textContent: name });
    button.addEventListener('click', () => onPlay(id));
    return button;
  });
  root.append(element('h2', { textContent: 'Geschichte ab' }), element('div', { className: 'choices' }, ...buttons));
}

// show: die Baumschau. onChange führt eine Änderung aus und zeichnet die Leisten neu.
export function buildLab(root, { game, show, onChange }) {
  const updates = [], refresh = () => updates.forEach((update) => update());
  const button = (label, act, isOn) => {
    const el = element('button', { type: 'button', textContent: label });
    el.addEventListener('click', () => { onChange(act); refresh(); });
    updates.push(() => el.setAttribute('aria-pressed', isOn()));
    return el;
  };
  const set = (values) => () => Object.assign(show.state, values), name = element('p'), choices = (...buttons) => element('div', { className: 'choices' }, ...buttons);
  const trees = element('div', {}, element('h2', { textContent: 'Baum' }), choices(button('Alle', set({ number: 0 }), () => show.state.number === 0), ...show.designs.map(({ number }) => button(String(number), set({ number }), () => show.state.number === number))), name,
    element('h2', { textContent: 'Licht' }), choices(button('Leuchtet', set({ on: true }), () => show.state.on), button('Erlischt', set({ on: false }), () => !show.state.on), button('Nacht', set({ day: false }), () => !show.state.day), button('Tag', set({ day: true }), () => show.state.day)));
  updates.push(() => { trees.hidden = !show.open; name.textContent = show.designs.find(({ number }) => number === show.state.number)?.name ?? 'Pip steht zum Größenvergleich davor.'; });
  root.append(element('h2', { textContent: 'Versuche' }), choices(
    button('Kugelbahn', () => { show.open = false; game.baustelle = game.baustelle === 'kugelbahn' ? 'bruecke' : 'kugelbahn'; }, () => !show.open && game.baustelle === 'kugelbahn'),
    button('Bäume', () => { show.open = !show.open; }, () => show.open)), trees);
  refresh();
  return { refresh };
}
