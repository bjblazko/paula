// Spielstand: was gespeichert wird und wie ein fremder oder beschädigter Stand abgewiesen wird.
import { canLay } from './track.js';
import { areNeighbours, nodeCount } from './truss.js';

// Ältere Stände tragen noch den früheren Namen.
const GAME = 'paula', KNOWN = [GAME, 'wald-magasti'], VERSION = 1;
const isNode = (n) => Number.isInteger(n) && n >= 0 && n < nodeCount;
const isBeam = (beam) => Array.isArray(beam) && beam.length === 2 && beam.every(isNode) && areNeighbours(...beam);

const isSlat = (slat) => Array.isArray(slat) && slat.length === 2 && canLay(...slat);

export const writeSavegame = ({ bruecke, kugelbahn }) => JSON.stringify({ spiel: GAME, version: VERSION, bruecke, kugelbahn });

// Liefert den Stand oder null, wenn der Text keiner ist.
export function readSavegame(text) {
  try {
    const { spiel, version, bruecke, kugelbahn } = JSON.parse(text);
    if (!KNOWN.includes(spiel) || version !== VERSION || !Array.isArray(bruecke) || !bruecke.every(isBeam)) return null;
    // Ältere Stände kennen noch keine Kugelbahn.
    if (kugelbahn === undefined) return { bruecke };
    return Array.isArray(kugelbahn) && kugelbahn.every(isSlat) ? { bruecke, kugelbahn } : null;
  } catch { return null; }
}
