// Das Drehbuch: eine Liste von Schritten. Ein Schritt ist entweder Film (läuft ab) oder Aufgabe (wartet auf die Spielerin).
//   ort       wald, werkstatt, zeitstrom oder tal
//   satz      Liste aus Zeilen und Pausen in Sekunden; eine Zeile ist die Kennung in texts.js (satz_…) und der Name der Tondatei
//   dauer     Mindestlänge in Sekunden; gesprochene Zeilen verlängern sie
//   ton       Geräusch am Anfang; toene: [Sekunde, Name, Einstellungen]; stille: die Musik schweigt
//   uhr       Weg durch die Zeit von heute (0) bis zur Steinzeit (1); stempel: das Jahr steht im Bild
//   wirbel    ein Lichtwirbel zieht Paula in den Baum
//   beben, schweben   wie stark das Bild zittert und wie hoch alles schwebt
//   kamera    [Ort, Blickziel] am Anfang und am Ende
//   paula     wo sie steht, wohin sie sich dreht, was sie tut; geht: sie läuft vom letzten Platz dorthin
//   lage      Zustand des Ortes; Zahlenpaare laufen während des Films von a nach b, eine kurve läuft nach Sekunden
//   tusch     großer Moment der Musik am Anfang (FANFARES in klang/komponist.js); der Satz wartet so lange
//   aufgabe   tippen, ziehen oder gehen, mit Namen des Ziels
//   auf, ab   Aufblenden am Anfang und Abblenden am Ende: Farbe
import { idsOf } from './zeilen.js';

const EVENING = { stunde: 19.6, leuchten: 0, wasser: 0, licht: 1 };
const DARK = { lampe: 0, rad: false, wach: false, zahnrad: false, hebel: 0, kraft: 0 }, LIT = { ...DARK, lampe: 1 }, WITH_PIP = { ...LIT, rad: true, wach: true }, RUNNING = { ...WITH_PIP, zahnrad: true };
const WIDE_VIEW = [[.5, 6.4, 17.5], [.4, 2.5, -1]], AT_TREE = { x: -7, z: 10.5, yaw: .5 }, IN_ROOM = { x: -.6, z: 1.6, yaw: .2 };

// Paulas Baum erlischt: [Sekunde, Helligkeit]. Zweimal bäumt sich das Licht auf, dann ist es weg. Nie mehr als zwei Wechsel je Sekunde, das schont empfindliche Augen.
const WARNING = [[0, 1], [2.3, 1], [2.36, .3], [2.75, .95], [3.5, 1], [3.56, .15], [4.1, .7], [4.6, 1]];
const LAST_FIGHT = [[0, 1], [.5, 1], [.56, .2], [1, .85], [1.45, .8], [1.5, .1], [2.1, 1], [2.55, .95], [2.62, .3], [3.2, .55], [3.3, .12], [3.85, 1], [4.3, 1], [4.75, 0]], OUT = 4.3;
const TREE_VIEW = [[14, 6, 33], [2, 9, 0]], TREE_CLOSE = [[11, 4.6, 27], [2, 8.4, 0]], TREE_DARK = [[13, 5, 31], [3, 7, 0]];

