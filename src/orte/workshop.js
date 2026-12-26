// Die Zeit-Werkstatt unter der Wurzel, ganz aus eigenen Körpern gebaut. Hier schläft Pip und hier steht die Zeitmaschine.
import * as THREE from 'three/webgpu';
import { atan, color, float, floor, hash, instanceIndex, mrt, normalView, positionLocal, sin, step, uniform, uv, vec3, vec4 } from 'three/tsl';
import { createRobot, createWheel, WHEEL } from '../figur/robot.js';
import { paintedLight } from '../figur/lichtkanten.js';
import { klima } from '../landschaft/klima.js';
import { createFollower } from '../bewegung/follower.js';
import { block, idOutput, mesh, newId, ON_GROUND, seeded, toon, wood } from '../technik/look.js';
import { createTimeClock } from './zeituhr.js';
import { BRASS, DARK_WOOD, earth, gear, limb, MOSS, rock } from './formen.js';

const ROOM = { x: 10, back: -6.5, front: 7, high: 9 }, IRON = '#4b4a4e', LAMP = new THREE.Vector3(-.6, 5.4, .6);
const PIP = { x: -5.4, z: -1.6, yaw: .55 }, WHEEL_PLACE = new THREE.Vector3(3.4, .16, 3.6), GEAR_PLACE = new THREE.Vector3(-1.6, 2.17, -4.6), SLOT = new THREE.Vector3(7.1, 2.5, -1.55), LEVER = new THREE.Vector3(9, 1.6, -1.1), PORTAL = new THREE.Vector3(3.6, 3.1, -4.6);
const flat = (material) => { material.mrtNode = idOutput(newId()); return material; };

function createShell() {
  const shell = new THREE.Group(), rnd = seeded(71), { x, back, front, high } = ROOM, stoneLook = toon(rock);
  const floorPlate = mesh(new THREE.PlaneGeometry(x * 2 + 4, front - back + 4).rotateX(-Math.PI / 2), toon(earth, 1), 0, 0, (front + back) / 2);
  floorPlate.renderOrder = ON_GROUND;
  const wall = (w, px, pz, turn) => { const m = mesh(new THREE.PlaneGeometry(w, high + 2, 14, 8), toon(earth), px, high / 2, pz); m.rotation.y = turn; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, rnd() * .55); m.geometry.computeVertexNormals(); return m; };
  shell.add(floorPlate, wall(x * 2 + 4, 0, back, 0), wall(front - back + 2, -x, (front + back) / 2, Math.PI / 2), wall(front - back + 2, x, (front + back) / 2, -Math.PI / 2));
  for (let i = 0; i < 26; i++) { // Bodenplatten
    const w = 1 + rnd() * 1.1, slab = block(w, .08, .8 + rnd() * .7, rock, (rnd() - .5) * 16, .02, back + 1.5 + rnd() * 11);
    slab.rotation.y = rnd() * .5 - .25;
    slab.renderOrder = ON_GROUND;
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
  swing.add(createBeam(power, drop));
  return { object: swing, power };
}

// Der Lichtkegel unter der Lampe schwingt mit ihr.
const NO_MARK = mrt({ objectId: vec4(0), normal: vec4(0) }); // Konturen dahinter bleiben stehen
function createBeam(power, drop) {
  const high = LAMP.y - .3, material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  material.colorNode = color('#ffb45c').mul(floor(uv().y.pow(1.6).mul(normalView.z.abs().pow(1.7)).mul(9)).div(9)).mul(power).mul(.36);
  material.mrtNode = NO_MARK;
  return new THREE.Mesh(new THREE.CylinderGeometry(.42, 4.2, high, 32, 1, true), material).translateY(-drop - .3 - high / 2);
}

