// Die sichtbare Brücke: zeigt Entwurf oder Simulation und macht aus Brüchen Trümmer.
import * as THREE from 'three/webgpu';
import { block, seeded, wood } from '../technik/look.js';
import { createTruss, HALF_SPAN, isDeck, nodeAt, WATER } from '../kern/truss.js';

export const BRIDGE_WIDTH = 4.2;
const SIDES = [-BRIDGE_WIDTH / 2, BRIDGE_WIDTH / 2], THICK = .15, PLANKS = 4;
const rnd = seeded(8), spread = (size) => (rnd() - .5) * size;

function poseBetween(object, a, b, t, z, lift = 0) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  object.position.set(a.x + (b.x - a.x) * t - Math.sin(angle) * lift, a.y + (b.y - a.y) * t + Math.cos(angle) * lift, z);
  object.rotation.set(0, 0, angle);
}

function createDebris(group) {
  const pieces = [];
  return {
    throwPiece(mesh, velocity, life = Infinity) {
      group.add(mesh);
      pieces.push({ mesh, velocity, life, spin: new THREE.Vector3(spread(5), spread(5), spread(7)) });
    },
    update(dt) {
      for (const piece of pieces) {
        const { mesh, velocity, spin } = piece, wet = mesh.position.y < WATER;
        velocity.y += (wet ? 12 : -14) * dt;
        const drag = Math.exp(-(wet ? 5 : .2) * dt);
        velocity.multiplyScalar(drag);
        spin.multiplyScalar(drag);
        mesh.position.addScaledVector(velocity, dt);
        mesh.rotation.x += spin.x * dt;
        mesh.rotation.y += spin.y * dt;
        mesh.rotation.z += spin.z * dt;
        piece.life -= dt;
        mesh.visible = piece.life > 0;
      }
    },
    clear() { pieces.length = 0; },
  };
}

function createParts(beam) {
  const [a, b] = beam.map(nodeAt), length = Math.hypot(b.x - a.x, b.y - a.y);
  const beams = SIDES.map((z) => block(length, THICK, THICK, wood, 0, 0, z));
  const planks = !isDeck(beam) ? [] : Array.from({ length: PLANKS }, () => {
    const plank = block(length / PLANKS - .05, .08, BRIDGE_WIDTH + .1 + rnd() * .3, wood, 0, 0, 0);
    return plank;
  });
  return { length, beams, planks };
}

export function createBridge() {
  const object = new THREE.Group(), debris = createDebris(object);
  let design = [], parts = [], truss = null, lastBreak = null;

  function place() {
    design.forEach((beam, i) => {
      const link = truss?.links[i], { beams, planks } = parts[i];
      if (link?.broken) return;
      const [a, b] = link ? [link.a, link.b] : beam.map(nodeAt);
      beams.forEach((mesh, side) => poseBetween(mesh, a, b, .5, SIDES[side]));
      planks.forEach((mesh, k) => poseBetween(mesh, a, b, (k + .5) / PLANKS, 0, .1));
    });
  }

  function shatter(link) {
    const { length, beams, planks } = parts[truss.links.indexOf(link)];
    const push = () => new THREE.Vector3((link.a.vx + link.b.vx) / 2 + spread(2), 1 + rnd() * 2.5, spread(2.4));
    beams.forEach((mesh, side) => {
      mesh.removeFromParent();
      for (const t of [.25, .75]) {
        const half = block(length / 2 - .06, THICK, THICK, wood, 0, 0, 0);
        poseBetween(half, link.a, link.b, t, SIDES[side]);
        debris.throwPiece(half, push());
      }
    });
    for (const plank of planks) debris.throwPiece(plank, push());
  }

  return {
    object,
    get truss() { return truss; },
    get lastBreak() { return lastBreak; },
    show(beams) {
      truss = lastBreak = null;
      debris.clear();
      object.clear();
      design = beams;
      parts = beams.map(createParts);
      for (const { beams: pair, planks } of parts) object.add(...pair, ...planks);
      place();
    },
    release() { truss = createTruss(design); },
    // Liefert, wie viele Balken in diesem Bild gebrochen sind.
    update(dt, loads) {
      debris.update(dt);
      if (!truss) return 0;
      const snapped = truss.advance(dt, loads);
      if (snapped.length) lastBreak = new THREE.Vector3((snapped[0].a.x + snapped[0].b.x) / 2, (snapped[0].a.y + snapped[0].b.y) / 2, BRIDGE_WIDTH / 2);
      snapped.forEach(shatter);
      place();
      return snapped.length;
    },
    splash(x, z) {
      for (let i = 0; i < 26; i++) {
        const drop = block(.14, .14, .14, i % 3 ? '#8fdcec' : '#ffffff', x + spread(2.4), WATER + .1, z + spread(2.4));
        debris.throwPiece(drop, new THREE.Vector3(spread(5), 4 + rnd() * 5, spread(5)), .9);
      }
    },
    deckAt(x, z) {
      if (Math.abs(z) > BRIDGE_WIDTH / 2 + .2 || Math.abs(x) > HALF_SPAN) return null;
      if (!truss) return design.some((beam) => isDeck(beam) && beam.some((n) => nodeAt(n).x >= x) && beam.some((n) => nodeAt(n).x <= x)) ? .14 : null;
      const deck = truss.deckAt(x);
      return deck === null ? null : deck + .14;
    },
  };
}
