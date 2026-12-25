// Der Wald Magasti am Abend: leuchtende Bäume, ein Bach, das Schloss in der Ferne und der alte Baum mit dem Licht unter der Wurzel.
import * as THREE from 'three/webgpu';
import { color, float, floor, hash, instanceIndex, mix, mrt, positionLocal, positionWorld, sin, smoothstep, step, uniform, vec2, vec3, vec4 } from 'three/tsl';
import { haze, klima, lampGlow, noiseAt, sway } from '../landschaft/klima.js';
import { createWeather } from '../landschaft/wetter.js';
import { block, GROUND_ID, idOutput, mesh, newId, seeded, speckle, stone, toon } from '../technik/look.js';
import { bark, limb, MOSS } from './formen.js';
import { createTufts, dirt, grass, leaves } from './valley.js';

const SIZE = 150, CASTLE = [-31, -42], TREE_IDS = 300, TREES = 95;
export const CAVE = new THREE.Vector3(0, 0, 4.6);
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
  // Vor dem alten Baum ist die Wiese zu einem Platz ausgetreten.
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

const crownLook = speckle(48, '#3f8a4c', ['#357a44', '#4f9d55', '#62b060', '#2e6d42'], 150, 54);
// Leuchtende Flecken im Laub. Bei Tag sieht man sie kaum.
const shining = (power, seed) => {
  const spot = floor(positionWorld.mul(9)).div(9), chance = hash(spot.x.mul(57).add(spot.y.mul(113)).add(spot.z.mul(191)).add(5000 + seed)), patch = smoothstep(.35, .7, noiseAt(positionWorld.xz.add(positionWorld.y).div(17)));
  // Wenige helle Punkte, dazwischen ein weicher Schimmer, der nach unten hin stärker wird.
  const spark = step(.9, chance).mul(chance.mul(10).sub(8.6)).mul(patch.mul(.8).add(.2));
  return color(MOSS).mul(spark.mul(.95).add(patch.mul(.1)).add(.035)).mul(sin(klima.zeit.mul(1.3).add(positionWorld.x.mul(.4))).mul(.2).add(.8)).mul(power);
};

function createTrees() {
  const trunkMaterial = toon(bark), crownMaterial = toon(crownLook), glow = uniform(1), rnd = seeded(61), pose = new THREE.Object3D(), spots = [];
  crownMaterial.positionNode = positionLocal.add(sway(float(instanceIndex), .07));
  crownMaterial.emissiveNode = shining(glow, 0);
  crownMaterial.mrtNode = mrt({ objectId: vec4(floor(float(instanceIndex).div(3)).add(TREE_IDS), haze, 0, 1) });
  while (spots.length < TREES) {
    const x = (rnd() - .5) * 110, z = (rnd() - .5) * 100 - 6;
    const open = Math.hypot(x, z) < 15 || (z > 0 && Math.abs(x) < 17) || Math.abs(x - brookX(z)) < 5 || Math.hypot(x - CASTLE[0], z - CASTLE[1]) < 13 || spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 4);
    if (!open) spots.push([x, z, .8 + rnd() * .6]);
  }
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(.42, .75, 7, 8), trunkMaterial, TREES), crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.5, 1), crownMaterial, TREES * 3);
  spots.forEach(([x, z, size], i) => {
    const y = forestHeight(x, z), put = (target, k, dx, dy, dz, scale) => { pose.position.set(x + dx * size, y + dy * size, z + dz * size); pose.scale.setScalar(scale * size); pose.rotation.set(0, i, 0); pose.updateMatrix(); target.setMatrixAt(k, pose.matrix); };
    put(trunks, i, 0, 3, 0, 1);
    put(crowns, i * 3, 0, 8, 0, 1);
    put(crowns, i * 3 + 1, 1.5, 6.6, .7, .72);
    put(crowns, i * 3 + 2, -1.3, 6.9, -.6, .78);
  });
  for (const part of [trunks, crowns]) { part.castShadow = part.receiveShadow = true; part.frustumCulled = false; }
  return { objects: [trunks, crowns], glow };
}

