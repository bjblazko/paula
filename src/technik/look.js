// Der gemeinsame Look: Raster, Pixeltexturen, Stufenlicht, Objekt-Kennungen für Konturen.
import * as THREE from 'three/webgpu';
import { color, mrt, texture, uniform, vec4 } from 'three/tsl';
import { haze, weathered } from '../landschaft/klima.js';

export const GRID = { w: 960, h: 540 };
export const PPU = 32;            // Kunstpixel pro Welteinheit in der Bauansicht
export const GROUND_ID = 1;
export const SPRITE_ID = 1000;    // Sprites bringen ihre Kontur selbst mit
export const TEXELS = 32;
export const ON_GROUND = -2;      // Boden wird vor allem anderen gezeichnet, damit Zeichen auf ihm nie halb verschwinden
const FIRST_ID = 3;
let nextId = FIRST_ID;

export const newId = () => (nextId = nextId < SPRITE_ID - 2 ? nextId + 1 : FIRST_ID);

export function seeded(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pixelTexture(texture) {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapLinearFilter;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export function paint(w, h, draw, seed = 1) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d');
  const dot = (color, x, y, dw = 1, dh = 1) => { ctx.fillStyle = color; ctx.fillRect(x | 0, y | 0, dw, dh); };
  draw(dot, seeded(seed), ctx);
  return pixelTexture(new THREE.CanvasTexture(canvas));
}

export function speckle(size, base, spots, count, seed) {
  return paint(size, size, (dot, rnd) => {
    dot(base, 0, 0, size, size);
    for (let i = 0; i < count; i++) {
      dot(spots[rnd() * spots.length | 0], rnd() * size, rnd() * size, 1 + rnd() * 3, 1 + rnd() * 2);
    }
  }, seed);
}

export const wood = paint(96, 24, (dot, rnd) => {
  dot('#8f5a30', 0, 0, 96, 24);
  for (let i = 0; i < 46; i++) {
    dot(['#75451f', '#a56b3a', '#b87b45', '#6a3d1c'][rnd() * 4 | 0], rnd() * 96, rnd() * 24, 6 + rnd() * 22, 1);
  }
}, 7);
export const stone = speckle(48, '#8b8a80', ['#77766e', '#9f9d90', '#6d7468', '#aaa797'], 80, 5);

// Licht je Neigung zur Sonne: links abgewandt, rechts zugewandt. In Stufen oder als weicher Verlauf.
const RAMP = 256, STEPS = 6;
const ramp = new THREE.DataTexture(new Uint8Array(RAMP), RAMP, 1, THREE.RedFormat);
export function setLightSteps(on) {
  for (let i = 0; i < RAMP; i++) {
    const facing = Math.min(Math.max((i / (RAMP - 1) * 2 - 1 + .12) / 1.12, 0), 1);
    ramp.image.data[i] = 255 * (on ? Math.ceil(facing * STEPS) / STEPS : facing);
  }
  ramp.needsUpdate = true;
}
setLightSteps(true);

// Kennung als Uniform: sonst bräuchte jedes Teil einen eigenen Shader.
// Daneben steht, wie stark der Dunst das Teil verdeckt: Konturen und Ecken verblassen mit.
export const idOutput = (id) => mrt({ objectId: vec4(uniform(id), haze, 0, 1) });
const idOfObject = uniform(0).onObjectUpdate(({ object }) => object.userData.id);
const blockMaterials = new Map();

// Alle Quader einer Sorte teilen sich ein Material, die Kennung hängt am Objekt.
function blockMaterial(look) {
  if (!blockMaterials.has(look)) {
    const material = toon(look);
    material.mrtNode = mrt({ objectId: vec4(idOfObject, haze, 0, 1) });
    blockMaterials.set(look, material);
  }
  return blockMaterials.get(look);
}

export function toon(look, id = newId()) {
  const material = new THREE.MeshToonNodeMaterial({ gradientMap: ramp });
  material.colorNode = weathered(look.isTexture ? texture(look).rgb : color(look));
  material.mrtNode = idOutput(id);
  return material;
}

export function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// Quader, dessen Textur überall dieselbe Pixeldichte hat.
export function block(w, h, d, look, x, y, z) {
  const geometry = new THREE.BoxGeometry(w, h, d), uv = geometry.attributes.uv;
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  const { width = 32, height = 32 } = look.image ?? {};
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = faces[i >> 2];
    uv.setXY(i, uv.getX(i) * u * TEXELS / width, uv.getY(i) * v * TEXELS / height);
  }
  const quader = mesh(geometry, blockMaterial(look), x, y, z);
  quader.userData.id = newId();
  return quader;
}
