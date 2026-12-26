// Was die Uhr der Zeitmaschine anzeigt: unterwegs von heute (0) bis in die Steinzeit (1), erst langsam, dann immer schneller.
const YEAR = 365.2425, STONE_AGE = 10000, HURRY = 14;
const two = (n) => String(n).padStart(2, '0');

export function clockText(way, language, today = new Date()) {
  const all = (today.getFullYear() + STONE_AGE) * YEAR, days = all * Math.expm1(HURRY * way) / Math.expm1(HURRY), year = Math.round(today.getFullYear() - days / YEAR);
  if (way >= 1) return language === 'de' ? `${STONE_AGE} V. CHR.` : `${STONE_AGE} BC`;
  if (year < 1) return language === 'de' ? `${1 - year} V. CHR.` : `${1 - year} BC`;
  if (year < 1000) return language === 'de' ? `JAHR ${year}` : `YEAR ${year}`;
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - Math.floor(days)), slash = language === 'de' ? '.' : '/';
  return [two(day.getDate()), two(day.getMonth() + 1), day.getFullYear()].join(slash);
}
