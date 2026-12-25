// Das helle Tal draußen: Gelände, Bach, Brücke, Bäume.
import * as THREE from 'three/webgpu';
import { color, cos, exp, float, floor, Fn, mix, positionGeometry, positionLocal, positionWorld, sin, smoothstep, step, texture, transformNormalToView, uniform, vec2, vec3 } from 'three/tsl';
import { createBridge } from './bridge.js';
import { dropRings, klima, lampGlow, noiseAt, sway, weathered } from '../landschaft/klima.js';
import { createWeather } from '../landschaft/wetter.js';
import { streamX, terrainHeight } from '../kern/terrain.js';
import { PLACE } from '../kern/track.js';
import { HALF_SPAN, WATER } from '../kern/truss.js';
import { block, GROUND_ID, idOutput, mesh, newId, ON_GROUND, paint, seeded, speckle, stone, TEXELS, toon, wood } from '../technik/look.js';

const SIZE = 120;

export const grass = speckle(128, '#74b043', ['#6aa53c', '#7fbb4b', '#8bc556', '#639b39'], 420, 11);
export const dirt = speckle(128, '#c79a5b', ['#b98a4d', '#d3a868', '#ad8047', '#dcb679'], 300, 12);
export const leaves = speckle(48, '#4d9440', ['#3f8038', '#5fa849', '#74ba55', '#38733a'], 150, 13);

// Weg und Ufer werden pro Texturpixel entschieden, damit der Rand im Raster bleibt.
const pixelSpot = () => floor(positionWorld.xz.mul(16)).div(16);
const fromStream = ({ x, y: z }) => x.sub(sin(z.mul(.13)).mul(3).mul(smoothstep(3, 11, z.abs()))).abs();

// Dieselbe Geländeform wie in kern/terrain.js, aber auf der Grafikkarte: Die Neigung wird pro Bildpunkt
// berechnet, sonst zeichnen die Dreiecke am steilen Ufer Zacken in die Lichtstufen.
const heightNode = Fn(([p]) => {
  const { x, y: z } = p, bank = fromStream(p), outer = x.abs().max(z.abs());
  const hills = sin(x.mul(.2).add(1)).mul(cos(z.mul(.17))).mul(1.5).add(sin(x.mul(.45).add(z.mul(.33))).mul(.55)).add(1.3);
  const notch = exp(bank.div(3.95).pow(10).negate()).mul(float(1).sub(smoothstep(46, 52, outer))).mul(2.9);
  return hills.mul(smoothstep(5, 15, p.length())).mul(smoothstep(5, 12, bank)).add(smoothstep(44, 60, outer).mul(9)).sub(notch);
});
function groundNormal() {
  const p = positionWorld.xz, reach = .3, at = (x, z) => heightNode(p.add(vec2(x, z)));
  return transformNormalToView(vec3(at(-reach, 0).sub(at(reach, 0)), 2 * reach, at(0, -reach).sub(at(0, reach))).normalize());
}

function groundColor() {
  const spot = pixelSpot(), { x, y: z } = spot;
  const ragged = sin(x.mul(7).add(z.mul(3))).mul(sin(z.mul(8.3).sub(x.mul(2)))).mul(.22);
  const path = z.sub(sin(x.mul(.3)).mul(.5)).abs().add(ragged), bank = fromStream(spot).add(ragged);
  const isDirt = step(path, float(1.8)).max(step(bank, float(4.9))).mul(step(positionWorld.y.add(ragged), 3.4));
  const uv = positionWorld.xz.mul(TEXELS / 128);
  // Große, sanfte Farbflecken, damit die Wiese nicht wie Tapete wirkt.
  const patches = noiseAt(spot.div(43)).mul(.34).add(.83), base = mix(texture(grass, uv).rgb.mul(patches), texture(dirt, uv).rgb.mul(patches.mul(.5).add(.5)), isDirt);
  return weathered(base).add(dropRings(spot, 1.7, 3).mul(.1));
}

