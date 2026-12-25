// Acht Entwürfe für die leuchtenden Bäume von Magasti. Jeder hat ein Lebenslicht von 0 bis 1:
// Sinkt es, zieht sich das Leuchten von den Spitzen durch den Stamm in die Wurzel zurück.
import * as THREE from 'three/webgpu';
import { attribute, color, float, floor, fract, hash, instanceIndex, mix, mrt, positionGeometry, positionLocal, positionWorld, sin, smoothstep, step, texture, transformNormalToView, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { klima, noiseAt, sway } from '../landschaft/klima.js';
import { block, idOutput, mesh, newId, paint, seeded, speckle, toon } from '../technik/look.js';
import { bark, limb } from './formen.js';

const TAU = Math.PI * 2, { sin: s, cos: c } = Math;
const night = speckle(48, '#2f6b4a', ['#275c40', '#3a7d55', '#468c5e', '#214f39'], 150, 81), teal = speckle(48, '#2b6a68', ['#235957', '#37807a', '#1d4c4c'], 140, 82), plum = speckle(48, '#6d4a72', ['#5b3c61', '#825a86', '#936a94'], 140, 83);
const leafCard = (tones, seed) => paint(16, 16, (dot, rnd) => {
  for (let i = 0; i < 13; i++) { const x = 2 + rnd() * 10, y = 2 + rnd() * 10, tone = tones[rnd() * tones.length | 0]; dot(tone, x, y, 3, 2); dot(tone, x + 1, y - 1, 1, 4); }
}, seed);
const greenLeaf = leafCard(['#2f7048', '#3b8656', '#4a9a60', '#275f3e'], 84), bluntLeaf = leafCard(['#29706a', '#348780', '#205a58'], 85), blossom = leafCard(['#f3b7cf', '#ffd9e4', '#e58fb3', '#fff0ea'], 86);
const barkPale = speckle(64, '#8d7f78', ['#786b66', '#a0928a', '#6a5e5a'], 120, 87);

// Gemeinsames Werkzeug eines Baums: Licht, Holz, Laub.
function createKit(high) {
  const life = uniform(1), ground = uniform(0), tree = new THREE.Group(), id = newId(), woodId = newId(), rnd = seeded(high * 7);
  const height = positionWorld.y.sub(ground).div(high), spot = floor(positionWorld.mul(8)).div(8);
  const wave = float(.92).add(sin(klima.zeit.mul(1.5).sub(height.mul(5))).mul(.08));
  // Was hoch liegt, erlischt zuerst; der Rand der Welle ist ausgefranst.
  const alive = smoothstep(0, .1, life.mul(1.3).sub(height.clamp(0, 1)).sub(hash(spot.x.mul(57).add(spot.y.mul(113)).add(spot.z.mul(191)).add(7000)).mul(.14))).mul(wave).mul(mix(.22, 1, klima.lampen)); // bei Tag nur ein Schimmer
  const shine = (hex, strength, where = float(1)) => color(hex).mul(where).mul(alive).mul(strength);
  // Nah am Leuchten wird auch das Holz hell.
  const timber = (look = bark, glow = null) => { const m = toon(look, woodId); if (glow) m.emissiveNode = glow; return m; };
  const branch = (points, thick, thin, material) => { const b = limb(points, thick, thin); b.material = material; tree.add(b); return b; };

  function trunk(profile, material) {
    const m = mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 14), material);
    material.side = THREE.DoubleSide;
    tree.add(m);
  }
  function roots(count, reach, thick, material) {
    for (let i = 0; i < count; i++) { const a = i / count * TAU + .3, at = (r, y, turn = 0) => [s(a + turn) * r, y, c(a + turn) * r]; branch([at(thick, thick * 1.9), at(reach * .45, thick * .75, .1), at(reach * .75, .15, -.1), at(reach, -.3, .15)], thick * .55, thick * .12, material); }
  }
  // Kugelige Laubballen aus wenigen Flächen.
  function lumps(balls, look, glow, detail = 1) {
    for (const [x, y, z, r] of balls) { const m = toon(look, id); m.positionNode = positionLocal.add(sway(uniform(x + z), .08)); m.emissiveNode = glow; tree.add(mesh(new THREE.IcosahedronGeometry(r, detail), m, x, y, z)); }
  }
  // Laub aus vielen kleinen Blatttafeln. Die Lichtrichtung kommt von der Mitte des Ballens, so wirkt er rund.
  function leaves(balls, count, card, glow, size = 1.1) {
    const total = balls.length * count, geometry = new THREE.PlaneGeometry(size, size), outward = new Float32Array(total * 3), material = toon(card, id), cards = new THREE.InstancedMesh(geometry, material, total), pose = new THREE.Object3D();
    balls.forEach(([x, y, z, r, flat = 1], b) => { for (let i = 0; i < count; i++) {
      const k = b * count + i, up = 1 - 2 * (i + .5) / count, a = i * 2.39996 + b, side = Math.sqrt(1 - up * up), n = [c(a) * side, up, s(a) * side], out = r * (.72 + rnd() * .3);
      pose.position.set(x + n[0] * out, y + n[1] * out * flat, z + n[2] * out);
      pose.rotation.set((rnd() - .5) * 1.4, Math.atan2(n[0], n[2]) + (rnd() - .5) * 1.2, rnd() * TAU);
      pose.scale.setScalar(.75 + rnd() * .6);
      pose.updateMatrix();
      cards.setMatrixAt(k, pose.matrix);
      outward.set(n, k * 3);
    } });
    geometry.setAttribute('outward', new THREE.InstancedBufferAttribute(outward, 3));
    Object.assign(material, { alphaTest: .5, side: THREE.DoubleSide, opacityNode: texture(card).a, normalNode: transformNormalToView(attribute('outward', 'vec3')), emissiveNode: glow });
    material.positionNode = positionLocal.add(sway(float(instanceIndex).mul(.7), .07));
    cards.castShadow = cards.receiveShadow = true;
    cards.frustumCulled = false;
    tree.add(cards);
  }
  // Reine Lichtkörper: Früchte, Fäden, Funken.
  const lightMaterial = (hex, strength = 1.5, where) => { const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = color(hex).mul(.16).add(shine(hex, strength, where)); m.mrtNode = idOutput(newId()); return m; };
  const add = (...parts) => { for (const part of parts) { if (part.material?.isMeshBasicNodeMaterial) part.castShadow = false; tree.add(part); } };
  return { tree, high, life, ground, rnd, shine, alive, timber, branch, trunk, roots, lumps, leaves, lightMaterial, add };
}

