// Fachwerk-Physik der Brücke (2D, ohne Grafik): Gelenke mit Masse, Balken als steife Federn.
export const COLS = 7, STEP = 1.5, ROWS = [-1.5, 0, 1.5, 3], DECK_ROW = 1;
export const HALF_SPAN = STEP * (COLS - 1) / 2;
export const WATER = -2.3;
export const LIMIT = 100;              // Zug oder Druck, bei dem ein Balken bricht
const STIFFNESS = 8000, DAMPING = 9, GRAVITY = 10, BEAM_MASS = .05, FOOTPRINT = .35;
export const WEIGHT = { paula: 14, pip: 28 };
const SUBSTEP = 1 / 1920;

const row = (i) => Math.floor(i / COLS);
export const nodeCount = COLS * ROWS.length;
export const nodeAt = (i) => ({ x: (i % COLS) * STEP - HALF_SPAN, y: ROWS[row(i)] });
export const isAnchor = (i) => (i % COLS === 0 || i % COLS === COLS - 1) && row(i) <= DECK_ROW;
export const isDeck = ([a, b]) => row(a) === DECK_ROW && row(b) === DECK_ROW;
export const areNeighbours = (a, b) => a !== b && Math.abs(a % COLS - b % COLS) <= 1 && Math.abs(row(a) - row(b)) <= 1;

const at = (r, c) => r * COLS + c;
export const PLAIN_DECK = Array.from({ length: COLS - 1 }, (_, c) => [at(1, c), at(1, c + 1)]);
export const EXAMPLE = [...PLAIN_DECK,
  ...[1, 2, 3, 4].map((c) => [at(0, c), at(0, c + 1)]),
  ...[1, 2, 3, 4, 5].map((c) => [at(0, c), at(1, c)]),
  [at(1, 0), at(0, 1)], [at(1, 1), at(0, 2)], [at(1, 2), at(0, 3)], [at(1, 4), at(0, 3)], [at(1, 5), at(0, 4)], [at(1, 6), at(0, 5)]];

export function createTruss(beams) {
  const nodes = Array.from({ length: nodeCount }, (_, i) => ({ ...nodeAt(i), vx: 0, vy: 0, fx: 0, fy: 0, mass: 0, fixed: isAnchor(i) }));
  const links = beams.map((beam) => {
    const [a, b] = beam.map((i) => nodes[i]);
    a.mass += BEAM_MASS;
    b.mass += BEAM_MASS;
    return { a, b, rest: Math.hypot(b.x - a.x, b.y - a.y), force: 0, broken: false, deck: isDeck(beam) };
  });
  const deckLink = (x) => links.find((l) => l.deck && !l.broken && Math.min(l.a.x, l.b.x) <= x && x <= Math.max(l.a.x, l.b.x));
  const along = (l, x) => (x - l.a.x) / (l.b.x - l.a.x || 1e-6);

  function pull(link) {
    const { a, b } = link, dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy) || 1e-6;
    const ux = dx / length, uy = dy / length;
    const force = STIFFNESS * (length - link.rest) / link.rest + DAMPING * ((b.vx - a.vx) * ux + (b.vy - a.vy) * uy);
    link.force += (force - link.force) * .03;
    a.fx += force * ux; a.fy += force * uy;
    b.fx -= force * ux; b.fy -= force * uy;
    link.broken = Math.abs(link.force) > LIMIT;
    return link.broken;
  }

  function press(x, weight) {
    const link = deckLink(x);
    if (!link) return;
    const t = along(link, x);
    link.a.fy -= weight * (1 - t);
    link.b.fy -= weight * t;
  }

  function move(node, dt) {
    if (node.fixed || !node.mass) return;
    const wet = node.y < WATER, drag = Math.exp(-(wet ? 6 : .25) * dt);
    node.vx = (node.vx + node.fx / node.mass * dt) * drag;
    node.vy = (node.vy + (node.fy / node.mass + (wet ? 14 : 0)) * dt) * drag;
    node.x += node.vx * dt;
    node.y += node.vy * dt;
  }

  function substep(dt, loads) {
    for (const node of nodes) { node.fx = 0; node.fy = -GRAVITY * node.mass; }
    const snapped = links.filter((l) => !l.broken && pull(l));
    for (const { x, weight } of loads) { press(x - FOOTPRINT, weight / 2); press(x + FOOTPRINT, weight / 2); }
    for (const node of nodes) move(node, dt);
    return snapped;
  }

  return {
    nodes, links,
    deckAt(x) {
      const link = deckLink(x);
      return link ? link.a.y + (link.b.y - link.a.y) * along(link, x) : null;
    },
    // loads: wer auf der Fahrbahn steht, je { x, weight }. Liefert die frisch gebrochenen Balken.
    advance(dt, loads) {
      const snapped = [];
      for (let i = Math.round(dt / SUBSTEP); i > 0; i--) snapped.push(...substep(SUBSTEP, loads));
      return snapped;
    },
  };
}