// Staub, der im Lampenlicht aufleuchtet.
function createDust(power) {
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), i = float(instanceIndex), t = klima.zeit, chance = (n) => hash(i.add(n * 311 + 40));
  const fall = chance(1).add(t.mul(.02)).fract(), wide = float(1).sub(fall).mul(3.4).add(.5), angle = chance(2).mul(6.283).add(t.mul(.11));
  material.positionNode = positionLocal.add(vec3(sin(angle).mul(wide).mul(chance(3)).add(LAMP.x), fall.mul(LAMP.y - .5).add(.3), sin(angle.add(1.571)).mul(wide).mul(chance(3)).add(LAMP.z)));
  material.colorNode = color('#ffd98a').mul(sin(t.mul(.9).add(chance(4).mul(9))).mul(.35).add(.5)).mul(power);
  material.mrtNode = NO_MARK;
  const dust = new THREE.InstancedMesh(new THREE.BoxGeometry(.035, .035, .035), material, 80);
  for (let k = 0; k < dust.count; k++) dust.setMatrixAt(k, new THREE.Matrix4());
  dust.frustumCulled = false;
  return dust;
}

// Zwei Zahnräder greifen ineinander: Steht das erste auf turn, muss das zweite so stehen. way: Richtung vom ersten zum zweiten.
const MAIN = { radius: .72, teeth: 10 }, SMALL = { radius: .5, teeth: 8, away: 1.13 };
const meshed = (turn, way) => way + Math.PI - (turn - way + Math.PI / MAIN.teeth) * MAIN.teeth / SMALL.teeth;

function createMachine() {
  const machine = new THREE.Group(), power = uniform(0), ring = new THREE.Group(), gears = [], brass = toon(BRASS);
  ring.add(mesh(new THREE.TorusGeometry(2.5, .26, 10, 40), brass));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, stud = block(.42, .5, .6, i % 3 ? '#3f8078' : BRASS, Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0); stud.rotation.z = a; ring.add(stud); }
  ring.position.copy(PORTAL);
  const swirl = flat(new THREE.MeshBasicNodeMaterial()), radius = positionLocal.xy.length(), arms = sin(atan(positionLocal.y, positionLocal.x).mul(3).add(radius.mul(3.2)).add(klima.zeit.mul(power.mul(6).add(.4))));
  swirl.colorNode = color('#0d1a22').add(color(MOSS).mul(floor(arms.mul(.5).add(.5).mul(4)).div(4)).mul(power.mul(1.1).add(.05))).add(color('#fff6d8').mul(float(1).sub(radius.div(1.5)).max(0)).mul(power.mul(1.3)));
  const portal = mesh(new THREE.CircleGeometry(2.4, 32), swirl, PORTAL.x, PORTAL.y, PORTAL.z - .05);
  portal.castShadow = false;
  machine.add(ring, portal, block(2.2, .7, 1.4, wood, PORTAL.x, .35, PORTAL.z));
  for (const side of [-1, 1]) machine.add(block(.4, 2.2, .5, DARK_WOOD, PORTAL.x + side * 2.2, 1, PORTAL.z - .2));
  // Schaltkasten mit zwei Zahnrädern und einem leeren Zapfen
  machine.add(block(3, 3.4, .9, DARK_WOOD, 7.1, 1.7, -2.25), block(2.7, 3.1, .1, '#54636a', 7.1, 1.75, -1.78), limb([[5.7, .3, -2.5], [5, .25, -3], [4.6, .4, -4]], .16, .16, BRASS));
  for (const way of [Math.PI * .86, -Math.PI * .17]) { const part = gear(SMALL.radius, SMALL.teeth); part.position.set(SLOT.x + Math.cos(way) * SMALL.away, SLOT.y + Math.sin(way) * SMALL.away, SLOT.z); gears.push([part, way]); machine.add(part); }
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

