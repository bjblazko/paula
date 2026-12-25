// Formen und Oberflächen, die Wald und Werkstatt gemeinsam haben.
import * as THREE from 'three/webgpu';
import { mesh, paint, speckle, toon } from '../technik/look.js';

export const BRASS = '#d9a02f', DARK_WOOD = '#6a3f20', MOSS = '#6ff0d2';
export const bark = paint(64, 64, (dot, rnd) => {
  dot('#6b472c', 0, 0, 64, 64);
  for (let i = 0; i < 90; i++) dot(['#533420', '#7d5636', '#8f6541', '#472b1a'][rnd() * 4 | 0], rnd() * 64, rnd() * 64, 1 + rnd() * 2, 6 + rnd() * 20);
}, 51);
export const barkPale = speckle(64, '#8d7f78', ['#786b66', '#a0928a', '#6a5e5a'], 120, 87);
export const earth = speckle(96, '#5b4534', ['#4c392b', '#6a5240', '#775d48', '#433226'], 260, 52);
export const rock = speckle(48, '#6d6a66', ['#5c5a58', '#7f7c76', '#54524f', '#8c887f'], 90, 53);

// Eine Wurzel oder ein Ast: läuft durch die Punkte und wird dabei dünner.
export function limb(points, thick, thin, look = bark, id, [steps, around] = [18, 8]) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), geometry = new THREE.TubeGeometry(curve, steps, 1, around), { position } = geometry.attributes, v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const t = Math.floor(i / (around + 1)) / steps, centre = curve.getPointAt(t), radius = thick + (thin - thick) * t;
    v.fromBufferAttribute(position, i).sub(centre).multiplyScalar(radius).add(centre);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return mesh(geometry, toon(look, id));
}

export function gear(radius, teeth, depth = .16, look = BRASS) {
  const shape = new THREE.Shape(), step = Math.PI * 2 / teeth, hole = new THREE.Path().absarc(0, 0, radius * .28, 0, Math.PI * 2, true);
  for (let i = 0; i < teeth; i++) for (const [part, r] of [[0, .8], [.22, .8], [.3, 1], [.7, 1], [.78, .8]]) {
    const a = (i + part) * step, x = Math.cos(a) * r * radius, y = Math.sin(a) * r * radius;
    if (i || part) shape.lineTo(x, y); else shape.moveTo(x, y);
  }
  shape.closePath();
  shape.holes.push(hole);
  return mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2), toon(look));
}
