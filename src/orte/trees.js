// Entwürfe für die leuchtenden Bäume von Magasti. Die Nummern stammen aus der Auswahl und bleiben, auch wenn ein Entwurf wegfällt.
import * as THREE from 'three/webgpu';
import { float, floor, fract, hash, instanceIndex, positionGeometry, positionLocal, positionWorld, sin, smoothstep, step, uv, vec3 } from 'three/tsl';
import { klima, noiseAt, sway } from '../landschaft/klima.js';
import { mesh, paint, speckle } from '../technik/look.js';
import { barkPale } from './formen.js';
import { createGrove, createSingleTree, own } from './tree-kit.js';

const TAU = Math.PI * 2, { sin: s, cos: c } = Math;
const night = speckle(48, '#2f6b4a', ['#275c40', '#3a7d55', '#468c5e', '#214f39'], 150, 81), teal = speckle(48, '#2b6a68', ['#235957', '#37807a', '#1d4c4c'], 140, 82);
const leafCard = (tones, seed) => paint(16, 16, (dot, rnd) => {
  for (let i = 0; i < 13; i++) { const x = 2 + rnd() * 10, y = 2 + rnd() * 10, tone = tones[rnd() * tones.length | 0]; dot(tone, x, y, 3, 2); dot(tone, x + 1, y - 1, 1, 4); }
}, seed);
const greenLeaf = leafCard(['#2f7048', '#3b8656', '#4a9a60', '#275f3e'], 84), bluntLeaf = leafCard(['#29706a', '#348780', '#205a58'], 85), blossom = leafCard(['#f3b7cf', '#ffd9e4', '#e58fb3', '#fff0ea'], 86);

const instance = (n) => hash(float(instanceIndex).add(n * 977 + 300));
const inPixels = () => floor(positionWorld.mul(9)).div(9);
const patches = (size) => noiseAt(positionWorld.xz.add(positionWorld.y.mul(.8)).div(size));

