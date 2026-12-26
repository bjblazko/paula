// Führt Uhrzeit und Wetter: lässt alles weich übergehen, stellt Sonne, Himmel und Umgebungslicht ein.
import * as THREE from 'three/webgpu';
import { paintedLight } from '../figur/lichtkanten.js';
import { ton } from '../klang/klang.js';
import { hazeNode, klima, skyNode, sunThrough, sunThroughAt } from './klima.js';
import { createPrecipitation } from './niederschlag.js';
import { clamp, moodAt, REGLER, WETTER } from './stimmung.js';

const STORE = 'paula-landschaft', SHADOW = { half: 27, size: 2048, distance: 45 }, NOON = 1.62, CHEST = 1.8;
export const LICHT = { schatten: true, weich: true, wolkenschatten: true, ecken: true, leuchten: true, stufen: true, kontur: true, glatt: true, dunst: true, stimmung: true };
// dichte: wie viele Bäume im Wald stehen.
export const QUALITAET = {
  voll: { schatten: true, weich: true, wolkenschatten: true, ecken: true, leuchten: true, glatt: true, sparsam: false, dichte: 1 },
  sparsam: { schatten: true, weich: false, wolkenschatten: false, ecken: false, leuchten: false, glatt: false, sparsam: true, dichte: .7 },
  schnell: { schatten: false, weich: false, wolkenschatten: false, ecken: false, leuchten: false, glatt: false, sparsam: true, dichte: .4 },
};
const STUFEN = Object.keys(QUALITAET);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// qualitaet: auto, voll oder schnell. Ohne WebGPU ist das Gerät vermutlich schwächer, dann beginnt auto sparsam.
export function loadSettings(strong) {
  const start = { stunde: 7, zeitlauf: !calm, wetter: 'sonnig', ...LICHT, qualitaet: 'auto', stufe: strong ? 'voll' : 'sparsam' };
  for (const key of REGLER) start[key] = WETTER.sonnig[key];
  let kept = {};
  try { kept = JSON.parse(localStorage.getItem(STORE) ?? '{}'); } catch { /* unlesbar: von vorn */ }
  // Frühere Fassungen kannten keine Stufen.
  const stufe = kept.stufe in QUALITAET ? kept.stufe : start.stufe;
  return { ...start, ...QUALITAET[stufe], ...kept, stufe, dichte: QUALITAET[stufe].dichte };
}
export function setQuality(settings, qualitaet, strong) {
  const stufe = qualitaet === 'auto' ? (strong ? 'voll' : 'sparsam') : qualitaet;
  Object.assign(settings, { qualitaet, stufe }, QUALITAET[stufe]);
}
// Eine Stufe einfacher, wenn die Wahl auf auto steht. Liefert false, wenn es nicht mehr einfacher geht.
export function easeQuality(settings) {
  const next = STUFEN[STUFEN.indexOf(settings.stufe) + 1];
  if (settings.qualitaet !== 'auto' || !next) return false;
  Object.assign(settings, { stufe: next }, QUALITAET[next]);
  return true;
}
export function saveSettings(settings) { try { localStorage.setItem(STORE, JSON.stringify(settings)); } catch { /* privater Modus: gilt dann nur für diese Seite */ } }

function createSun() {
  const sun = new THREE.DirectionalLight('#ffffff', 1), { camera } = sun.shadow;
  sun.colorNode = klima.licht.mul(sunThrough());
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW.size, SHADOW.size);
  Object.assign(camera, { left: -SHADOW.half, right: SHADOW.half, top: SHADOW.half, bottom: -SHADOW.half, near: 1, far: 100 });
  sun.shadow.bias = -.0015;
  sun.shadow.normalBias = .05;
  return sun;
}