export function createWorkshop(settings) {
  const scene = new THREE.Scene(), robot = createRobot(), pip = new THREE.Group(), lantern = createLantern(), machine = createMachine(), clock = createTimeClock(.72);
  const follower = createFollower(), looseWheel = createWheel(0), looseGear = gear(MAIN.radius, MAIN.teeth, .2), state = { lampe: 1, rad: true, wach: true, zahnrad: true, hebel: 0, kraft: 0 };
  let lit = 1, turned = 0, swinging = 0, glow = 1, portal = 0;
  scene.background = new THREE.Color('#0b0708');
  pip.add(robot.object);
  clock.object.position.set(PORTAL.x, PORTAL.y + 3.5, PORTAL.z + .5);
  // Kleinkram, der beim Zeitsprung zu schweben beginnt.
  const loose = [[.42, 8, '#a97f35', -1.2, 2.2], [.3, 7, BRASS, 5.4, 1.4], [.36, 8, '#3f8078', 2.2, 3], [.26, 6, BRASS, -.2, .4]].map(([r, teeth, look, x, z], i) => { const part = gear(r, teeth, .12, look); part.position.set(x, .1, z); part.rotation.x = -Math.PI / 2; return { part, i }; });
  scene.add(createShell(), createMoss(), createFurniture(), lantern.object, createDust(lantern.power), machine.object, clock.object, ...loose.map(({ part }) => part), pip, looseWheel, looseGear);

  // Die Lampe wirft Schatten, die mit ihr schwingen. Vorher flackert nur das Ofenfeuer durch den Raum.
  const around = new THREE.HemisphereLight('#7f9ad8', '#2a2026', .5), key = new THREE.SpotLight('#ffcf8c', 0, 40, 1.22, .55, .9), warm = new THREE.PointLight('#ffa64a', 0, 17, 1.2), stove = new THREE.SpotLight('#ff6a24', 0, 26, 1.2, .7, 1.1), embers = new THREE.PointLight('#ff7a2e', 0, 7, 1.4), mossLight = new THREE.PointLight(MOSS, 16, 14, 1.3);
  const KEY = new THREE.Vector3(LAMP.x + .8, 9.4, LAMP.z + 4), STOVE = new THREE.Vector3(-7.2, 1.3, 1.6), MOSSY = new THREE.Vector3(6, 3, -4);
  key.target.position.set(0, 0, -2);
  stove.target.position.set(0, 1.5, -.6);
  key.castShadow = true;
  stove.castShadow = settings.weich; // der zweite Schatten nur auf starken Geräten
  for (const [light, size] of [[key, 1024], [stove, 512]]) { light.shadow.mapSize.set(size, size); light.shadow.bias = -.002; light.shadow.normalBias = .05; }
  warm.position.copy(LAMP).setY(LAMP.y - .7);
  embers.position.set(-6.9, 1.4, 1.6);
  mossLight.position.set(6, 2.4, -3);
  const hand = new THREE.PointLight('#ffe3b0', 0, 9, 1); // leuchtet nur auf das, was man gerade in der Hand hält
  scene.add(hand, around, key, key.target, warm, stove, stove.target, embers, mossLight);

  function placeLoose() {
    looseWheel.position.copy(WHEEL_PLACE);
    looseWheel.rotation.set(0, 0, Math.PI / 2);
    looseGear.position.copy(GEAR_PLACE);
    looseGear.rotation.set(-Math.PI / 2, 0, 0);
  }

  function showPip() { pip.position.copy(follower.state.position); pip.rotation.y = follower.state.yaw; }

  return {
    scene, robot, follower, clock,
    // high: wie hoch alles schwebt, 0 liegt am Boden.
    float(high, time) {
      robot.object.position.y = high * .8;
      robot.object.rotation.x = high * .16 * Math.sin(time * 1.1);
      for (const { part, i } of loose) { part.position.y = .1 + high * (1 + i * .45); part.rotation.set(-Math.PI / 2 + high * time * .5, high * time * (.3 + i * .1), 0); }
    },
    lamp: LAMP, slot: SLOT, lever: LEVER.clone().add(new THREE.Vector3(0, 1.4, .1)), portal: PORTAL, wheel: looseWheel, gear: looseGear, home: { wheel: WHEEL_PLACE, gear: GEAR_PLACE },
    get hub() { return robot.wheels[1].getWorldPosition(new THREE.Vector3()).setY(.5); },
    // Welche Teile schon an ihrem Platz sind. Ohne Rad liegt Pip an seinem Schlafplatz.
    // Für Musik und Geräusche, siehe klang/lage.js.
    get hearing() { return { lampe: lit, kraft: portal, drehen: state.zahnrad ? .15 + portal : 0, feuer: .8 }; },
    lightHand(position) { hand.intensity = position ? 10 : 0; if (position) hand.position.copy(position); },
    set(values) {
      Object.assign(state, values);
      if ('lampe' in values) { if (values.lampe > lit || values.sofort) swinging = 1; lit = values.sofort ? values.lampe : lit; }
      if (values.sofort) portal = machine.power.value = state.kraft; // sonst liefe die Maschine nach einem Kapitelsprung nach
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
    // Licht für die gemalte Paula: Lampe, Ofen und Portal je nach Entfernung. 
    lightFor(position, camera) {
      const from = (at, color, power, far) => { const direction = at.clone().sub(position).setY(at.y - 1.8); return { direction, color: color.map((c) => c * power / (1 + (direction.x ** 2 + direction.z ** 2) / far ** 2)) }; };
      const flame = glow * (1 - lit * .45), ambient = mix([.4, .44, .6], [.66, .57, .54], lit);
      return paintedLight(camera, ambient, [from(key.position, [.72, .56, .34], lit, 9), from(STOVE, [1.5, .62, .24], flame, 5.5), from(PORTAL, [.4, 1.2, 1], .12 + portal, 4.5), from(MOSSY, [.25, .8, .72], .5 * (1 - lit * .5), 7)]);
    },
    update(dt, time, calm) {
      klima.draussen.value = 0;
      klima.zeit.value += dt;
      klima.ferne.value.set(900, 1000);
      lit += (state.lampe - lit) * Math.min(dt * 7, 1);
      // Beim Zeitsprung zieht die Maschine der Lampe den Strom weg.
      swinging *= Math.exp(-dt * .35);
      const drain = calm ? 1 - portal * .5 : 1 - portal * (.55 + .3 * Math.sin(time * 23) * Math.sin(time * 5.3)), flicker = drain * (calm ? 1 : 1 + .04 * Math.sin(time * 7) * Math.sin(time * 3.1)), lean = calm ? 0 : (.05 + .13 * swinging + .06 * portal) * Math.sin(time * 1.7);
      glow = calm ? 1 : 1 + .16 * Math.sin(time * 9) * Math.sin(time * 4.3) + .1 * Math.sin(time * 17.3);
      lantern.power.value = lit * flicker;
      lantern.object.rotation.z = lean;
      key.position.set(KEY.x + lean * 14, KEY.y, KEY.z + (calm ? 0 : lean * 5));
      stove.position.set(STOVE.x, STOVE.y + (glow - 1) * .5, STOVE.z + (glow - 1) * 1.1);
      around.intensity = .3 + .38 * lit;
      key.intensity = 46 * lit * flicker;
      warm.intensity = 24 * lit * flicker;
      stove.intensity = 46 * glow * (1 - .72 * lit);
      embers.intensity = 14 * glow;
      mossLight.intensity = 9 * (1 - lit * .6);
      looseWheel.visible = !state.rad;
      robot.wheels[1].visible = state.rad;
      robot.setAwake(state.wach);
      const tilt = state.rad ? 0 : .36;
      robot.object.rotation.z += (tilt - robot.object.rotation.z) * Math.min(dt * 9, 1);
      machine.lever.rotation.x += ((state.hebel ? 1.1 : -.25) - machine.lever.rotation.x) * Math.min(dt * 8, 1);
      machine.power.value += (state.kraft - machine.power.value) * Math.min(dt * 1.6, 1);
      const power = portal = machine.power.value;
      turned += dt * (state.zahnrad ? .25 + power * 7 : 0);
      for (const [part, turn] of machine.gears) part.rotation.z = meshed(turned * 1.1, turn);
      if (state.zahnrad) { looseGear.position.copy(SLOT); looseGear.rotation.set(0, 0, turned * 1.1); }
      machine.ring.rotation.z = turned * .5;
      machine.light.intensity = power * (calm ? 90 : 90 + 45 * Math.sin(time * 11) * Math.sin(time * 6.1));
    },
  };
}
