// Gemeinsame Regler für alle Materialien draußen: Wind, Nässe, Schnee, Wolkenschatten, Himmel und Nebel.
import * as THREE from 'three/webgpu';
import { abs, cameraPosition, color, dot, exp, float, floor, fog, fract, hash, max, min, mix, normalWorld, positionView, positionWorld, positionWorldDirection, sin, smoothstep, step, texture, uniform, vec2, vec3 } from 'three/tsl';

const NOISE = 128;
export const klima = {
  zeit: uniform(0), drift: uniform(new THREE.Vector2()), wind: uniform(.3), nass: uniform(0), schnee: uniform(0), regen: uniform(0), nebel: uniform(0), wolken: uniform(.2),
  draussen: uniform(1), wolkenschatten: uniform(1), ferne: uniform(new THREE.Vector2(38, 95)), bauansicht: uniform(0), nacht: uniform(0), lampen: uniform(0),
  sonne: uniform(new THREE.Vector3(0, 1, 0)), mond: uniform(new THREE.Vector3(0, 1, 0)), sonnenfarbe: uniform(new THREE.Vector3(1, 1, 1)), licht: uniform(new THREE.Vector3(1, 1, 1)),
  zenit: uniform(new THREE.Vector3()), horizont: uniform(new THREE.Vector3()),
};

// Weiches, nahtlos kachelbares Rauschen, Werte 0 bis 1. Auch auf der CPU lesbar.
const noise = (() => {
  const field = new Float32Array(NOISE * NOISE), rnd = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (const [cells, weight] of [[6, .5], [13, .3], [29, .2]]) for (let y = 0; y < NOISE; y++) for (let x = 0; x < NOISE; x++) {
    const u = x / NOISE * cells, v = y / NOISE * cells, i = Math.floor(u), j = Math.floor(v), ease = (t) => t * t * (3 - 2 * t), a = ease(u - i), b = ease(v - j), at = (p, q) => rnd(p % cells, q % cells, cells);
    field[y * NOISE + x] += weight * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b);
  }
  const low = Math.min(...field), high = Math.max(...field);
  return field.map((v) => (v - low) / (high - low));
})();
const noiseMap = new THREE.DataTexture(Uint8Array.from(noise, (v) => v * 255), NOISE, NOISE, THREE.RedFormat);
noiseMap.wrapS = noiseMap.wrapT = THREE.RepeatWrapping;
noiseMap.magFilter = noiseMap.minFilter = THREE.LinearFilter;
noiseMap.needsUpdate = true;
export const noiseAt = (uv) => texture(noiseMap, uv).r;

const CLOUD_SIZE = 74, SHADE = .72;
const cloudEdge = (n, cover) => smoothstep(float(1).sub(cover.mul(.95)), float(1.16).sub(cover.mul(.95)), n);
// Wie viel Sonne an einer Stelle durch die Wolkenlücken kommt.
export const sunThrough = () => {
  const spot = floor(positionWorld.xz.mul(8)).div(8);
  return float(1).sub(cloudEdge(noiseAt(spot.add(klima.drift).div(CLOUD_SIZE)), klima.wolken).mul(klima.wolkenschatten).mul(SHADE));
};
export function sunThroughAt(x, z) {
  const u = (((x + klima.drift.value.x) / CLOUD_SIZE % 1) + 1) % 1, v = (((z + klima.drift.value.y) / CLOUD_SIZE % 1) + 1) % 1, cover = klima.wolken.value * .95;
  const t = Math.min(Math.max((noise[(v * NOISE | 0) * NOISE + (u * NOISE | 0)] - 1 + cover) / .16, 0), 1);
  return 1 - t * t * (3 - 2 * t) * klima.wolkenschatten.value * SHADE;
}

// Nasses wird dunkler, auf Flächen nach oben bleibt Schnee liegen.
export function weathered(base) {
  const spot = floor(positionWorld.mul(16)).div(16), up = normalWorld.y;
  const grain = noiseAt(spot.xz.div(9).add(spot.y.div(31))).mul(.6).add(hash(spot.x.mul(57).add(spot.z.mul(131)).add(9000)).mul(.4));
  const cover = step(grain, klima.schnee.mul(smoothstep(.3, .75, up)).mul(1.15)).mul(klima.draussen);
  const wet = base.mul(float(1).sub(klima.nass.mul(klima.draussen).mul(.38)));
  return mix(wet, vec3(.78, .85, .95), cover);
}

