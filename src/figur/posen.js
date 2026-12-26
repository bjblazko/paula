// Alle Posen als Formeln. Winkel im Bogenmaß; *_vor kippt oder hebt nach vorn, *_seit zur Seite.
// griffR/L (0 bis 1) führt eine Hand zum Ziel ziel*_r/u/f: rechts, über dem Boden, vorn.
const { sin, cos, max, min, abs, PI } = Math;
const both = (name, v, w = v) => { const [a, b = ''] = name.split('_'), tail = b && `_${b}`; return { [`${a}R${tail}`]: v, [`${a}L${tail}`]: w }; };
const hand = (side, r, u, f, grip = 1) => ({ [`griff${side}`]: grip, [`ziel${side}_r`]: r, [`ziel${side}_u`]: u, [`ziel${side}_f`]: f });
const smooth = (x) => { const t = min(max(x, 0), 1); return t * t * (3 - 2 * t); };
const mod = (a, b) => ((a % b) + b) % b;

// Schrittfolge: Bein schwingt vor und zurück, das Knie beugt sich beim Vorschwingen.
function stride(phase, reach, lift, base = 0, knee = .08) {
  const leg = (p) => [base + reach * sin(p), knee + lift * max(0, cos(p)) ** 1.3];
  const [vr, kr] = leg(phase), [vl, kl] = leg(phase + PI);
  return { ...both('bein_vor', vr, vl), ...both('knie', kr, kl) };
}

const squat = (k) => ({ ...both('bein_vor', 1.75 * k), ...both('knie', 2.25 * k), rumpf_vor: .55 * k });

