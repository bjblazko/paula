// Der "Bauplan" über der Pixelwelt: Knoten, Bauen per Ziehen und die Kräfte als scharfe Vektorlinien.
import { BRIDGE_WIDTH } from '../orte/bridge.js';
import { areNeighbours, COLS, isAnchor, LIMIT, nodeAt, nodeCount } from '../kern/truss.js';
import { dot, line, locate, nearest, partAt, project as toView, samePart } from './plan-tools.js';

const project = (camera, { x, y }) => toView(camera, x, y, BRIDGE_WIDTH / 2 + .1);

export function createBlueprint(stage, layer, { camera, isActive, getDesign, setDesign }) {
  let from = null, pointer = null, busy = false;
  const nodes = () => Array.from({ length: nodeCount }, (_, i) => project(camera, nodeAt(i)));

  function removeBeamAt(p) {
    const hit = partAt(getDesign(), nodes(), p);
    if (hit >= 0) setDesign(getDesign().filter((_, i) => i !== hit));
    return hit >= 0;
  }
  // Unter der Fahrbahn wird gebaut. Dort meint ein Tippen nie den Boden dahinter.
  function isBelowDeck(p, spots) {
    const [a, b, c] = [spots[0], spots[COLS - 1], spots[COLS]], [ux, uy, vx, vy] = [b.x - a.x, b.y - a.y, c.x - a.x, c.y - a.y], det = ux * vy - uy * vx, [dx, dy] = [p.x - a.x, p.y - a.y];
    const along = (dx * vy - dy * vx) / det, up = (ux * dy - uy * dx) / det;
    return along > 0 && along < 1 && up > 0 && up < 1;
  }
  const covers = (p) => { const spots = nodes(); return nearest(spots, p) !== null || partAt(getDesign(), spots, p) >= 0 || isBelowDeck(p, spots); };

  stage.addEventListener('pointerdown', (event) => {
    busy = false;
    if (!isActive() || event.button) return;
    pointer = locate(stage, event);
    busy = covers(pointer);
    from = nearest(nodes(), pointer);
    if (from === null) removeBeamAt(pointer);
    else stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', (event) => {
    pointer = locate(stage, event);
    if (from === null || !isActive()) return;
    const to = nearest(nodes(), pointer);
    if (to === null || !areNeighbours(from, to)) return;
    if (!getDesign().some((beam) => samePart(beam, [from, to]))) setDesign([...getDesign(), [from, to]]);
    from = to;
  });
  for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, () => { from = null; });

  return {
    // Gehörte der letzte Fingertipp dem Bauplan? Dann soll Paula nicht losgehen.
    get busy() { return busy; },
    covers: (event) => isActive() && covers(locate(stage, event)),
    drawPlan() {
      const spots = nodes(), hover = pointer && nearest(nodes(), pointer);
      layer.innerHTML = (from !== null ? line('ghost', spots[from], pointer, 4) : '') + spots.map((p, i) => {
        const reachable = from !== null && areNeighbours(from, i);
        const kind = isAnchor(i) ? 'node anchor' : 'node', r = i === hover || i === from ? 11 : reachable ? 9 : 6;
        return isAnchor(i) ? `<rect class="${kind}" x="${p.x - r}" y="${p.y - r}" width="${r * 2}" height="${r * 2}"/>`
          : dot(kind, p, r);
      }).join('');
    },
    drawForces(activeCamera, truss) {
      layer.innerHTML = truss.links.filter((l) => !l.broken && Math.abs(l.force) > 3).map((l) => {
        const a = project(activeCamera, l.a), b = project(activeCamera, l.b);
        return a.visible && b.visible ? line(l.force > 0 ? 'tension' : 'pressure', a, b, 2 + 9 * Math.abs(l.force) / LIMIT) : '';
      }).join('');
    },
    clear() { layer.replaceChildren(); },
  };
}