// Ringe, die Regentropfen auf Wasser und Boden schlagen.
export function dropRings(spot, scale, seed) {
  const p = spot.mul(scale), cell = floor(p), id = cell.x.mul(37).add(cell.y.mul(113)).add(seed + 20000), born = klima.zeit.mul(1.4).add(hash(id)), age = fract(born);
  const centre = cell.add(vec2(hash(id.add(floor(born).mul(7))), hash(id.add(floor(born).mul(13)).add(5))).mul(.5).add(.25)), d = p.sub(centre).length();
  return step(abs(d.sub(age.mul(.3))), .045).mul(float(1).sub(age)).mul(step(hash(id.add(77)), klima.regen));
}

// Himmel mit Verlauf in Stufen, Sonne, Mond, Sternen und ziehenden Wolken.
export function skyNode() {
  const dir = positionWorldDirection, h = max(floor(dir.y.mul(40)).div(40), 0), sunny = dot(dir, klima.sonne), clear = float(1).sub(klima.wolken.mul(.9));
  const base = mix(klima.horizont, klima.zenit, h.mul(2.2).min(1).pow(.7));
  const glow = klima.sonnenfarbe.mul(max(sunny, 0).pow(24).mul(.45).add(step(.9985, sunny).mul(3))).mul(clear).mul(step(-.02, klima.sonne.y));
  const moon = vec3(.85, .9, 1).mul(step(.9991, dot(dir, klima.mond))).mul(klima.nacht).mul(clear);
  const cell = floor(dir.mul(300)), star = step(.9982, hash(cell.x.mul(71).add(cell.y.mul(191)).add(cell.z.mul(313)).add(90000))).mul(klima.nacht).mul(clear).mul(step(.02, dir.y));
  const plane = dir.xz.div(max(dir.y, .02).add(.12)), drift = klima.drift.div(CLOUD_SIZE * 1.6);
  const cloud = cloudEdge(noiseAt(plane.mul(.11).add(drift)).mul(.7).add(noiseAt(plane.mul(.31).add(drift.mul(1.7))).mul(.3)), klima.wolken.mul(.85).add(.12)).mul(smoothstep(.0, .12, dir.y));
  const cloudColor = mix(klima.horizont, vec3(1), .35).mul(float(1.15).sub(klima.wolken.mul(.45))).mul(float(1).sub(klima.nacht.mul(.8)));
  const sky = mix(base.add(glow).add(moon).add(star.mul(.8)), cloudColor, floor(cloud.mul(4)).div(4).mul(.85));
  return mix(sky, klima.horizont, klima.nebel.mul(float(1.1).sub(smoothstep(0, .8, dir.y).mul(.5))).min(.97));
}

// Dunst in der Ferne und Nebel. Entscheidend ist, wie viel Nebel zwischen Kamera und Punkt liegt: Weiter weg sieht
// man immer weniger. Unten ist er dichter, darum wird über die Höhe entlang des Blicks gemittelt.
const FOG = { density: .045, floor: .45, layer: 5, low: -2.5 }, PLAN = { path: 13, above: 8 }; // die Bauansicht steht künstlich weit weg
const layerAt = (y) => exp(y.max(FOG.low).div(-FOG.layer));
function hazeAmount() {
  const far = smoothstep(klima.ferne.x, klima.ferne.y, positionView.z.negate()), y = positionWorld.y;
  const path = mix(positionView.length(), PLAN.path, klima.bauansicht), eye = mix(cameraPosition.y, y.add(PLAN.above), klima.bauansicht).max(FOG.low);
  const rise = eye.sub(y.max(FOG.low)), safe = rise.abs().max(.05), low = min(eye, y.max(FOG.low));
  const mean = layerAt(low).sub(layerAt(low.add(safe))).mul(FOG.layer).div(safe).mul(1 - FOG.floor).add(FOG.floor);
  const drifting = noiseAt(positionWorld.xz.add(klima.drift.mul(.6)).div(46)).mul(.4).add(.8);
  const clear = exp(klima.nebel.mul(klima.draussen).mul(FOG.density).mul(path).mul(mean).mul(drifting).negate());
  return float(1).sub(float(1).sub(far).mul(clear)).min(.97);
}
export const haze = hazeAmount();
export const hazeNode = () => fog(klima.horizont, haze);

export const lampGlow = (hex) => color(hex).mul(klima.lampen.mul(2.4).add(.35));
export const sway = (phase, amount) => { const t = klima.zeit.mul(klima.wind.mul(1.6).add(1.1)).add(phase); return vec3(sin(t).add(sin(t.mul(2.3)).mul(.4)), 0, sin(t.mul(.8).add(2)).mul(.7)).mul(klima.wind).mul(amount); };
