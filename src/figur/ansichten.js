// Die acht gemalten Ansichten. Index = Drehwinkel / 45 Grad: 0 schaut uns an, 2 nach rechts, 4 weg, 6 nach links.
export const VIEW = { w: 130, h: 270, count: 8 };
export const HEAD = { w: 130, h: 100, top: -14, cut: 75, fade: [78, 84] }; // Kopfbild: beginnt 14 Pixel über der Figur (Platz für Helme), endet mit dem Hals; fade: Zeilen, in denen er im Rumpf ausläuft
// Reihenfolge auf dem Bogen (von links) je Drehwinkel.
export const SHEET_ORDER = [0, 1, 2, 5, 4, 3, 6, 7];
export const EMOTIONS = ['neutral', 'froehlich', 'stolz', 'idee', 'konzentriert', 'gruebeln', 'angestrengt', 'ueberrascht', 'lachanfall', 'augenzu'];

export function inside(poly, x, y) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
