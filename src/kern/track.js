// Der Plan der Kugelbahn: ein Raster aus Zapfen, an denen Latten einrasten. Ohne Grafik und ohne Physik.
export const COLS = 10, ROWS = 7, STEP = .8, BASE = .7;
const LONGEST = 4, STEEPEST = 2;
export const nodeCount = COLS * ROWS;
const column = (i) => i % COLS, row = (i) => Math.floor(i / COLS), at = (c, r) => r * COLS + c;

// Wo im Tal die Bahn steht: recht eben und außerhalb der Brückenansicht.
export const PLACE = { x: 20, z: 12 };
// Ort eines Zapfens, gemessen von der Mitte der Baustelle am Boden.
export const nodeAt = (i) => ({ x: (column(i) - (COLS - 1) / 2) * STEP, y: BASE + row(i) * STEP });
const isNode = (i) => Number.isInteger(i) && i >= 0 && i < nodeCount;
export const canLay = (a, b) => isNode(a) && isNode(b) && a !== b && Math.abs(column(a) - column(b)) <= LONGEST && Math.abs(row(a) - row(b)) <= STEEPEST;

export const WIDTH = (COLS - 1) * STEP, HEIGHT = BASE + (ROWS - 1) * STEP;
export const BALL = .2, DROP = { x: nodeAt(0).x + STEP * .5, y: HEIGHT + .75 };
export const BELL = { x: WIDTH / 2 + .75, y: BASE + .8 }; // Aufhängung
export const EXAMPLE = [[at(0, 6), at(4, 5)], [at(8, 4), at(4, 3)], [at(1, 2), at(5, 1)], [at(5, 1), at(9, 0)]];
export const START = EXAMPLE.slice(0, 1);
