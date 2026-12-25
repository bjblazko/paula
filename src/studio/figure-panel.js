// Bedienfeld der Figurenbühne: baut Knöpfe und Regler und hält sie mit dem Zustand gleich.
const SLIDERS = [
  ['x', 'Links – rechts', -250, 250, 1, (v) => Math.round(v)], ['y', 'Höhe', 10, 340, 1, (v) => Math.round(v)], ['z', 'Hinten – vorn', -250, 250, 1, (v) => Math.round(v)],
  ['helligkeit', 'Helligkeit', 0, 3, .05, (v) => `${Math.round(v * 100)} %`], ['umgebung', 'Restlicht', 0, 1, .01, (v) => `${Math.round(v * 100)} %`],
];
export const element = (tag, props = {}, ...children) => { const el = Object.assign(document.createElement(tag), props); el.append(...children); return el; };

export const SLOTS = ['figurwahl', 'auswahl', 'ansicht', 'licht', 'lampe', 'bild', 'kleidung'];

export function buildPanel({ state, lampState, poses, feelings, index, figures, signal, onChange }) {
  const slot = (id) => document.getElementById(id);
  const button = (group, value, label) => { const el = element('button', { type: 'button', textContent: label }); Object.assign(el.dataset, { group, value }); return el; };
  function section(parent, title, buttons, studio) {
    const id = `titel-${title.replace(/\W/g, '')}-${parent.id}`, list = element('div', { className: 'choices' }, ...buttons), box = element('div', {}, element('h2', { id, textContent: title }), list);
    list.setAttribute('role', 'group');
    list.setAttribute('aria-labelledby', id);
    if (studio) box.dataset.only = studio;
    parent.append(box);
  }

  section(slot('figurwahl'), 'Figur', figures.map((f) => button('figur', f.id, f.name)));
  section(slot('figurwahl'), 'Bühne', [button('studio', 'bewegung', 'Bewegung'), button('studio', 'gefuehle', 'Gefühle')]);
  const moves = Object.entries(poses).filter(([, p]) => p.gruppe !== 'Gefühle');
  for (const group of new Set(moves.map(([, p]) => p.gruppe))) section(slot('auswahl'), group, moves.filter(([, p]) => p.gruppe === group).map(([id, p]) => button('pose', id, p.name)), 'bewegung');
  section(slot('auswahl'), 'Gefühl', Object.entries(feelings).map(([id, [name]]) => button('gefuehl', id, name)), 'gefuehle');
  section(slot('auswahl'), 'Ablauf', [button('schalter', 'gesten', 'Mit Geste'), button('schalter', 'reihum', 'Alle reihum')], 'gefuehle');
  section(slot('ansicht'), 'Größe', [button('groesse', 'gross', 'Groß'), button('groesse', 'mittel', 'Mittel'), button('groesse', 'klein', 'Klein')]);
  section(slot('licht'), 'Licht', [button('licht', 'rundum', 'Rundum'), button('licht', 'lampe', 'Einzelne Lampe')]);
  section(slot('bild'), 'Bild', [button('schalter', 'glatt', 'Kanten glätten'), button('schalter', 'ruhig', 'Flimmern dämpfen'), button('schalter', 'weich', 'Weich vergrößern'), button('schalter', 'grob', 'Grobe Pixel'), button('schalter', 'punkte', 'Punktraster'), button('schalter', 'langsam', 'Zeitlupe')]);
  section(slot('kleidung'), 'Outfit', index.outfits.map((o) => button('outfit', o.id, o.name)));
  section(slot('kleidung'), 'Auf dem Kopf', index.schichten.map((l) => button('schichten', l.id, l.name)));

  const inputs = SLIDERS.map(([key, label, min, max, step, format]) => {
    const input = element('input', { type: 'range', min, max, step }), output = element('output');
    input.addEventListener('input', () => { lampState[key] = +input.value; refresh(); });
    slot('lampe').append(element('label', {}, label, input, output));
    return () => { input.value = lampState[key]; output.textContent = format(lampState[key]); };
  });
  const color = element('input', { type: 'color', value: lampState.farbe });
  color.addEventListener('input', () => { lampState.farbe = color.value; });
  slot('lampe').append(element('label', {}, 'Farbe', color));

  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-group]');
    if (el) onChange(el.dataset.group, el.dataset.value);
  }, { signal });

  function refresh() {
    for (const el of document.querySelectorAll('[data-group]')) {
      const { group, value } = el.dataset;
      el.setAttribute('aria-pressed', group === 'schalter' ? state[value] : group === 'schichten' ? state.schichten.includes(value) : state[group] === value);
    }
    for (const el of document.querySelectorAll('[data-only]')) el.hidden = el.dataset.only !== state.studio;
    slot('lampe').hidden = state.licht !== 'lampe';
    inputs.forEach((update) => update());
  }
  return { refresh };
}
