// Horcht ins Spiel hinein: macht aus Ort, Wetter und Geschehen die Lage, nach der sich Musik und Geräusche richten, und zählt Schritte.
import { klima } from '../landschaft/klima.js';
import { ton } from './klang.js';

const STRIDE = { gehen: 1.05, rennen: 1.7 }, JUMP = 1.5, RUNNING = 4.2;

export function createEar({ story, game, workshop }) {
  let last = null, walked = 0, groan = 0;
  function steps({ x, z, boden }, dt) {
    const far = last ? Math.hypot(x - last.x, z - last.z) : 0;
    last = { x, z };
    if (far > JUMP || !dt) return; // versetzt, nicht gegangen
    walked = far < .2 * dt ? 0 : walked + far;
    const running = far / dt > RUNNING;
    if (walked < STRIDE[running ? 'rennen' : 'gehen']) return;
    walked = 0;
    ton('schritt', { boden, laut: running ? 1.3 : 1 });
  }
  return (dt) => {
    const { ort, thema = ort, film = false, stille = false, bauen = 0, spannung = 0, bach = 0, person } = story.active ? story.hearing : game.hearing, indoors = ort === 'werkstatt', room = indoors ? workshop.hearing : {};
    if (person) steps(person, dt); else last = null;
    // Je mehr Last, desto öfter knarrt das Holz.
    if (spannung > .1 && (groan -= dt * (.5 + spannung * 2)) < 0) { groan = .5 + Math.random(); ton('knarren', { laut: .4 + spannung * .6 }); }
    const sky = (name) => klima[name].value;
    return {
      thema: indoors && room.kraft > .3 ? 'zeit' : thema, film, stille, bauen, spannung, draussen: indoors ? 0 : 1, wald: ort === 'wald' ? 1 : 0, bach,
      wind: sky('wind'), regen: sky('regen'), schnee: indoors ? 0 : sky('schnee'), nacht: indoors ? 1 - room.lampe : sky('nacht'), feuer: 0, ...room,
    };
  };
}
