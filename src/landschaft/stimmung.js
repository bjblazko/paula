// Rechnet Uhrzeit und Wetter in Licht um: Sonnenstand, Himmel, Umgebungslicht. Reine Zahlen, ohne Szene.
const { sin, cos, min, max, PI, hypot } = Math;
export const clamp = (v, a = 0, b = 1) => min(max(v, a), b);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

export const WETTER = {
  sonnig: { name: 'Sonnig', wolken: .2, regen: 0, schnee: 0, nebel: 0, wind: .3, blitze: 0 },
  wolkig: { name: 'Wolkig', wolken: .6, regen: 0, schnee: 0, nebel: 0, wind: .5, blitze: 0 },
  regen: { name: 'Regen', wolken: .85, regen: .6, schnee: 0, nebel: .1, wind: .5, blitze: 0 },
  gewitter: { name: 'Gewitter', wolken: 1, regen: 1, schnee: 0, nebel: .12, wind: 1, blitze: 1 },
  nebel: { name: 'Nebel', wolken: .55, regen: 0, schnee: 0, nebel: .85, wind: .1, blitze: 0 },
  schnee: { name: 'Schnee', wolken: .7, regen: 0, schnee: .7, nebel: .08, wind: .25, blitze: 0 },
};
export const REGLER = ['wolken', 'regen', 'schnee', 'nebel', 'wind'];

// Farben je Sonnenhöhe, von tiefer Nacht bis Mittag.
const HEIGHTS = [-.3, -.08, .05, .25, .55];
const ZENITH = ['#0b1230', '#1f2b5e', '#46609e', '#3f8bd6', '#2f86dc'].map(linear);
const HORIZON = ['#18254a', '#6d5480', '#ff9f63', '#f0dcb8', '#cdeaf4'].map(linear);
const SUN = ['#ff5a24', '#ff6a2c', '#ff9148', '#ffd59a', '#fff0d6'].map(linear);
const MOON = linear('#8fb2ff'), GREY = linear('#a9b6bf'), GRASS = linear('#8b8f58');

function byHeight(colors, h) {
  const last = HEIGHTS.length - 1, k = HEIGHTS.findIndex((v) => h < v);
  if (k === 0) return colors[0];
  if (k < 0) return colors[last];
  return mix(colors[k - 1], colors[k], (h - HEIGHTS[k - 1]) / (HEIGHTS[k] - HEIGHTS[k - 1]));
}

export function moodAt(stunde, { wolken, regen, nebel }) {
  const turn = (stunde - 6) / 12 * PI, height = sin(turn), day = smooth(-.12, .25, height), cover = clamp(wolken) ** 1.6;
  const raw = [-cos(turn) * .95, height, .42], length = hypot(...raw), sun = raw.map((v) => v / length);
  const moonUp = height < -.02, moon = [-sun[0] * .7, max(-sun[1], .35), .5], moonLength = hypot(...moon);
  // Am Horizont wechselt das Licht von Sonne zu Mond. Beide sind dort dunkel, darum sieht man keinen Sprung.
  const key = moonUp ? moon.map((v) => v / moonLength) : [sun[0], max(sun[1], .24), sun[2]];
  const strength = moonUp ? .75 * smooth(-.02, -.22, height) : 4.5 * smooth(-.02, .26, height) ** .6, dim = 1 - .9 * cover - .25 * nebel * (1 - cover);
  const grey = GREY.map((c) => c * (.05 + .95 * day) * (1 - .3 * regen)), veil = cover * .85;
  const zenith = mix(byHeight(ZENITH, height), grey.map((c) => c * .8), veil), horizon = mix(byHeight(HORIZON, height), grey, max(veil, nebel * .6));
  const sky = mix(zenith, horizon, .5), bright = max(...sky, .001), light = .36 + (.72 + .6 * cover) * day; // wenig Umgebungslicht: Schatten dürfen dunkel sein
  return {
    sun, moon: moon.map((v) => v / moonLength), key, day, night: 1 - day,
    keyLight: (moonUp ? MOON : byHeight(SUN, height)).map((c) => c * strength * dim),
    skyLight: sky.map((c) => (c / bright * .85 + .15) * light), groundLight: GRASS.map((c) => c * light * 1.5),
    zenith, horizon, sunColor: byHeight(SUN, height), lamps: smooth(.45, .9, 1 - day * (1 - .45 * cover)),
  };
}
