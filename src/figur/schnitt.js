// Schnittmuster: wo Arme, Beine und Rumpf in jeder gemalten Ansicht liegen (130x270-Feld).
// Der Ellbogen b liegt so, dass der Ärmelsaum in jeder Ansicht bei drei Vierteln des Oberarms sitzt; sonst springt er beim Überblenden.
// R/L meint Paulas eigene rechte und linke Seite. Jedes Teil hat Fläche, Anfang a und Ende b.
const flip = (sum, [x, y]) => [sum - x, y];
const mirrorPart = (sum, part) => ({ ...part, poly: part.poly.map((p) => flip(sum, p)), a: flip(sum, part.a), b: flip(sum, part.b) });

const front = {
  axis: 65, neck: { row: 80, x: [56, 74] }, belt: 154,
  body: [[42, 78], [88, 78], [89, 100], [89, 134], [92, 150], [102, 190], [28, 190], [38, 150], [41, 134], [41, 100]],
  armR: { poly: [[43, 78], [43, 95], [42, 112], [40, 121], [38, 127], [18, 127], [18, 110], [22, 100], [33, 82]], a: [40, 87], b: [29, 121] },
  handR: { poly: [[18, 117], [41, 117], [38, 127], [31, 139], [30, 141], [28.6, 150], [28.6, 181], [8, 181], [8, 135]], a: [29, 121], b: [19, 177] },
  beinR: { poly: [[39, 200], [61, 200], [61, 218], [39, 218]], a: [50, 178], b: [50, 216] },
  fussR: { poly: [[35, 212], [63, 212], [63, 264], [31, 264], [31, 240]], a: [50, 216], b: [47, 262] },
};
front.armL = mirrorPart(130, front.armR);
front.handL = mirrorPart(130, front.handR);
front.beinL = mirrorPart(130, front.beinR);
front.fussL = mirrorPart(130, front.fussR);

const quarter = {
  axis: 64, neck: { row: 79, x: [53, 72] }, belt: 154,
  body: [[42, 80], [89, 82], [92, 110], [92, 134], [96, 150], [100, 185], [26, 188], [36, 150], [43, 134], [41, 105]],
  armR: { poly: [[41, 79], [46, 92], [47, 105], [45, 122], [42, 128], [22, 128], [19, 112], [27, 92], [32, 81]], a: [36, 88], b: [33, 122] },
  handR: { poly: [[23, 118], [44, 118], [40, 130], [39.5, 143], [40.5, 147], [39, 158], [39.5, 168], [42.5, 172], [40, 187], [18, 187], [18, 144]], a: [33, 122], b: [31, 183] },
  armL: { poly: [[88, 79], [93, 82], [102, 104], [101, 113], [102, 124], [92, 124], [90.5, 113], [88.5, 96]], a: [91, 87], b: [94.8, 112.5] },
  handL: { poly: [[91, 113], [101, 113], [107, 129], [112, 145], [112, 171], [102, 171], [100, 163], [98, 150], [99, 140], [96, 130], [93, 124]], a: [96, 121], b: [105, 167] },
  beinR: { poly: [[39, 201], [62, 201], [62, 221], [39, 221]], a: [51, 178], b: [49, 219] },
  fussR: { poly: [[34, 214], [61, 214], [60, 236], [67, 246], [67, 268], [34, 268]], a: [49, 219], b: [51, 264] },
  beinL: { poly: [[65, 199], [87, 199], [87, 213], [65, 213]], a: [76, 174], b: [75, 211] },
  fussL: { poly: [[61.5, 207], [88, 207], [88, 228], [101, 240], [101, 256], [65, 256], [65, 240]], a: [75, 211], b: [79, 251] },
};

const side = {
  axis: 62, neck: { row: 76, x: [52, 68] },
  body: [[44, 80], [76, 88], [86, 100], [88, 134], [90, 150], [95, 190], [31, 190], [40, 150], [43, 134], [42, 95]],
  armR: { poly: [[50, 85], [58, 82], [65, 88], [69, 100], [70, 121], [66, 128], [48, 128], [42, 121], [43, 110], [46, 95]], a: [58, 88], b: [57, 122] },
  handR: { poly: [[48, 118], [67, 118], [66, 145], [69, 147], [71, 165], [76, 172], [76, 187], [60, 188], [55, 165], [51, 150], [49, 145]], a: [57, 122], b: [66, 184] },
  beinR: { poly: [[50, 201], [73, 201], [70, 210], [66, 222], [50, 222]], a: [61, 178], b: [58, 219] },
  fussR: { poly: [[43, 214], [70, 214], [70, 232], [68, 236], [69, 243], [76, 247], [89, 250], [89, 266], [45, 266]], a: [58, 219], b: [62, 262] },
  borrow: 'L',
};

const awayRight = {
  axis: 62, neck: { row: 78, x: [52, 70] },
  body: [[40, 80], [82, 82], [84, 105], [82, 134], [90, 150], [97, 186], [25, 182], [35, 150], [39, 134], [38, 100]],
  armR: { poly: [[82, 80], [90, 86], [98, 112], [96, 128], [78, 128], [73, 123], [72, 104], [77, 90]], a: [83, 88], b: [86.5, 127.4] },
  handR: { poly: [[73, 118], [100, 118], [100, 138], [102, 143], [107, 170], [107, 185], [90, 185], [89, 168], [87, 155], [82, 149], [77, 139]], a: [86, 122], b: [98, 181] },
  armL: { poly: [[39, 80], [40, 98], [39, 114], [40, 124], [27, 124], [24, 104], [31, 86]], a: [35, 88], b: [34.2, 114.4] },
  handL: { poly: [[27, 114], [39, 114], [41, 134], [39, 139], [36, 148], [33, 162], [25, 162], [24, 132]], a: [34, 121], b: [31, 159] },
  beinR: { poly: [[61, 201], [83, 201], [83, 222], [61, 222]], a: [71, 178], b: [71, 219] },
  fussR: { poly: [[58.5, 217], [84, 217], [83, 235], [97, 243], [97, 266], [58.5, 266]], a: [71, 219], b: [73, 263] },
  beinL: { poly: [[37, 199], [57, 199], [57, 212], [37, 212]], a: [48, 174], b: [45, 211] },
  fussL: { poly: [[31, 207], [58, 207], [58, 220], [58.5, 235], [58.5, 256], [33, 256]], a: [45, 211], b: [46, 251] },
};

const back = { ...front, neck: { row: 79, x: [56, 74] }, belt: undefined };
// Von hinten liegt Paulas rechte Seite rechts im Bild.
const swapSides = (cut) => Object.fromEntries(Object.entries(cut).map(([key, value]) => {
  const swapped = key.replace(/[RL]$/, (s) => (s === 'R' ? 'L' : 'R'));
  return [/^(arm|hand|bein|fuss)[RL]$/.test(key) ? swapped : key, value];
}));
function mirrorCut(cut, sum) {
  const out = { ...swapSides(cut), axis: sum - cut.axis, neck: { row: cut.neck.row, x: [Math.round(sum - cut.neck.x[1] - 1), Math.round(sum - cut.neck.x[0] - 1)] }, body: cut.body.map((p) => flip(sum, p)) };
  for (const key of Object.keys(out)) if (out[key]?.poly) out[key] = mirrorPart(sum, out[key]);
  if (cut.borrow) out.borrow = 'R';
  return out;
}

export const CUTS = [front, quarter, side, awayRight, swapSides(back), mirrorCut(awayRight, 128.5), mirrorCut(side, 128), mirrorCut(quarter, 125)];
export const WAIST_ROW = 140, NECK_ROW = 76, HEM_ROW = 200;
