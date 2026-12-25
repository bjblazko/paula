// Die Zeit-Werkstatt unter der Wurzel, ganz aus eigenen Körpern gebaut. Hier schläft Pip und hier steht die Zeitmaschine.
import * as THREE from 'three/webgpu';
import { atan, color, float, floor, positionLocal, sin, step, uniform } from 'three/tsl';
import { createRobot, createWheel, WHEEL } from '../figur/robot.js';
import { klima } from '../landschaft/klima.js';
import { createFollower } from '../bewegung/follower.js';
import { block, idOutput, mesh, newId, seeded, toon, wood } from '../technik/look.js';
import { BRASS, DARK_WOOD, earth, gear, limb, MOSS, rock } from './formen.js';

const ROOM = { x: 10, back: -6.5, front: 7, high: 9 }, IRON = '#4b4a4e', LAMP = new THREE.Vector3(-.6, 5.4, .6);
const PIP = { x: -5.4, z: -1.6, yaw: .55 }, WHEEL_PLACE = new THREE.Vector3(3.4, .16, 3.6), GEAR_PLACE = new THREE.Vector3(-1.6, 2.17, -4.6), SLOT = new THREE.Vector3(7.1, 2.5, -1.55), LEVER = new THREE.Vector3(9, 1.6, -1.1), PORTAL = new THREE.Vector3(3.6, 3.1, -4.6);
const flat = (material) => { material.mrtNode = idOutput(newId()); return material; };

function createShell() {
  const shell = new THREE.Group(), rnd = seeded(71), { x, back, front, high } = ROOM, stoneLook = toon(rock);
  const floorPlate = mesh(new THREE.PlaneGeometry(x * 2 + 4, front - back + 4).rotateX(-Math.PI / 2), toon(earth, 1), 0, 0, (front + back) / 2);
  const wall = (w, px, pz, turn) => { const m = mesh(new THREE.PlaneGeometry(w, high + 2, 14, 8), toon(earth), px, high / 2, pz); m.rotation.y = turn; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, rnd() * .55); m.geometry.computeVertexNormals(); return m; };
  shell.add(floorPlate, wall(x * 2 + 4, 0, back, 0), wall(front - back + 2, -x, (front + back) / 2, Math.PI / 2), wall(front - back + 2, x, (front + back) / 2, -Math.PI / 2));
  for (let i = 0; i < 26; i++) { // Bodenplatten
    const w = 1 + rnd() * 1.1, slab = block(w, .08, .8 + rnd() * .7, rock, (rnd() - .5) * 16, .02, back + 1.5 + rnd() * 11);
    slab.rotation.y = rnd() * .5 - .25;
    shell.add(slab);
  }
  for (let i = 0; i < 24; i++) { // Felsen am Rand
    const side = i % 3, r = .4 + rnd() * .8, along = rnd();
    shell.add(mesh(new THREE.DodecahedronGeometry(r), stoneLook, side ? (side === 1 ? -x + .2 : x - .2) : (along - .5) * 2 * x, r * .3 + (rnd() < .3 ? 2 + rnd() * 4 : 0), side ? back + along * 9 : back + .1));
  }
  // Wurzeln tragen die Decke.
  for (const points of [
    [[-10.4, -.3, -5.6], [-9.2, 4, -5.4], [-6, 7.6, -5], [0, 8.7, -4.6], [6, 8, -5]], [[10.4, -.3, -5.4], [9.3, 4.2, -5.2], [6.4, 7.4, -4.8], [1, 8.6, -3.8]],
    [[-10.2, -.3, 2], [-9.3, 4, 1.6], [-7, 7.4, 1], [LAMP.x, 8.2, LAMP.z], [4, 8.8, 0]], [[-3, 8.6, -5.6], [-3.6, 6.6, -5.9], [-3.1, 5.4, -6], [-3.5, 4.6, -6.1]], [[10.2, 3, 2], [9.4, 5.6, 1.4], [6.5, 8, 1], [2, 8.9, .4]],
  ]) shell.add(limb(points, .62, .3));
  return shell;
}

// Leuchtmoos: das einzige Licht, bevor die Lampe brennt.
function createMoss() {
  const material = flat(new THREE.MeshBasicNodeMaterial()), rnd = seeded(72), pose = new THREE.Object3D(), count = 170, moss = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, .26, .1), material, count);
  material.colorNode = color(MOSS).mul(sin(klima.zeit.mul(1.1).add(positionLocal.x.mul(9))).mul(.1).add(.75));
  const patches = [[-9.3, 0, -4.6], [9.2, 0, -5.4], [-9.5, 0, 4], [-9.5, 3.4, -2.6], [9.6, 3.8, -2.4], [5.6, 0, -6], [-4.4, 5.2, -6], [9.4, 0, 3.4], [.6, 5.8, -6.1]];
  for (let i = 0; i < count; i++) {
    const [x, y, z] = patches[i % patches.length];
    pose.position.set(x + (rnd() - .5) * 1.5, y + .08 + (y ? (rnd() - .5) * .9 : 0), z + (rnd() - .5) * 1.1);
    pose.scale.setScalar(.5 + rnd() * .8);
    pose.rotation.set(rnd() * .6, rnd() * 3, rnd() * .6);
    pose.updateMatrix();
    moss.setMatrixAt(i, pose.matrix);
  }
  return moss;
}

