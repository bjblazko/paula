// Licht für die gemalte Figur: Das stärkste Licht formt sie, jedes Licht zieht dazu eine farbige Kante auf seiner Seite.
import * as THREE from 'three/webgpu';
import { step, texture, uniform, uv, vec2, vec3 } from 'three/tsl';

const LEAST = .84, MOST = 1.38, RIMS = 3, { clamp } = THREE.MathUtils, sum = (c) => c[0] + c[1] + c[2];

// ambient: Grundlicht, lights: [{ direction: Richtung zum Licht in der Welt, color, rim }]. Farben gelten im Farbraum des Bildes.
export function paintedLight(camera, ambient, lights) {
  const axes = [0, 1, 2].map((i) => new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, i)), high = Math.max(...ambient, .001), lift = Math.max(LEAST / high, 1);
  const seen = lights.map(({ direction, color, rim = 1 }) => { const to = direction.clone().normalize(); return { direction, color, rim, x: to.dot(axes[0]), y: to.dot(axes[1]), z: to.dot(axes[2]) }; }).sort((a, b) => sum(b.color) - sum(a.color));
  const [main] = seen, base = ambient.map((c) => c * lift);
  // Schwächere Lichter färben die ganze Figur nur ein wenig, sie wirken vor allem an den Kanten.
  for (const { color } of seen.slice(1)) color.forEach((c, i) => { base[i] += c * .22; });
  // Nah an einer Lampe soll das Gesicht nicht ausbleichen.
  const { x, y, z } = main, room = Math.max(MOST - Math.max(...base), .12), color = main.color.map((c) => c * Math.min(1, room / Math.max(...main.color, .001)));
  return {
    ambient: base, color, direction: main.direction,
    onSurface: (px, py, pz, nx, ny) => clamp((x * nx - y * ny + Math.max(z, .15) * Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) + .3) / 1.2, 0, 1),
    onPlane: () => .7, tint: (light) => base.map((c, i) => c + color[i] * light),
    // Licht von hinten zeichnet die kräftigste Kante, Licht von vorn fast keine.
    rims: seen.slice(0, RIMS).map((light) => ({ x: light.x, y: light.y, color: light.color.map((c) => c * light.rim * (1 - .75 * Math.max(light.z, 0))) })),
  };
}

// Die Kanten rechnet die Grafikkarte: Wo in Richtung des Lichts nichts mehr von der Figur kommt, trifft es sie.
export function createRims(map, width, height) {
  const slots = Array.from({ length: RIMS }, () => ({ to: uniform(new THREE.Vector2()), color: uniform(new THREE.Vector3()) })), texel = vec2(1 / width, 1 / height), picture = texture(map, uv()).rgb;
  const open = (to, far) => step(texture(map, uv().add(to.mul(texel).mul(far))).a, .5);
  let glow = vec3(0);
  for (const { to, color } of slots) glow = glow.add(color.mul(open(to, 1.5).mul(.9).add(open(to, 3).mul(.5)).add(open(to, 5).mul(.25))));
  return {
    colorNode: picture.add(glow.mul(picture.mul(2.2).add(.13))),
    set(rims = []) {
      slots.forEach(({ to, color }, i) => {
        const rim = rims[i], flat = rim ? Math.hypot(rim.x, rim.y) : 0;
        if (flat < .05) { color.value.set(0, 0, 0); return; }
        to.value.set(rim.x / flat, rim.y / flat);
        color.value.fromArray(rim.color).multiplyScalar(Math.min(flat * 1.6, 1));
      });
    },
  };
}