// Wasser: am Rand hell, in der Mitte tief, mit ziehenden Lichtern, Schaum und Regenringen.
function createWater() {
  const spot = pixelSpot(), bank = fromStream(spot), flow = klima.zeit, water = toon('#ffffff', GROUND_ID + 1);
  const swell = noiseAt(vec2(spot.x.div(11), spot.y.div(23).sub(flow.mul(.022)))).add(noiseAt(vec2(spot.x.div(7).add(flow.mul(.011)), spot.y.div(13).sub(flow.mul(.034))))).div(2);
  const deep = mix(color('#79d3d6'), color('#2c86b4'), smoothstep(3.7, 1.2, bank.add(swell)));
  const crest = step(.66, swell), foam = step(3.62, bank.add(sin(spot.y.mul(1.7).add(flow.mul(.8))).mul(.07)).add(swell.mul(.22)));
  const rings = dropRings(spot, 1.3, 1).add(dropRings(spot.add(.4), 1.9, 2)).min(1);
  water.colorNode = mix(deep.mul(swell.mul(.5).add(.75)), color('#e8fbff'), foam.mul(.55).add(crest.mul(.16)).add(rings.mul(.5)).min(1));
  const glitter = step(.735, swell).mul(step(.55, noiseAt(spot.div(3.1).add(flow.mul(.05)))));
  water.emissiveNode = klima.horizont.mul(.1).add(klima.licht.mul(glitter).mul(.22));
  const surface = mesh(new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2), water, 0, WATER, 0);
  surface.castShadow = false;
  return surface;
}

function createGround() {
  const geometry = new THREE.PlaneGeometry(SIZE, SIZE, 240, 240).rotateX(-Math.PI / 2);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    position.setY(i, terrainHeight(position.getX(i), position.getZ(i)));
  }
  geometry.computeVertexNormals();
  const material = toon('#ffffff', GROUND_ID);
  material.colorNode = groundColor();
  material.normalNode = groundNormal();
  const ground = mesh(geometry, material);
  ground.castShadow = false;
  return [ground, createWater()];
}

function createTree(x, z, rnd) {
  const tree = new THREE.Group(), size = .8 + rnd() * .6, crownId = newId(), phase = uniform(x * .4 + z * .23);
  tree.add(mesh(new THREE.CylinderGeometry(.2, .34, 2.4, 7), toon(wood), 0, 1.1, 0));
  for (const [px, py, pz, r] of [[0, 3.2, 0, 1.35], [.8, 2.6, .3, .9], [-.7, 2.7, .5, .95], [0, 2.7, -.8, .9]]) {
    const crown = toon(leaves, crownId);
    crown.positionNode = positionLocal.add(sway(phase, .13));
    tree.add(mesh(new THREE.IcosahedronGeometry(r, 1), crown, px, py, pz));
  }
  tree.position.set(x, terrainHeight(x, z) - .1, z);
  tree.scale.setScalar(size);
  tree.rotation.y = rnd() * 6;
  return tree;
}

const isFree = (x, z) => Math.abs(x - streamX(z)) > 6.5 && !(Math.abs(z) < 5 && Math.abs(x) < 50) && !(Math.hypot(x - 7, z - 7) < 17);

function scatter(count, spread, seed, create) {
  const rnd = seeded(seed), items = [];
  while (items.length < count) {
    const x = (rnd() - .5) * spread, z = (rnd() - .5) * spread;
    if (isFree(x, z)) items.push(create(x, z, rnd));
  }
  return items;
}

// heightAt liefert die Höhe, oder null, wo nichts wachsen soll.
export function createTufts(heightAt) {
  const map = paint(16, 16, (dot, rnd) => {
    for (let x = 2; x < 14; x += 2) dot(['#4f8f35', '#93cc5c'][rnd() * 2 | 0], x, 5 + rnd() * 6, 1, 16);
    dot('#fff3c4', 5, 4, 2, 2);
    dot('#f2b43c', 10, 6, 2, 2);
  }, 21);
  const material = toon(map, GROUND_ID);
  Object.assign(material, { alphaTest: .5, side: THREE.DoubleSide, opacityNode: texture(map).a, normalNode: transformNormalToView(vec3(0, 1, 0)) });
  material.positionNode = positionLocal.add(sway(positionLocal.x.mul(.6).add(positionLocal.z.mul(.4)), .16).mul(positionGeometry.y.mul(2)));
  const tufts = new THREE.InstancedMesh(new THREE.PlaneGeometry(.5, .5).translate(0, .25, 0), material, 1500);
  const rnd = seeded(22), pose = new THREE.Object3D();
  for (let i = 0; i < tufts.count; i++) {
    const x = (rnd() - .5) * 70, z = (rnd() - .5) * 70;
    pose.position.set(x, heightAt(x, z) ?? -9, z);
    pose.rotation.y = Math.PI / 4;
    pose.updateMatrix();
    tufts.setMatrixAt(i, pose.matrix);
  }
  return tufts;
}

