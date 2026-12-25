// Baukasten für die leuchtenden Bäume: Ein Entwurf wird einmal gebaut, zu wenigen Teilen verschmolzen und dann beliebig oft aufgestellt.
// Jeder Baum hat ein Lebenslicht von 0 bis 1: Sinkt es, zieht sich das Leuchten von den Spitzen durch den Stamm in die Wurzel zurück.
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, color, float, floor, hash, hue, instancedBufferAttribute, instanceIndex, luminance, mix, mrt, positionLocal, positionWorld, sin, smoothstep, step, texture, transformNormalToView, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { haze, klima, sway } from '../landschaft/klima.js';
import { mesh, newId, seeded, toon } from '../technik/look.js';
import { bark, limb } from './formen.js';

const TAU = Math.PI * 2, HIGH = 13, IDS = 990, FIRST_ID = 4, UP = new THREE.Vector3(0, 1, 0), { sin: s, cos: c } = Math;
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Was jeder aufgestellte Baum mitbringt: Bodenhöhe, Größe, Farbnuance, laufende Nummer.
const site = attribute('site', 'vec4');
// Form vor dem Verschmelzen und Nummer des Teils darin.
export const own = attribute('own', 'vec4');

const idOf = (id, parts) => mrt({ objectId: vec4(uniform(id).add(site.w).add(parts ? own.w : 0).mod(IDS).add(FIRST_ID), haze, 0, 1) });

// Werkzeug für einen Entwurf: Licht, Holz, Laub.
function createKit() {
  const life = uniform(1), tree = new THREE.Group(), leafId = newId(), woodId = newId(), rnd = seeded(HIGH * 7), woods = new Map(), size = site.y;
  const height = positionWorld.y.sub(site.x).div(size.mul(HIGH)), spot = floor(positionWorld.mul(8)).div(8);
  const wave = float(.92).add(sin(klima.zeit.mul(1.5).sub(height.mul(5)).add(site.w)).mul(.08));
  // Was hoch liegt, erlischt zuerst; der Rand der Welle ist ausgefranst.
  const awake = smoothstep(0, .1, life.mul(1.3).sub(height.clamp(0, 1)).sub(hash(spot.x.mul(57).add(spot.y.mul(113)).add(spot.z.mul(191)).add(7000)).mul(.14)));
  const alive = awake.mul(wave).mul(mix(.22, 1, klima.lampen)); // bei Tag nur ein Schimmer
  const shine = (hex, strength, where = float(1)) => hue(color(hex), site.z).max(0).mul(where).mul(alive).mul(strength);
  function solid(look, id = newId(), parts = false) { const m = toon(look, id); m.mrtNode = idOf(id, parts); return m; }
  // Erloschenes Laub wird fahl und grau.
  const wither = (material) => { material.colorNode = mix(vec3(luminance(material.colorNode)).mul(vec3(.42, .42, .5)), material.colorNode, awake); return material; };
  function timber(look = bark) {
    if (!woods.has(look)) woods.set(look, Object.assign(solid(look, woodId), { side: THREE.DoubleSide }));
    return woods.get(look);
  }
  const branch = (points, thick, thin, material) => { const b = limb(points, thick, thin, bark, 0, [9, 7]); b.material = material; tree.add(b); };
  const trunk = (profile, material) => tree.add(mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 14), material));
  function roots(count, reach, thick, material) {
    for (let i = 0; i < count; i++) { const a = i / count * TAU + .3, at = (r, y, turn = 0) => [s(a + turn) * r, y, c(a + turn) * r]; branch([at(thick, thick * 1.9), at(reach * .45, thick * .75, .1), at(reach * .75, .15, -.1), at(reach, -.3, .15)], thick * .55, thick * .12, material); }
  }
  // Kugelige Laubballen aus wenigen Flächen.
  function lumps(balls, look, glow, detail = 1) {
    const m = Object.assign(wither(solid(look, leafId)), { positionNode: positionLocal.add(sway(site.w, .08)), emissiveNode: glow });
    for (const [x, y, z, r] of balls) tree.add(mesh(new THREE.IcosahedronGeometry(r, detail), m, x, y, z));
  }
  // Laub aus vielen kleinen Blatttafeln. Die Lichtrichtung kommt von der Mitte des Ballens, so wirkt er rund.
  function leaves(balls, count, card, glow) {
    const total = balls.length * count, material = wither(solid(card, leafId)), cards = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 1.1), material, total), pose = new THREE.Object3D(), outward = [];
    balls.forEach(([x, y, z, r, flat = 1], b) => { for (let i = 0; i < count; i++) {
      const up = 1 - 2 * (i + .5) / count, a = i * 2.39996 + b, side = Math.sqrt(1 - up * up), n = [c(a) * side, up, s(a) * side], out = r * (.72 + rnd() * .3);
      pose.position.set(x + n[0] * out, y + n[1] * out * flat, z + n[2] * out);
      pose.rotation.set((rnd() - .5) * 1.4, Math.atan2(n[0], n[2]) + (rnd() - .5) * 1.2, rnd() * TAU);
      pose.scale.setScalar(.75 + rnd() * .6);
      pose.updateMatrix();
      cards.setMatrixAt(b * count + i, pose.matrix);
      outward.push(new THREE.Vector3(...n));
    } });
    cards.userData.outward = outward;
    Object.assign(material, { alphaTest: .5, side: THREE.DoubleSide, opacityNode: texture(card).a, normalNode: transformNormalToView(attribute('outward', 'vec3')), emissiveNode: glow });
    material.positionNode = positionLocal.add(sway(float(instanceIndex).mul(.7), .07));
    cards.castShadow = cards.receiveShadow = true;
    tree.add(cards);
  }
  // Reine Lichtkörper: Früchte, Fäden, Funken. Sie werfen keinen Schatten.
  const lightMaterial = (hex, strength = 1.5, where) => { const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = hue(color(hex), site.z).max(0).mul(.16).add(shine(hex, strength, where)); m.mrtNode = idOf(newId()); return m; };
  const add = (...parts) => { for (const part of parts) { if (part.material.isMeshBasicNodeMaterial) part.castShadow = false; tree.add(part); } };
  return { tree, life, size, rnd, shine, solid, timber, branch, trunk, roots, lumps, leaves, lightMaterial, add };
}

