// Die Geländeform des Tals als reine Rechnung, ohne Grafik.
const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
export const streamX = (z) => 3 * Math.sin(z * .13) * smooth(3, 11, Math.abs(z));

export function terrainHeight(x, z) {
  const hills = 1.5 * Math.sin(x * .2 + 1) * Math.cos(z * .17) + .55 * Math.sin(x * .45 + z * .33) + 1.3;
  const bank = Math.abs(x - streamX(z)), outer = Math.max(Math.abs(x), Math.abs(z)), rim = 9 * smooth(44, 60, outer);
  return hills * smooth(5, 15, Math.hypot(x, z)) * smooth(5, 12, bank) + rim - 2.9 * Math.exp(-((bank / 3.95) ** 10)) * (1 - smooth(46, 52, outer));
}
