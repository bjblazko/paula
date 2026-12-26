// Der Wald Magasti am Abend: leuchtende Bäume, ein Bach, das Schloss in der Ferne und Paulas Baum mit dem Licht unter der Wurzel.
import * as THREE from 'three/webgpu';
import { color, float, floor, hash, instanceIndex, mix, mrt, normalView, positionLocal, positionWorld, sin, step, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { klima, lampGlow, noiseAt } from '../landschaft/klima.js';
import { createWeather } from '../landschaft/wetter.js';
import { block, GROUND_ID, idOutput, mesh, newId, ON_GROUND, seeded, speckle, stone, toon } from '../technik/look.js';
import { barkPale, limb } from './formen.js';
import { flickering } from './tree-kit.js';
import { createTree, createTrees, FOREST_TREES, PAULAS_TREE } from './trees.js';
import { createTufts, dirt, grass } from './valley.js';

const SIZE = 150, CASTLE = [-31, -42], TREES = 95, SPACING = 5;
export const CAVE = new THREE.Vector3(0, 0, 4.6);
const CAVE_LIGHT = new THREE.Vector3(0, 1.4, 4.4), CROWN = new THREE.Vector3(0, 13, 0), WOODS = new THREE.Vector3(-26, 7, -14);
const smooth = (a, b, v) => { const t = Math.min(Math.max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const brookX = (z) => 12 + 2.4 * Math.sin(z * .16);

export function forestHeight(x, z) {
  const beside = Math.abs(x - brookX(z)), hills = 1.4 * Math.sin(x * .13 + 2) * Math.cos(z * .11) + .5 * Math.sin(x * .4 + z * .3) + 1.2;
  const hill = 8 * Math.exp(-((x - CASTLE[0]) ** 2 + (z - CASTLE[1]) ** 2) / 260);
  return (hills + hill) * smooth(13, 28, Math.hypot(x, z)) * smooth(2, 9, beside) - 1.2 * Math.exp(-((beside / 1.9) ** 4));
}

function createGround() {
  const geometry = new THREE.PlaneGeometry(SIZE, SIZE, 200, 200).rotateX(-Math.PI / 2), { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    position.setY(i, forestHeight(x, z));
    uv.setXY(i, x / 4, z / 4);
  }
  geometry.computeVertexNormals();
  const material = toon(grass, GROUND_ID), spot = floor(positionWorld.xz.mul(16)).div(16);
  // Vor Paulas Baum ist die Wiese zu einem Platz ausgetreten.
  const worn = step(vec2(spot.x.add(2).div(9), spot.y.sub(9).div(5)).length().add(noiseAt(spot.div(9)).mul(.5)), 1);
  material.colorNode = mix(material.colorNode, toon(dirt, GROUND_ID).colorNode.mul(.8), worn).mul(noiseAt(spot.div(37)).mul(.4).add(.8));
  const ground = mesh(geometry, material);
  ground.castShadow = false;
  return ground;
}

function createBrook() {
  const rows = 60, geometry = new THREE.PlaneGeometry(1, 1, 1, rows), { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) { const z = (Math.floor(i / 2) / rows - .5) * 100; position.setXYZ(i, brookX(z) + (i % 2 ? 2.6 : -2.6), 0, z); }
  geometry.computeVertexNormals();
  const material = toon('#4fb3c9', GROUND_ID + 1), flow = klima.zeit, spot = floor(positionWorld.xz.mul(16)).div(16);
  const swell = noiseAt(vec2(spot.x.div(7), spot.y.div(15).sub(flow.mul(.05))));
  material.colorNode = mix(color('#2c7ea6'), color('#d5fbff'), step(.62, swell).mul(.7).add(swell.mul(.25)));
  material.emissiveNode = klima.horizont.mul(.16);
  material.side = THREE.DoubleSide;
  const water = mesh(geometry, material);
  water.castShadow = false;
  return water;
}

// Bäume in Gruppen je Entwurf, jeder etwas anders in Größe, Drehung und Farbton.
function createWoods() {
  const rnd = seeded(61), spots = [], groups = new Map(FOREST_TREES.map((number) => [number, []]));
  while (spots.length < TREES) {
    const x = (rnd() - .5) * 110, z = (rnd() - .5) * 100 - 6;
    const open = Math.hypot(x, z) < 17 || (z > 0 && Math.abs(x) < 17) || Math.abs(x - brookX(z)) < 5 || Math.hypot(x - CASTLE[0], z - CASTLE[1]) < 13 || spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < SPACING);
    if (open) continue;
    spots.push([x, z]);
    groups.get(FOREST_TREES[rnd() * FOREST_TREES.length | 0]).push({ at: [x, forestHeight(x, z), z], size: .6 + rnd() * .5, turn: rnd() * Math.PI * 2, nuance: (rnd() - .5) * .7 });
  }
  // Die nächsten zuerst: Schwache Geräte lassen die fernen weg.
  const far = ({ at: [x, , z] }) => Math.hypot(x, z - 12);
  return [...groups].map(([number, places]) => createTrees(number, places.sort((a, b) => far(a) - far(b))));
}

// Paulas Baum: der Blütenbaum, groß auf einem Wurzelstock mit der Höhle darunter.
function createPaulasTree() {
  const object = new THREE.Group(), light = uniform(0), tree = createTree(PAULAS_TREE, { at: [0, 0, 0], size: 1.55 });
  const profile = [[4.6, -.6], [4.1, .4], [3.5, 1.5], [2.7, 2.8], [2.05, 3.9], [1.7, 4.9], [1.3, 5.6]].map(([r, y]) => new THREE.Vector2(r, y));
  const stump = toon(barkPale, newId());
  stump.side = THREE.DoubleSide;
  object.add(tree.object, mesh(new THREE.LatheGeometry(profile, 18), stump));
  for (const [a, reach] of [[.1, 9], [.95, 7.5], [2.3, 8], [3.3, 9], [4.2, 7], [5.3, 8.5]]) {
    const at = (r, y, turn = 0) => [Math.sin(a + turn + .6) * r, y, Math.cos(a + turn + .6) * r];
    object.add(limb([at(2.6, 2.6), at(4.4, 1.3, .06), at(6.2, .5, -.08), at(reach, -.5, .1)], .85, .22, barkPale, newId()));
  }
  // Die Wurzel über dem Eingang.
  object.add(limb([[-2.9, -.4, 5], [-2.2, 1.9, 4.7], [0, 3, 4.3], [2.2, 1.9, 4.7], [2.9, -.4, 5]], .55, .5, barkPale, newId()));
  const hole = new THREE.MeshBasicNodeMaterial(), edge = positionLocal.xy.length().div(2.1);
  hole.colorNode = mix(color('#ffbf62').mul(light.mul(1.25)), color('#140b08'), floor(edge.add(light.mul(-.25)).max(0).mul(6)).div(6).min(1));
  hole.mrtNode = idOutput(newId());
  const mouth = mesh(new THREE.CircleGeometry(2.1, 24), hole, 0, .5, 4.35), lamp = new THREE.PointLight('#ffb45c', 0, 16, 1.4);
  // Lichtschein, der aus der Höhle auf den Platz fällt.
  const haze = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  haze.colorNode = color('#ff9c3c').mul(floor(uv().y.pow(1.8).mul(normalView.y.abs().max(normalView.x.abs()).oneMinus().mul(.6).add(.4)).mul(8)).div(8)).mul(light).mul(.3);
  haze.mrtNode = mrt({ objectId: vec4(0), normal: vec4(0) }); // Konturen dahinter bleiben stehen
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 4.4, 9, 32, 1, true).translate(0, -4.5, 0).rotateX(-Math.PI / 2), haze);
  beam.position.set(0, .5, 4.5);
  mouth.castShadow = false;
  lamp.position.set(0, 1.6, 6);
  object.add(mouth, beam, lamp);
  return { object, update: tree.update, get shine() { return light.value; }, setLight(value) { const breath = 1 + .1 * Math.sin(klima.zeit.value * 1.9) + .05 * Math.sin(klima.zeit.value * 7.3); light.value = value * breath; lamp.intensity = value * 70 * breath; } };
}

