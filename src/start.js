// Startet die App: ein Spiel, dazu das Studio mit drei Bereichen. Der Teil hinter # in der Adresse bestimmt, was zu sehen ist.
import './umzug.js';
import * as THREE from 'three/webgpu';
import { easeQuality, loadSettings, saveSettings, setQuality } from './landschaft/wetter.js';
import { REGLER, WETTER } from './landschaft/stimmung.js';
import { chapterAt, CHAPTERS, STEPS } from './geschichte/script.js';
import { createStory, SMALL } from './geschichte/story.js';
import { sound, unlockSound } from './klang/klang.js';
import { createEar } from './klang/lage.js';
import { createTimeStream } from './orte/zeitstrom.js';
import { createForest } from './orte/forest.js';
import { createWorkshop } from './orte/workshop.js';
import { createBridgeGame } from './spiel/bridge-game.js';
import { createMenu } from './spiel/menu.js';
import { setPlanSize } from './spiel/plan-tools.js';
import { text } from './spiel/texts.js';
import { SLOTS } from './studio/figure-panel.js';
import { createFigureStudio } from './studio/figure-studio.js';
import { buildControls } from './studio/landscape-panel.js';
import { createLookAround } from './studio/look-around.js';
import { buildLab, buildStoryPanel } from './studio/story-panel.js';
import { TREE_DESIGNS } from './orte/trees.js';
import { createTreeShow } from './studio/tree-show.js';
import { createStats } from './studio/stats.js';
import { setAspect } from './technik/cameras.js';
import { GRID, setLightSteps } from './technik/look.js';
import { createPipeline } from './technik/pipeline.js';
import { createTempoWatch } from './technik/tempo.js';

const SOUND = ['musik', 'geraeusche'], ORTE = { tal: 'Tal', werkstatt: 'Werkstatt' }, HOURS_PER_SECOND = .03, FILM = GRID.w / GRID.h, TALL = .8, SHAPES = { film: [.72, 2.4], spiel: [.45, 2.4] };
const $ = (id) => document.getElementById(id), params = new URLSearchParams(location.search), stage = document.querySelector('.stage'), cell = document.querySelector('.platz');
// Nachts und mittags vergeht die Zeit schneller als in den schönen Stunden mit tiefer Sonne.
const hoursIn = (dt, stunde) => dt * HOURS_PER_SECOND * (stunde > 19.5 || stunde < 5 || (stunde > 9 && stunde < 15) ? 2 : 1);

// Aus der Adresse: ?stunde=17&ecken=aus. Solche Testwerte werden erst gespeichert, wenn man im Studio etwas ändert.
function applyLink(settings) {
  for (const key of REGLER) if (params.get('wetter') in WETTER) settings[key] = WETTER[params.get('wetter')][key];
  for (const [key, value] of params) if (key in settings) settings[key] = typeof settings[key] === 'boolean' ? value === 'an' : typeof settings[key] === 'string' ? value : +value;
}
function readRoute() {
  const [studio, area = 'spiel'] = location.hash.slice(1).split('/');
  return studio === 'studio' ? { studio: true, area: ['spiel', 'figur', 'landschaft'].includes(area) ? area : 'spiel' } : { studio: false, area: 'spiel' };
}

// Entwicklermodus: Nur wenn er an ist, gibt es das Studio und den Link dorthin. Die Adresse mit #studio schaltet ihn ein, F2 an und aus.
const DEV_STORE = 'paula-entwicklung';
const devMode = {
  get on() { try { return localStorage.getItem(DEV_STORE) === 'an'; } catch { return location.hash.startsWith('#studio'); } },
  set on(value) { try { localStorage.setItem(DEV_STORE, value ? 'an' : 'aus'); } catch { /* privater Modus: gilt über die Adresse */ } },
};