function createFurniture() {
  const things = new THREE.Group(), add = (...parts) => things.add(...parts);
  // Werkbank mit Plan, Hammer und Gläsern
  add(block(5.4, .22, 1.7, wood, -1.8, 1.95, -4.9));
  for (const x of [-4.2, .6]) for (const z of [-5.5, -4.3]) add(block(.26, 1.9, .26, DARK_WOOD, x, .95, z));
  add(block(4.8, .14, 1.3, wood, -1.8, .6, -4.9), block(1.5, .03, 1, '#d8c79c', -3.2, 2.08, -4.8), block(.7, .02, .05, '#3f8078', -3.2, 2.11, -4.7), block(.05, .02, .6, '#3f8078', -3, 2.11, -4.8));
  const handle = block(1, .1, .1, wood, .1, 2.12, -4.7), head = block(.2, .22, .5, IRON, .55, 2.17, -4.7);
  add(handle, head);
  // Regal
  add(block(3.6, .14, .7, wood, -1.7, 4.1, -6));
  for (const [x, look, h] of [[-3, '#7fb8a4', .55], [-2.4, '#c9713c', .7], [-1.7, '#7fb8a4', .45], [-.9, '#d9a02f', .6], [-.3, '#8a86a8', .5]]) add(mesh(new THREE.CylinderGeometry(.2, .2, h, 10), toon(look), x, 4.17 + h / 2, -6), mesh(new THREE.CylinderGeometry(.14, .14, .1, 8), toon(DARK_WOOD), x, 4.22 + h, -6));
  // Ofen
  const fire = flat(new THREE.MeshBasicNodeMaterial()), licks = step(.35, sin(positionLocal.x.mul(14).add(klima.zeit.mul(5))).mul(sin(positionLocal.y.mul(11).sub(klima.zeit.mul(8)))).add(.6));
  fire.colorNode = color('#ff7a24').add(color('#ffc040').mul(licks).mul(.6));
  add(block(1.7, 2, 1.7, IRON, -8.4, 1.25, 1.6), block(1.9, .16, 1.9, '#38373a', -8.4, 2.3, 1.6), mesh(new THREE.CylinderGeometry(.27, .27, 6, 10), toon(IRON), -8.6, 5.3, 1.6));
  const glow = mesh(new THREE.BoxGeometry(.06, .8, 1), fire, -7.53, 1.2, 1.6);
  glow.castShadow = false;
  add(glow);
  // Kisten und Fass
  for (const [x, y, z, s, turn] of [[-8, .7, -4.6, 1.4, .1], [-7.7, 1.95, -4.7, 1.1, -.2], [8.4, .6, 2.4, 1.2, .3], [7.2, .45, 3.3, .9, -.2]]) { const crate = block(s, s, s, wood, x, y, z), band = block(s + .06, .14, s + .06, DARK_WOOD, x, y + s * .3, z); crate.rotation.y = band.rotation.y = turn; add(crate, band); }
  add(mesh(new THREE.CylinderGeometry(.7, .62, 1.5, 12), toon(wood), -8.7, .75, 4.3), mesh(new THREE.CylinderGeometry(.72, .72, .1, 12), toon(IRON), -8.7, 1.05, 4.3));
  // Hocker und Zahnräder am Boden
  add(mesh(new THREE.CylinderGeometry(.62, .58, .16, 12), toon(wood), .9, 1.1, -2.7));
  for (const a of [0, 2.1, 4.2]) add(block(.13, 1.1, .13, DARK_WOOD, .9 + Math.sin(a) * .4, .55, -2.7 + Math.cos(a) * .4));
  for (const [r, x, z] of [[.5, -3.2, 3.8], [.34, -2.4, 4.4]]) { const part = gear(r, 8, .12, '#a97f35'); part.rotation.x = -Math.PI / 2; part.position.set(x, .12, z); add(part); }
  return things;
}

