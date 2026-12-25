// Spielstand im Studio: als Datei sichern und wieder laden.
import { element } from './figure-panel.js';

export function buildSavePanel(root, game, onReset) {
  const status = element('p', { textContent: 'Brücke und Kugelbahn werden automatisch auf diesem Gerät gespeichert.' });
  const picker = element('input', { type: 'file', accept: '.json,application/json', hidden: true });
  const button = (textContent, act) => { const el = element('button', { type: 'button', textContent }); el.addEventListener('click', act); return el; };
  status.setAttribute('role', 'status');

  function save() {
    const url = URL.createObjectURL(new Blob([game.exportSave()], { type: 'application/json' }));
    element('a', { href: url, download: 'wald-magasti-spielstand.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  picker.addEventListener('change', async () => {
    const [file] = picker.files;
    if (!file) return;
    status.textContent = game.importSave(await file.text()) ? `Geladen: ${file.name}` : `${file.name} ist kein Spielstand. Es wurde nichts geändert.`;
    picker.value = '';
  });
  function reset() {
    game.reset();
    onReset();
    status.textContent = 'Alles steht wieder am Anfang. „Rückgängig“ unter dem Bild holt den letzten Bau zurück.';
  }
  root.append(element('h2', { textContent: 'Spielstand' }), element('div', { className: 'choices' }, button('Als Datei sichern', save), button('Aus Datei laden', () => picker.click()), button('Von vorn beginnen', reset)), picker, status);
}