export function createWeather(scene, settings) {
  const sun = createSun(), sky = new THREE.HemisphereLight('#ffffff', '#ffffff', 1), fall = createPrecipitation();
  const now = Object.fromEntries(REGLER.map((key) => [key, settings[key]])), key = new THREE.Vector3(), axes = [new THREE.Vector3(), new THREE.Vector3()], UP = new THREE.Vector3(0, 1, 0);
  let mood = null, lying = settings.schnee > .2 ? settings.schnee : 0, wet = settings.regen > .1 ? 1 : 0, flash = 0, nextFlash = 3;
  scene.backgroundNode = skyNode();
  scene.fogNode = hazeNode();
  scene.add(sun, sun.target, sky, fall.object);

  // Der Schattenausschnitt wandert nur in ganzen Schattenpixeln, sonst flimmern die Ränder.
  function placeSun(position) {
    axes[0].crossVectors(UP, key).normalize();
    axes[1].crossVectors(key, axes[0]);
    const texel = SHADOW.half * 2 / SHADOW.size, target = sun.target.position.copy(position);
    for (const axis of axes) { const along = position.dot(axis); target.addScaledVector(axis, Math.round(along / texel) * texel - along); }
    sun.position.copy(target).addScaledVector(key, SHADOW.distance);
  }

  function lightning(dt, storm) {
    flash = Math.max(flash - dt * 2.2, 0);
    if (!storm || (nextFlash -= dt) > 0) return;
    if (!calm) flash = 1;
    ton('donner', { nah: Math.random() });
    nextFlash = 6 + Math.random() * 7;
  }

  return {
    get mood() { return mood; },
    get shown() { return now; },
    update(dt, position, camera) {
      const ease = 1 - Math.exp(-dt * 1.8);
      for (const name of REGLER) now[name] += (settings[name] - now[name]) * ease;
      mood = moodAt(settings.stunde, now);
      // Schnee bleibt langsam liegen und taut langsam, nasser Boden trocknet nach.
      lying += (clamp(now.schnee * 1.25) - lying) * (1 - Math.exp(-dt * (now.schnee > .05 ? .28 : .4)));
      wet += (clamp(now.regen * 2) - wet) * (1 - Math.exp(-dt * (now.regen > .05 ? .9 : .25)));
      lightning(dt, WETTER[settings.wetter]?.blitze && now.regen > .5);
      const speed = .6 + now.wind * 5;
      klima.zeit.value += dt;
      klima.drift.value.x += dt * speed;
      klima.drift.value.y += dt * speed * .35;
      Object.entries({ wind: now.wind, nass: wet, schnee: lying, regen: now.regen, nebel: now.nebel, wolken: now.wolken, nacht: mood.night, lampen: mood.lamps, wolkenschatten: settings.wolkenschatten ? 1 - clamp((now.wolken - .75) * 4) : 0 })
        .forEach(([name, value]) => { klima[name].value = value; });
      klima.sonne.value.fromArray(mood.sun);
      klima.mond.value.fromArray(mood.moon);
      klima.sonnenfarbe.value.fromArray(mood.sunColor);
      klima.licht.value.fromArray(mood.keyLight).addScalar(flash * flash * 2.4); // der Blitz wirft harte Schatten
      klima.zenit.value.fromArray(mood.zenith).addScalar(flash * .25);
      klima.horizont.value.fromArray(mood.horizon).addScalar(flash * .25);
      sky.color.setRGB(...mood.skyLight).addScalar(flash * 1.6);
      sky.groundColor.setRGB(...mood.groundLight);
      key.fromArray(mood.key);
      sun.castShadow = settings.schatten;
      sun.shadow.radius = settings.weich ? 2.4 : 0;
      placeSun(position);
      fall.update(position, camera, now.schnee);
    },
    // Dasselbe Licht für die gemalte Paula, dazu Lampen in ihrer Nähe: [{ position, color, strength, reach }].
    lightFor(position, camera, lamps = []) {
      const through = sunThroughAt(position.x, position.z), tone = (v) => Math.min((v / NOON) ** .45, 1.25);
      const around = mood.skyLight.map((c) => c * 1.15 / Math.PI + flash * .5), full = around.map((c, i) => c + (mood.keyLight[i] * through + flash * flash * 2) / Math.PI);
      const ambient = around.map((c) => tone(c * 1.15)), lights = [{ direction: key, color: full.map((c, i) => tone(c * 1.15) - ambient[i]) }];
      for (const { position: at, color, strength, reach } of lamps) {
        const direction = at.clone().sub(position).setY(at.y - position.y - CHEST), power = strength / (1 + direction.lengthSq() / reach ** 2);
        if (power > .02) lights.push({ direction, color: color.map((c) => c * power) });
      }
      // Der Himmel zeichnet oben eine zarte Kante, damit sie sich immer vom Hintergrund löst.
      lights.push({ direction: UP, color: mood.skyLight.map((c) => .1 + c * .22), rim: 1.2 });
      return paintedLight(camera, ambient, lights);
    },
  };
}