function createLantern() {
  const swing = new THREE.Group(), lamp = new THREE.Group(), bulb = flat(new THREE.MeshBasicNodeMaterial()), power = uniform(0);
  bulb.colorNode = color('#ffd98a').mul(power.mul(1.5).add(.13));
  const drop = 8.2 - LAMP.y;
  const glass = mesh(new THREE.CylinderGeometry(.3, .34, .62, 8), bulb, 0, -drop, 0);
  glass.castShadow = false;
  lamp.add(mesh(new THREE.CylinderGeometry(.03, .03, drop - .6, 5), toon(DARK_WOOD), 0, -(drop - .6) / 2, 0), mesh(new THREE.ConeGeometry(.55, .36, 10), toon(IRON), 0, -drop + .52, 0), mesh(new THREE.CylinderGeometry(.4, .4, .1, 10), toon(IRON), 0, -drop - .36, 0), glass);
  for (const part of lamp.children) part.castShadow = false;
  swing.position.set(LAMP.x, 8.2, LAMP.z);
  swing.add(lamp);
  return { object: swing, power };
}

function createMachine() {
  const machine = new THREE.Group(), power = uniform(0), ring = new THREE.Group(), gears = [], brass = toon(BRASS);
  ring.add(mesh(new THREE.TorusGeometry(2.5, .26, 10, 40), brass));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, stud = block(.42, .5, .6, i % 3 ? '#3f8078' : BRASS, Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0); stud.rotation.z = a; ring.add(stud); }
  ring.position.copy(PORTAL);
  const swirl = flat(new THREE.MeshBasicNodeMaterial()), radius = positionLocal.xy.length(), arms = sin(atan(positionLocal.y, positionLocal.x).mul(3).add(radius.mul(3.2)).add(klima.zeit.mul(power.mul(6).add(.4))));
  swirl.colorNode = color('#0d1a22').add(color(MOSS).mul(floor(arms.mul(.5).add(.5).mul(4)).div(4)).mul(power.mul(1.5).add(.04))).add(color('#fff6d8').mul(float(1).sub(radius.div(2.4)).max(0)).mul(power.mul(1.4)));
  const portal = mesh(new THREE.CircleGeometry(2.4, 32), swirl, PORTAL.x, PORTAL.y, PORTAL.z - .05);
  portal.castShadow = false;
  machine.add(ring, portal, block(2.2, .7, 1.4, wood, PORTAL.x, .35, PORTAL.z));
  for (const side of [-1, 1]) machine.add(block(.4, 2.2, .5, DARK_WOOD, PORTAL.x + side * 2.2, 1, PORTAL.z - .2));
  // Schaltkasten mit zwei Zahnrädern und einem leeren Zapfen
  machine.add(block(3, 3.4, .9, DARK_WOOD, 7.1, 1.7, -2.25), block(2.7, 3.1, .1, '#54636a', 7.1, 1.75, -1.78), limb([[5.7, .3, -2.5], [5, .25, -3], [4.6, .4, -4]], .16, .16, BRASS));
  for (const [r, teeth, x, y, turn] of [[.5, 8, SLOT.x - 1, SLOT.y + .42, -1.6], [.5, 8, SLOT.x + .9, SLOT.y - .55, -1.6]]) { const part = gear(r, teeth); part.position.set(x, y, SLOT.z); gears.push([part, turn]); machine.add(part); }
  const pin = mesh(new THREE.CylinderGeometry(.15, .15, .34, 10).rotateX(Math.PI / 2), toon(IRON), SLOT.x, SLOT.y, SLOT.z), socket = mesh(new THREE.CircleGeometry(.62, 20), flat(new THREE.MeshBasicNodeMaterial({ color: '#20272b' })), SLOT.x, SLOT.y, SLOT.z - .15);
  machine.add(pin, socket);
  const lever = new THREE.Group();
  lever.add(block(.14, 1.5, .14, IRON, 0, .75, 0), mesh(new THREE.SphereGeometry(.26, 12, 8), toon('#d8452f'), 0, 1.6, 0));
  lever.position.copy(LEVER);
  machine.add(lever, block(.6, .5, .7, IRON, LEVER.x, LEVER.y - .15, LEVER.z - .1), block(.3, 1.4, .3, DARK_WOOD, LEVER.x, .7, LEVER.z - .1));
  const light = new THREE.PointLight(MOSS, 0, 22, 1.2);
  light.position.copy(PORTAL).setZ(PORTAL.z + 2);
  machine.add(light);
  return { object: machine, ring, gears, lever, power, light };
}

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export function createWorkshop() {
  const scene = new THREE.Scene(), robot = createRobot(), pip = new THREE.Group(), lantern = createLantern(), machine = createMachine();
  const follower = createFollower(), looseWheel = createWheel(0), looseGear = gear(.72, 10, .2), state = { lampe: 1, rad: true, wach: true, zahnrad: true, hebel: 0, kraft: 0 };
  let lit = 1, turned = 0;
  scene.background = new THREE.Color('#0b0708');
  pip.add(robot.object);
  scene.add(createShell(), createMoss(), createFurniture(), lantern.object, machine.object, pip, looseWheel, looseGear);

  const around = new THREE.HemisphereLight('#9fb4d8', '#3a3030', .5), key = new THREE.SpotLight('#ffd9a0', 0, 40, 1.25, .5, .9), warm = new THREE.PointLight('#ffb45c', 0, 24, 1), stove = new THREE.PointLight('#ff8a3c', 14, 10, 1.4), mossLight = new THREE.PointLight(MOSS, 16, 14, 1.3);
  key.position.set(LAMP.x + 1.5, 11, LAMP.z + 5);
  key.target.position.set(0, 0, -2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -.002;
  key.shadow.normalBias = .05;
  warm.position.copy(LAMP).setY(LAMP.y - .7);
  stove.position.set(-6.4, 1.6, 1.8);
  mossLight.position.set(6, 2.4, -3);
  scene.add(around, key, key.target, warm, stove, mossLight);

  function placeLoose() {
    looseWheel.position.copy(WHEEL_PLACE);
    looseWheel.rotation.set(0, 0, Math.PI / 2);
    looseGear.position.copy(GEAR_PLACE);
    looseGear.rotation.set(-Math.PI / 2, 0, 0);
  }

  function showPip() { pip.position.copy(follower.state.position); pip.rotation.y = follower.state.yaw; }

  return {
    scene, robot, follower,
    lamp: LAMP, slot: SLOT, lever: LEVER.clone().add(new THREE.Vector3(0, 1.4, .1)), portal: PORTAL, wheel: looseWheel, gear: looseGear, home: { wheel: WHEEL_PLACE, gear: GEAR_PLACE },
    get hub() { return robot.wheels[1].getWorldPosition(new THREE.Vector3()).setY(.5); },
    // Welche Teile schon an ihrem Platz sind. Ohne Rad liegt Pip an seinem Schlafplatz.
    set(values) {
      Object.assign(state, values);
      if ('lampe' in values) lit = values.sofort ? values.lampe : lit;
      placeLoose();
      if (!state.rad || values.sofort) follower.place(PIP);
      showPip();
    },
    keepInside(position) { position.set(THREE.MathUtils.clamp(position.x, -5.6, 5.4), 0, THREE.MathUtils.clamp(position.z, -1.8, 4.5)); },
    // Pip rollt Paula hinterher.
    follow(leader, dt) {
      follower.update(leader, dt, () => 0);
      this.keepInside(follower.state.position);
      for (const wheel of robot.wheels) wheel.rotation.x += follower.state.speed * dt / WHEEL;
      showPip();
    },
    lightFor() {
      const ambient = mix([.3, .37, .46], [.66, .57, .48], lit), color = mix([.05, .1, .12], [.52, .41, .25], lit);
      return { ambient, color, direction: key.position, onSurface: (px, py, pz, nx, ny) => Math.min(Math.max((-.75 * ny - .2 * nx + .6 * Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) + .3) / 1.2, 0), 1), onPlane: () => .7, tint: (light) => ambient.map((c, i) => c + color[i] * light) };
    },
    update(dt, time, calm) {
      klima.draussen.value = 0;
      klima.zeit.value += dt;
      klima.ferne.value.set(900, 1000);
      lit += (state.lampe - lit) * Math.min(dt * 7, 1);
      const flicker = calm ? 1 : 1 + .05 * Math.sin(time * 7) * Math.sin(time * 3.1);
      lantern.power.value = lit * flicker;
      lantern.object.rotation.z = calm ? 0 : .05 * Math.sin(time * 1.2);
      around.intensity = .38 + .95 * lit;
      key.intensity = 48 * lit;
      warm.intensity = 18 * lit * flicker;
      stove.intensity = 12 + (calm ? 0 : 3 * Math.sin(time * 9) * Math.sin(time * 4.3));
      mossLight.intensity = 9 * (1 - lit * .6);
      looseWheel.visible = !state.rad;
      robot.wheels[1].visible = state.rad;
      robot.setAwake(state.wach);
      const lean = state.rad ? 0 : .36;
      robot.object.rotation.z += (lean - robot.object.rotation.z) * Math.min(dt * 9, 1);
      machine.lever.rotation.x += ((state.hebel ? 1.1 : -.25) - machine.lever.rotation.x) * Math.min(dt * 8, 1);
      machine.power.value += (state.kraft - machine.power.value) * Math.min(dt * 1.6, 1);
      const power = machine.power.value;
      turned += dt * (state.zahnrad ? .25 + power * 7 : 0);
      for (const [part, turn] of machine.gears) part.rotation.z = turned * turn;
      if (state.zahnrad) { looseGear.position.copy(SLOT); looseGear.rotation.set(0, 0, turned * 1.1); }
      machine.ring.rotation.z = turned * .5;
      machine.light.intensity = power * 120;
    },
  };
}