// Alle Teile mit demselben Material werden eine Form. Jedes merkt sich seine Lage davor, für Muster und Konturen.
function melt(parts) {
  return mergeGeometries(parts.map((part) => {
    const { geometry, userData } = part, { position } = geometry.attributes, before = new Float32Array(position.count * 4);
    for (let i = 0; i < position.count; i++) before.set([position.getX(i), position.getY(i), position.getZ(i), userData.part ?? 0], i * 4);
    geometry.setAttribute('own', new THREE.BufferAttribute(before, 4));
    if (!geometry.index) geometry.setIndex([...Array(position.count).keys()]);
    part.updateMatrix();
    return geometry.applyMatrix4(part.matrix);
  }));
}

// Stellt eine Form an jeden Platz; cards: Lage der Einzelteile innerhalb eines Baums.
function plant(geometry, material, places, castShadow, cards = [new THREE.Matrix4()], outward = null) {
  const total = places.length * cards.length, planted = new THREE.InstancedMesh(geometry, material, total), sites = new Float32Array(total * 4), facing = outward && new Float32Array(total * 3), whole = new THREE.Matrix4(), v = new THREE.Vector3();
  places.forEach(({ matrix, data, turn }, p) => cards.forEach((card, k) => {
    const i = p * cards.length + k;
    planted.setMatrixAt(i, whole.multiplyMatrices(matrix, card));
    sites.set(data, i * 4);
    if (facing) v.copy(outward[k]).applyAxisAngle(UP, turn).toArray(facing, i * 3);
  }));
  geometry.setAttribute('site', new THREE.InstancedBufferAttribute(sites, 4));
  if (facing) geometry.setAttribute('outward', new THREE.InstancedBufferAttribute(facing, 3));
  Object.assign(planted, { castShadow, receiveShadow: true, frustumCulled: false });
  planted.userData.perTree = cards.length;
  return planted;
}