function createCastle() {
  const castle = new THREE.Group(), windows = new THREE.MeshBasicNodeMaterial(), roof = '#8d4a3c', wall = speckle(48, '#b9b2a4', ['#a8a194', '#c8c2b4', '#989286'], 80, 55);
  windows.colorNode = lampGlow('#ffcf70');
  windows.mrtNode = idOutput(newId());
  const tower = (x, z, r, h) => {
    castle.add(mesh(new THREE.CylinderGeometry(r, r * 1.1, h, 12), toon(wall), x, h / 2, z), mesh(new THREE.CylinderGeometry(r * 1.2, r * 1.2, .7, 12), toon(wall), x, h, z), mesh(new THREE.ConeGeometry(r * 1.3, r * 2.4, 12), toon(roof), x, h + r * 1.2 + .3, z));
    for (const y of [.45, .75]) castle.add(mesh(new THREE.BoxGeometry(.45, .9, .2), windows, x + r * .55, h * y, z + r * .86));
  };
  castle.add(block(11, 5, 5, stone, 0, 2.5, 0));
  tower(-5.5, 2, 1.7, 8);
  tower(5.5, 2, 1.7, 7);
  tower(-1, -1, 2.2, 12);
  tower(3, -2, 1.3, 9.5);
  for (let x = -3; x <= 3; x += 1.5) castle.add(mesh(new THREE.BoxGeometry(.5, .9, .2), windows, x, 3, 2.55));
  castle.position.set(CASTLE[0], forestHeight(...CASTLE) - .4, CASTLE[1]);
  castle.rotation.y = .6;
  return castle;
}

