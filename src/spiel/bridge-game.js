// Das Spiel im Tal: Brücke bauen, hinübergehen, einstürzen, drüben ankommen. Die zweite Baustelle, die Kugelbahn, steht in marble-game.js.
import * as THREE from 'three/webgpu';
import { createBlueprint } from './blueprint.js';
import { driveCamera, filmCamera, fitIsoCamera, isoCamera, isoRows, placeDriveCamera, placeIsoCamera } from '../technik/cameras.js';
import { createCast } from './cast.js';
import { createFollower } from '../bewegung/follower.js';
import { createGaze } from './gaze.js';
import { createWalkMarker } from './walk-marker.js';
import { createWalker, groundPoint, planRoute } from '../bewegung/walk-to.js';
import { createMarbleGame, leaves, PARKED, PIP_PARKED } from './marble-game.js';
import { newState, rideTerrain, stopAtWalls, stroll } from '../bewegung/journey.js';
import { readSavegame, writeSavegame } from '../kern/savegame.js';
import { EXAMPLE as TRACK_EXAMPLE } from '../kern/track.js';
import { EXAMPLE, HALF_SPAN, LIMIT, PLAIN_DECK, WEIGHT } from '../kern/truss.js';
import { BRIDGE_WIDTH } from '../orte/bridge.js';
import { fanfare, phrase, ton } from '../klang/klang.js';
import { streamX } from '../kern/terrain.js';
import { createValley } from '../orte/valley.js';
import { currentLanguage, setLanguage, text, translatePage } from './texts.js';

const $ = (id) => document.getElementById(id);
const SAVE = 'paula-spielstand';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEYS = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'back', KeyS: 'back', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ShiftLeft: 'run', ShiftRight: 'run' };
const BUILD_VIEW = new THREE.Vector3(0, .6, 0), TRACK_ZOOM = 1.5;
const NODE_GAP = 34, FINGER_GAP = 30; // Punktabstand im Spielraster, gewünschter Abstand auf dem Schirm
const WALK = 3.4, RUN = 6.4, STROLL = 4, SUNK = -1.8, TWICE = 350; // zweimal antippen in so vielen Millisekunden: Paula rennt
const OTHER_SIDE = { x: HALF_SPAN + 3.2, z: 0 };
const startState = () => newState(-7.6, .4, Math.PI / 2), PIP_START = { x: -10.2, z: -.4, yaw: Math.PI / 2 };

const stored = () => { try { return readSavegame(localStorage.getItem(SAVE)); } catch { return null; } };

