// Setzt Paula aus Skelett, Kopf, Outfit und Schichten zusammen und zeichnet sie in eine Pixelfläche.
import { azimuth, mix, solve, add, turn } from './skelett.js';
import { fillQuad, stampChain, stampLimb } from './bild.js';
import { CUTS } from './schnitt.js';
import { HEAD } from './ansichten.js';
import { propsFor } from './dinge.js';
import { POSES, createActor } from './posen.js';
import { loadHead, loadLayer, loadOutfit } from './teile.js';

const { PI, sin, abs, max, min, round, floor, exp, hypot } = Math;
const STEP = PI / 4, STICKY = .09, SWITCH_TIME = .16, OPEN_EYES = new Set(['neutral', 'froehlich', 'stolz', 'idee', 'gruebeln', 'konzentriert', 'ueberrascht']);
const wrap = (a) => a - 2 * PI * round(a / (2 * PI)), index = (v) => ((v % 8) + 8) % 8;

// Merkt sich je Teil die gezeigte Ansicht: wechselt erst deutlich hinter der Grenze und blendet weich über.
function createViewPicker() {
  const memory = {};
  return (name, angle, dt) => {
    const m = memory[name] ??= { view: index(round(angle / STEP)), before: 0, since: 1 };
    if (abs(wrap(angle - m.view * STEP)) > STEP / 2 + STICKY) Object.assign(m, { before: m.view, view: index(round(angle / STEP)), since: 0 });
    m.since += dt;
    return { view: m.view, before: m.before, progress: min(m.since / SWITCH_TIME, 1) };
  };
}

// Dreht ein gemaltes Teil leicht weiter. Die Mitte rutscht als Ganzes, nur der Rand staucht sich:
// So behalten Augen, Nase und Mund ihre Form.
const slide = (cx, cy, rx, ry, amount) => amount && ((u, v) => {
  const k = (u - cx) / rx, h = (v - cy) / ry;
  return Math.abs(k) >= 1 || Math.abs(h) >= 1 ? 0 : amount * (1 - Math.abs(k) ** 3) * (1 - Math.abs(h) ** 3);
});
const HEAD_SLIDE = [7, 5, 0, 3, 5, 3, 0, 5], BODY_SLIDE = [6, 5, 3, 5, 6, 5, 3, 5]; // Pixel je Ansicht bei voller Drehung
const share = (rest) => sin(rest) / sin(STEP / 2);

// Schulter am Rumpf, zwischen den gemalten Ansichten fließend.
function shoulderOffset(side, angle, { view, before, progress }) {
  const at = (v) => { const cut = CUTS[v], arm = cut[`arm${side}`]; return arm ? [arm.a[0] - cut.axis, arm.a[1]] : [side === 'R' ? 3 : -3, 88]; };
  const k = ((angle / STEP) % 8 + 8) % 8, low = floor(k);
  // Die Schulter hält sich vor allem an das gezeigte Rumpfbild, sonst löst sich der Ärmel.
  return mix(mix(at(before), at(view), progress), mix(at(index(low)), at(index(low + 1)), k - low), .25);
}

const reachOf = (name) => (name.startsWith('arm') ? 14 : 10); // ab dieser Tiefe hinter der Körpermitte wird es dunkler

// Zeigt ein Glied auf uns zu, wird es im Bild kurz, aber nie ganz platt.
const LEAST = [.4, .52]; // oberes und äußeres Stück
function atLeast([a, b, c], painted) {
  const push = (from, to, length) => {
    const dx = to[0] - from[0], dy = to[1] - from[1], now = hypot(dx, dy);
    return now >= length ? to : now < .5 ? [from[0], from[1] + length] : [from[0] + dx / now * length, from[1] + dy / now * length];
  };
  const size = (i) => LEAST[i] * hypot(painted[i + 1][0] - painted[i][0], painted[i + 1][1] - painted[i][1]), joint = push(a, b, size(0));
  return [a, joint, push(joint, c, size(1))];
}
const neckFade = (row) => min(max((HEAD.fade[1] - row) / (HEAD.fade[1] - HEAD.fade[0]), 0), 1);