export const POSES = {
  stehen: { gruppe: 'Grundlagen', name: 'Stehen', gesicht: 'neutral', pose: (t) => ({ kopf_dreh: .12 * sin(t * .6), kopf_seit: .03 * sin(t * .9), rumpf_seit: .012 * sin(t * .9), ...both('arm_seit', .02 + .03 * sin(t * 1.8)) }) },
  gehen: {
    gruppe: 'Grundlagen', name: 'Gehen', gesicht: 'froehlich', tempo: 150,
    pose: (t) => { const p = t * 6.5; return { ...stride(p, .5, .85), ...both('arm_vor', -.45 * sin(p), .45 * sin(p)), ...both('arm_seit', -.1), ...both('ell', .3), rumpf_vor: .05, rumpf_dreh: .08 * sin(p), kopf_dreh: -.08 * sin(p), becken_seit: .03 * cos(p) }; },
  },
  rennen: {
    gruppe: 'Grundlagen', name: 'Rennen', gesicht: 'angestrengt', tempo: 420,
    pose: (t) => { const p = t * 11.5; return { ...stride(p, .95, 1.5, .2, .3), ...both('arm_vor', -1.05 * sin(p) - .1, 1.05 * sin(p) - .1), ...both('ell', 1.5), ...both('arm_seit', -.12), rumpf_vor: .28, kopf_vor: -.2, rumpf_dreh: .16 * sin(p), hoch: 8 * abs(cos(p)) }; },
  },
  schleichen: {
    gruppe: 'Grundlagen', name: 'Schleichen', gesicht: 'konzentriert', tempo: 45,
    pose: (t) => { const p = t * 2.6; return { ...stride(p, .42, .8, .75, .95), rumpf_vor: .5, kopf_vor: -.4, kopf_dreh: .45 * sin(t * 1.1), ...hand('R', 27, 146 + 7 * sin(p), 62), ...hand('L', -27, 146 - 7 * sin(p), 62) }; },
  },
  springen: {
    gruppe: 'Grundlagen', name: 'Springen', gesicht: 'froehlich',
    pose: (t) => {
      const c = t % 1.5, air = min(max((c - .4) / .6, 0), 1), bend = c < .4 ? smooth(c / .3) - smooth((c - .3) / .1) : smooth((c - .98) / .08) - smooth((c - 1.12) / .35), flying = 4 * air * (1 - air);
      return { ...both('bein_vor', 1.1 * bend + .5 * flying, 1.1 * bend - .1 * flying), ...both('knie', 1.5 * bend + .8 * flying, 1.5 * bend + .9 * flying), rumpf_vor: .4 * bend, hoch: 52 * flying, ...both('arm_vor', -.7 * bend), ...both('arm_seit', 1.7 * flying), kopf_vor: -.15 * flying };
    },
  },
  ducken: { gruppe: 'Grundlagen', name: 'Ducken', gesicht: 'ueberrascht', pose: (t) => ({ ...squat(1), kopf_vor: .25 + .04 * sin(t * 9), kopf_dreh: .3 * sin(t * 1.3), amKopf: 1, ...hand('R', 25, 20, 2), ...hand('L', -25, 20, 2), ...both('bein_seit', .12) }) },
  abrollen: {
    gruppe: 'Grundlagen', name: 'Abrollen', gesicht: 'konzentriert',
    pose: (t) => {
      const c = t % 1.9 / 1.9, tuck = smooth(c / .16) - smooth((c - .68) / .2), spin = smooth((c - .14) / .56);
      return { becken_vor: 2 * PI * spin, ...both('bein_vor', 2.1 * tuck), ...both('knie', 2.35 * tuck), rumpf_vor: .85 * tuck, kopf_vor: .6 * tuck, ...both('arm_vor', 1.35 * tuck), ...both('ell', .2 + 1.2 * tuck), tempo: 260 * (smooth((c - .1) / .1) - smooth((c - .68) / .15)) };
    },
  },
  schwimmen: {
    gruppe: 'Grundlagen', name: 'Schwimmen', gesicht: 'froehlich', tempo: 90, buehne: 'wasser',
    pose: (t) => { const p = t * 3.6, around = (q) => mod(-q, 2 * PI) - PI; return { frei: 1, versatz: -62, hoehe: 1 + 2 * sin(t * 2), becken_vor: 1.42, kopf_vor: -1, rumpf_seit: .1 * sin(p), rumpf_dreh: .3 * sin(p), kopf_dreh: -.2 * sin(p), ...both('arm_vor', around(p), around(p + PI)), ...both('ell', .25), ...both('bein_vor', .28 * sin(t * 13), -.28 * sin(t * 13)), ...both('knie', .25) }; },
  },
  klettern: {
    gruppe: 'Grundlagen', name: 'Klettern', gesicht: 'angestrengt', dinge: 'leiter',
    pose: (t) => {
      const cycle = (q) => { const c = mod(q, 1); return c < .6 ? 1 - c / .6 : smooth((c - .6) / .4); }, q = t * .75, r = cycle(q), l = cycle(q + .5);
      return { hoch: 46, ...hand('R', 15, 192 + 66 * r, 33), ...hand('L', -15, 192 + 66 * l, 33), ...both('bein_vor', .45 + .95 * l, .45 + .95 * r), ...both('knie', .55 + 1.2 * l, .55 + 1.2 * r), kopf_vor: -.3, rumpf_seit: .05 * (r - l) };
    },
  },
  balancieren: {
    gruppe: 'Grundlagen', name: 'Balancieren', gesicht: 'konzentriert', tempo: 40, dinge: 'balken',
    pose: (t) => { const p = t * 2.8, sway = .13 * sin(t * 2.3) + .05 * sin(t * 5.1); return { hoch: 24, ...stride(p, .3, .7), ...both('bein_seit', -.26), ...both('arm_seit', 1.2 + sway * 2.2, 1.2 - sway * 2.2), rumpf_seit: sway, becken_seit: -sway * .4, kopf_seit: -sway * .8, kopf_vor: .15 }; },
  },

  haemmern: {
    gruppe: 'Werkstatt', name: 'Hämmern', gesicht: 'konzentriert', dinge: 'hammer',
    pose: (t) => { const c = t % .9 / .9, up = c < .55 ? smooth(c / .55) : 1 - smooth((c - .55) / .13); return { rumpf_vor: .3 - .22 * up, kopf_vor: .2, ...hand('R', 15 + 8 * up, 92 + 78 * up, 50 - 22 * up), ...hand('L', -13, 84, 46), ...both('bein_seit', .12), ...both('knie', .1) }; },
  },
  schrauben: {
    gruppe: 'Werkstatt', name: 'Schrauben', gesicht: 'konzentriert', dinge: 'schraube',
    pose: (t) => { const a = -t * 3; return { rumpf_vor: .14, kopf_vor: .12, kopf_seit: .1, ...hand('R', 2 + 21 * cos(a), 124 + 21 * sin(a), 48), ...hand('L', -20, 118, 50), ...both('bein_seit', .1) }; },
  },
  tragen: {
    gruppe: 'Werkstatt', name: 'Schwer tragen', gesicht: 'angestrengt', tempo: 60, dinge: 'kiste',
    pose: (t) => { const p = t * 4; return { ...stride(p, .3, .5, .12, .25), rumpf_vor: -.2, kopf_vor: .1, becken_seit: .07 * sin(p), ...hand('R', 24, 106 + 2 * sin(p * 2), 34), ...hand('L', -24, 106 + 2 * sin(p * 2), 34) }; },
  },
  schieben: { gruppe: 'Werkstatt', name: 'Schieben', gesicht: 'angestrengt', tempo: 45, dinge: 'block', pose: (t) => { const p = t * 3; return { ...stride(p, .45, .6, .05, .25), becken_vor: .3, rumpf_vor: .3, kopf_vor: -.25, ...hand('R', 20, 112, 80), ...hand('L', -20, 112, 80) }; } },
  ziehen: { gruppe: 'Werkstatt', name: 'Ziehen', gesicht: 'angestrengt', tempo: -40, dinge: 'seil', pose: (t) => { const p = -t * 3; return { ...stride(p, .32, .5, .45, .45), becken_vor: -.22, rumpf_vor: -.16, kopf_vor: .2, ...hand('R', 9, 110, 32), ...hand('L', -5, 102, 50) }; } },
  knien: { gruppe: 'Werkstatt', name: 'Knien und tüfteln', gesicht: 'gruebeln', dinge: 'tueftelei', pose: (t) => ({ beinR_vor: 1.5, knieR: 1.5, beinL_vor: -.05, knieL: 1.5, rumpf_vor: .42, kopf_vor: .2, kopf_seit: .1 * sin(t * .8), ...hand('R', 9 + 3 * sin(t * 6), 46 + 3 * cos(t * 6), 54), ...hand('L', -9, 40, 52) }) },

  fahren: { gruppe: 'Unterwegs und Quatsch', name: 'Fahren', gesicht: 'froehlich', tempo: 380, dinge: 'fahrzeug', pose: (t) => { const lean = .14 * sin(t * 1.4); return { frei: 1, hoehe: 58 + 1.5 * abs(sin(t * 13)), ...both('bein_vor', 1.35), ...both('knie', 1.05), ...both('bein_seit', .16), rumpf_vor: .12, rumpf_seit: lean, kopf_seit: -lean * .6, ...hand('R', 19, 106 + lean * 20, 46), ...hand('L', -19, 106 - lean * 20, 46) }; } },
  schweben: { gruppe: 'Unterwegs und Quatsch', name: 'Schweben', gesicht: 'ueberrascht', pose: (t) => ({ frei: 1, hoehe: 122 + 9 * sin(t * 1.5), becken_vor: .22 + .1 * sin(t * .9), becken_seit: .12 * sin(t * 1.1), ...both('arm_seit', 1.05 + .2 * sin(t * 1.7)), ...both('ell', .4), ...both('bein_vor', .15 + .2 * sin(t * 1.3), -.1 - .2 * sin(t * 1.3)), ...both('knie', .5, .8) }) },

  jubeln: { gruppe: 'Gefühle', name: 'Jubeln', gesicht: 'lachanfall', pose: (t) => { const hop = abs(sin(t * 5)); return { hoch: 20 * hop, ...both('bein_vor', .35 * (1 - hop)), ...both('knie', .7 * (1 - hop) + .5 * hop), ...both('arm_seit', 2.25 + .2 * sin(t * 10)), ...both('ell', .25), kopf_vor: -.12, kopf_seit: .08 * sin(t * 5) }; } },
  winken: { gruppe: 'Gefühle', name: 'Winken', gesicht: 'froehlich', pose: (t) => ({ armR_seit: 1.95 + .1 * sin(t * 9), ellR: .15, ...hand('R', 66 + 15 * sin(t * 9), 226, 12), armL_seit: .02, kopf_seit: .1, rumpf_seit: -.04 }) },
  nachdenken: { gruppe: 'Gefühle', name: 'Nachdenken', gesicht: 'gruebeln', pose: (t) => ({ amKopf: 1, ...hand('R', 6, -36 + 1.5 * sin(t * 3), 30), ...hand('L', 14, -86, 30), kopf_seit: .12 + .03 * sin(t), kopf_dreh: .2 * sin(t * .7), kopf_vor: .06, becken_seit: .04 }) },
  idee: { gruppe: 'Gefühle', name: 'Geistesblitz', gesicht: 'idee', dinge: 'gluehbirne', pose: (t) => ({ ...hand('R', 52, 232 + 3 * abs(sin(t * 4)), 12), armL_seit: .35, ellL: 1.2, hoch: 4 * abs(sin(t * 4)), kopf_vor: -.1 }) },
  erschrecken: { gruppe: 'Gefühle', name: 'Erschrecken', gesicht: 'ueberrascht', pose: (t) => { const c = t % 2.6, shake = .03 * sin(t * 38); return { ...both('arm_seit', 1.5 + shake), ...both('ell', 1.3), ...both('bein_seit', .16), rumpf_vor: -.12, kopf_dreh: shake, rumpf_seit: shake / 2, hoch: c < .45 ? 26 * sin(c / .45 * PI) : 0 }; } },
  lachen: { gruppe: 'Gefühle', name: 'Lachen', gesicht: 'lachanfall', pose: (t) => ({ rumpf_vor: .2 + .06 * sin(t * 14), kopf_vor: -.1 + .12 * sin(t * 3), kopf_seit: .1 * sin(t * 2.4), ...hand('R', 8, 134, 34), ...hand('L', -8, 126, 34), ...both('knie', .2), ...both('bein_vor', .1), hoch: 2 * abs(sin(t * 7)) }) },
  plumpsen: {
    gruppe: 'Unterwegs und Quatsch', name: 'Hinplumpsen',
    gesicht: (t) => { const c = t % 5; return c < 1.7 ? 'ueberrascht' : c < 4 ? 'lachanfall' : 'froehlich'; },
    pose: (t) => { const c = t % 5, sit = smooth((c - .25) / .3) - smooth((c - 4.1) / .7), bump = c > .55 && c < .8 ? sin((c - .55) / .25 * PI) : 0, giggle = c > 1.7 && c < 4 ? sin(t * 14) : 0; return { sitz: sit, ...both('bein_vor', 1.62 * sit), ...both('knie', .06 * sit), ...both('bein_seit', .25 * sit), rumpf_vor: -.2 * sit + .04 * giggle, hoch: 9 * bump, ...hand('R', 34, 7, -26, sit), ...hand('L', -34, 7, -26, sit), ...both('arm_seit', c < .55 ? 1.6 * smooth(c / .25) : 0), kopf_vor: .1 * sit }; },
  },
  schuetteln: { gruppe: 'Unterwegs und Quatsch', name: 'Nass schütteln', gesicht: 'augenzu', dinge: 'tropfen', pose: (t) => ({ rumpf_dreh: .24 * sin(t * 19), kopf_dreh: .16 * sin(t * 19 - .7), kopf_seit: .14 * sin(t * 19 - .7), becken_dreh: .1 * sin(t * 19 + .5), rumpf_vor: .22, ...both('arm_seit', .55 + .15 * sin(t * 19)), ...both('ell', .3), ...both('knie', .25), ...both('bein_vor', .15), ...both('bein_seit', .12) }) },
  schlafen: { gruppe: 'Gefühle', name: 'Schlafen', gesicht: 'augenzu', dinge: 'lehne', pose: (t) => { const breath = sin(t * 1.4); return { becken_vor: -.1, rumpf_vor: .02 + .02 * breath, kopf_vor: .3 + .03 * breath, kopf_seit: .24, beinR_vor: 1.42, knieR: .12, beinL_vor: 1.75, knieL: .95, ...both('bein_seit', .14), ...hand('R', 9, 44 + breath, 30), ...hand('L', -9, 48 + breath, 30) }; } },
  stolz: { gruppe: 'Gefühle', name: 'Stolz', gesicht: 'stolz', pose: (t) => ({ rumpf_vor: -.08 + .015 * sin(t * 1.8), kopf_vor: -.06, kopf_seit: .05 * sin(t * .8), ...both('bein_seit', .1), ...hand('R', 31, 106, 10), ...hand('L', -31, 106, 10) }) },
  // Eine Hand am Kopf, die andere in der Seite. Kreisende Hände vor dem Bauch sähen nach Hunger aus.
  tuefteln: { gruppe: 'Gefühle', name: 'Konzentriert', gesicht: 'konzentriert', pose: (t) => ({ amKopf: 1, rumpf_vor: .06, kopf_vor: .08, kopf_seit: .1 + .03 * sin(t * 1.3), ...hand('R', 6, -36 + 1.5 * sin(t * 3), 30), ...hand('L', 14, -86, 30), becken_seit: .03 }) },
  anstrengen: { gruppe: 'Gefühle', name: 'Angestrengt', gesicht: 'angestrengt', pose: (t) => { const shake = .025 * sin(t * 34); return { rumpf_vor: .14 + shake, kopf_vor: .05, kopf_dreh: shake, ...both('arm_seit', .22), ...both('ell', .95 + shake), ...both('bein_seit', .14), ...both('knie', .2), ...both('bein_vor', .12) }; } },
};

