// Pip, der Roboter: echtes 3D aus einfachen Körpern, keine Bildvorlage.
import * as THREE from 'three/webgpu';
import { idOutput, mesh, newId, paint, toon } from '../technik/look.js';

const R = .66;
export const WHEEL = .4;
const TEAL = '#3f8078';

const shell = paint(96, 48, (dot, rnd) => {
  dot('#cf963b', 0, 0, 96, 48);
  for (let i = 0; i < 40; i++) dot(['#c1852f', '#dba94e'][rnd() * 2 | 0], rnd() * 96, rnd() * 48, 2 + rnd() * 5, 1);
  dot('#7d4f1d', 0, 25, 96, 1);
  dot('#e8c06a', 0, 24, 96, 1);
  for (const x of [12, 60]) { dot('#7d4f1d', x, 0, 1, 48); dot('#e8c06a', x + 1, 0, 1, 48); }
  for (let x = 4; x < 96; x += 12) dot('#7d4f1d', x, 28);
}, 3);

const spiral = paint(32, 32, (dot) => {
  dot('#ff4fa3', 0, 0, 32, 32);
  for (let a = 0; a < 34; a += .05) dot('#c01f72', 16 + Math.cos(a) * a * .42, 16 + Math.sin(a) * a * .42);
  dot('#ffc0dd', 14, 14, 4, 4);
});

export function createWheel(x, radius = WHEEL) {
  const tyre = toon('#ff3d99'), hub = toon(spiral), axle = new THREE.Group();
  const side = tyre.clone();
  side.mrtNode = tyre.mrtNode;
  const wheel = mesh(new THREE.CylinderGeometry(radius, radius, .26, 20), [side, hub, hub]);
  wheel.rotation.z = Math.PI / 2;
  axle.add(wheel);
  axle.position.set(x, radius, 0);
  return axle;
}

const ring = (radius, tube, look) => mesh(new THREE.TorusGeometry(radius, tube, 8, 20), toon(look));

function createEye() {
  const eye = new THREE.Group();
  const glass = mesh(new THREE.SphereGeometry(.24, 16, 10), toon('#58c4c9'));
  glass.scale.z = .5;
  const glint = mesh(new THREE.BoxGeometry(.08, .08, .02), new THREE.MeshBasicNodeMaterial({ color: '#e9fffb' }), .08, .1, .13);
  glint.material.mrtNode = idOutput(0);
  eye.add(ring(.27, .07, '#e0ac4c'), glass, glint);
  eye.position.set(0, .14, R - .05);
  eye.rotation.x = -.15;
  // Schläft er, ist das Lid zu.
  const lid = mesh(new THREE.SphereGeometry(.28, 16, 10), toon('#a8742a'), 0, 0, .03);
  lid.scale.z = .55;
  lid.visible = false;
  eye.add(lid);
  return { eye, lid };
}

function createEar(sign) {
  const ear = new THREE.Group();
  ear.add(ring(.2, .06, TEAL), mesh(new THREE.SphereGeometry(.13, 12, 8), toon('#d9a040')));
  ear.position.set(sign * (R - .02), .12, 0);
  ear.rotation.y = sign * Math.PI / 2;
  return ear;
}

function createAntenna() {
  const antenna = new THREE.Group();
  const bulb = mesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshBasicNodeMaterial({ color: '#ffe48a' }), 0, .42, 0);
  bulb.material.mrtNode = idOutput(newId());
  antenna.add(mesh(new THREE.CylinderGeometry(.13, .17, .1, 12), toon('#d9a040')),
    mesh(new THREE.CylinderGeometry(.03, .03, .36, 6), toon(TEAL), 0, .2, 0), bulb);
  antenna.position.y = R;
  return { antenna, bulb };
}

export function createRobot() {
  const robot = new THREE.Group(), body = new THREE.Group();
  const cap = mesh(new THREE.SphereGeometry(R + .03, 24, 6, 0, Math.PI * 2, 0, .62), toon(TEAL));
  const bumper = mesh(new THREE.SphereGeometry(R + .03, 16, 5, Math.PI * .22, Math.PI * .56, 1.95, .5), toon(TEAL));
  const hatch = mesh(new THREE.CylinderGeometry(.3, .3, .1, 16), toon(TEAL), 0, .08, -R + .02);
  hatch.rotation.x = Math.PI / 2;
  const { eye, lid } = createEye(), { antenna, bulb } = createAntenna();
  body.add(mesh(new THREE.SphereGeometry(R, 28, 18), toon(shell)), cap, bumper, hatch,
    eye, createEar(1), createEar(-1), antenna);
  body.position.y = .92;
  const wheels = [createWheel(.68), createWheel(-.68)];
  // Scheinwerfer im Auge, geht bei Dunkelheit an.
  const headlight = new THREE.SpotLight('#d5fbff', 0, 16, .55, .6, 1.5);
  headlight.position.set(0, .14, R + .2);
  headlight.target.position.set(0, -1.2, 6);
  body.add(headlight, headlight.target);
  robot.add(body, ...wheels);
  return {
    object: robot, body, wheels, headlight, antenna,
    setAwake(on) { lid.visible = !on; bulb.material.color.set(on ? '#ffe48a' : '#6b5a3a'); },
  };
}