async function start() {
  $('note').textContent = text('loading');
  const pipeline = await createPipeline($('world')), settings = loadSettings(pipeline.isWebGPU);
  applyLink(settings);
  if (params.has('qualitaet')) setQuality(settings, settings.qualitaet, pipeline.isWebGPU);
  const workshop = createWorkshop(settings), game = await createBridgeGame({ pipeline, stage, settings, params, workshop });
  const story = createStory({ stage, canvas: $('film'), status: $('erzaehlt'), pipeline, game, settings, places: { wald: createForest(settings), werkstatt: workshop, zeitstrom: createTimeStream() }, onChange: () => showBars() });
  const listen = createEar({ story, game, workshop });
  unlockSound();
  let awake = false;
  let route = readRoute(), figures = null, figureEnd = null, grid = { w: GRID.w, h: GRID.h };
  const number = (key) => (params.has(key) ? { [key]: +params.get(key) } : {});
  const lookAround = createLookAround($('world'), () => route.area === 'landschaft' && game.ort === 'tal', { ...number('turn'), ...number('tilt'), ...number('distance') });

  function apply() {
    const free = route.area === 'landschaft' && game.ort === 'tal';
    pipeline.setEffects(settings);
    pipeline.setOutline(settings.kontur);
    setLightSteps(settings.stufen);
    $('app').classList.toggle('free', free || route.area === 'figur');
    $('hinweis').hidden = !free && route.area !== 'figur';
    if (free) $('hinweis').textContent = 'Ziehen zum Umsehen, Mausrad oder zwei Finger für den Abstand';
    if (route.area === 'figur') figures?.showHint();
    fitGrid();
  }
  function fitGrid() {
    const { width, height } = cell.getBoundingClientRect();
    if (!width || !height || route.area === 'figur') return;
    const looking = route.area === 'landschaft' && game.ort === 'tal', building = route.area === 'spiel' && !story.active && game.building;
    const wide = show.open ? FILM : looking ? width / height : THREE.MathUtils.clamp(width / height, ...SHAPES[building ? 'spiel' : 'film']);
    const h = building ? Math.round(GRID.h * Math.max(1, TALL / wide) / 2) * 2 : GRID.h, w = Math.round(h * wide / 2) * 2, aspect = w / h;
    stage.style.setProperty('--form', aspect);
    if (w !== grid.w || h !== grid.h) pipeline.setGrid(grid = { w, h });
    if (looking) { lookAround.setAspect(aspect); return; }
    setAspect(aspect, h);
    story.setAspect(aspect);
    setPlanSize(aspect, Math.min(height, width / aspect));
    $('overlay').setAttribute('viewBox', `0 0 ${900 * aspect} 900`);
    $('app').classList.toggle('kleines-bild', stage.clientWidth < SMALL);
  }

  // Die Figurenbühne lädt erst, wenn man sie öffnet.
  async function openFigure(figureId) {
    figureEnd?.abort();
    figures = null;
    figureEnd = new AbortController();
    for (const slot of SLOTS) $(slot).replaceChildren();
    const { signal } = figureEnd, built = await createFigureStudio({ canvas: $('figure'), params, figureId, signal, onFigure: openFigure, onHint: (text) => { $('hinweis').textContent = text; } });
    if (!signal.aborted) figures = built;
  }

  const stats = createStats($('messwerte'), pipeline);
  const controls = buildControls({ world: $('welt'), effects: $('effekte') }, { settings, orte: ORTE, place: { get: () => game.ort, set: (ort) => { game.ort = ort; } }, onChange: () => { apply(); saveSettings(settings); } });
  buildStoryPanel($('geschichte'), STEPS.map(({ id }) => id), (id) => { show.open = false; lab.refresh(); story.play(id); });
  // Die Baumschau entsteht erst, wenn man sie öffnet.
  let gallery = null;
  const wantedTree = +params.get('baum');
  const show = { open: false, state: { number: TREE_DESIGNS.some(({ number }) => number === wantedTree) ? wantedTree : 0, on: params.get('licht') !== 'aus', day: params.get('zeit') === 'tag' }, designs: TREE_DESIGNS };
  const lab = buildLab($('versuche'), { game, show, onChange(act) { if (story.active) story.leave(); act(); apply(); controls.refresh(); showBars(); } });
  const tempo = createTempoWatch(), changed = () => { apply(); controls.refresh(); saveSettings(settings); };
  const menu = createMenu({
    chapters: CHAPTERS, game, getChapter: () => (route.area === 'spiel' && story.active ? chapterAt(story.step) : chapterAt(null)), onToggle: () => showBars(),
    onJump(id, reset) {
      const next = id ?? story.step; // ohne Kapitel geht ein laufender Film mit seinem Schritt weiter
      if (reset) game.reset(); else game.home();
      if (next) { show.open = false; lab.refresh(); story.play(next); }
    },
    getValue: (key) => (SOUND.includes(key) ? sound.get(key) : key === 'stunde' && settings.zeitlauf ? 'lauf' : settings[key]),
    setValue(key, value) {
      if (SOUND.includes(key)) { sound.set(key, value); return; }
      if (key === 'qualitaet') { setQuality(settings, value, pipeline.isWebGPU); tempo.restart(); }
      else if (key === 'stunde') Object.assign(settings, value === 'lauf' ? { zeitlauf: true } : { zeitlauf: false, stunde: +value });
      else Object.assign(settings, { wetter: value }, Object.fromEntries(REGLER.map((name) => [name, WETTER[value][name]])));
      changed();
    },
  });
  function drawTrees(dt) { gallery ??= createTreeShow({ pipeline, settings }); Object.assign(gallery.state, show.state); gallery.draw(dt); }

  // Die wenigen Knöpfe im Bild gehören entweder dem Titel, dem Film oder dem Bauen.
  function showBars() {
    const playing = route.area === 'spiel' && !show.open, telling = playing && story.active;
    tempo.restart();
    $('spielleiste').hidden = $('hauptleiste').hidden = $('note').hidden = !playing || story.active;
    $('erzaehlt').hidden = !telling;
    const title = telling && story.step === 'titel';
    $('weckleiste').hidden = !title || awake;
    $('titelleiste').hidden = !title || !awake;
    $('filmleiste').hidden = !telling || !story.isFilm;
    menu.refresh();
    fitGrid();
    for (const button of document.querySelectorAll('[data-stimme]')) button.setAttribute('aria-pressed', (button.dataset.stimme === 'an') === story.voiceOn);
    $('film').hidden = !telling;
    $('overlay').toggleAttribute('hidden', !playing || story.active);
    stage.classList.toggle('telling', telling);
    game.setActive(playing && !story.active && !menu.open);
  }
  // Am Anfang wählt man die Sprache. Dieses erste Tippen braucht der Browser ohnehin, bevor er etwas abspielt; danach beginnt das Titellied.
  $('weckleiste').addEventListener('click', ({ target }) => { if (!target.closest('button')) return; awake = true; showBars(); $('begin').focus({ preventScroll: true }); });
  // Die Geschichte beginnt immer mit leerer Baustelle. „Direkt ins Tal“ macht mit dem gespeicherten Bau weiter.
  const beginStory = () => { game.reset(); story.play(); };
  $('begin').addEventListener('click', beginStory);
  $('valley').addEventListener('click', () => story.leave());
  $('skip').addEventListener('click', () => story.skip());
  for (const button of document.querySelectorAll('[data-stimme]')) button.addEventListener('click', () => { story.voiceOn = button.dataset.stimme === 'an'; });
  addEventListener('keydown', (event) => {
    if (!story.active || menu.open || route.area !== 'spiel' || event.repeat || event.target.closest?.('button, a, input') || !['Enter', 'Space'].includes(event.code)) return;
    event.preventDefault();
    if (story.step === 'titel' && !awake) return; // erst die Sprache
    if (story.step === 'titel') beginStory(); else story.press();
  });

  function follow() {
    route = readRoute();
    if (route.studio) devMode.on = true;
    const { studio, area } = route, onFigure = area === 'figur';
    $('app').classList.toggle('with-studio', studio);
    $('studio').hidden = !studio;
    $('studio-link').hidden = studio || !devMode.on;
    $('world').hidden = onFigure;
    $('figure').hidden = !onFigure;
    for (const part of $('studio').querySelectorAll('details')) part.hidden = !part.dataset.bereich.split(' ').includes(area);
    for (const button of document.querySelectorAll('[data-entwicklung]')) button.setAttribute('aria-pressed', (button.dataset.entwicklung === 'an') === devMode.on);
    for (const link of $('studio').querySelectorAll('nav a')) if (link.hash === (area === 'spiel' ? '#studio' : `#studio/${area}`)) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
    showBars();
    if (onFigure && !figureEnd) openFigure('paula');
    apply();
  }
  function setDevMode(on) {
    devMode.on = on;
    // Ohne Studio gibt es auch keinen Versuchsaufbau mehr.
    if (!on) { show.open = false; lab.refresh(); }
    if (!on && game.baustelle !== 'bruecke') game.baustelle = 'bruecke';
    if (on !== route.studio) location.hash = on ? 'studio' : ''; else follow();
  }
  addEventListener('hashchange', follow);
  addEventListener('keydown', (event) => { if (event.key === 'F2') { event.preventDefault(); setDevMode(!devMode.on); } });
  for (const button of document.querySelectorAll('[data-entwicklung]')) button.addEventListener('click', () => setDevMode(button.dataset.entwicklung === 'an'));
  new ResizeObserver(fitGrid).observe(cell);
  follow();
  // Wer gezielt einen Ort, einen Bau oder das Studio aufruft, landet gleich dort.
  if (params.get('versuch') === 'baeume') { show.open = true; lab.refresh(); showBars(); } else if (params.has('szene')) story.play(params.get('szene')); else if (!route.studio && !['ort', 'bau', 'baustelle', 'kamera', 'start'].some((key) => params.has(key))) story.open();

  if (params.has('pruefung')) globalThis.paula = { sound, story, game, settings, tempo }; // für werkzeuge/geraete.mjs
  let last = performance.now();
  pipeline.renderer.setAnimationLoop((now) => {
    const began = performance.now(), passed = (now - last) / 1000, dt = menu.open ? 0 : THREE.MathUtils.clamp(passed, 0, .05), onFigure = route.area === 'figur';
    if (!onFigure && !menu.open && tempo.count(passed) && easeQuality(settings)) changed();
    last = now;
    pipeline.renderer.info.reset();
    if (onFigure) figures?.draw(now);
    else {
      if (settings.zeitlauf && game.ort === 'tal' && !story.active) { settings.stunde = (settings.stunde + hoursIn(dt, settings.stunde)) % 24; if (route.studio) controls.refresh(); }
      if (route.area === 'spiel' && show.open) drawTrees(dt);
      else if (route.area === 'spiel' && story.active) story.draw(dt, now / 1000);
      else game.draw(dt, now / 1000, route.area === 'landschaft' && game.ort === 'tal' ? lookAround.place(game.position) : null);
    }
    if (route.area === 'spiel' && !show.open) sound.update(listen(dt), menu.open); else sound.update({ draussen: 0 }, true);
    if (route.studio) stats.count(began, onFigure ? null : route.area === 'spiel' && story.active ? story.scene : game.scene, onFigure ? $('figure') : $('world'));
    if (!onFigure || figures) document.body.dataset.ready = 'true';
  });
}

start().catch((error) => {
  console.error(error);
  $('note').textContent = `Das Spiel konnte nicht starten: ${error.message}`;
});
