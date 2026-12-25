// Baumschau im Studio: alle Entwürfe nummeriert nebeneinander, bei Tag und Nacht, mit Licht an und aus.
import * as THREE from 'three/webgpu';
import { createRobot } from '../figur/robot.js';
import { klima } from '../landschaft/klima.js';
import { createWeather } from '../landschaft/wetter.js';
import { flickering } from '../orte/tree-kit.js';
import { createTree, TREE_DESIGNS } from '../orte/trees.js';
import { grass } from '../orte/valley.js';
import { filmCamera } from '../technik/cameras.js';
import { block, GROUND_ID, idOutput, mesh, paint, toon } from '../technik/look.js';
import { drawLine, textWidth } from '../technik/pixel-font.js';

const COLUMNS = 3, ACROSS = 14.5, BACK = -19, STEP_UP = 13, FADE_SECONDS = 5;
const spotOf = (i) => { const upper = i < COLUMNS; return [(i % COLUMNS - 1) * ACROSS, upper ? STEP_UP : 0, upper ? BACK : 0]; };

function createNumber(number) {
  const label = String(number), map = paint(16, 16, (dot, rnd, ctx) => { dot('#3a2a1e', 0, 0, 16, 16); dot('#8f5a30', 1, 1, 14, 14); drawLine(ctx, label, Math.round((16 - textWidth(label)) / 2), 4, { color: '#ffe9b8' }); });
  const material = new THREE.MeshBasicNodeMaterial({ map });
  material.mrtNode = idOutput(0);
  return mesh(new THREE.PlaneGeometry(2.1, 2.1), material);
}

export function createTreeShow({ pipeline, settings }) {
  const scene = new THREE.Scene(), sky = { ...settings, wolken: .15, regen: 0, schnee: 0, nebel: 0, wind: .3, stunde: 20 }, weather = createWeather(scene, sky), state = { number: 0, on: true, day: false }, middle = new THREE.Vector3(0, 0, -8);
  const trees = TREE_DESIGNS.map(({ number }, i) => { const [x, y, z] = spotOf(i), tree = createTree(number, { at: [x, y, z] }), sign = createNumber(number); sign.position.set(x - 4.6, y + 1.3, z + 4.4); scene.add(tree.object, sign); return tree; });
  const lower = mesh(new THREE.PlaneGeometry(260, 60).rotateX(-Math.PI / 2), toon(grass, GROUND_ID), 0, 0, 14), { uv } = lower.geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 40, uv.getY(i) * 15);
  const pip = createRobot();
  pip.object.position.set(4, 0, 5);
  pip.object.rotation.y = .4;
  scene.add(lower, block(260, STEP_UP, 40, grass, 0, STEP_UP / 2, BACK - 13), pip.object);
  let life = 1;

  return {
    state, scene,
    draw(dt) {
      life = THREE.MathUtils.clamp(life + dt / FADE_SECONDS * (state.on ? 1.6 : -1), 0, 1);
      sky.stunde = state.day ? 10 : 20;
      for (const key of ['schatten', 'weich', 'wolkenschatten']) sky[key] = settings[key];
      const shown = state.on ? life : flickering(life, klima.zeit.value);
      const [x, y, z] = state.number ? spotOf(TREE_DESIGNS.findIndex(({ number }) => number === state.number)) : [0, 0, 0];
      if (state.number) { filmCamera.position.set(x + 3, y + 5.6, z + 25); filmCamera.lookAt(x, y + 6.6, z); pip.object.position.set(x + 4.4, y, z + 4); } else { filmCamera.position.set(0, 17, 53); filmCamera.lookAt(0, 13.2, -8); pip.object.position.set(0, 0, 6); }
      filmCamera.updateMatrixWorld();
      klima.draussen.value = 1;
      klima.bauansicht.value = 0;
      klima.ferne.value.set(300, 400);
      weather.update(dt, state.number ? new THREE.Vector3(x, y, z) : middle, filmCamera);
      for (const tree of trees) tree.update(shown, weather.mood.lamps);
      pipeline.render(scene, filmCamera);
    },
  };
}
