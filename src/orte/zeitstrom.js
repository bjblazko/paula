// Der Zeitstrom: ein leuchtender Tunnel, durch den Paula und Pip rückwärts durch die Jahre fallen. Uhren, Zahnräder und Türme treiben vorbei.
import * as THREE from 'three/webgpu';
import { atan, color, float, floor, mix, positionLocal, sin, step, uniform } from 'three/tsl';
import { createRobot } from '../figur/robot.js';
import { paintedLight } from '../figur/lichtkanten.js';
import { klima } from '../landschaft/klima.js';
import { block, idOutput, mesh, newId, seeded, stone, toon, wood } from '../technik/look.js';
import { barkPale, BRASS, DARK_WOOD, gear, MOSS } from './formen.js';
import { createTimeClock } from './zeituhr.js';

const LONG = 110, WIDE = 9, THINGS = 30, PAULA = new THREE.Vector3(-2.9, -2.9, -2), PIP = new THREE.Vector3(3, -1.8, -3);
const flat = () => { const m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.mrtNode = idOutput(newId()); return m; };

function createTunnel(way) {
  const walls = flat(), geometry = new THREE.CylinderGeometry(WIDE, WIDE, LONG, 40, 1, true).rotateX(Math.PI / 2).translate(0, 0, -LONG / 2 + 12);
  const angle = atan(positionLocal.y, positionLocal.x), deep = floor(positionLocal.z.mul(2)).div(2), arms = sin(angle.mul(3).add(deep.mul(.17)).add(way.mul(1.4))).mul(.5).add(.5), rush = sin(deep.mul(.5).sub(way.mul(5)).add(angle.mul(2)).add(sin(angle.mul(5)).mul(.9))).mul(.5).add(.5);
  const bands = floor(arms.mul(5)).div(5), far = positionLocal.z.negate().div(LONG).clamp(0, 1);
  // Vorn Nachtblau und Violett, hinten wird es hell.
  walls.colorNode = mix(mix(color('#1a1450'), color('#6a2fa0'), bands), color('#2fa8b0'), step(.86, rush).mul(.5)).add(color('#ffd98a').mul(step(.975, rush)).mul(.6)).mul(far.mul(1.1).add(.5)).add(color('#fff3cf').mul(far.pow(2.5)));
  walls.side = THREE.BackSide;
  const tunnel = mesh(geometry, walls);
  tunnel.castShadow = tunnel.receiveShadow = false;
  // Am Ende wartet Licht.
  const light = flat(), end = mesh(new THREE.CircleGeometry(WIDE, 40), light, 0, 0, 12.5 - LONG);
  light.colorNode = color('#fff3cf').mul(1.4);
  end.castShadow = end.receiveShadow = false;
  tunnel.add(end);
  return tunnel;
}

function createDial(rnd) {
  const dial = new THREE.Group(), hour = new THREE.Group(), minute = new THREE.Group();
  dial.add(mesh(new THREE.CylinderGeometry(1, 1, .16, 24).rotateX(Math.PI / 2), toon('#f0e4c4')), mesh(new THREE.TorusGeometry(1, .12, 8, 24), toon(BRASS)));
  for (let i = 0; i < 12; i++) dial.add(block(.07, i % 3 ? .12 : .24, .05, DARK_WOOD, Math.sin(i / 6 * Math.PI) * .78, Math.cos(i / 6 * Math.PI) * .78, .1));
  hour.add(block(.12, .5, .05, '#2b2430', 0, .22, .13));
  minute.add(block(.08, .78, .05, '#d8452f', 0, .34, .17));
  dial.add(hour, minute);
  dial.userData.tick = (time) => { minute.rotation.z = time * 9 + rnd; hour.rotation.z = time * .75 + rnd; }; // rückwärts
  return dial;
}
function createTower() {
  const tower = new THREE.Group();
  tower.add(mesh(new THREE.CylinderGeometry(.5, .6, 1.8, 10), toon(stone)), mesh(new THREE.ConeGeometry(.8, 1, 10), toon('#8d4a3c'), 0, 1.4, 0));
  return tower;
}
function createSapling() {
  const tree = new THREE.Group();
  tree.add(mesh(new THREE.CylinderGeometry(.13, .2, 1.4, 8), toon(barkPale)), mesh(new THREE.IcosahedronGeometry(.75, 1), toon('#b8527f'), 0, 1.1, 0), mesh(new THREE.IcosahedronGeometry(.5, 1), toon('#c96f98'), .5, .8, .2));
  return tree;
}

export function createTimeStream() {
  const scene = new THREE.Scene(), way = uniform(0), rnd = seeded(91), robot = createRobot(), clock = createTimeClock(1.5), things = [];
  const kinds = [() => createDial(rnd() * 6), () => gear(.9, 10, .24, BRASS), createTower, () => gear(.6, 8, .2, '#3f8078'), createSapling, () => block(1, 1, 1, wood, 0, 0, 0)];
  scene.background = new THREE.Color('#0c0a26');
  scene.add(createTunnel(way), clock.object, robot.object);
  for (let i = 0; i < THINGS; i++) {
    const thing = kinds[i % kinds.length](), a = i * 2.39996, r = 4.6 + rnd() * 2.6;
    thing.scale.setScalar(.7 + rnd() * .7);
    things.push({ thing, x: Math.cos(a) * r, y: Math.sin(a) * r, start: rnd() * LONG, spin: (rnd() - .5) * 2.4, lean: rnd() * 6 });
    scene.add(thing);
  }
  const front = new THREE.PointLight('#ffe9b8', 90, 40, 1), glow = new THREE.PointLight(MOSS, 60, 30, 1.1);
  front.position.set(0, 4, 5);
  glow.position.set(0, -3, -12);
  scene.add(new THREE.HemisphereLight('#c8b4ff', '#3a2c6a', 1.5), front, glow);
  return {
    scene, robot, clock, paulaAt: PAULA,
    // Licht vom Ende des Tunnels hinter ihr und von der Uhr über ihr.
    lightFor: (position, camera) => paintedLight(camera, [.62, .56, .74], [
      { direction: new THREE.Vector3(.3, .7, 1), color: [.6, .5, .36] }, { direction: new THREE.Vector3(.7, .4, -1), color: [.4, 1.2, 1.15] }, { direction: new THREE.Vector3(-.8, .3, -.9), color: [1.2, .5, 1] },
    ]),
    // speed: 0 steht still, 1 volle Fahrt. seconds treibt alles, was schwebt.
    update(dt, seconds, speed) {
      klima.draussen.value = 0;
      klima.zeit.value += dt;
      klima.ferne.value.set(900, 1000);
      way.value += dt * speed;
      const gone = way.value * 17;
      for (const { thing, x, y, start, spin, lean } of things) {
        thing.position.set(x, y, 8 - (start + LONG - gone % LONG) % LONG);
        thing.rotation.set(lean + seconds * spin * .5, lean * 2 + seconds * spin * .3, seconds * spin);
        thing.userData.tick?.(seconds);
      }
      robot.object.position.set(PIP.x + Math.sin(seconds * .9) * .35, PIP.y + Math.sin(seconds * 1.4) * .4, PIP.z);
      robot.object.rotation.set(Math.sin(seconds * .8) * .5, seconds * .7, Math.sin(seconds * 1.1) * .6);
      for (const wheel of robot.wheels) wheel.rotation.x += dt * 8;
      clock.object.position.set(.6, 3.5 + Math.sin(seconds * 1.2) * .18, -9);
      clock.object.rotation.z = Math.sin(seconds * .8) * .05;
    },
  };
}
