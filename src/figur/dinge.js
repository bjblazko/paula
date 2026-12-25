// Requisiten aus einfachen Quadern, gerechnet wie die Figur und mit ihr nach Tiefe sortiert.
import { fillQuad, stampLimb } from './bild.js';
import { add, limbFrame, turn } from './skelett.js';

const WOOD = [150, 98, 52], DARK_WOOD = [112, 70, 38], STEEL = [150, 160, 170], IRON = [92, 98, 110], PINK = [235, 64, 140], MINT = [92, 168, 150], ROPE = [196, 160, 100], WATER = [120, 200, 235], BRASS = [205, 160, 60];
const FACES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];

// Aufrechtes vor oder hinter Paula: Nicht seine Höhe entscheidet, was vorn liegt, sondern auf welcher Seite es steht.
const BODY_HEIGHT = 96;
function standing(part, centre, order = 0) {
  return { ...part, depth(cam) {
    const near = cam.depth([centre[0], 0, centre[2]]), k = Math.min(Math.max(near / 16 + .5, 0), 1);
    return near + k * cam.depth([0, BODY_HEIGHT, 0]) + order;
  } };
}

// Quader: Mitte und halbe Maße, ausgerichtet am Achsenkreuz frame.
function box(centre, size, color, frame, bias = 0) {
  return {
    depth: (cam) => cam.depth(centre) + bias,
    draw(target, cam, origin, { smooth, lamp } = {}) {
      for (const [axis, sign] of FACES) {
        const normal = frame[axis].map((c) => c * sign);
        if (cam.depth(normal) <= .01) continue;
        const [u, v] = [0, 1, 2].filter((k) => k !== axis), middle = add(centre, frame[axis], sign * size[axis]);
        const points = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
          const [x, y] = cam.project(add(add(middle, frame[u], a * size[u]), frame[v], b * size[v]));
          return [x + origin[0], y + origin[1]];
        });
        const light = .62 + .38 * Math.max(0, normal[1] * .9 - normal[0] * .35 + normal[2] * .25);
        const tint = lamp?.tint(lamp.onPlane(middle, normal)) ?? [light, light, light];
        fillQuad(target, points, color.map((c, k) => c * tint[k]), true, smooth);
      }
    },
  };
}
function rod(from, to, width, color, bias) {
  const line = add(to, from, -1);
  return box(add(from, line, .5), [width, Math.hypot(...line) / 2, width], color, limbFrame(line, [.3, .2, 1]), bias);
}

// Rad aus dünnen Scheiben; die vorderste trägt Felge und Speichen.
function wheel(centre, H, spin, radius = 17) {
  const rim = (r, shift, count = 14) => Array.from({ length: count }, (_, i) => { const a = spin + i / count * 2 * Math.PI; return add(add(add(centre, H[0], shift), H[1], r * Math.cos(a)), H[2], r * Math.sin(a)); });
  return {
    depth: (cam) => cam.depth(centre),
    draw(target, cam, [ox, oy], { smooth, lamp } = {}) {
      const side = cam.depth(H[0]) >= 0 ? 1 : -1, flat = (points) => points.map((p) => { const [x, y] = cam.project(p); return [x + ox, y + oy]; });
      const tint = lamp?.tint(lamp.onPlane(centre, H[0].map((c) => c * side))) ?? [1, 1, 1], lit = (color) => color.map((c, k) => c * tint[k]);
      for (let k = -5; k <= 5; k++) fillQuad(target, flat(rim(radius, k * side)), lit(PINK.map((c) => c * (k === 5 ? 1 : .7))), k === 5 || k === -5, smooth);
      fillQuad(target, flat(rim(9, 5 * side)), lit([245, 215, 225]), true, smooth);
      fillQuad(target, flat(rim(8, 5 * side, 3)), lit(PINK), true, smooth);
    },
  };
}

