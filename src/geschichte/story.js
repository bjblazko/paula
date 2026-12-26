// Erzählt den Anfang des Spiels nach dem Drehbuch in script.js: führt Kamera, Paula, Stimme und die kleinen Aufgaben.
import * as THREE from 'three/webgpu';
import { filmCamera } from '../technik/cameras.js';
import { fanfare, phrase, ton } from '../klang/klang.js';
import { turnTowards } from '../bewegung/journey.js';
import { gait } from '../spiel/cast.js';
import { currentLanguage, text } from '../spiel/texts.js';
import { createCaptions } from './captions.js';
import { lineAt, planLines } from './zeilen.js';
import { clockText } from './zeitrechnung.js';
import { CAVE } from '../orte/forest.js';
import { LINES, STEPS } from './script.js';
import { createVoice } from './voice.js';

export const SMALL = 800; // schmalere Bilder: Texte stehen darunter statt darin
const FADE = .7, AFTER_LINE = 1.1, NEAR = .13, MARK_AFTER = 3, SPEED = 3.4, DAWN = 6.7, CLEAR = .85, CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Was man in der Hand hält, liegt vor allem anderen: näher an der Kamera und im selben Maß kleiner, im Bild also gleich groß.
const IN_HAND = .5;
const vector = (p) => new THREE.Vector3(...p), ease = (t) => t * t * (3 - 2 * t), at = (value, t) => (Array.isArray(value) ? value[0] + (value[1] - value[0]) * t : value);
// Eine Kurve aus [Sekunde, Wert] mit geraden Stücken.
function along(kurve, seconds) {
  const next = kurve.findIndex(([when]) => when > seconds);
  if (next < 1) return kurve.at(next)[1];
  const [[a, from], [b, to]] = [kurve[next - 1], kurve[next]];
  return from + (to - from) * (seconds - a) / (b - a);
}
// Wer Bewegung reduziert hat, sieht statt des Flackerns nur ein sanftes Ausgehen.
const calmed = (kurve) => [kurve[0], kurve.at(-1)];