export async function createFigure(id, start = 'stehen') {
  const head = await loadHead(id), actor = createActor(start), pick = createViewPicker();
  const hem = { pos: null, v: [0, 0, 0] };
  let outfit = null, layers = [], clock = 0, travel = 0;

  // Der Rocksaum hängt an einer Feder zwischen Hüfte und Beinen und schwingt nach.
  function swingHem(s, dt) {
    const legs = [s.beinR, s.beinL].map((l) => turn(l.upper, [0, -1, 0])), down = turn(s.pelvis, [0, -1, 0]);
    let dir = add(add(down.map((c) => c * 1.25), legs[0], .62), legs[1], .62);
    dir = dir.map((c) => c / (hypot(...dir) || 1));
    const goal = add(s.waist, dir, 61);
    hem.pos ??= goal;
    if (hypot(...add(goal, hem.pos, -1)) > 120) { hem.pos = goal; hem.v = [0, 0, 0]; }
    for (let i = 0; i < 4; i++) {
      hem.v = hem.v.map((v, k) => v + ((goal[k] - hem.pos[k]) * 420 - v * 26) * dt / 4);
      hem.pos = add(hem.pos, hem.v, dt / 4);
    }
    return [hem.pos[0], max(hem.pos[1], 4), hem.pos[2]];
  }

  function draw(frame, origin, heading, cam, dt, { gesicht, blick, requisiten = true, wasser = 0, smooth, lamp }) {
    clock += dt;
    const moved = actor.update(dt), pose = blick ? { ...moved, kopf_dreh: (moved.kopf_dreh ?? 0) + blick.dreh, kopf_vor: (moved.kopf_vor ?? 0) + blick.vor } : moved, s = solve(pose, heading);
    travel += pose.tempo * dt;
    const place = (p) => { const [x, y] = cam.project(p); return [x + origin[0], y + origin[1]]; };
    const wetFor = (from, to) => wasser < .5 ? undefined : (t, y) => {
      const p = mix(from, to, min(max(t, -.3), 1.3));
      return p[1] + (place(p)[1] - y) / cam.ky < 0;
    };
    const items = [], put = (depth, run) => items.push({ depth, run });
    const layered = (name, angle, options, stamp) => {
      const { view, before, progress } = pick(name, angle, dt), once = (v, cover) => stamp(v, { smooth, lamp, ...options, cover }, wrap(angle - v * STEP));
      if (progress < 1) once(before, min(2 - 2 * progress, 1));
      once(view, min(2 * progress, 1));
    };

    const torsoAngle = azimuth(s.torso, cam.tilt), waist = place(s.waist), neck = place(s.neck);
    const tall = max(hypot(neck[0] - waist[0], neck[1] - waist[1]), 1), stretch = min(max(tall / 64, .5), 1.1), axis = [(waist[0] - neck[0]) / tall, (waist[1] - neck[1]) / tall];
    const onTorso = ([dx, row]) => [neck[0] + axis[0] * (row - 76) * stretch + axis[1] * dx, neck[1] + axis[1] * (row - 76) * stretch - axis[0] * dx];
    const torsoDepth = cam.depth(mix(s.waist, s.neck, .5));
    put(torsoDepth, () => layered('rumpf', torsoAngle, { minStretch: .5, maxStretch: 1.1, wet: wetFor(s.waist, s.neck), depths: [s.waist, s.neck].map(cam.depth) }, (v, o, rest) => {
      const part = outfit[v].rumpf;
      stampLimb(frame, part, waist, neck, { ...o, bend: slide(CUTS[v].axis, 110, 27, 60, BODY_SLIDE[v] * share(rest)) });
    }));

    const hemPoint = swingHem(s, dt), hemAt = place(hemPoint), kneeGap = abs(place(s.beinR.elbow)[0] - place(s.beinL.elbow)[0]);
    const rockDepth = max(cam.depth(mix(s.waist, hemPoint, .6)), torsoDepth - 6) + 2;
    put(rockDepth, () => layered('rock', azimuth(s.pelvis, cam.tilt), { minStretch: .55, maxStretch: 1.1, width: 1 + min(max(kneeGap - 32, 0), 45) / 110, wet: wetFor(s.waist, hemPoint), depths: [s.waist, hemPoint].map(cam.depth) }, (v, o, rest) => {
      // Liegt der Rock vor dem Rumpf, beginnt er erst unter dem Gürtel.
      const { belt } = CUTS[v], fade = belt && rockDepth > torsoDepth ? (row) => min(max((row - belt + 3) / 3, 0), 1) : undefined;
      stampLimb(frame, outfit[v].rock, waist, hemAt, { ...o, fade, bend: slide(CUTS[v].axis, 165, 38, 60, BODY_SLIDE[v] * share(rest)) });
    }));

    const headAngle = azimuth(s.head, cam.tilt), crown = place(s.crown), upright = neck[1] - crown[1] > 24;
    // Ein aufrechter Kopf liegt vor dem Rumpf, auch von hinten: Der Dutt hängt über den Kragen.
    const headDepth = max(cam.depth(s.skull) + 5, upright ? torsoDepth + 1 : -Infinity);
    put(headDepth - .5, () => layered('rumpf', torsoAngle, { minStretch: .5, maxStretch: 1.1, wet: wetFor(s.waist, s.neck), depths: [s.waist, s.neck].map(cam.depth) }, (v, o) => stampLimb(frame, outfit[v].hals, waist, neck, o)));
    const face = gesicht ?? actor.face, blinking = OPEN_EYES.has(face) && clock % 3.7 < .13;
    put(headDepth, () => layered('kopf', headAngle, { minStretch: .88, maxStretch: 1.02, wet: wetFor(s.neck, s.crown), depths: [s.neck, s.crown].map((p) => cam.depth(p) + 14) }, (v, o, rest) => {
      const options = { ...o, fade: neckFade, bend: slide(CUTS[v].axis, 40, 32, 42, HEAD_SLIDE[v] * share(rest)) };
      stampLimb(frame, (blinking ? head.closed : head.open)[face][v], neck, crown, options);
      for (const layer of layers) stampLimb(frame, layer[v], neck, crown, options);
    }));

    for (const [side, limb] of [['R', s.armR], ['L', s.armL]]) {
      const root = onTorso(shoulderOffset(side, torsoAngle, pick('rumpf', torsoAngle, 0))), at = place(limb.root), shift = [root[0] - at[0], root[1] - at[1]], hold = pose[`griff${side}`] ?? 0;
      const [bent, tip] = [limb.elbow, limb.end].map(place), elbow = bent.map((c, k) => c + shift[k] * (1 - .5 * hold)), end = tip.map((c, k) => c + shift[k] * (1 - hold));
      if (!wasser) put(torsoDepth - .5, () => fillShoulder(side, limb, root)); // füllt die Lücke zwischen Träger und Ärmel
      drawChain(`arm${side}`, `hand${side}`, limb, [root, elbow, end], [8, 10], .6, .6);
    }
    for (const [side, limb] of [['R', s.beinR], ['L', s.beinL]]) {
      // Zeigt die Fußspitze nach unten, steht Paula auf ihr. Von vorn sieht man das nur, wenn der Stiefel tiefer rutscht.
      const [root, knee, foot] = [limb.root, limb.elbow, limb.end].map(place), tiptoe = max(0, -turn(limb.fore, [0, 0, 16])[1]) * cam.ky * abs(Math.cos(azimuth(limb.fore, cam.tilt)));
      drawChain(`bein${side}`, `fuss${side}`, limb, [root, knee, [foot[0], foot[1] + tiptoe]], [-30, -12], .5, .4);
    }

    // Stoff vom Kragen bis zur Schulter, außen schmaler. Er liegt hinter Rumpf und Ärmel.
    function fillShoulder(side, limb, root) {
      const open = min(max((33 - limb.root[1] + limb.elbow[1]) / 6, 0), 1); // bei hängendem Arm gibt es keine Lücke
      if (!open) return;
      const view = index(round(torsoAngle / STEP)), cloth = outfit[view][`arm${side}`].cloth, inner = onTorso([(CUTS[view][`arm${side}`] ? shoulderOffset(side, torsoAngle, pick('rumpf', torsoAngle, 0))[0] : 0) * .45, 92]);
      const tint = lamp?.tint(lamp.onSurface(root[0], root[1], cam.depth(limb.root), 0, -.3)) ?? [1, 1, 1], turned = Math.atan2(root[1] - inner[1], root[0] - inner[0]);
      const arc = (centre, radius, from) => Array.from({ length: 7 }, (_, i) => { const a = turned + from + i * PI / 6; return [centre[0] + radius * Math.cos(a), centre[1] + radius * sin(a)]; });
      fillQuad(frame, [...arc([root[0], root[1] + 2], 4 * open, -PI / 2), ...arc(inner, 7 * open, PI / 2)], cloth.map((c, k) => c * .88 * tint[k]), false, smooth);
    }

    // Beide Hälften folgen derselben Kurve, liegen aber in eigener Tiefe und wählen ihre Ansicht selbst.
    function drawChain(name, lower, limb, points, bias, high, low) {
      const joints = [limb.root, limb.elbow, limb.end], target = atLeast(points, outfit[0][name].points), depths = joints.map(cam.depth);
      const wet = wasser < .5 ? undefined : (t, y) => wetFor(joints[t < 1 ? 0 : 1], joints[t < 1 ? 1 : 2])(t < 1 ? t : t - 1, y);
      // Ein Glied kommt immer ganz aus einer gemalten Ansicht, sonst passen Ärmel und Ellbogen nicht aufeinander.
      // Was hinter dem Körper liegt, ist etwas dunkler. Es zählt die Lage im Raum, nicht das gezeigte Bild, sonst springt die Farbe.
      const middle = name.startsWith('arm') ? mix(s.armR.root, s.armL.root, .5) : mix(s.beinR.root, s.beinL.root, .5), behind = min(max((cam.depth(middle) - cam.depth(limb.root) - reachOf(name)) / 5, 0), 1), shade = 1 - .2 * behind;
      const seen = azimuth(limb.upper, cam.tilt), half = (key, which, depth) => put(depth, () => layered(key, seen, { wet, depths }, (v, o) => {
        const part = outfit[v][name];
        stampChain(frame, part, target, which, { ...o, shade });
      }));
      half(name, 'oben', cam.depth(mix(limb.root, limb.elbow, high)) + bias[0]);
      half(lower, 'unten', cam.depth(mix(limb.elbow, limb.end, low)) + bias[1]);
    }

    const kind = POSES[actor.name].dinge;
    if (requisiten) for (const prop of propsFor(kind, s, { clock: actor.since, travel }, head.bulb)) put(prop.depth(cam), () => prop.draw(frame, cam, origin, { smooth, lamp }));
    items.sort((a, b) => a.depth - b.depth).forEach((item) => item.run());
    return { skeleton: s, travel, face, headAt: place(s.skull), stage: POSES[actor.name].buehne };
  }

  return {
    draw,
    play(name) { actor.play(name); },
    async wear(name) { outfit = await loadOutfit(id, name); },
    async setLayers(ids) { layers = await Promise.all(ids.map((layer) => loadLayer(id, layer))); },
  };
}