export function propsFor(kind, s, { clock, travel }, bulb) {
  const H = s.heading, at = (r, u, f) => turn(H, [r, u, f]), world = (r, u, f, size, color, bias) => box(at(r, u, f), size, color, H, bias);
  const stand = (r, u, f, size, color, order) => standing(world(r, u, f, size, color), at(r, u, f), order);
  const roll = (length) => ((travel % length) + length) % length;
  switch (kind) {
    case 'hammer': {
      const { end, fore } = s.armR, grip = add(end, fore[1], 9), tip = add(grip, fore[2], 26);
      return [rod(add(grip, fore[2], -8), tip, 1.6, WOOD, 12), box(tip, [3.6, 8, 3.6], STEEL, fore, 13), ...workbench(stand), rod(at(1, 63, 52), at(1, 74, 52), 1.2, STEEL)];
    }
    case 'schraube': {
      const bolt = at(2, 124, 60), grip = add(s.armR.end, s.armR.fore[1], 7);
      return [stand(0, 70, 74, [34, 70, 9], DARK_WOOD), world(0, 124, 66, [25, 25, 2], IRON), box(bolt, [5, 5, 4], BRASS, H, 2), rod(add(bolt, H[2], 3), add(grip, H[2], 4), 2.4, STEEL, 14)];
    }
    case 'kiste': { const middle = add(add(s.armR.end, s.armL.end, 1).map((c) => c / 2), H[2], 8); return [box(middle, [22, 17, 17], WOOD, H, 8), box(add(middle, H[2], 17), [22.5, 3, 1], DARK_WOOD, H, 9)]; }
    case 'block': return [stand(0, 62, 122, [42, 62, 36], WOOD), stand(0, 122, 122, [43, 4, 37], DARK_WOOD, 1), stand(0, 22, 122, [43, 4, 37], DARK_WOOD, -1)];
    case 'seil': {
      // Das Seil läuft durch beide Hände und liegt unter den Fingern.
      const [back, front] = [s.armR, s.armL].map((limb) => add(limb.end, limb.fore[1], 4));
      return [stand(0, 32, 165, [34, 32, 28], WOOD), stand(0, 62, 165, [35, 4, 29], DARK_WOOD, 1), rod(back, front, 1.8, ROPE, 6), rod(front, at(0, 42, 137), 1.8, ROPE, 6)];
    }
    case 'tueftelei': return [stand(0, 12, 60, [24, 12, 15], WOOD), box(at(0, 34, 60), [11, 10, 9], MINT, H), rod(at(0, 44, 60), at(0, 56, 60), 1.2, STEEL), box(at(0, 58, 60), [3, 3, 3], PINK, H)];
    case 'leiter': {
      const step = 33, shift = (clock * .75 * 66 / .6) % step;
      return [...[-22, 22].map((r) => stand(r, 165, 42, [3, 165, 3], WOOD)), ...Array.from({ length: 10 }, (_, i) => stand(0, i * step + step - shift, 41, [20, 2.4, 2.4], DARK_WOOD, 1))];
    }
    case 'balken': return [{ ...world(0, 12, 0, [7, 12, 125], WOOD), depth: () => -500 }];
    case 'fahrzeug': {
      const spin = travel / 17;
      return [world(0, 30, 6, [19, 9, 34], MINT, -8), world(0, 41, -4, [14, 3, 12], DARK_WOOD, -6), stand(0, 58, 40, [15, 24, 4], MINT), rod(at(0, 78, 42), at(0, 102, 46), 2, STEEL), rod(at(-23, 104, 47), at(23, 104, 47), 2, IRON), ...[-26, 26].flatMap((r) => [-20, 32].map((f) => wheel(at(r, 17, f), H, spin)))];
    }
    case 'lehne': return [stand(0, 40, -36, [36, 40, 16], WOOD), stand(0, 78, -36, [37, 4, 17], DARK_WOOD, 1), stand(0, 18, -36, [37, 4, 17], DARK_WOOD, -1)];
    case 'tropfen': return Array.from({ length: 16 }, (_, i) => { const t = (clock * 1.6 + i * .37) % 1, a = i * 2.4 + Math.floor(clock * 1.6 + i * .37), d = 26 + 62 * t; return box(at(d * Math.sin(a), 150 + 50 * t - 190 * t * t, d * Math.cos(a)), [1.4, 1.8, 1.4], WATER, H); });
    case 'gluehbirne': {
      const point = add(s.crown, [0, 20 + 2 * Math.sin(clock * 5), 0]);
      return [{ depth: () => 400, draw(target, cam, [ox, oy], { smooth } = {}) { const [x, y] = cam.project(point); stampLimb(target, { image: bulb, at: [0, 0], a: [11, 0], b: [11, 28] }, [x + ox, y + oy - 28], [x + ox, y + oy], { smooth }); } }];
    }
    default: return [];
  }
}
const workbench = (stand) => [stand(0, 28, 58, [30, 28, 18], DARK_WOOD), stand(0, 59, 58, [34, 4, 21], WOOD, 1)];
