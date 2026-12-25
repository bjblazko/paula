// Wacht über das Tempo: meldet, wenn das Gerät mit der jetzigen Bildqualität dauerhaft nicht mitkommt.
const WARM_UP = 3, WINDOW = 3, SLOW = 1 / 26, PAUSE = .5; // Sekunden; unter 26 Bildern je Sekunde wird vereinfacht. 30 sind oft eine Sparbremse des Geräts.

export function createTempoWatch() {
  let since = 0, frames = 0, warm = 0;
  const restart = () => { since = frames = 0; warm = WARM_UP; };
  restart();
  return {
    restart,
    // Liefert true, wenn eine Stufe weniger gut wäre. Aussetzer wie ein Wechsel des Fensters zählen nicht.
    count(dt) {
      if (dt > PAUSE) return false;
      if (warm > 0) { warm -= dt; return false; }
      since += dt;
      frames++;
      if (since < WINDOW) return false;
      const slow = since / frames > SLOW;
      since = frames = 0;
      if (slow) restart();
      return slow;
    },
  };
}