// Glühwürmchen, die sich langsam um ihren Platz bewegen.
function createFireflies() {
  const count = 130, material = new THREE.MeshBasicNodeMaterial({ fog: false }), i = float(instanceIndex), t = klima.zeit, chance = (n) => hash(i.add(n * 411 + 60));
  const home = vec3(chance(1).sub(.5).mul(64), chance(2).mul(5).add(.7), chance(3).sub(.5).mul(50)), drift = vec3(sin(t.mul(.5).add(chance(4).mul(9))), sin(t.mul(.8).add(chance(5).mul(9))).mul(.5), sin(t.mul(.4).add(chance(6).mul(9))));
  material.positionNode = positionLocal.mul(step(0, sin(t.mul(.9).add(chance(7).mul(9))).add(.45))).mul(klima.lampen).add(home).add(drift);
  material.colorNode = color('#ffe9a0').mul(1.4);
  material.mrtNode = idOutput(0);
  const flies = new THREE.InstancedMesh(new THREE.BoxGeometry(.09, .09, .09), material, count);
  for (let k = 0; k < count; k++) flies.setMatrixAt(k, new THREE.Matrix4());
  flies.frustumCulled = false;
  return flies;
}

// Wenn der Baum erlischt, rieseln seine letzten Lichtfunken aus der Krone. age: Sekunden seit dem Erlöschen, darunter ist nichts zu sehen.
function createSparks() {
  const count = 170, age = uniform(-1), material = new THREE.MeshBasicNodeMaterial({ fog: false }), i = float(instanceIndex), chance = (n) => hash(i.add(n * 523 + 90));
  const angle = chance(1).mul(6.283), out = chance(2).sqrt().mul(6.5), late = chance(5).mul(.7), t = age.sub(late).max(0), life = float(1).sub(t.div(chance(3).mul(1.6).add(1.7))).max(0);
  const home = vec3(sin(angle).mul(out), chance(4).mul(6).add(10.5), sin(angle.add(1.571)).mul(out)), drift = vec3(sin(t.mul(2.2).add(angle)).mul(.5), t.mul(t).mul(-.75).sub(t.mul(.5)), sin(t.mul(1.7).add(angle.mul(3))).mul(.5));
  material.positionNode = positionLocal.mul(life.mul(step(0, age))).add(home).add(drift);
  material.colorNode = mix(color('#ff5a9a'), color('#fff0c0'), life).mul(life.mul(1.2).add(.4));
  material.mrtNode = idOutput(0);
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .16, .16), material, count);
  for (let k = 0; k < count; k++) sparks.setMatrixAt(k, new THREE.Matrix4());
  sparks.frustumCulled = sparks.visible = false;
  return { object: sparks, set(value) { age.value = value; sparks.visible = value >= 0 && value < 4.5; } };
}

export function createForest(settings) {
  const scene = new THREE.Scene(), evening = { ...settings, wetter: 'sonnig', wolken: .3, regen: 0, schnee: 0, nebel: .1, wind: .3, stunde: 18 };
  const weather = createWeather(scene, evening), old = createPaulasTree(), brook = createBrook(), sparks = createSparks(), woods = createWoods();
  let share = 1;
  scene.add(createGround(), brook, sparks.object, ...woods.map(({ object }) => object), old.object, createCastle(), createFireflies(),
    createTufts((x, z) => (Math.hypot(x, z) > 7 && Math.abs(x - brookX(z)) > 2.6 && Math.hypot((x + 2) / 9, (z - 9) / 5) > .9 ? forestHeight(x, z) : null)));
  return {
    scene,
    groundAt: forestHeight,
    lightFor: (position, camera) => weather.lightFor(position, camera, [
      { position: CAVE_LIGHT, color: [1, .66, .3], strength: 1.5 * old.shine, reach: 7 },
      { position: CROWN, color: [1, .5, .78], strength: .9 * evening.leuchten * weather.mood.lamps, reach: 14 },
      { position: WOODS, color: [.3, .85, .9], strength: .6 * weather.mood.lamps, reach: 40 }, // der leuchtende Wald hinter ihr
    ]),
    // stunde: Uhrzeit am Abend, leuchten: wie hell Paulas Baum ist, wasser: wie voll der Bach ist, licht: Schein unter der Wurzel.
    show({ stunde, leuchten, wasser, licht, funken = -1 }) {
      sparks.set(funken);
      evening.stunde = stunde;
      evening.leuchten = THREE.MathUtils.clamp(leuchten, 0, 1);
      brook.position.y = -.95 + wasser * .7;
      old.setLight(licht);
    },
    update(dt, position, camera) {
      for (const key of ['schatten', 'weich', 'wolkenschatten']) evening[key] = settings[key];
      if (share !== settings.dichte) { share = settings.dichte; for (const grove of woods) grove.setShare(share); }
      weather.update(dt, position, camera);
      old.update(flickering(evening.leuchten, klima.zeit.value), weather.mood.lamps);
      klima.draussen.value = 1;
      klima.bauansicht.value = 0;
      klima.ferne.value.set(45, 120);
    },
  };
}