export const STEPS = [
  { id: 'titel', ort: 'wald', warten: true, titel: true, dauer: 40, kamera: [[[-9, 7, 38], [-3, 10.5, 0]], [[8, 6, 36], [-2, 10.5, 0]]], lage: { stunde: 18.7, leuchten: 1, wasser: 1, licht: 0 } },
  { id: 'wald', kapitel: true, ort: 'wald', satz: [1.4, 'wald_1', 1, 'wald_2', .9, 'wald_3'], auf: 'black', kamera: [[[20, 21, 34], [-10, 6, -14]], [[3, 15, 22], [-27, 9, -36]]], lage: { stunde: [17, 17.6], leuchten: 1, wasser: 1, licht: 0 } },
  { id: 'leuchten', ort: 'wald', satz: [.6, 'leuchten_1', 1, 'leuchten_2', 1.2, 'leuchten_3'], auf: 'black', kamera: [[[-9, 3.6, 21], [-22, 6, 2]], [[-13, 5, 13], [-24, 7, -8]]], lage: { stunde: [17.8, 19.5], leuchten: 1, wasser: 1, licht: 0 } },
  { id: 'baum', ort: 'wald', satz: [.8, 'baum_1', .7, 'baum_2'], kamera: [[[4, 3, 21], [0, 11, 0]], TREE_VIEW], lage: { stunde: 19.5, leuchten: 1, wasser: 1, licht: 0 } },
  { id: 'flackern', ort: 'wald', satz: [.3, 'flackern_1', 1.7, 'flackern_2'], dauer: 5.6, kamera: [TREE_VIEW, TREE_CLOSE], toene: [[2.3, 'zischen', { laut: .4 }], [3.5, 'zischen', { laut: .7 }]], lage: { stunde: 19.6, leuchten: { kurve: WARNING }, wasser: 1, licht: 0 } },
  { id: 'erlischt', ort: 'wald', stille: true, dauer: 8, kamera: [TREE_CLOSE, TREE_DARK], toene: [[.5, 'zischen', { laut: .7 }], [1.45, 'zischen', { laut: .9 }], [2.55, 'zischen', { laut: .8 }], [3.2, 'zischen', { laut: 1 }], [OUT, 'erloeschen']],
    lage: { stunde: 19.7, leuchten: { kurve: LAST_FIGHT }, wasser: { kurve: [[0, 1], [OUT, 1], [8, .1]] }, licht: 0, funken: { kurve: [[0, -1], [OUT, 0], [8, 8 - OUT]] } } },
  { id: 'dunkel', ort: 'wald', stille: true, satz: [.4, 'dunkel_1', 1.6, 'dunkel_2', .6], ab: 'black', kamera: [TREE_DARK, [[13.5, 3.4, 27], [6, 4, 0]]], lage: { ...EVENING, stunde: 19.7, licht: 0 } },
  { id: 'paula', ort: 'wald', satz: [.8, 'paula_1', .7, 'paula_2', .8, 'paula_3'], auf: 'black', kamera: [[[2, 3.4, 26], [-8.5, 2.6, 8]], [[-1.5, 3, 20.5], [-7.6, 2.4, 9]]], paula: { ...AT_TREE, yaw: .5, gesicht: 'neutral' }, lage: { ...EVENING, stunde: 18.9, licht: 0 } },
  { id: 'wurzel', tusch: 'geheimnis', ort: 'wald', satz: ['wurzel_1', 1, 'wurzel_2', .8, 'wurzel_3'], kamera: [[[3, 5, 27], [-3, 3.5, 4]], [[1, 3.6, 21], [-2.4, 2.4, 5]]], paula: { ...AT_TREE, yaw: 2.2, gesicht: 'ueberrascht' }, lage: { ...EVENING, licht: { kurve: [[0, 0], [2.5, 1]] } } },
  { id: 'hin', ort: 'wald', aufgabe: { art: 'gehen', ziel: 'hoehle' }, kamera: [[[1, 5.2, 23], [-2, 2.4, 4]]], paula: { ...AT_TREE, yaw: 2.2 }, lage: EVENING },
  { id: 'rutsch', ort: 'wald', dauer: 3.4, ton: 'wirbel', wirbel: true, beben: .05, ab: 'black', kamera: [[[1, 5.2, 23], [-2, 2.4, 4]], [[.2, 3, 14.5], [0, 2, 4]]], paula: { x: 0, z: 6.4, yaw: Math.PI, pose: 'schweben', gesicht: 'ueberrascht', nach: [0, 4.1] }, lage: { ...EVENING, licht: [1, .8] } },
  { id: 'plumps', kapitel: true, ort: 'werkstatt', dauer: 3.4, ton: 'plumps', satz: [2.2, 'plumps_1', .8, 'plumps_2'], auf: 'black', kamera: [[[.2, 5, 14], [-.4, 2.8, 0]], [[.2, 5.2, 14.5], [-.4, 3, 0]]], paula: { ...IN_ROOM, pose: 'plumpsen', fall: true }, lage: DARK },
  { id: 'lampe', ort: 'werkstatt', aufgabe: { art: 'tippen', ziel: 'lampe', ton: 'klick' }, kamera: [[[.2, 5.2, 14.5], [-.4, 3, 0]]], paula: { ...IN_ROOM, pose: 'nachdenken' }, lage: DARK },
  { id: 'werkstatt', tusch: 'staunen', ort: 'werkstatt', satz: ['werkstatt_1', .8, 'werkstatt_2'], dauer: 5.5, kamera: [[[.2, 5.2, 14.5], [-.4, 3, 0]], WIDE_VIEW], paula: { ...IN_ROOM, pose: 'jubeln' }, lage: LIT },
  { id: 'spuren', ort: 'werkstatt', satz: [.8, 'spuren_1', .5], kamera: [[[-3.4, 3.4, 6.4], [-8.4, 1.6, 2.6]], [[-4.6, 2.7, 4.8], [-8.4, 1.3, 2.2]]], paula: { geht: true, x: .6, z: -2, yaw: 3.6, pose: 'nachdenken' }, lage: LIT },
  { id: 'plan', ort: 'werkstatt', satz: [.5, 'spuren_2', 1.2, 'spuren_3', .8], kamera: [[[-.6, 4.4, .6], [-2.6, 2, -5]], [[1.4, 4.6, 6], [-.6, 2.4, -5]]], paula: { x: .6, z: -2, yaw: 3.6, pose: 'nachdenken' }, lage: LIT },
  { id: 'schlaeft', kapitel: true, ort: 'werkstatt', satz: [.4, 'schlaeft_1', 1.2, 'schlaeft_2', .9, 'schlaeft_3'], kamera: [WIDE_VIEW, [[-3.2, 3.4, 8], [-4.6, 1.3, -1.4]]], paula: { geht: true, x: -1.9, z: -.6, yaw: -1.3, gesicht: 'ueberrascht' }, lage: LIT },
  { id: 'rad', ort: 'werkstatt', aufgabe: { art: 'ziehen', ding: 'wheel', ziel: 'pip', ton: 'klack' }, kamera: [[[-.6, 5, 13.6], [-1, 1.6, 0]]], paula: { geht: true, x: -1.9, z: -.6, yaw: .4 }, lage: LIT },
  { id: 'pip', tusch: 'froh', ort: 'werkstatt', satz: ['pip_1', .6, 'pip_2', 1, 'pip_3'], ton: 'piep', huepfen: true, kamera: [[[-.6, 5, 13.6], [-1, 1.6, 0]], [[-2.6, 2.8, 7], [-3.9, 1.7, -1.2]]], paula: { geht: true, x: -2.3, z: -1, yaw: .2, pose: 'jubeln' }, lage: WITH_PIP },
  { id: 'fragen', ort: 'werkstatt', satz: [.5, 'pip_4', 1.2], toene: [[.1, 'piep']], kamera: [[[-2.6, 2.8, 7], [-3.9, 1.7, -1.2]], [[-1.8, 2.6, 6.4], [-3.6, 1.6, -1.2]]], paula: { x: -2.3, z: -1, yaw: -1, pose: 'nachdenken' }, lage: WITH_PIP },
  { id: 'maschine', kapitel: true, ort: 'werkstatt', satz: [.4, 'maschine_1', .9, 'maschine_2', .8], kamera: [[[-1, 4, 11], [0, 2.4, -2]], [[3.2, 4.4, 9], [4, 4, -4]]], paula: { geht: true, x: 1.1, z: .4, yaw: 2.6, gesicht: 'ueberrascht' }, lage: WITH_PIP },
  { id: 'uhr', ort: 'werkstatt', satz: [.4, 'maschine_3', 1.1, 'maschine_4'], kamera: [[[3.4, 5.4, 3.4], [3.6, 6.3, -4.6]], [[3.6, 4.6, 8], [4.8, 3, -3]]], paula: { x: 1.1, z: .4, yaw: 2.6, pose: 'nachdenken' }, lage: WITH_PIP },
  { id: 'zahnrad', ort: 'werkstatt', aufgabe: { art: 'ziehen', ding: 'gear', ziel: 'zapfen', ton: 'zahnrad' }, kamera: [[[2.6, 5, 11], [2.7, 2.4, -3]]], paula: { geht: true, x: .7, z: -1.6, yaw: .6 }, lage: WITH_PIP },
  { id: 'laeuft', tusch: 'tusch', ort: 'werkstatt', satz: ['laeuft_1', .8, 'laeuft_2', 1, 'laeuft_3'], kamera: [[[2.6, 5, 11], [2.7, 2.4, -3]], [[3.6, 4.6, 10], [4.8, 2.7, -3]]], paula: { geht: true, x: .7, z: -1.6, yaw: 1, gesicht: 'froehlich' }, lage: RUNNING },
  { id: 'hebel', ort: 'werkstatt', aufgabe: { art: 'tippen', ziel: 'hebel', ton: 'hebel' }, kamera: [[[3.6, 4.6, 10], [4.8, 2.7, -3]]], paula: { geht: true, x: .7, z: -1.6, yaw: 1, gesicht: 'froehlich' }, lage: RUNNING },
  // Der erste Zeitsprung: Alles beginnt zu schweben, die Uhr läuft rückwärts, dann zieht das Tor sie hinein.
  { id: 'zeit', ort: 'werkstatt', satz: [1.8, 'zeit_1', 1, 'zeit_2', .8], ton: 'anlaufen', ab: 'white', uhr: [0, .35], beben: .06, schweben: 1.5, kamera: [[[3.6, 4.6, 10], [4.2, 3.6, -3]], [[3.6, 4.2, 2.4], [3.6, 4.1, -4.6]]], paula: { x: 1.2, z: -1.6, yaw: 2.4, pose: 'schweben' }, lage: { ...RUNNING, hebel: 1, kraft: 1 } },
  { id: 'reise', ort: 'zeitstrom', satz: [1.2, 'reise_1', .8, 'reise_2', 1, 'reise_3', 1.6], ton: 'sprung', auf: 'white', ab: 'white', uhr: [.35, 1], beben: .09, kamera: [[[0, .4, 9], [0, .4, -10]], [[0, .2, 6.4], [0, .5, -10]]], paula: { yaw: .3, pose: 'schweben' } },
  { id: 'steinzeit', kapitel: true, tusch: 'ankunft', ort: 'tal', satz: ['steinzeit_1', 1.1, 'steinzeit_2', 1, 'steinzeit_3', 1.2, 'steinzeit_4'], stempel: true, auf: 'white', kamera: [[[-30, 14, 26], [0, 3, -8]], [[-10, 12, 25], [0, 1.6, -3]]] },
  { id: 'bruecke', ort: 'tal', satz: [.4, 'bruecke_1', .8, 'bruecke_2'], ab: 'black', kamera: [[[-10, 12, 25], [0, 1.6, -3]], [[4, 9, 24], [-1, 0, 0]]] },
];
export const LINES = STEPS.flatMap(({ satz }) => idsOf(satz));
export const TASKS = STEPS.filter(({ aufgabe }) => aufgabe).map(({ id }) => id);
// Namen der Kapitel stehen als kapitel_… in texts.js.
export const CHAPTERS = STEPS.filter(({ kapitel }) => kapitel).map(({ id }) => id);
// Das Kapitel, zu dem ein Schritt gehört. Ohne Schritt läuft das Spiel im Tal, also das letzte. Das Titelbild gehört zu keinem.
export function chapterAt(id) {
  if (id === null) return CHAPTERS.at(-1);
  return STEPS.slice(0, STEPS.findIndex((step) => step.id === id) + 1).findLast(({ kapitel }) => kapitel)?.id ?? null;
}
