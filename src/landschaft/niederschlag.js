// Regen und Schnee: viele kleine Tafeln, die die Grafikkarte selbst bewegt. Das Feld wandert mit der Kamera.
import * as THREE from 'three/webgpu';
import { cameraPosition, float, hash, instanceIndex, mod, mrt, positionGeometry, sin, step, uniform, vec3, vec4 } from 'three/tsl';
import { klima } from './klima.js';

const FIELD = { width: 44, height: 20 }, COUNT = 3200;
const centre = uniform(new THREE.Vector3()), right = uniform(new THREE.Vector3(1, 0, 0));

function createFall({ width, length, speed, lean, wobble, color, opacity, amount }) {
  const material = new THREE.MeshBasicNodeMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const i = float(instanceIndex), chance = (n) => hash(i.add(n * 5003 + 11)), t = klima.zeit;
  const wrap = (seed, middle) => mod(seed.mul(FIELD.width).sub(middle), FIELD.width).sub(FIELD.width / 2).add(middle);
  const y = mod(chance(1).mul(FIELD.height).sub(t.mul(speed).mul(chance(4).mul(.4).add(.8))), FIELD.height).sub(4).add(centre.y);
  const swing = sin(t.mul(1.4).add(chance(5).mul(6.3))).mul(wobble), slant = klima.wind.mul(lean);
  const place = vec3(wrap(chance(2).add(y.mul(slant).div(FIELD.width)), centre.x).add(swing), y, wrap(chance(3), centre.z).add(swing.mul(.6)));
  const shape = right.mul(positionGeometry.x).add(vec3(slant.mul(positionGeometry.y), positionGeometry.y, 0));
  // Direkt vor der Kamera wären die Tropfen riesig, dort bleiben sie weg.
  material.positionNode = place.add(shape.mul(step(chance(6), amount)).mul(step(8, place.distance(cameraPosition))));
  // Tropfen sollen keine Konturen auslösen: Kennung und Richtung dahinter bleiben stehen.
  material.mrtNode = mrt({ objectId: vec4(0), normal: vec4(0) });
  const drops = new THREE.InstancedMesh(new THREE.PlaneGeometry(width, length), material, COUNT);
  for (let k = 0; k < COUNT; k++) drops.setMatrixAt(k, new THREE.Matrix4());
  drops.frustumCulled = false;
  return drops;
}

export function createPrecipitation() {
  const snowing = uniform(0), group = new THREE.Group();
  const rain = createFall({ width: .03, length: .55, speed: 21, lean: -.22, wobble: 0, color: '#d3e6f5', opacity: .5, amount: klima.regen });
  const snow = createFall({ width: .1, length: .1, speed: 1.9, lean: -.7, wobble: .5, color: '#ffffff', opacity: .92, amount: snowing });
  group.add(rain, snow);
  return {
    object: group,
    update(position, camera, amount) {
      snowing.value = amount;
      rain.visible = klima.regen.value > .01;
      snow.visible = amount > .01;
      centre.value.copy(position);
      right.value.setFromMatrixColumn(camera.matrixWorld, 0);
    },
  };
}