// Weicher Schein um jede Krone.
function createHalos(places, life, [hex, centre, radius], strength) {
  const spots = new Float32Array(places.length * 4), nuances = new Float32Array(places.length);
  places.forEach(({ at: [x, y, z], size, nuance }, i) => { spots.set([x, y + centre * size, z - 3.5 * size, radius * 2.5 * size], i * 4); nuances[i] = nuance; });
  const material = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), spot = instancedBufferAttribute(new THREE.InstancedBufferAttribute(spots, 4)), nuance = instancedBufferAttribute(new THREE.InstancedBufferAttribute(nuances, 1));
  const d = uv().sub(.5).length().mul(2), grain = hash(floor(uv().mul(150)).dot(vec2(1, 151)).add(400)).sub(.5).mul(.035), fade = float(1).sub(d).clamp(0, 1).pow(2.4).add(grain.mul(step(d, .85))).max(0); // leichtes Korn statt sichtbarer Stufen
  const near = float(1).sub(smoothstep(klima.ferne.x, klima.ferne.y, spot.xyz.sub(cameraPosition).length()));
  material.positionNode = spot.xyz;
  material.scaleNode = vec2(spot.w);
  material.colorNode = hue(color(hex), nuance).max(0).mul(fade).mul(near).mul(life.mul(life)).mul(strength).mul(klima.lampen);
  material.mrtNode = mrt({ objectId: vec4(0), normal: vec4(0) }); // null dazugezählt: Konturen dahinter bleiben stehen
  const halos = new THREE.Sprite(material);
  halos.count = places.length;
  halos.frustumCulled = false;
  return halos;
}

function readPlace({ at, size = 1, turn = 0, nuance = 0 }, i) {
  const matrix = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromAxisAngle(UP, turn), new THREE.Vector3(size, size, size));
  return { at, size, turn, nuance, matrix, data: [at[1], size, nuance, i * 7] };
}

// spots: [{ at: [x, y, z], size, turn, nuance }], halo: Stärke des Scheins.
export function createGrove({ build, aura }, spots, halo = .3) {
  const kit = createKit(), object = new THREE.Group(), places = spots.map(readPlace), solids = new Map();
  build(kit);
  for (const part of kit.tree.children) {
    if (!part.isInstancedMesh) { solids.set(part.material, [...(solids.get(part.material) ?? []), part]); continue; }
    const cards = Array.from({ length: part.count }, (_, i) => { const m = new THREE.Matrix4(); part.getMatrixAt(i, m); return m; });
    object.add(plant(part.geometry, part.material, places, part.castShadow, cards, part.userData.outward));
  }
  for (const [material, parts] of solids) object.add(plant(melt(parts), material, places, parts[0].castShadow));
  object.add(createHalos(places, kit.life, aura, halo));
  return {
    object,
    setLife(life) { kit.life.value = life; },
    // Zeichnet nur den ersten Teil der Plätze.
    setShare(share) { const trees = Math.ceil(places.length * share); for (const part of object.children) part.count = trees * (part.userData.perTree ?? 1); },
  };
}

// Ein einzelner Baum, der auch den Boden beleuchtet.
export function createSingleTree(design, spot) {
  const { object, setLife } = createGrove(design, [spot], .75), { at: [x, y, z], size = 1 } = spot, lamp = new THREE.PointLight(design.aura[0], 0, HIGH * 1.9 * size, 1.1);
  lamp.position.set(x, y + HIGH * .34 * size, z + HIGH * .3 * size);
  object.add(lamp);
  // life: 0 dunkel bis 1 hell; dark: wie dunkel es draußen ist.
  return { object, update(life, dark) { setLife(life); lamp.intensity = 25 * size * life * dark; } };
}

// Kurz vor dem Ende flackert das Licht noch einmal auf.
export const flickering = (life, seconds) => (CALM || life <= 0 || life >= .55 ? life : Math.max(0, life + .07 * Math.sin(seconds * 18)));