// Weicher Schein um die Krone und Licht auf dem Boden.
function addAura({ tree, high, life }, hex, centre, radius, strength = .75) {
  const material = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), d = uv().sub(.5).length().mul(2);
  const grain = hash(floor(uv().mul(150)).dot(vec2(1, 151)).add(400)).sub(.5).mul(.035), fade = float(1).sub(d).clamp(0, 1).pow(2.4).add(grain.mul(step(d, .85))).max(0); // leichtes Korn statt sichtbarer Stufen
  material.colorNode = color(hex).mul(fade).mul(life.mul(life)).mul(strength).mul(klima.lampen);
  material.mrtNode = mrt({ objectId: vec4(0), normal: vec4(0) }); // null dazugezählt: Konturen dahinter bleiben stehen
  const halo = new THREE.Sprite(material), lamp = new THREE.PointLight(hex, 0, high * 1.9, 1.1);
  halo.position.set(0, centre, -3.5);
  halo.scale.setScalar(radius * 2.5);
  lamp.position.set(0, high * .34, high * .3);
  tree.add(halo, lamp);
  return (dark) => { lamp.intensity = 25 * life.value * dark; };
}

const instance = (n) => hash(float(instanceIndex).add(n * 977 + 300));
const inPixels = () => floor(positionWorld.mul(9)).div(9);
const patches = (size) => noiseAt(positionWorld.xz.add(positionWorld.y.mul(.8)).div(size));