function createSpareParts() {
  const pile = new THREE.Group();
  for (const [x, y, z, turn] of [[-9, .1, 3.6, .1], [-9, .1, 3.95, 0], [-9, .3, 3.8, .16]]) {
    const beam = block(2.6, .2, .2, wood, x, y, z);
    beam.rotation.y = turn;
    pile.add(beam);
  }
  pile.add(block(.7, .5, .7, stone, -6.9, .25, 4), block(.5, .4, .5, stone, -6.9, .7, 4), block(.6, .45, .6, stone, -6.1, .22, 4.5));
  return pile;
}

// Zwei Laternen am Weg, die bei Dunkelheit angehen.
const LANTERNS = [[-HALF_SPAN - 1.1, -2.7], [HALF_SPAN + 1.1, 2.7]], LANTERN_COLOR = '#ffb45c';
function createLanterns() {
  const bulb = new THREE.MeshBasicNodeMaterial();
  bulb.colorNode = lampGlow(LANTERN_COLOR);
  bulb.mrtNode = idOutput(newId());
  return LANTERNS.map(([x, z]) => {
    const lantern = new THREE.Group(), light = new THREE.PointLight(LANTERN_COLOR, 0, 13, 1.5), glass = mesh(new THREE.BoxGeometry(.3, .4, .3), bulb, .55, 1.95, 0);
    light.position.set(.55, 1.8, 0);
    glass.castShadow = false;
    lantern.add(block(.16, 2.6, .16, wood, 0, 1.3, 0), block(.8, .12, .12, wood, .35, 2.45, 0), block(.42, .1, .42, '#4b4a48', .55, 2.2, 0), glass, light);
    lantern.position.set(x, terrainHeight(x, z), z);
    lantern.userData.light = light;
    return lantern;
  });
}

// Bäume und Felsen, die sonst auf der Kugelbahn oder zwischen ihr und der Baukamera stünden, fallen weg.
const clearOfTrack = ({ position: { x, z } }) => { const along = Math.max((x - PLACE.x + z - PLACE.z) / 2, 0), nearest = Math.min(along, 9); return Math.hypot(x - PLACE.x - nearest, z - PLACE.z - nearest) > 7.5; };

export function createValley(settings) {
  const scene = new THREE.Scene(), bridge = createBridge(), lanterns = createLanterns(), weather = createWeather(scene, settings);
  const floor = [...createGround(), createTufts((x, z) => (Math.abs(z) > 2.6 && Math.abs(x - streamX(z)) > 5.6 ? terrainHeight(x, z) : null))];
  for (const part of floor) part.renderOrder = ON_GROUND;
  scene.add(...floor, bridge.object, createSpareParts(), ...lanterns,
    ...scatter(75, 100, 31, createTree).filter(clearOfTrack),
    ...scatter(30, 70, 32, (x, z, rnd) => mesh(new THREE.DodecahedronGeometry(.3 + rnd() * .5), toon(stone), x, terrainHeight(x, z) + .1, z)).filter(clearOfTrack));
  // Laternenlicht an einer Stelle, damit auch die gemalte Paula davon etwas abbekommt.
  const glowAt = (position) => lanterns.reduce((sum, { position: p, userData }) => {
    const near = userData.light.intensity * .03 / (1 + position.distanceToSquared(p) / 14);
    return sum.map((c, i) => c + near * [1, .62, .3][i]);
  }, [0, 0, 0]);
  return {
    scene, bridge, weather,
    setHaze(on, plan) { klima.ferne.value.set(on ? 38 : 900, on ? 95 : 1000); klima.bauansicht.value = plan ? 1 : 0; },
    groundAt: (x, z) => Math.max(terrainHeight(x, z), bridge.deckAt(x, z) ?? -Infinity),
    lightFor: (position, camera) => weather.lightFor(position, camera, glowAt(position)),
    update(dt, position, camera) {
      klima.draussen.value = 1;
      weather.update(dt, position, camera);
      for (const { userData } of lanterns) userData.light.intensity = weather.mood.lamps * 20 * (1 + .05 * Math.sin(klima.zeit.value * 9) * Math.sin(klima.zeit.value * 3.7));
    },
  };
}
