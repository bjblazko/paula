// Paulas Skelett in 3D. Körperachsen: rechts, oben, vorn. Bildachsen: x rechts, y oben, z zum Betrachter.
const { sin, cos, hypot, min, max } = Math;

export const BONES = { hips: 15, waist: 38, back: 64, shoulder: 21, drop: 11, upper: 35, fore: 60, thigh: 40, shin: 45 };
export const PAINTED_TILT = .4; // Neigung, für die die Bilder gemalt sind

// Drehmatrizen als Spalten: Wohin zeigen rechts, oben und vorn nach der Drehung?
const pitch = (a) => [[1, 0, 0], [0, cos(a), sin(a)], [0, -sin(a), cos(a)]];
const roll = (a) => [[cos(a), -sin(a), 0], [sin(a), cos(a), 0], [0, 0, 1]];
const yaw = (a) => [[cos(a), 0, -sin(a)], [0, 1, 0], [sin(a), 0, cos(a)]];
export const headingMatrix = (h) => [[-cos(h), 0, sin(h)], [0, 1, 0], [sin(h), 0, cos(h)]];
export const turn = (m, v) => [0, 1, 2].map((k) => m[0][k] * v[0] + m[1][k] * v[1] + m[2][k] * v[2]);
const chain = (...list) => list.reduce((m, n) => n.map((column) => turn(m, column)));
export const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => { const l = hypot(...v) || 1; return v.map((c) => c / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Achsenkreuz eines Glieds, das in Richtung dir zeigt; hint gibt grob an, wo vorn ist.
export function limbFrame(dir, hint) {
  const up = unit(dir).map((c) => -c);
  let front = add(hint, up, -dot(hint, up));
  if (hypot(...front) < .05) front = add([0, .3, 1], up, -dot([0, .3, 1], up));
  front = unit(front);
  return [cross(front, up), up, front];
}

function arm(pose, side, s, torso, neck) {
  const root = add(neck, turn(torso, [s * BONES.shoulder, -BONES.drop, 0]));
  const upper = chain(torso, pitch(-(pose[`arm${side}_vor`] ?? 0)), roll(-s * (.3 + (pose[`arm${side}_seit`] ?? 0))), yaw(-s * (pose[`arm${side}_dreh`] ?? 0)));
  const elbow = add(root, turn(upper, [0, -BONES.upper, 0]));
  const fore = chain(upper, pitch(-(pose[`ell${side}`] ?? .12)), roll(s * .12));
  return { root, elbow, end: add(elbow, turn(fore, [0, -BONES.fore, 0])), upper, fore };
}

function leg(pose, side, s, pelvis) {
  const root = turn(pelvis, [s * BONES.hips, 0, 0]);
  const upper = chain(pelvis, pitch(-(pose[`bein${side}_vor`] ?? 0)), roll(-s * (pose[`bein${side}_seit`] ?? 0)));
  const knee = add(root, turn(upper, [0, -BONES.thigh, 0]));
  const fore = chain(upper, pitch(pose[`knie${side}`] ?? 0));
  return { root, elbow: knee, end: add(knee, turn(fore, [0, -BONES.shin, 0])), upper, fore };
}

// Führt die Hand zu einem Ziel im Raum; der Ellbogen weicht nach unten außen aus.
function reach(limb, target, weight, s, heading) {
  const end = mix(limb.end, target, weight), line = add(end, limb.root, -1), far = BONES.upper + BONES.fore - 1;
  const d = min(max(hypot(...line), 30), far), dir = unit(line), along = (d * d + BONES.upper ** 2 - BONES.fore ** 2) / (2 * d);
  const outside = turn(heading, [s * .7, -1, -.35]), pole = unit(add(outside, dir, -dot(outside, dir)));
  const bent = add(add(limb.root, dir, along), pole, Math.sqrt(max(BONES.upper ** 2 - along ** 2, 0)));
  limb.elbow = mix(limb.elbow, bent, weight);
  limb.end = add(limb.root, dir, d);
  const front = turn(heading, [0, .4, 1]);
  limb.upper = limbFrame(add(limb.elbow, limb.root, -1), front);
  limb.fore = limbFrame(add(limb.end, limb.elbow, -1), turn(heading, [0, 1, .3]));
}

export function solve(pose, h) {
  const p = (key) => pose[key] ?? 0, heading = headingMatrix(h);
  const pelvis = chain(heading, yaw(p('becken_dreh')), pitch(p('becken_vor')), roll(p('becken_seit')));
  const torso = chain(pelvis, pitch(p('rumpf_vor')), roll(p('rumpf_seit')), yaw(p('rumpf_dreh')));
  const head = chain(torso, yaw(p('kopf_dreh')), pitch(p('kopf_vor')), roll(p('kopf_seit')));
  const waist = turn(pelvis, [0, BONES.waist, 0]), neck = add(waist, turn(torso, [0, BONES.back, 0]));
  const s = { heading, pelvis, torso, head, waist, neck, hip: [0, 0, 0],
    crown: add(neck, turn(head, [0, 72, 0])), skull: add(neck, turn(head, [0, 36, 0])),
    armR: arm(pose, 'R', 1, torso, neck), armL: arm(pose, 'L', -1, torso, neck), beinR: leg(pose, 'R', 1, pelvis), beinL: leg(pose, 'L', -1, pelvis) };

  // Der tiefste Körperpunkt steht auf dem Boden, außer Paula schwebt, schwimmt oder sitzt auf etwas.
  const toe = (limb) => add(limb.end, turn(limb.fore, [0, 0, 16]));
  const low = [[s.skull, 34], [s.hip, 17 - 9 * p('sitz')], [mix(waist, neck, .6), 17], [s.beinR.elbow, 8], [s.beinL.elbow, 8], [s.beinR.end, 0], [s.beinL.end, 0], [toe(s.beinR), 0], [toe(s.beinL), 0]];
  const ground = -min(...low.map(([point, radius]) => point[1] - radius)), free = p('frei');
  const lift = [0, ground * (1 - free) + p('hoehe') * free + p('hoch'), 0].map((v, k) => v + heading[2][k] * p('versatz'));
  for (const key of ['hip', 'waist', 'neck', 'crown', 'skull']) s[key] = add(s[key], lift);
  for (const key of ['armR', 'armL', 'beinR', 'beinL']) for (const joint of ['root', 'elbow', 'end']) s[key][joint] = add(s[key][joint], lift);
  for (const [side, sign] of [['R', 1], ['L', -1]]) {
    const grip = p(`griff${side}`);
    const goal = ['r', 'u', 'f'].map((axis) => p(`ziel${side}_${axis}`));
    if (grip > .01) reach(s[`arm${side}`], mix(turn(heading, goal), add(s.skull, turn(head, goal)), p('amKopf')), grip, sign, heading);
  }
  return s;
}

export function createCamera(tilt) {
  const s = sin(tilt), ky = cos(tilt) / cos(PAINTED_TILT);
  return { tilt, s, ky, project: ([x, y, z]) => [x, z * s - y * ky], depth: ([, y, z]) => z * cos(tilt) + y * s };
}

// Aus welcher der acht Richtungen sehen wir ein Teil? Ergebnis im Bogenmaß, 0 = von vorn.
export function azimuth(frame, tilt) {
  const cam = [0, sin(tilt * .3), cos(tilt * .3)];
  return Math.atan2(dot(frame[0], cam), dot(frame[2], cam));
}