const DESIGNS = [
  { number: 1, name: 'Kugelkrone mit Lichtadern', aura: ['#63f0cf', 9.6, 9], build(k) {
    k.trunk([[1.7, -.4], [1.2, .7], [.85, 2.4], [.75, 5], [1, 7]], k.timber()); k.roots(5, 3.4, .9, k.timber());
    const p = inPixels(), vein = step(.93, sin(noiseAt(p.xz.add(p.y).div(13)).mul(38)).abs());
    k.lumps([[0, 10, 0, 3.1], [2.5, 8.8, .6, 2.3], [-2.5, 9, .4, 2.3], [.3, 8.6, 2.4, 2.1], [0, 8.8, -2.3, 2.2], [1, 11.8, .2, 2]], night, k.shine('#74ffdc', 1, vein.mul(1.35).add(.09)), 2);
  } },
  { number: 2, name: 'Laternenbaum', aura: ['#ffbf5a', 8, 9], build(k) {
    k.trunk([[1.8, -.4], [1.2, .8], [.9, 2.6], [.85, 5], [.6, 7.5]], k.timber()); k.roots(6, 3.6, .9, k.timber());
    const balls = [], glow = k.lightMaterial('#ffc65c', 1.5), string = k.solid('#3a2a1e');
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, r = 3.6 + (i % 2) * .8, y = 8.4 + (i % 3) * .9; k.branch([[0, 5.4, 0], [s(a) * r * .5, 7.6, c(a) * r * .5], [s(a) * r, y, c(a) * r]], .42, .16, k.timber()); balls.push([s(a) * r, y + .5, c(a) * r, 1.75, .75]); }
    balls.push([0, 11, 0, 2.6, .8]);
    k.leaves(balls, 105, greenLeaf, k.shine('#ffb650', .16));
    for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 1.5 + (i % 5) * .75, y = 5.7 + (i % 4) * .55, x = s(a) * r, z = c(a) * r; k.add(mesh(new THREE.SphereGeometry(.34, 7, 5), glow, x, y, z), mesh(new THREE.BoxGeometry(.05, 2, .05), string, x, y + 1.3, z), mesh(new THREE.BoxGeometry(.3, .12, .3), string, x, y + .36, z)); }
  } },
  { number: 3, name: 'Lichtweide', aura: ['#7fe9ff', 7.5, 9.5], build(k) {
    k.trunk([[1.9, -.4], [1.3, .8], [1, 3], [1.1, 6], [.7, 8.6]], k.timber()); k.roots(5, 3.4, 1, k.timber());
    k.leaves([[0, 10.4, 0, 3.1, .55], [2.6, 9.7, 0, 2, .6], [-2.6, 9.7, .4, 2, .6], [0, 9.6, 2.5, 2, .6]], 110, bluntLeaf, k.shine('#7fe9ff', .22));
    const count = 120, material = k.lightMaterial('#8cecff', 1.35, step(.45, fract(positionGeometry.y.mul(9).add(instance(3)).add(klima.zeit.mul(.12)))).mul(.85).add(.15)), strands = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, 1, .1, 1, 4).translate(0, -.5, 0), material, count), pose = new THREE.Object3D();
    material.positionNode = positionLocal.add(sway(float(instanceIndex).mul(.35), .5).mul(positionGeometry.y.negate()));
    for (let i = 0; i < count; i++) { const a = i * 2.39996, r = 1.4 + 3.5 * Math.sqrt((i + 1) / count); pose.position.set(s(a) * r, 10.2 - r * .32, c(a) * r); pose.scale.set(1, 3.2 + k.rnd() * 3.6, 1); pose.updateMatrix(); strands.setMatrixAt(i, pose.matrix); }
    strands.frustumCulled = false; k.add(strands);
  } },
  { number: 4, name: 'Schirmbaum', aura: ['#8affc0', 8.4, 9.5], build(k) {
    k.trunk([[1.6, -.4], [1, .7], [.7, 3], [.6, 7], [.8, 10.4]], k.timber(barkPale)); k.roots(6, 3.2, .8, k.timber(barkPale));
    const rings = sin(own.xz.length().mul(7)), under = step(own.y, -.08), cap = k.solid(teal, undefined, true);
    cap.side = THREE.DoubleSide; cap.emissiveNode = k.shine('#7dffbd', 1, under.mul(rings.mul(.35).add(.75)).add(step(.86, rings).mul(.6)));
    for (const [part, y, r, x, z] of [[0, 6.6, 2.5, 1.3, .7], [1, 8.5, 3.6, -.7, -.3], [2, 10.9, 4.7, 0, 0]]) {
      const profile = [[0, 1], [r * .5, .82], [r * .85, .35], [r, -.12], [r * .93, -.3], [r * .5, -.02], [0, .1]].map(([a, b]) => new THREE.Vector2(a, b));
      const hood = mesh(new THREE.LatheGeometry(profile, 22), cap, x, y, z); hood.userData.part = part; k.add(hood); if (y < 10) k.branch([[0, y - 1.6, 0], [x * .6, y - .6, z * .6], [x, y + .1, z]], .35, .25, k.timber(barkPale));
    }
  } },
  { number: 6, name: 'Blütenbaum', aura: ['#ff9ccb', 9, 9.5], build(k) {
    k.branch([[0, -.4, 0], [.5, 2, .1], [-.4, 4.2, 0], [.3, 6.6, .1], [.1, 8.6, 0]], 1.25, .5, k.timber(barkPale)); k.roots(5, 3.2, .85, k.timber(barkPale));
    const balls = [];
    for (const [a, r, y, size] of [[.2, 3.6, 8.2, 1.9], [1.5, 3, 9.6, 1.9], [2.7, 3.8, 8, 2], [3.9, 3.1, 9.4, 1.9], [5.1, 3.6, 8.6, 1.9], [0, 0, 11, 2.5]]) { if (r) k.branch([[.1, 5.8, 0], [s(a) * r * .55, 7, c(a) * r * .55], [s(a) * r, y, c(a) * r]], .4, .14, k.timber(barkPale)); balls.push([s(a) * r, y + .4, c(a) * r, size, .72]); }
    k.leaves(balls, 125, blossom, k.shine('#ff8fc4', .95, step(.6, instance(1)).mul(.75).add(.22)));
    const count = 46, material = k.lightMaterial('#ffb5d8', 1.3), petals = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .05, .16), material, count), i = float(instanceIndex), fall = fract(klima.zeit.mul(.07).add(instance(2)));
    material.positionNode = positionLocal.add(vec3(instance(4).sub(.5).mul(9).add(sin(klima.zeit.add(i)).mul(.6)), float(9).sub(fall.mul(9)), instance(5).sub(.5).mul(9)).mul(k.size));
    for (let n = 0; n < count; n++) petals.setMatrixAt(n, new THREE.Matrix4());
    petals.frustumCulled = false; k.add(petals);
  } },
  { number: 7, name: 'Sternentanne', aura: ['#9fd4ff', 7, 9], build(k) {
    k.trunk([[1.3, -.4], [.8, .6], [.6, 3], [.2, 12]], k.timber()); k.roots(5, 2.8, .7, k.timber());
    const star = k.lightMaterial('#dff2ff', 1.6), needle = k.solid(teal, undefined, true), edge = smoothstep(.62, 1, uv().y.oneMinus());
    needle.side = THREE.DoubleSide; needle.emissiveNode = k.shine('#8fd0ff', 1, floor(edge.mul(4)).div(4).mul(.75).add(.03));
    [[3, 4], [4.9, 3.5], [6.7, 2.9], [8.4, 2.3], [10, 1.7], [11.5, 1.05]].forEach(([y, r], n) => {
      const cone = new THREE.ConeGeometry(r, 2.6, 11, 1, true), { position } = cone.attributes; for (let i = 12; i < position.count; i++) if (i % 2) position.setY(i, position.getY(i) + .5);
      cone.computeVertexNormals(); const layer = mesh(cone, needle, 0, y, 0); layer.rotation.y = n * .5; layer.userData.part = n; k.add(layer);
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + n; k.add(mesh(new THREE.OctahedronGeometry(.2), star, s(a) * r * .97, y - 1.05, c(a) * r * .97)); }
    });
    k.add(mesh(new THREE.OctahedronGeometry(.6), star, 0, 13.4, 0));
  } },
];

const design = (wanted) => DESIGNS.find(({ number }) => number === wanted);
export const PAULAS_TREE = 6;
export const TREE_DESIGNS = DESIGNS.map(({ number, name }) => ({ number, name }));
// Im Wald steht alles außer Paulas Baum, damit er auffällt.
export const FOREST_TREES = TREE_DESIGNS.map(({ number }) => number).filter((number) => number !== PAULAS_TREE);

export const createTree = (number, spot) => createSingleTree(design(number), spot);
export const createTrees = (number, spots) => createGrove(design(number), spots);