export async function createBridgeGame({ pipeline, stage, settings, params, workshop }) {
  // Eine Brücke aus einem Testaufruf mit ?bau= soll den echten Spielstand nicht überschreiben.
  const store = () => { if (!params.has('bau')) try { localStorage.setItem(SAVE, saveText()); } catch { /* privater Modus: ohne Speichern weiterspielen */ } };
  const saveText = () => writeSavegame({ bruecke: game.design, kugelbahn: marble.plan }), saved = stored();
  const game = { phase: 'bauen', history: [], zoom: 1, scare: 0, calm: 0, wet: false, design: params.get('bau') === 'beispiel' ? EXAMPLE : saved?.bruecke ?? PLAIN_DECK, state: startState(), view: BUILD_VIEW.clone() };
  const shopState = newState(-.6, 1.6, .2), ghost = new THREE.Object3D();
  const held = new Set(), options = { ort: params.get('ort') === 'werkstatt' ? 'werkstatt' : 'tal', kamera: params.get('kamera') === 'fahrt' ? 'fahrt' : 'bau', kraefte: 'an', baustelle: params.get('baustelle') === 'kugelbahn' ? 'kugelbahn' : 'bruecke', sprache: currentLanguage() };
  const cast = await createCast(), { paula, robot } = cast, pip = createFollower(), valley = createValley(settings), gaze = createGaze(stage);
  const walker = createWalker(), marker = createWalkMarker(calm), ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
  let active = true, steering = false, running = false, tapped = -Infinity;

  // Auf hohen, schmalen Bildern rückt die Kamera nach links, auf kleinen, vergrößerten nach oben, damit Paula ganz zu sehen ist.
  const NARROW = new THREE.Vector3(-.95, .6, 0), CLOSE = new THREE.Vector3(-.3, 1.1, 0), buildView = () => (stage.clientWidth < stage.clientHeight * 1.3 ? NARROW : zoomGoal() > 1.2 ? CLOSE : BUILD_VIEW);
  const zoomGoal = () => (onTrack() ? TRACK_ZOOM : THREE.MathUtils.clamp(FINGER_GAP * isoRows() / NODE_GAP / (stage.clientHeight || 540), 1, 1.5));
  const onTrack = () => options.ort === 'tal' && options.baustelle === 'kugelbahn';
  const isBuilding = () => active && options.ort === 'tal' && !onTrack() && game.phase === 'bauen';
  const splash = (x, z) => { valley.bridge.splash(x, z); ton('platsch'); };
  const marble = createMarbleGame({
    stage, layer: $('plan'), camera: isoCamera, isActive: () => active && onTrack(), start: params.has('bau') ? (params.get('bau') === 'beispiel' ? TRACK_EXAMPLE : undefined) : saved?.kugelbahn,
    onChange: () => { store(); refresh(); }, onSplash: splash,
  });
  const readKeys = () => ({ gas: held.has('gas') - held.has('back') * .6, turn: held.has('left') - held.has('right') });

  function refresh() {
    const indoors = options.ort === 'werkstatt', track = onTrack(), building = track || game.phase === 'bauen';
    for (const button of document.querySelectorAll('[data-option]')) {
      const { option, value } = button.dataset;
      button.setAttribute('aria-pressed', options[option] === value);
      button.disabled = indoors && option !== 'sprache';
    }
    marble.object.visible = track; // ein Versuchsaufbau, den nur das Studio zeigt
    translatePage();
    // Nur was gerade geht, ist auch zu sehen.
    $('go').textContent = text(track ? 'dropBall' : 'rebuild');
    $('go').hidden = indoors || (building && !track);
    $('undo').hidden = indoors || !building || !(track ? marble.canUndo : game.history.length);
    $('example').hidden = indoors || !building;
    showNote(text(indoors ? 'werkstatt' : track ? marble.note : game.phase === 'bauen' && game.design.length > PLAIN_DECK.length ? 'fertig' : game.phase));
    stage.classList.toggle('building', (isBuilding() && options.kamera === 'bau') || (active && track));
  }

  // Der Hinweis verblasst nach einer Weile (style.css). Ein neuer Text oder again holt ihn zurück.
  function showNote(words, again = false) {
    const note = $('note');
    if (note.textContent === words && !again) return;
    note.textContent = words;
    note.style.animation = 'none';
    note.getBoundingClientRect(); // erst dadurch beginnt die Animation von vorn
    note.style.animation = '';
  }

  function setDesign(design) {
    if (active && design !== game.design) ton(design.length > game.design.length ? 'balken' : 'weg');
    game.history.push(game.design);
    game.design = design;
    valley.bridge.show(design);
    store();
    refresh();
  }

  function undo() {
    if (!game.history.length) return;
    game.design = game.history.pop();
    ton('weg');
    valley.bridge.show(game.design);
    store();
    refresh();
  }

  function setPhase(phase) {
    if (phase !== game.phase && phase === 'platsch') phrase('platsch');
    if (phase !== game.phase && phase === 'geschafft' && !onTrack()) fanfare('tusch', 'tal');
    game.phase = phase;
    refresh();
  }

  // Sobald jemand die Brücke betritt, muss sie tragen.
  const onDeck = ({ x, z }) => Math.abs(x) < HALF_SPAN && Math.abs(z) < BRIDGE_WIDTH / 2 + .2;
  function startCrossing() {
    valley.bridge.release();
    setPhase('fahrt');
  }

  // Antippen: Paula geht dorthin, zweimal antippen: sie rennt. Gedrückt halten führt sie weiter. Punkte und Balken gehören dem Bauplan.
  const canWalk = () => active && !onTrack() && (options.ort === 'werkstatt' || game.phase !== 'platsch');
  function walkTo({ clientX, clientY }) {
    const box = stage.getBoundingClientRect(), indoors = options.ort === 'werkstatt', camera = indoors ? filmCamera : options.kamera === 'fahrt' ? driveCamera : isoCamera;
    ray.setFromCamera(pointer.set((clientX - box.left) / box.width * 2 - 1, 1 - (clientY - box.top) / box.height * 2), camera);
    const spot = groundPoint(ray.ray, indoors ? () => 0 : valley.groundAt);
    if (!spot) return;
    if (indoors) { const goal = new THREE.Vector3(spot.x, 0, spot.z); workshop.keepInside(goal); walker.go([goal]); return; }
    walker.go(planRoute(game.state.position, spot));
  }
  function bindWalking() {
    stage.addEventListener('pointerdown', (event) => {
      if (event.button || !canWalk() || blueprint.busy) return;
      running = event.timeStamp - tapped < TWICE;
      tapped = event.timeStamp;
      steering = true;
      stage.setPointerCapture(event.pointerId);
      walkTo(event);
    });
    stage.addEventListener('pointermove', (event) => {
      if (steering && canWalk()) walkTo(event);
      if (active) stage.style.cursor = canWalk() && !blueprint.covers(event) ? 'pointer' : '';
    });
    for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, () => { steering = false; });
  }
  // Tasten haben Vorrang vor dem angetippten Ziel.
  function move(state, dt, around) {
    const keys = readKeys(), speed = held.has('run') || (walker.goal && running) ? RUN : WALK;
    if (keys.gas || keys.turn) walker.stop();
    if (walker.goal) walker.step(state, dt, speed, around); else stroll(state, keys, dt, speed);
  }

  function rebuild() {
    walker.stop();
    game.state = startState();
    pip.place(PIP_START);
    options.kamera = 'bau';
    valley.bridge.show(game.design);
    setPhase('bauen');
  }

  const openTrack = () => marble.open().catch((error) => { console.error(error); $('note').textContent = error.message; });
  // Paula steht sofort an der anderen Baustelle.
  function changeSite() {
    if (onTrack()) {
      openTrack();
      game.state = newState(PARKED.x, PARKED.z, PARKED.yaw);
      pip.place(PIP_PARKED);
    } else rebuild();
    game.view.copy(onTrack() ? marble.view : buildView());
    game.zoom = zoomGoal();
  }
  // Wer im Versuch weit genug weggeht, ist wieder im normalen Spiel.
  function leaveTrack() {
    if (onTrack() && leaves(game.state.position)) {
      options.baustelle = 'bruecke';
      if (!valley.bridge.truss) valley.bridge.release();
      setPhase('geschafft');
    }
  }
  const press = { go: () => (onTrack() ? marble.drop() : rebuild()), undo: () => (onTrack() ? marble.undo() : undo()), example: () => (onTrack() ? marble.example() : setDesign(EXAMPLE)) };

  function bindControls() {
    document.addEventListener('click', ({ target }) => {
      const button = target.closest('[data-option]');
      if (!button) return;
      options[button.dataset.option] = button.dataset.value;
      setLanguage(options.sprache);
      refresh();
    });
    for (const [id, act] of Object.entries(press)) $(id).addEventListener('click', act);
    addEventListener('keydown', (event) => {
      if (!active || event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.('input')) return;
      if (KEYS[event.code]) {
        if (!event.repeat) held.add(KEYS[event.code]);
        event.preventDefault();
      }
      if (event.code === 'KeyC' && !event.repeat && options.ort === 'tal' && !onTrack()) {
        options.kamera = options.kamera === 'bau' ? 'fahrt' : 'bau';
        refresh();
      }
    });
    addEventListener('keyup', (event) => held.delete(KEYS[event.code]));
    addEventListener('blur', () => held.clear());
  }

  // Bringt Pip in Paulas Nähe, setzt beide auf den Boden und meldet, wer ins Wasser gefallen ist.
  function settle(dt, pipMoves) {
    const { state } = game;
    pip.update(state.position, dt, valley.groundAt, pipMoves);
    for (const [body, object] of [[state, ghost], [pip.state, robot.object]]) if (rideTerrain(body, object, valley.groundAt)) splash(body.position.x, body.position.z);
  }
  function moveBoth(dt) {
    const { state } = game, before = state.position.clone();
    if (!active || game.phase === 'platsch') stroll(state, { gas: 0, turn: 0 }, dt, 0); else move(state, dt, true);
    stopAtWalls(state, before, valley.groundAt);
    settle(dt, game.phase !== 'platsch');
    if (game.phase === 'platsch') return;
    if (game.phase === 'bauen' && (onDeck(state.position) || onDeck(pip.state.position))) startCrossing();
    if (state.position.y < SUNK || pip.state.position.y < SUNK) { walker.stop(); game.calm = 0; game.wet = state.position.y < SUNK; setPhase('platsch'); }
    else if (game.phase === 'fahrt' && Math.min(state.position.x, pip.state.position.x + 2.6) > HALF_SPAN + .7) setPhase('geschafft');
  }

  // Was Paula gerade tut und empfindet, folgt aus dem Verlauf des Versuchs.
  const mood = (pose, gesicht = null) => ({ pose, gesicht });
  function moodOf(snapped, dt) {
    const { phase } = game;
    if (phase === 'bauen') game.scare = game.calm = 0;
    if (snapped) { game.scare += snapped; for (let i = 0; i < Math.min(snapped, 3); i++) ton('knacks'); }
    if (phase === 'platsch' || phase === 'geschafft') game.calm += dt;
    if (phase === 'bauen') return mood('stehen');
    if (phase === 'geschafft') return game.calm < 3 ? mood('jubeln') : mood('stehen', 'froehlich');
    if (phase === 'platsch') return game.calm < .7 ? mood('erschrecken') : game.wet && game.calm < 2.6 ? mood('schuetteln') : mood('lachen');
    return game.scare && Math.abs(game.state.position.x) < HALF_SPAN + 1 ? mood('erschrecken') : mood('stehen', 'froehlich');
  }

  function lookOf(camera) {
    const { position, yaw } = game.state, { sprite } = paula, broken = valley.bridge.lastBreak;
    const place = (x, y, z) => gaze.atPlace(new THREE.Vector3(x, y, z), sprite, camera);
    if (game.phase === 'bauen') return gaze.atPointer(sprite, camera);
    if (game.phase === 'platsch') return gaze.atPlace(robot.body.getWorldPosition(new THREE.Vector3()), sprite, camera);
    if (game.phase === 'geschafft') return game.calm < 3 ? place(0, 0, 0) : { x: 0, y: 0 };
    if (broken) return gaze.atPlace(broken, sprite, camera);
    return place(position.x + Math.sin(yaw) * 6, position.y, position.z + Math.cos(yaw) * 6);
  }

  // Wie sehr die Brücke ächzt, solange jemand hinübergeht: 0 ruhig bis 1 kurz vor dem Bruch.
  const strain = () => (game.phase === 'fahrt' && valley.bridge.truss ? THREE.MathUtils.clamp((Math.max(...valley.bridge.truss.links.map((l) => (l.broken ? 0 : Math.abs(l.force)))) / LIMIT - .3) / .6, 0, 1) : 0);
  const at = ({ position: { x, z } }) => ({ x, z });
  const loadsOnBridge = () => [[game.state, WEIGHT.paula], [pip.state, WEIGHT.pip]].flatMap(([{ position: { x, y, z } }, weight]) => {
    const deck = valley.bridge.deckAt(x, z);
    return deck !== null && y < deck + .08 ? { x, weight } : [];
  });

  function aimCamera(dt) {
    const { state } = game;
    if (options.kamera === 'fahrt') { placeDriveCamera(state); return driveCamera; }
    const target = Math.hypot(state.position.x, state.position.z) < 11 ? buildView() : state.position;
    game.view.lerp(target, Math.min(dt * 4, 1));
    placeIsoCamera(game.view);
    return isoCamera;
  }

  function drawTrack(dt, time, camera) {
    const { state } = game, used = camera ?? isoCamera, before = state.position.clone();
    stroll(state, active ? readKeys() : { gas: 0, turn: 0 }, dt, STROLL);
    stopAtWalls(state, before, valley.groundAt);
    settle(dt, true);
    marble.update(dt);
    valley.bridge.update(dt, []);
    game.view.lerp(marble.view, Math.min(dt * 4, 1));
    placeIsoCamera(game.view);
    const target = marble.watched, { sprite } = paula;
    showValley(dt, time, used, state, marble.mood, target ? gaze.atPlace(target, sprite, used) : gaze.atPointer(sprite, used));
    if (camera) blueprint.clear(); else marble.drawPlan();
    leaveTrack();
  }
  function showValley(dt, time, used, state, mood, look) {
    valley.update(dt, state.position, used);
    valley.setHaze(settings.dunst && used !== isoCamera, used === isoCamera);
    cast.showPip(pip.state, time);
    cast.showPaula(state, used, mood, look, valley.lightFor(state.position, used), settings.sparsam);
    pipeline.render(valley.scene, used);
  }

  // camera: fremde Kamera zum Umsehen, dann ohne Bauplan und Kräfte.
  function drawValley(dt, time, camera) {
    moveBoth(dt);
    const snapped = valley.bridge.update(dt, loadsOnBridge()), own = aimCamera(dt), used = camera ?? own;
    // Steht mehr als die nackte Fahrbahn, winkt drüben das Ziel.
    const invited = isBuilding() && game.design.length > PLAIN_DECK.length ? OTHER_SIDE : null, goal = walker.goal ?? invited;
    marker.show(valley.scene, camera ? null : goal, valley.groundAt, time, Boolean(goal && onDeck(goal)) && valley.bridge.object);
    showValley(dt, time, used, game.state, moodOf(snapped, dt), lookOf(used));
    if (camera) blueprint.clear();
    else if (isBuilding()) { if (used === isoCamera) blueprint.drawPlan(); else blueprint.clear(); }
    // Nur solange jemand hinübergeht: Danach lägen die Linien über Paula.
    else if (options.kraefte === 'an' && game.phase === 'fahrt') blueprint.drawForces(used, valley.bridge.truss);
    else blueprint.clear();
  }

  // Außerhalb der Geschichte ist die Werkstatt fertig: Licht an, Pip wach.
  function showWorkshop() {
    workshop.set({ lampe: 1, rad: true, wach: true, zahnrad: true, hebel: 0, kraft: 0, sofort: true });
    workshop.follower.place({ x: -3.2, z: .6, yaw: 1.2 });
  }
  // Paula gibt es nur einmal, sie steht immer in dem Ort, der gerade zu sehen ist.
  function placePaula() {
    (options.ort === 'werkstatt' ? workshop : valley).scene.add(paula.sprite);
    if (options.ort === 'werkstatt') showWorkshop();
  }
  function drawWorkshop(dt, time) {
    if (active) move(shopState, dt, false); else stroll(shopState, { gas: 0, turn: 0 }, dt, 0);
    marker.show(workshop.scene, walker.goal, () => 0, time);
    workshop.keepInside(shopState.position);
    workshop.follow(shopState.position, dt);
    workshop.update(dt, time, calm);
    filmCamera.position.set(.5, 6.4, 17.5);
    filmCamera.lookAt(.4, 2.5, -1);
    filmCamera.updateMatrixWorld();
    cast.showPaula(shopState, filmCamera, mood('stehen', 'froehlich'), gaze.atPointer(paula.sprite, filmCamera), workshop.lightFor(shopState.position, filmCamera), settings.sparsam);
    pipeline.render(workshop.scene, filmCamera);
    blueprint.clear();
  }

  const blueprint = createBlueprint(stage, $('plan'), {
    camera: isoCamera, isActive: () => isBuilding() && options.kamera === 'bau', getDesign: () => game.design, setDesign,
  });
  valley.scene.add(robot.object, marble.object);
  pip.place(PIP_START);
  valley.bridge.show(game.design);
  bindControls();
  bindWalking();
  placePaula();
  if (onTrack()) changeSite();

  return {
    get ort() { return options.ort; },
    set ort(ort) { options.ort = ort; walker.stop(); placePaula(); refresh(); },
    get paula() { return paula; },
    // Die Geschichte leiht sich Paula für ihre Schauplätze; hier kommt sie zurück ins Tal.
    takePaula: placePaula,
    get position() { return game.state.position; },
    get scene() { return options.ort === 'tal' ? valley.scene : workshop.scene; },
    // Nur im Spiel selbst wirken Tasten und Bauplan, beim Umsehen nicht.
    setActive(on) { if (on && !active) showNote($('note').textContent, true); active = on; steering = false; held.clear(); if (!on) stage.style.cursor = ''; refresh(); },
    get phase() { return game.phase; },
    // Für die Geräteprüfung: wo eine Stelle des Tals auf dem Bild liegt, von 0 bis 1.
    onScreen(x, z) { const p = new THREE.Vector3(x, valley.groundAt(x, z), z).project(isoCamera); return [(p.x + 1) / 2, (1 - p.y) / 2]; },
    // Für Musik und Geräusche, siehe klang/lage.js.
    get hearing() {
      if (options.ort === 'werkstatt') return { ort: 'werkstatt', person: { ...at(shopState), boden: 'stein' } };
      const here = at(game.state), wet = game.phase === 'platsch';
      return { ort: 'tal', bauen: isBuilding() ? 1 : 0, spannung: strain(), bach: 1 / (1 + (Math.abs(here.x - streamX(here.z)) / 7) ** 2), person: wet ? null : { ...here, boden: onDeck(game.state.position) ? 'holz' : 'gras' } };
    },
    get design() { return game.design; },
    get building() { return options.ort === 'tal' && !onTrack(); },
    // Zurück vor die Brücke, der Bau bleibt.
    home() { Object.assign(options, { ort: 'tal', baustelle: 'bruecke' }); placePaula(); changeSite(); },
    draw(dt, time, camera) {
      game.zoom += (zoomGoal() - game.zoom) * Math.min(dt * 4, 1);
      fitIsoCamera(game.zoom);
      (options.ort !== 'tal' ? drawWorkshop : onTrack() ? drawTrack : drawValley)(dt, time, camera);
    },
    // Alles auf Anfang: Paula vor der Brücke, nur die nackte Fahrbahn, Kugelbahn ohne eigene Latten.
    // Die Bauten stehen noch im Verlauf, „Rückgängig“ holt sie zurück.
    reset() {
      Object.assign(options, { ort: 'tal', baustelle: 'bruecke' });
      placePaula();
      changeSite();
      setDesign(PLAIN_DECK);
      marble.reset();
    },
    // Versuche aus dem Studio: 'kugelbahn' oder zurück zur 'bruecke'.
    get baustelle() { return options.baustelle; },
    set baustelle(site) { Object.assign(options, { ort: 'tal', baustelle: site }); placePaula(); changeSite(); refresh(); },
    exportSave: saveText,
    // Liefert false, wenn der Text kein Spielstand ist.
    importSave(text) {
      const save = readSavegame(text);
      if (!save) return false;
      if (game.phase !== 'bauen') rebuild();
      setDesign(save.bruecke);
      if (save.kugelbahn) marble.load(save.kugelbahn);
      return true;
    },
  };
}
