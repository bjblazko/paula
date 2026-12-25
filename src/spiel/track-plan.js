// Bauplan der Kugelbahn: von Zapfen zu Zapfen ziehen legt eine Latte, Antippen entfernt sie.
import { canLay, nodeAt, nodeCount } from '../kern/track.js';
import { SITE } from '../orte/marble-site.js';
import { dot, line, locate, nearest, partAt, project, samePart } from './plan-tools.js';

export function createTrackPlan(stage, layer, { camera, isActive, getPlan, setPlan, getHint }) {
  let from = null, pointer = null;
  const spots = () => Array.from({ length: nodeCount }, (_, i) => { const { x, y } = nodeAt(i); return project(camera, SITE.x + x, SITE.y + y, SITE.z); });

  stage.addEventListener('pointerdown', (event) => {
    if (!isActive() || event.button) return;
    pointer = locate(stage, event);
    from = nearest(spots(), pointer);
    if (from !== null) stage.setPointerCapture(event.pointerId);
    else removeAt(pointer);
  });
  function removeAt(p) {
    const hit = partAt(getPlan(), spots(), p);
    if (hit >= 0) setPlan(getPlan().filter((_, i) => i !== hit));
  }
  stage.addEventListener('pointermove', (event) => { pointer = locate(stage, event); });
  stage.addEventListener('pointerup', (event) => {
    if (from === null || !isActive()) { from = null; return; }
    pointer = locate(stage, event);
    const to = nearest(spots(), pointer), start = from;
    from = null;
    // Ein Antippen genau auf einem Zapfen meint die Latte, die dort liegt.
    if (to === start) removeAt(pointer);
    else if (to !== null && canLay(start, to) && !getPlan().some((slat) => samePart(slat, [start, to]))) setPlan([...getPlan(), [start, to]]);
  });
  stage.addEventListener('pointercancel', () => { from = null; });

  return {
    draw() {
      const all = spots(), hover = pointer && nearest(all, pointer), hint = from === null && getHint();
      // Für den Anfang zeigt eine gestrichelte Linie, wo die nächste Latte hinpasst.
      const example = hint ? line('hint', all[hint[0]], all[hint[1]], 8) + hint.map((i) => dot('hint', all[i], 14)).join('') : '';
      layer.innerHTML = example + (from !== null ? line('ghost', all[from], hover !== null && canLay(from, hover) ? all[hover] : pointer, 4) : '')
        + all.map((p, i) => dot('node', p, i === hover || i === from ? 10 : from !== null && canLay(from, i) ? 7 : 4)).join('');
    },
  };
}