const DESIGNS = [
  { name: 'Kugelkrone mit Lichtadern', aura: ['#63f0cf', 9.6, 9], build(k) {
    k.trunk([[1.7, -.4], [1.2, .7], [.85, 2.4], [.75, 5], [1, 7]], k.timber()); k.roots(5, 3.4, .9, k.timber());
    const p = inPixels(), vein = step(.93, sin(noiseAt(p.xz.add(p.y).div(13)).mul(38)).abs());
    k.lumps([[0, 10, 0, 3.1], [2.5, 8.8, .6, 2.3], [-2.5, 9, .4, 2.3], [.3, 8.6, 2.4, 2.1], [0, 8.8, -2.3, 2.2], [1, 11.8, .2, 2]], night, k.shine('#74ffdc', 1, vein.mul(1.35).add(.09)), 2);
  } },
  { name: 'Laternenbaum', aura: ['#ffbf5a', 8, 9], build(k) {
    k.trunk([[1.8, -.4], [1.2, .8], [.9, 2.6], [.85, 5], [.6, 7.5]], k.timber()); k.roots(6, 3.6, .9, k.timber());
    const balls = [], glow = k.lightMaterial('#ffc65c', 1.5);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, r = 3.6 + (i % 2) * .8, y = 8.4 + (i % 3) * .9; k.branch([[0, 5.4, 0], [s(a) * r * .5, 7.6, c(a) * r * .5], [s(a) * r, y, c(a) * r]], .42, .16, k.timber()); balls.push([s(a) * r, y + .5, c(a) * r, 1.75, .75]); }
    balls.push([0, 11, 0, 2.6, .8]);
    k.leaves(balls, 105, greenLeaf, k.shine('#ffb650', .16));
    for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 1.5 + (i % 5) * .75, y = 5.7 + (i % 4) * .55, x = s(a) * r, z = c(a) * r; k.add(mesh(new THREE.SphereGeometry(.34, 8, 6), glow, x, y, z), block(.05, 2, .05, '#3a2a1e', x, y + 1.3, z), block(.3, .12, .3, '#4a3424', x, y + .36, z)); }
  } },
  { name: 'Lichtweide', aura: ['#7fe9ff', 7.5, 9.5], build(k) {
    k.trunk([[1.9, -.4], [1.3, .8], [1, 3], [1.1, 6], [.7, 8.6]], k.timber()); k.roots(5, 3.4, 1, k.timber());
    k.leaves([[0, 10.4, 0, 3.1, .55], [2.6, 9.7, 0, 2, .6], [-2.6, 9.7, .4, 2, .6], [0, 9.6, 2.5, 2, .6]], 110, bluntLeaf, k.shine('#7fe9ff', .22));
    const count = 120, material = k.lightMaterial('#8cecff', 1.35, step(.45, fract(positionGeometry.y.mul(9).add(instance(3)).add(klima.zeit.mul(.12)))).mul(.85).add(.15)), strands = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, 1, .1, 1, 12).translate(0, -.5, 0), material, count), pose = new THREE.Object3D();
    material.positionNode = positionLocal.add(sway(float(instanceIndex).mul(.35), .5).mul(positionGeometry.y.negate()));
    for (let i = 0; i < count; i++) { const a = i * 2.39996, r = 1.4 + 3.5 * Math.sqrt((i + 1) / count); pose.position.set(s(a) * r, 10.2 - r * .32, c(a) * r); pose.scale.set(1, 3.2 + k.rnd() * 3.6, 1); pose.updateMatrix(); strands.setMatrixAt(i, pose.matrix); }
    strands.frustumCulled = false; k.add(strands);
  } },
  { name: 'Schirmbaum', aura: ['#8affc0', 8.4, 9.5], build(k) {
    k.trunk([[1.6, -.4], [1, .7], [.7, 3], [.6, 7], [.8, 10.4]], k.timber(barkPale)); k.roots(6, 3.2, .8, k.timber(barkPale));
    const rings = sin(positionLocal.xz.length().mul(7)), under = step(positionLocal.y, -.08);
    for (const [y, r, x, z] of [[6.6, 2.5, 1.3, .7], [8.5, 3.6, -.7, -.3], [10.9, 4.7, 0, 0]]) {
      const cap = toon(teal, newId()); cap.side = THREE.DoubleSide; cap.emissiveNode = k.shine('#7dffbd', 1, under.mul(rings.mul(.35).add(.75)).add(step(.86, rings).mul(.6)));
      const profile = [[0, 1], [r * .5, .82], [r * .85, .35], [r, -.12], [r * .93, -.3], [r * .5, -.02], [0, .1]].map(([a, b]) => new THREE.Vector2(a, b));
      k.add(mesh(new THREE.LatheGeometry(profile, 22), cap, x, y, z)); if (y < 10) k.branch([[0, y - 1.6, 0], [x * .6, y - .6, z * .6], [x, y + .1, z]], .35, .25, k.timber(barkPale));
    }
  } },
  { name: 'Adernbaum: Licht fließt im Stamm', aura: ['#ffd36b', 7, 9.5], build(k) {
    const p = inPixels(), flow = fract(p.y.mul(.22).sub(klima.zeit.mul(.22)).add(noiseAt(p.xz.div(11)).mul(2)));
    const line = step(.86, sin(noiseAt(vec2(p.x.add(p.z).div(9), p.y.div(34))).mul(34)).abs()), wood = () => k.timber(bark, k.shine('#ffc552', 1, line.mul(flow.mul(.9).add(.55))));
    k.trunk([[2.1, -.4], [1.6, .7], [1.2, 2.6], [1.05, 5], [1.3, 7]], wood()); k.roots(7, 4.6, 1.15, wood());
    const balls = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .4, r = 3.2 + (i % 2) * .7, y = 9.3 + (i % 3) * .9; k.branch([[s(a) * .5, 6, c(a) * .5], [s(a) * r * .5, 7.7, c(a) * r * .5], [s(a) * r, y, c(a) * r]], .55, .18, wood()); balls.push([s(a) * r, y + .5, c(a) * r, 1.8, .8]); }
    balls.push([0, 11.6, 0, 2.4, .8]);
    k.leaves(balls, 100, greenLeaf, k.shine('#ffcf6a', 1.25, step(.8, instance(1)).mul(.9).add(.05)));
  } },
  { name: 'Blütenbaum', aura: ['#ff9ccb', 9, 9.5], build(k) {
    k.branch([[0, -.4, 0], [.5, 2, .1], [-.4, 4.2, 0], [.3, 6.6, .1], [.1, 8.6, 0]], 1.25, .5, k.timber(barkPale)); k.roots(5, 3.2, .85, k.timber(barkPale));
    const balls = [];
    for (const [a, r, y, size] of [[.2, 3.6, 8.2, 1.9], [1.5, 3, 9.6, 1.9], [2.7, 3.8, 8, 2], [3.9, 3.1, 9.4, 1.9], [5.1, 3.6, 8.6, 1.9], [0, 0, 11, 2.5]]) { if (r) k.branch([[.1, 5.8, 0], [s(a) * r * .55, 7, c(a) * r * .55], [s(a) * r, y, c(a) * r]], .4, .14, k.timber(barkPale)); balls.push([s(a) * r, y + .4, c(a) * r, size, .72]); }
    k.leaves(balls, 125, blossom, k.shine('#ff8fc4', .95, step(.6, instance(1)).mul(.75).add(.22)));
    const count = 46, material = k.lightMaterial('#ffb5d8', 1.3), petals = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .05, .16), material, count), i = float(instanceIndex), fall = fract(klima.zeit.mul(.07).add(instance(2)));
    material.positionNode = positionLocal.add(vec3(instance(4).sub(.5).mul(9).add(sin(klima.zeit.add(i)).mul(.6)), float(9).sub(fall.mul(9)), instance(5).sub(.5).mul(9)));
    for (let n = 0; n < count; n++) petals.setMatrixAt(n, new THREE.Matrix4());
    petals.frustumCulled = false; k.add(petals);
  } },
  { name: 'Sternentanne', aura: ['#9fd4ff', 7, 9], build(k) {
    k.trunk([[1.3, -.4], [.8, .6], [.6, 3], [.2, 12]], k.timber()); k.roots(5, 2.8, .7, k.timber());
    const star = k.lightMaterial('#dff2ff', 1.6);
    [[3, 4], [4.9, 3.5], [6.7, 2.9], [8.4, 2.3], [10, 1.7], [11.5, 1.05]].forEach(([y, r], n) => {
      const edge = smoothstep(.62, 1, positionLocal.xz.length().div(r)), needle = toon(teal, newId()); needle.side = THREE.DoubleSide;
      needle.emissiveNode = k.shine('#8fd0ff', 1, floor(edge.mul(4)).div(4).mul(.75).add(.03));
      const cone = new THREE.ConeGeometry(r, 2.6, 11, 1, true), { position } = cone.attributes; for (let i = 12; i < position.count; i++) if (i % 2) position.setY(i, position.getY(i) + .5);
      cone.computeVertexNormals(); const layer = mesh(cone, needle, 0, y, 0); layer.rotation.y = n * .5; k.add(layer);
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + n; k.add(mesh(new THREE.OctahedronGeometry(.2), star, s(a) * r * .97, y - 1.05, c(a) * r * .97)); }
    });
    k.add(mesh(new THREE.OctahedronGeometry(.6), star, 0, 13.4, 0));
  } },
  { name: 'Uralter Baum mit Lichtherz', aura: ['#ffd98c', 8.5, 10.5], build(k) {
    k.branch([[-.2, -.5, 0], [.7, 1.8, .2], [-.5, 4, 0], [.2, 6.2, -.1]], 2, 1.2, k.timber()); k.roots(8, 4.8, 1.25, k.timber());
    const balls = [];
    for (const [a, r, y, size] of [[.9, 5, 7.4, 1.7], [2.2, 4.3, 9.3, 1.8], [3.7, 4.9, 8, 1.7], [5.4, 5, 7.1, 1.7], [0, 2, 10.8, 2.1], [3.1, 1.6, 11.4, 1.9]]) { k.branch([[0, 5, 0], [s(a) * r * .35, 6.8, c(a) * r * .35], [s(a + .25) * r * .75, y - 1, c(a + .25) * r * .75], [s(a) * r, y, c(a) * r]], .85, .22, k.timber()); balls.push([s(a) * r, y + .5, c(a) * r, size, .62]); }
    k.leaves(balls, 74, greenLeaf, k.shine('#ffd078', .2));
    // In jedem Laubballen sitzt eine Lichtkugel, im Stamm das Herz.
    const heart = k.lightMaterial('#ffe19a', 1.7);
    for (const [x, y, z, r] of balls) k.add(mesh(new THREE.IcosahedronGeometry(r * .62, 1), heart, x, y - .62, z));
    const core = mesh(new THREE.SphereGeometry(.8, 10, 8), heart, 0, 3.7, 1.35); core.scale.set(.75, 1.25, .5); k.add(core);
  } },
];
export const TREE_NAMES = DESIGNS.map(({ name }) => name);

export function createTree(index) {
  const { build, aura } = DESIGNS[index], kit = createKit(13);
  build(kit);
  const setLamp = addAura(kit, ...aura);
  return {
    object: kit.tree,
    place(x, y, z) { kit.tree.position.set(x, y, z); kit.ground.value = y; },
    // life: 0 dunkel bis 1 hell; dark: wie dunkel es draußen ist.
    update(life, dark) { kit.life.value = life; setLamp(dark); },
  };
}