const LINEAR = /^(hoch|hoehe|frei|sitz|tempo|versatz|amKopf|griff.|ziel.*)$/;

// Überblendet weich von Pose zu Pose; Winkel nehmen den kürzeren Weg.
export function createActor(start) {
  let name = start, since = 0, blend = 1;
  const pose = {};
  return {
    get name() { return name; },
    get face() { const { gesicht } = POSES[name]; return typeof gesicht === 'function' ? gesicht(since) : gesicht; },
    get since() { return since; },
    play(next) { if (next !== name) { name = next; since = 0; blend = 0; } },
    update(dt) {
      since += dt;
      blend = min(blend + dt / .35, 1);
      const goal = { tempo: POSES[name].tempo ?? 0, ...POSES[name].pose(since) }, k = blend === 1 ? 1 : 1 - Math.exp(-dt * (6 + 30 * blend));
      for (const key of new Set([...Object.keys(pose), ...Object.keys(goal)])) {
        if (!(key in goal) && key.startsWith('ziel')) continue; // Handziel stehen lassen, während der Griff löst
        const value = goal[key] ?? 0, now = pose[key] ?? (key.startsWith('ziel') ? value : 0), gap = value - now;
        pose[key] = now + (LINEAR.test(key) ? gap : gap - 2 * PI * Math.round(gap / (2 * PI))) * k;
      }
      return pose;
    },
  };
}