function createOldTree() {
  const tree = new THREE.Group(), glow = uniform(1), light = uniform(0), wood = newId();
  const profile = [[4.6, -.6], [4.1, .4], [3.4, 1.8], [2.9, 4], [2.6, 7], [2.9, 9.5], [3.4, 11]].map(([r, y]) => new THREE.Vector2(r, y));
  const trunk = toon(bark, wood);
  trunk.side = THREE.DoubleSide;
  tree.add(mesh(new THREE.LatheGeometry(profile, 18), trunk));
  for (const [a, reach] of [[.1, 9], [.95, 7.5], [2.3, 8], [3.3, 9], [4.2, 7], [5.3, 8.5]]) {
    const at = (r, y, turn = 0) => [Math.sin(a + turn + .6) * r, y, Math.cos(a + turn + .6) * r];
    tree.add(limb([at(2.6, 2.6), at(4.4, 1.3, .06), at(6.2, .5, -.08), at(reach, -.5, .1)], .85, .22, bark, newId()));
  }
  // Die Wurzel über dem Eingang.
  tree.add(limb([[-2.9, -.4, 5], [-2.2, 1.9, 4.7], [0, 3, 4.3], [2.2, 1.9, 4.7], [2.9, -.4, 5]], .55, .5, bark, newId()));
  const hole = new THREE.MeshBasicNodeMaterial(), edge = positionLocal.xy.length().div(2.1);
  hole.colorNode = mix(color('#ffbf62').mul(light.mul(1.25)), color('#140b08'), floor(edge.add(light.mul(-.25)).max(0).mul(6)).div(6).min(1));
  hole.mrtNode = idOutput(newId());
  const mouth = mesh(new THREE.CircleGeometry(2.1, 24), hole, 0, .5, 4.35);
  mouth.castShadow = false;
  tree.add(mouth);
  for (const [x, y, z, r] of [[0, 15, 0, 4.4], [4.2, 13, 1, 3.2], [-4.1, 13.4, .6, 3.3], [.6, 12.6, 3.6, 2.9], [-1.4, 13, -3.6, 3.2], [2.6, 16.6, -1, 2.8], [-2.6, 16.8, .4, 2.7]]) {
    const crown = toon(leaves, newId());
    crown.positionNode = positionLocal.add(sway(uniform(x), .12));
    crown.emissiveNode = shining(glow.mul(1.2), 7);
    tree.add(mesh(new THREE.IcosahedronGeometry(r, 2), crown, x, y, z));
  }
  const lamp = new THREE.PointLight('#ffb45c', 0, 16, 1.4);
  lamp.position.set(0, 1.6, 6);
  tree.add(lamp);
  return { object: tree, glow, setLight(value) { light.value = value; lamp.intensity = value * 45; } };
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

export function createForest(settings) {
  const scene = new THREE.Scene(), evening = { ...settings, wetter: 'sonnig', wolken: .3, regen: 0, schnee: 0, nebel: .1, wind: .3, stunde: 18 };
  const weather = createWeather(scene, evening), trees = createTrees(), old = createOldTree(), brook = createBrook();
  scene.add(createGround(), brook, ...trees.objects, old.object, createCastle(), createFireflies(),
    createTufts((x, z) => (Math.hypot(x, z) > 7 && Math.abs(x - brookX(z)) > 2.6 && Math.hypot((x + 2) / 9, (z - 9) / 5) > .9 ? forestHeight(x, z) : null)));
  return {
    scene,
    groundAt: forestHeight,
    lightFor: (position, camera) => weather.lightFor(position, camera, [.3, .26, .21]),
    // stunde: Uhrzeit am Abend, leuchten: wie hell der alte Baum ist, wasser: wie voll der Bach ist, licht: Schein unter der Wurzel.
    show({ stunde, leuchten, wasser, licht }) {
      evening.stunde = stunde;
      evening.leuchten = leuchten;
      brook.position.y = -.95 + wasser * .7;
      old.setLight(licht);
    },
    update(dt, position, camera) {
      for (const key of ['schatten', 'weich', 'wolkenschatten']) evening[key] = settings[key];
      weather.update(dt, position, camera);
      trees.glow.value = weather.mood.lamps;
      old.glow.value = evening.leuchten * weather.mood.lamps * 1.5;
      klima.draussen.value = 1;
      klima.bauansicht.value = 0;
      klima.ferne.value.set(45, 120);
    },
  };
}
