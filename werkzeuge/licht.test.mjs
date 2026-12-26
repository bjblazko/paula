import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import { paintedLight } from '../src/figur/lichtkanten.js';

const camera = new THREE.PerspectiveCamera(), sun = { direction: new THREE.Vector3(0, 1, 1), color: [.3, .3, .3] };
camera.updateMatrixWorld();
test('Paula versinkt nie im Dunkeln, der Farbton bleibt', () => { const { ambient } = paintedLight(camera, [.1, .1, .2], [sun]); assert.ok(Math.max(...ambient) >= .8); assert.ok(ambient[2] > ambient[0]); });
test('Das stärkste Licht formt sie, die Kante liegt auf der Seite des Lichts', () => {
  const { color, rims } = paintedLight(camera, [.7, .7, .7], [sun, { direction: new THREE.Vector3(-3, 0, -1), color: [1, .5, .2] }]);
  assert.ok(Math.abs(color[1] / color[0] - .5) < 1e-6 && color[0] <= .6); assert.ok(rims[0].x < 0);
});
test('Licht von hinten gibt eine kräftigere Kante als Licht von vorn', () => { const rim = (z) => paintedLight(camera, [.7, .7, .7], [{ direction: new THREE.Vector3(1, 0, z), color: [1, 1, 1] }]).rims[0].color[0]; assert.ok(rim(-1) > rim(1)); });