// game: das Spiel im Tal, places: { wald, werkstatt, zeitstrom }, onChange: Schritt gewechselt oder Geschichte zu Ende.
export function createStory({ stage, canvas, status, pipeline, game, places, settings, onChange }) {
  const captions = createCaptions(canvas), voice = createVoice(LINES, currentLanguage), { wald, werkstatt } = places, { paula } = game;
  const pointer = new THREE.Vector2(), ray = new THREE.Raycaster(), plane = new THREE.Plane(), hit = new THREE.Vector3(), look = new THREE.Vector3();
  const walk = { position: new THREE.Vector3(), yaw: 0, goal: null };
  let index = -1, time = 0, length = 0, drag = null, idle = 0, spoken = '', brook = 1, lines = [], said = 0, sounded = 0;
  const step = () => STEPS[index], active = () => index >= 0;
  const targets = { hoehle: () => CAVE.clone().setY(1.6), lampe: () => werkstatt.lamp, pip: () => werkstatt.hub, zapfen: () => werkstatt.slot, hebel: () => werkstatt.lever };

  // Ohne Stimme richtet sich die Länge nach der Lesezeit.
  function enter(next) {
    const before = step()?.ort;
    if (drag) putBack();
    index = next;
    paula.sprite.scale.x = 1; // der Wirbel macht sie klein
    time = idle = 0;
    walk.goal = null;
    const now = step();
    if (!now) return leave();
    const { ort, lage, paula: actor, satz, dauer, ton: sound, tusch } = now;
    if (ort !== 'tal' && before !== ort) places[ort].scene.add(paula.sprite);
    if (ort === 'tal') { game.takePaula(); if (settings.zeitlauf) settings.stunde = DAWN; }
    if (ort === 'werkstatt') werkstatt.set({ ...lage, sofort: before !== ort });
    // Am selben Ort geht sie zu Fuß weiter, statt zu springen.
    if (actor?.geht && before === ort) walk.goal = new THREE.Vector3(actor.x, 0, actor.z);
    else if (actor && 'x' in actor) { walk.position.set(actor.x, 0, actor.z); walk.yaw = actor.yaw; }
    paula.sprite.visible = ort === 'tal' || Boolean(actor);
    voice.stop();
    if (sound) ton(sound);
    // Nach einem großen Moment der Musik wartet die Erzählung, bis er ausklingt.
    const start = (tusch ? fanfare(tusch, ort) : 0) * CLEAR, plan = planLines(satz, { lengthOf: voice.lengthOf, textOf: (id) => text(`satz_${id}`), start });
    ({ lines } = plan);
    said = sounded = 0;
    length = Math.max(dauer ?? 0, plan.end + (lines.length ? AFTER_LINE : 0));
    onChange();
  }
  function leave() {
    if (drag) putBack();
    index = -1;
    lines = [];
    voice.stop();
    paula.sprite.visible = true;
    game.takePaula();
    captions.draw({});
    status.textContent = '';
    stage.style.cursor = '';
    onChange();
  }
  const next = () => enter(index + 1 < STEPS.length ? index + 1 : -1);
  // Überspringt den Film bis zur nächsten Aufgabe.
  function skip() {
    if (!active() || step().aufgabe || step().warten) return;
    let to = index + 1;
    while (STEPS[to] && !STEPS[to].aufgabe) to++;
    enter(STEPS[to] ? to : -1);
  }

  const onScreen = (place) => { const p = place.clone().project(filmCamera); return { x: p.x, y: p.y }; };
  const isNear = (place, reach = NEAR) => { const p = onScreen(place); return Math.hypot((p.x - pointer.x) * filmCamera.aspect, p.y - pointer.y) < reach * 1.6; };
  function aim({ clientX, clientY }) {
    const box = stage.getBoundingClientRect();
    pointer.set((clientX - box.left) / box.width * 2 - 1, 1 - (clientY - box.top) / box.height * 2);
    ray.setFromCamera(pointer, filmCamera);
  }
  function solve() {
    const { aufgabe } = step();
    if (aufgabe.art === 'gehen') { walk.goal = CAVE.clone().setZ(5.6); return; }
    if (aufgabe.ton) ton(aufgabe.ton);
    if (!STEPS[index + 1]?.tusch) phrase('geloest');
    next();
  }

  stage.addEventListener('pointerdown', (event) => {
    const task = active() && step().aufgabe;
    if (!task || event.button) return;
    event.preventDefault();
    aim(event);
    const goal = targets[task.ziel]();
    if (task.art === 'gehen') {
      if (isNear(goal, .2)) solve();
      else if (ray.ray.intersectPlane(plane.set(new THREE.Vector3(0, 1, 0), 0), hit)) walk.goal = new THREE.Vector3(THREE.MathUtils.clamp(hit.x, -9, 7), 0, THREE.MathUtils.clamp(hit.z, 5.6, 13));
    } else if (task.art === 'tippen') { if (isNear(goal)) solve(); else idle = MARK_AFTER; } else {
      const thing = werkstatt[task.ding];
      if (!isNear(thing.position)) { idle = MARK_AFTER; return; }
      drag = { thing, home: thing.position.clone(), lying: thing.rotation.clone() };
      setShadow(thing, false);
      thing.rotation.set(0, 0, 0); // in der Hand steht es aufrecht
      stage.setPointerCapture(event.pointerId);
      plane.setFromNormalAndCoplanarPoint(filmCamera.getWorldDirection(new THREE.Vector3()).negate(), thing.position.clone().lerp(goal, .5));
      carry();
    }
  });
  stage.addEventListener('pointermove', (event) => {
    const task = active() && step().aufgabe;
    if (!task) return;
    aim(event);
    if (drag) carry();
    stage.style.cursor = drag ? 'grabbing' : task.art === 'gehen' || isNear(task.art === 'ziehen' ? werkstatt[task.ding].position : targets[task.ziel]()) ? 'pointer' : '';
  });
  const setShadow = (thing, on) => thing.traverse((part) => { part.castShadow = on; });
  function carry() {
    if (!ray.ray.intersectPlane(plane, hit)) return;
    drag.thing.position.copy(filmCamera.position).lerp(hit, IN_HAND);
    drag.thing.scale.setScalar(IN_HAND);
    werkstatt.lightHand(filmCamera.position);
  }
  function letGo() { drag.thing.scale.setScalar(1); setShadow(drag.thing, true); werkstatt.lightHand(null); drag = null; }
  function putBack() { drag.thing.position.copy(drag.home); drag.thing.rotation.copy(drag.lying); letGo(); }
  function drop() {
    if (!drag) return;
    const done = isNear(targets[step().aufgabe.ziel](), .17);
    if (done) { letGo(); solve(); } else { putBack(); idle = MARK_AFTER; }
  }
  stage.addEventListener('pointerup', (event) => { if (drag) { aim(event); drop(); } });
  stage.addEventListener('pointercancel', () => { if (drag) putBack(); });

  function moveCamera(kamera, t) {
    const [from, to = from] = kamera, k = CALM ? 1 : ease(Math.min(t, 1));
    filmCamera.position.copy(vector(from[0])).lerp(vector(to[0]), k);
    const shake = CALM ? 0 : (step().beben ?? 0) * Math.min(t * 2, 1);
    if (shake) filmCamera.position.add(hit.set(Math.sin(time * 31), Math.sin(time * 37 + 1), 0).multiplyScalar(shake));
    filmCamera.lookAt(look.copy(vector(from[1])).lerp(vector(to[1]), k));
    filmCamera.updateMatrixWorld();
  }

  // Beim Zeitsprung verliert alles sein Gewicht.
  const lift = (shift = 0) => (step().schweben ?? 0) * ease(Math.min(time / 5, 1)) * (.8 + .2 * Math.sin(time * 1.3 + shift));

  function movePaula(dt, t) {
    const { paula: actor, schweben = 0 } = step();
    if (!actor) return null;
    let { pose = 'stehen' } = actor, takt = 1;
    if (walk.goal) {
      const dx = walk.goal.x - walk.position.x, dz = walk.goal.z - walk.position.z, far = Math.hypot(dx, dz), turn = Math.atan2(dx, dz) - walk.yaw;
      walk.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(dt * 8, 1);
      if (far > .1) { const go = Math.min(SPEED * dt, far); walk.position.x += dx / far * go; walk.position.z += dz / far * go; ({ pose, takt } = gait(SPEED)); }
      else walk.goal = null;
    } else if (actor.geht) walk.yaw = turnTowards(walk.yaw, actor.yaw, dt * 6);
    if (actor.nach) { walk.position.x = at([actor.x, actor.nach[0]], t); walk.position.z = at([actor.z, actor.nach[1]], t); }
    paula.sprite.position.copy(walk.position);
    // Sie fällt von oben ins Bild; die Pose federt den Aufprall selbst ab.
    if (actor.fall) paula.sprite.position.y = Math.max(0, 7 * (1 - (time / .4) ** 2));
    if (schweben) paula.sprite.position.y += lift();
    // Der Wirbel hebt sie an, dreht sie immer schneller und zieht sie klein ins Licht.
    if (step().wirbel) {
      const turn = CALM ? 0 : t * t * 15, wide = (1 - t) * Math.min(t * 5, 1) * 1.1;
      paula.sprite.position.add(look.set(Math.sin(turn) * wide, ease(t) * 1.3 + Math.cos(turn) * wide * .5, 0));
      walk.yaw = Math.PI + turn;
    }
    return { pose, takt, gesicht: actor.gesicht ?? null };
  }

  function drawStream(dt, date, t) {
    const place = places.zeitstrom, { paula: actor } = step();
    paula.sprite.position.copy(place.paulaAt).add(look.set(Math.sin(time * .7) * .4, Math.sin(time * 1.2) * .35, 0));
    place.clock.show(date, 1.15);
    place.update(dt, time, CALM ? .25 : .5 + t * .9);
    paula.update(dt, filmCamera, actor.yaw + (CALM ? 0 : Math.sin(time * .5) * .9), { pose: actor.pose, gesicht: 'ueberrascht' }, { x: 0, y: 0 }, place.lightFor(paula.sprite.position, filmCamera), settings.sparsam);
    pipeline.render(place.scene, filmCamera);
  }

  function drawFrame(dt, seconds, t) {
    const { ort, lage, huepfen, uhr } = step(), date = clockText(uhr ? at(uhr, t) : 0, currentLanguage());
    if (ort === 'tal') { game.draw(dt, seconds, filmCamera); return; }
    if (ort === 'zeitstrom') { drawStream(dt, date, t); return; }
    const mood = movePaula(dt, t), place = places[ort];
    if (ort === 'werkstatt' && lage.wach && !huepfen) place.follow(walk.position, dt);
    if (ort === 'wald') { const shown = Object.fromEntries(Object.entries(lage).map(([key, value]) => [key, value.kurve ? along(CALM && key === 'leuchten' ? calmed(value.kurve) : value.kurve, time) : at(value, ease(t))])); brook = shown.wasser; place.show(shown); }
    place.update(dt, ort === 'wald' ? walk.position : seconds, ort === 'wald' ? filmCamera : CALM);
    if (ort === 'werkstatt') { place.clock.show(date, uhr ? (CALM ? 1.1 : 1.1 + .2 * Math.sin(time * 9)) : .12 + .88 * place.hearing.lampe); // ohne Lampe ist die Uhr nur zu ahnen
      place.float(lift(2), time); place.robot.body.position.y = .92 + (huepfen ? Math.abs(Math.sin(time * 7)) * .35 * Math.max(0, 1 - time / 3) : 0); place.robot.antenna.rotation.z = huepfen ? Math.sin(time * 16) * .25 * Math.max(0, 1 - time / 3.5) : 0; }
    if (mood) paula.update(dt, filmCamera, walk.yaw, mood, { x: 0, y: 0 }, place.lightFor(walk.position, filmCamera), settings.sparsam);
    if (step().wirbel) { const small = Math.max(1 - t * t * .95, .05); paula.sprite.scale.set(small, small, 1); }
    pipeline.render(place.scene, filmCamera);
  }

  function drawCaptions(t) {
    const { titel, aufgabe, auf, ab, stempel } = step(), line = lineAt(lines, time), small = stage.clientWidth < SMALL, left = length - time, marked = aufgabe && idle >= MARK_AFTER && !walk.goal && !drag, radius = 17 + (CALM ? 0 : 2 * Math.sin(time * 4));
    const goal = aufgabe && onScreen(targets[aufgabe.ziel]()), start = aufgabe?.ding && onScreen(werkstatt[aufgabe.ding].position);
    const fade = auf && time < FADE ? { color: auf, amount: 1 - time / FADE } : ab && left < FADE ? { color: ab, amount: 1 - left / FADE } : null;
    captions.draw({
      title: titel && [text('titel'), text('untertitel')], text: line && text(`satz_${line.id}`), seconds: line ? time - line.at : 0, swirl: step().wirbel ? { place: onScreen(targets.hoehle()), t, turn: CALM ? 0 : time } : null, stamp: stempel && time < 9 ? clockText(1, currentLanguage()) : null, task: aufgabe && text(`aufgabe_${step().id}`), fade,
      marks: marked ? [start, goal].filter(Boolean).map((place) => ({ place, radius })) : drag && !isNear(targets[aufgabe.ziel](), .17) ? [{ place: goal, radius }] : [], path: marked && start ? [start, goal] : null, small,
    });
    if (captions.text !== spoken) status.textContent = spoken = captions.text;
  }

  return {
    get active() { return active(); },
    get step() { return step()?.id ?? null; },
    get isFilm() { return active() && !step().aufgabe && !step().warten; },
    get scene() { return step().ort === 'tal' ? game.scene : places[step().ort].scene; },
    // Für Musik und Geräusche, siehe klang/lage.js.
    get hearing() {
      const { ort, paula: actor, id, stille } = step(), forest = ort === 'wald';
      return { ort, stille, thema: id === 'titel' ? 'titel' : ort === 'zeitstrom' ? 'zeit' : ort, film: true, bach: forest ? .45 * brook : ort === 'tal' ? .5 : 0, person: actor && !actor.fall && !step().schweben && 'x' in actor && id !== 'rutsch' ? { x: walk.position.x, z: walk.position.z, boden: forest ? 'gras' : 'stein' } : null };
    },
    get voiceOn() { return voice.on; },
    set voiceOn(on) { voice.on = on; onChange(); },
    skip, leave, setAspect: captions.setAspect,
    // Für die Geräteprüfung: wo auf dem Bild die Hand der Spielerin jetzt hinmuss, von 0 bis 1.
    get hands() {
      const { aufgabe } = step() ?? {}, places = aufgabe ? [aufgabe.ding && werkstatt[aufgabe.ding].position, targets[aufgabe.ziel]()].filter(Boolean) : [];
      return places.map(onScreen).map(({ x, y }) => [(x + 1) / 2, (1 - y) / 2]);
    },
    open: () => enter(0),
    async play(id = STEPS[1].id) { await voice.prepare(); index = -1; /* kein Weitergehen vom alten Platz */ enter(STEPS.findIndex((s) => s.id === id)); },
    // Leertaste und Eingabe: weiter im Film, in einer Aufgabe der nächste Handgriff.
    press() { if (step()?.aufgabe) solve(); else skip(); },
    draw(dt, seconds) {
      time += dt;
      idle += dt;
      const { warten, aufgabe, kamera, dauer, toene = [] } = step(), t = warten ? .5 + .5 * Math.sin(time / dauer * Math.PI * 2) : aufgabe ? 0 : Math.min(time / length, 1);
      if (lines[said] && time >= lines[said].at) voice.speak(lines[said++].id);
      if (toene[sounded] && time >= toene[sounded][0]) { const [, name, options] = toene[sounded++]; ton(name, options); }
      moveCamera(kamera, t);
      drawFrame(dt, seconds, t);
      drawCaptions(t);
      if (aufgabe?.art === 'gehen' && walk.position.distanceTo(CAVE) < 1.4) next();
      else if (!aufgabe && !warten && time >= length) next();
    },
  };
}
