// Die Uhr der Zeitmaschine: eine Tafel aus Messing und Holz, die Tag und Jahr in Leuchtschrift zeigt.
import * as THREE from 'three/webgpu';
import { texture, uniform, uv } from 'three/tsl';
import { block, idOutput, newId, pixelTexture } from '../technik/look.js';
import { drawLine, textWidth } from '../technik/pixel-font.js';
import { BRASS, DARK_WOOD } from './formen.js';

const W = 72, H = 15;

export function createTimeClock(size = 1) {
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), ctx = canvas.getContext('2d'), map = pixelTexture(new THREE.CanvasTexture(canvas)), power = uniform(1);
  const face = new THREE.MeshBasicNodeMaterial({ fog: false }), object = new THREE.Group();
  face.colorNode = texture(map, uv()).rgb.mul(power);
  face.mrtNode = idOutput(newId());
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6 * H / W), face);
  plate.position.z = .17;
  object.add(block(5.2, 1.5, .24, DARK_WOOD, 0, 0, 0), block(5.4, .14, .34, BRASS, 0, .74, 0), block(5.4, .14, .34, BRASS, 0, -.74, 0), block(.16, 1.5, .34, BRASS, -2.65, 0, 0), block(.16, 1.5, .34, BRASS, 2.65, 0, 0), plate);
  for (const part of object.children) part.castShadow = false;
  object.scale.setScalar(size);
  let shown = null;
  return {
    object,
    show(text, glow = 1) {
      power.value = glow;
      if (text === shown) return;
      shown = text;
      ctx.fillStyle = '#0d1a1c';
      ctx.fillRect(0, 0, W, H);
      drawLine(ctx, text, Math.round((W - textWidth(text)) / 2), 4, { color: '#ffd27a', edge: '#33230f' });
      map.needsUpdate = true;
    },
  };
}
