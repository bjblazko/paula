// Das Menü des Spiels: Kapitel, Einstellungen, Spielstand und Infos. Die Seiten stehen in index.html, hier bekommen sie Leben.
import { loadJson } from '../technik/files.js';
import { text, translatePage } from './texts.js';

const $ = (id) => document.getElementById(id), make = (tag, props = {}, ...children) => { const el = Object.assign(document.createElement(tag), props); el.append(...children); return el; };
const TITLES = { haupt: 'titel', kapitel: 'chapters', einstellungen: 'settings', spielstand: 'savegame', info: 'about' };

// chapters: Kennungen, getChapter: das laufende Kapitel oder null, onJump(id, reset), getValue/setValue: Einstellungen, onToggle: Menü auf oder zu.
export function createMenu({ chapters, getChapter, onJump, getValue, setValue, game, onToggle }) {
  const dialog = $('menue');
  let page = 'haupt', wanted = null, status = 'saveHint', loaded = false;

  function refresh() {
    translatePage();
    const chapter = getChapter(), at = chapters.indexOf(chapter);
    $('menue-titel').textContent = page === 'sprung' ? `${text('jumpTo')} ${text(`kapitel_${wanted}`)}` : text(TITLES[page]);
    $('menue-zurueck').hidden = page === 'haupt';
    $('kapitelname').textContent = chapter ? text(`kapitel_${chapter}`) : '';
    $('zurueck').disabled = at <= 0;
    $('vor').disabled = at === chapters.length - 1;
    for (const button of $('seite-kapitel').children) if (button.dataset.kapitel === chapter) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current');
    for (const button of dialog.querySelectorAll('[data-wahl]')) button.setAttribute('aria-pressed', String(getValue(button.dataset.wahl)) === button.dataset.value);
    $('stand-meldung').textContent = text(status);
  }
  function show(next) {
    page = next;
    status = 'saveHint';
    for (const part of dialog.querySelectorAll('.seite')) part.hidden = part.id !== `seite-${page}`;
    if (page === 'info') showLicenses();
    refresh();
    dialog.scrollTop = 0;
    if (!dialog.open) { dialog.showModal(); onToggle(); }
    (dialog.querySelector('.seite:not([hidden]) > button') ?? dialog.querySelector('.seite:not([hidden]) button'))?.focus({ preventScroll: true });
  }
  const close = () => dialog.close();
  function askJump(id) { wanted = id; show('sprung'); }
  function jump(reset) { close(); onJump(wanted, reset); }

  async function showLicenses() {
    if (loaded) return;
    loaded = true;
    const { entries, texts } = await loadJson('assets/lizenzen.json');
    $('lizenzliste').replaceChildren(...entries.map(({ name, version, license, home, text: number }) => {
      const link = make('a', { href: home, target: '_blank', rel: 'noopener', textContent: home });
      return make('details', {}, make('summary', { textContent: `${name} ${version}`.trim() }), make('p', {}, `${license} · `, link), make('pre', { textContent: texts[number] }));
    }));
  }

  function save() {
    const url = URL.createObjectURL(new Blob([game.exportSave()], { type: 'application/json' }));
    make('a', { href: url, download: 'paula-spielstand.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function load() {
    const [file] = $('stand-datei').files;
    if (!file) return;
    status = game.importSave(await file.text()) ? 'saveLoaded' : 'saveWrong';
    $('stand-datei').value = '';
    refresh();
  }

  $('seite-kapitel').append(...chapters.map((id) => {
    const button = make('button');
    Object.assign(button.dataset, { kapitel: id, text: `kapitel_${id}` });
    button.addEventListener('click', () => askJump(id));
    return button;
  }));
  $('menue-auf').addEventListener('click', () => show('haupt'));
  for (const [id, way] of [['zurueck', -1], ['vor', 1]]) $(id).addEventListener('click', () => { const next = chapters[chapters.indexOf(getChapter()) + way]; if (next) askJump(next); });
  dialog.addEventListener('click', ({ target }) => {
    const button = target.closest('button');
    if (target === dialog || button?.hasAttribute('data-schliessen')) close();
    else if (button?.dataset.seite) show(button.dataset.seite);
    else if (button?.dataset.wahl) { setValue(button.dataset.wahl, button.dataset.value); refresh(); }
    else if (button) queueMicrotask(refresh); // Sprache und Stimme stellt das Spiel selbst um
  });
  dialog.addEventListener('close', () => onToggle());
  $('sprung-behalten').addEventListener('click', () => jump(false));
  $('sprung-neu').addEventListener('click', () => jump(true));
  $('stand-sichern').addEventListener('click', save);
  $('stand-laden').addEventListener('click', () => $('stand-datei').click());
  $('stand-datei').addEventListener('change', load);
  $('stand-neu').addEventListener('click', () => { onJump(null, true); status = 'saveReset'; refresh(); });

  return { get open() { return dialog.open; }, refresh, show };
}
