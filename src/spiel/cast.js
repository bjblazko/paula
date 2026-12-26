// Die Besetzung: Paula als Bildtafel und Pip als 3D-Körper. Beide bewegen sich unabhängig.
import * as THREE from 'three/webgpu';
import { texture, uv } from 'three/tsl';
import { klima } from '../landschaft/klima.js';
import { createFigure } from '../figur/figur.js';
import { createRobot, WHEEL } from '../figur/robot.js';
import { createRims } from '../figur/lichtkanten.js';
import { createCamera } from '../figur/skelett.js';
import { idOutput, mesh, pixelTexture, PPU, SPRITE_ID } from '../technik/look.js';

// Paula als stehende Bildtafel: Jedes Bild wird aus der Figur neu gezeichnet und als Textur hochgeladen.
const PICTURE = { w: 320, h: 380, x: 160, y: 330 }; // Zeichenfläche und Standpunkt der Figur, doppelt so fein wie das Spielraster
const NOD = .35, TURN = .6;

async function createPaulaSprite() {
  const figure = await createFigure('paula'), frame = { data: new Uint8ClampedArray(PICTURE.w * PICTURE.h * 4), w: PICTURE.w, h: PICTURE.h };
  await figure.wear('werkstatt');
  const width = PICTURE.w / 2, height = PICTURE.h / 2, out = new ImageData(width, height), view = { angle: 0, blick: { dreh: 0, vor: 0 } };
  const canvas = Object.assign(document.createElement('canvas'), { width, height }), ctx = canvas.getContext('2d'), map = pixelTexture(new THREE.CanvasTexture(canvas));
  const material = new THREE.MeshBasicNodeMaterial({ map, alphaTest: .5, side: THREE.DoubleSide });
  const rims = createRims(map, width, height);
  material.colorNode = rims.colorNode;
  material.opacityNode = texture(map, uv()).a;
  material.mrtNode = idOutput(SPRITE_ID);
  const below = (PICTURE.h - PICTURE.y) / 2;
  const board = new THREE.PlaneGeometry(width / PPU, height / PPU).translate(0, (height / 2 - below) / PPU, 0), sprite = mesh(board, material);
  sprite.receiveShadow = sprite.castShadow = false;
  // Den Schatten wirft eine zweite, unsichtbare Tafel, die immer zur Sonne zeigt. Sonst wäre er von der Seite nur ein Strich.
  const caster = mesh(board, new THREE.MeshBasicNodeMaterial({ map, alphaTest: .5, side: THREE.DoubleSide, colorWrite: false, depthWrite: false }));
  sprite.add(caster);

  // Verkleinert auf das Spielraster. Halb gedeckte Randpixel entscheiden sich für ganz oder gar nicht.
  function shrink() {
    const { data } = frame, row = PICTURE.w * 4;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = (y * 2 * PICTURE.w + x * 2) * 4, to = (y * width + x) * 4, sum = (c) => data[i + c] + data[i + 4 + c] + data[i + row + c] + data[i + row + 4 + c], cover = sum(3);
      out.data[to + 3] = cover > 480 ? 255 : 0;
      if (cover) for (let c = 0; c < 3; c++) out.data[to + c] = sum(c) * 255 / cover;
    }
    ctx.putImageData(out, 0, 0);
    map.needsUpdate = true;
  }

  let waiting = 0, skip = false;
  return {
    sprite,
    // Sparsam: Die Figur wird nur jedes zweite Bild neu gezeichnet.
    update(passed, camera, yaw, { pose, gesicht, takt = 1 }, look, light, sparsam) {
      waiting += passed;
      skip = sparsam && !skip;
      if (skip) return;
      const dt = waiting;
      waiting = 0;
      const toCamera = camera.getWorldDirection(new THREE.Vector3()).negate(), flat = Math.hypot(toCamera.x, toCamera.z);
      const angle = Math.atan2(toCamera.x, toCamera.z), heading = yaw - angle, ease = 1 - Math.exp(-dt * 7);
      view.blick.dreh += (-look.x * Math.cos(heading) * TURN - view.blick.dreh) * ease;
      view.blick.vor += (look.y * NOD - view.blick.vor) * ease;
      figure.play(pose);
      frame.data.fill(0);
      figure.draw(frame, [PICTURE.x, PICTURE.y], heading, createCamera(Math.atan2(toCamera.y, flat)), dt * takt, { gesicht, blick: view.blick, requisiten: false, smooth: true, lamp: light });
      rims.set(light?.rims);
      shrink();
      sprite.rotation.y = angle;
      if (light) caster.rotation.y = Math.atan2(light.direction.x, light.direction.z) - angle;
      sprite.scale.y = 1 / flat;
    },
  };
}

// Welche Pose zu einem Tempo passt, und wie schnell sie abläuft, damit die Füße nicht rutschen.
const RUN_FROM = 4.2, NATURAL = { gehen: 2.5, rennen: 6.4 };
export function gait(speed) {
  const fast = Math.abs(speed);
  if (fast < .35) return null;
  const pose = fast > RUN_FROM ? 'rennen' : 'gehen';
  return { pose, takt: Math.min(Math.max(fast / NATURAL[pose], .6), 1.5) };
}

export async function createCast() {
  const robot = createRobot(), paula = await createPaulaSprite();
  return {
    robot, paula,
    showPaula(state, camera, mood, look, light, sparsam) {
      paula.sprite.position.copy(state.position);
      paula.update(state.dt, camera, state.yaw, { ...mood, ...(mood.pose === 'stehen' ? gait(state.speed) : null) }, look, light, sparsam);
    },
    showPip(state, time) {
      for (const wheel of robot.wheels) wheel.rotation.x += state.speed * state.dt / WHEEL;
      robot.body.rotation.x = -state.speed * .018;
      robot.antenna.rotation.x = -state.speed * .04 + Math.sin(time * 11) * Math.min(Math.abs(state.speed), 3) * .02;
      robot.headlight.intensity = klima.lampen.value * 90;
    },
  };
}
