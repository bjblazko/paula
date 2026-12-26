// Das Drehbuch: eine Liste von Schritten. Ein Schritt ist entweder Film (läuft ab) oder Aufgabe (wartet auf die Spielerin).
//   ort       wald, werkstatt oder tal
//   satz      Kennung in texts.js (satz_…) und Name der Tondatei
//   dauer     Mindestlänge in Sekunden; ein gesprochener Satz verlängert sie
//   kamera    [Ort, Blickziel] am Anfang und am Ende
//   paula     wo sie steht, wohin sie sich dreht, was sie tut; geht: sie läuft vom letzten Platz dorthin
//   lage      Zustand des Ortes; Zahlenpaare laufen während des Films von a nach b; leuchten unter 0 heißt: schon vor dem Ende dunkel
//   tusch     großer Moment der Musik am Anfang (FANFARES in klang/komponist.js); der Satz wartet so lange
//   aufgabe   tippen, ziehen oder gehen, mit Namen des Ziels
//   auf, ab   Aufblenden am Anfang und Abblenden am Ende: Farbe
const EVENING = { stunde: 19.6, leuchten: 0, wasser: 0, licht: 1 };
const DARK = { lampe: 0, rad: false, wach: false, zahnrad: false, hebel: 0, kraft: 0 }, LIT = { ...DARK, lampe: 1 }, WITH_PIP = { ...LIT, rad: true, wach: true }, RUNNING = { ...WITH_PIP, zahnrad: true };
const WIDE_VIEW = [[.5, 6.4, 17.5], [.4, 2.5, -1]], AT_TREE = { x: -7, z: 10.5, yaw: .5 }, IN_ROOM = { x: -.6, z: 1.6, yaw: .2 };

export const STEPS = [
  { id: 'titel', ort: 'wald', warten: true, titel: true, dauer: 40, kamera: [[[-9, 7, 38], [-3, 10.5, 0]], [[8, 6, 36], [-2, 10.5, 0]]], lage: { stunde: 18.7, leuchten: 1, wasser: 1, licht: 0 } },
  { id: 'wald', kapitel: true, ort: 'wald', satz: 'wald', dauer: 6.5, auf: 'black', kamera: [[[20, 21, 34], [-10, 6, -14]], [[3, 15, 22], [-27, 9, -36]]], lage: { stunde: [17.2, 17.5], leuchten: 1, wasser: 1, licht: 0 } },
  { id: 'leuchten', ort: 'wald', satz: 'leuchten', dauer: 6, auf: 'black', kamera: [[[-9, 3.6, 21], [-22, 6, 2]], [[-13, 5, 13], [-24, 7, -8]]], lage: { stunde: 19.4, leuchten: 1, wasser: 1, licht: 0 } },
  { id: 'dunkel', ort: 'wald', satz: 'dunkel', dauer: 7, kamera: [[[14, 6, 33], [2, 9, 0]], [[13, 5, 27], [3, 7, 0]]], lage: { stunde: 19.6, leuchten: [1.1, -.5], wasser: [1, 0], licht: 0 } },
  { id: 'paula', ort: 'wald', satz: 'paula', dauer: 6, kamera: [[[2, 3.4, 26], [-8.5, 2.6, 8]], [[-1.5, 3, 20.5], [-7.6, 2.4, 9]]], paula: { ...AT_TREE, yaw: .5, pose: 'tuefteln' }, lage: { ...EVENING, stunde: 18.9, licht: 0 } },
  { id: 'wurzel', tusch: 'geheimnis', ort: 'wald', satz: 'wurzel', dauer: 6, kamera: [[[3, 5, 27], [-3, 3.5, 4]], [[1, 3.6, 21], [-2.4, 2.4, 5]]], paula: { ...AT_TREE, yaw: 2.2, gesicht: 'ueberrascht' }, lage: { ...EVENING, licht: [0, 1] } },
  { id: 'hin', ort: 'wald', aufgabe: { art: 'gehen', ziel: 'hoehle' }, kamera: [[[1, 5.2, 23], [-2, 2.4, 4]]], paula: { ...AT_TREE, yaw: 2.2 }, lage: EVENING },
  { id: 'rutsch', ort: 'wald', dauer: 1.5, ab: 'black', kamera: [[[1, 5.2, 23], [-2, 2.4, 4]], [[.3, 2.4, 11], [0, 1.4, 4]]], paula: { x: 0, z: 5.4, yaw: Math.PI, pose: 'ducken', nach: [0, 3.2] }, lage: EVENING },
  { id: 'plumps', kapitel: true, ort: 'werkstatt', dauer: 3.4, ton: 'plumps', auf: 'black', kamera: [[[.2, 5, 14], [-.4, 2.8, 0]], [[.2, 5.2, 14.5], [-.4, 3, 0]]], paula: { ...IN_ROOM, pose: 'plumpsen', fall: true }, lage: DARK },
  { id: 'lampe', ort: 'werkstatt', aufgabe: { art: 'tippen', ziel: 'lampe', ton: 'klick' }, kamera: [[[.2, 5.2, 14.5], [-.4, 3, 0]]], paula: { ...IN_ROOM, gesicht: 'gruebeln' }, lage: DARK },
  { id: 'werkstatt', tusch: 'staunen', ort: 'werkstatt', satz: 'werkstatt', dauer: 5.5, kamera: [[[.2, 5.2, 14.5], [-.4, 3, 0]], WIDE_VIEW], paula: { ...IN_ROOM, pose: 'jubeln' }, lage: LIT },
  { id: 'schlaeft', kapitel: true, ort: 'werkstatt', satz: 'schlaeft', dauer: 5, kamera: [WIDE_VIEW, [[-3.2, 3.4, 8], [-4.6, 1.3, -1.4]]], paula: { geht: true, x: -1.9, z: -.6, yaw: -1.3, gesicht: 'ueberrascht' }, lage: LIT },
  { id: 'rad', ort: 'werkstatt', aufgabe: { art: 'ziehen', ding: 'wheel', ziel: 'pip', ton: 'klack' }, kamera: [[[-.6, 5, 13.6], [-1, 1.6, 0]]], paula: { geht: true, x: -1.9, z: -.6, yaw: .4 }, lage: LIT },
  { id: 'pip', tusch: 'froh', ort: 'werkstatt', satz: 'pip', dauer: 4.2, ton: 'piep', huepfen: true, kamera: [[[-.6, 5, 13.6], [-1, 1.6, 0]], [[-2.6, 2.8, 7], [-3.9, 1.7, -1.2]]], paula: { geht: true, x: -2.3, z: -1, yaw: .2, pose: 'jubeln' }, lage: WITH_PIP },
  { id: 'maschine', kapitel: true, ort: 'werkstatt', satz: 'maschine', dauer: 5, kamera: [[[-1, 4, 11], [0, 2.4, -2]], [[3.4, 4, 9], [4.6, 2.7, -3]]], paula: { geht: true, x: 1.1, z: .4, yaw: 2.6, gesicht: 'gruebeln' }, lage: WITH_PIP },
  { id: 'zahnrad', ort: 'werkstatt', aufgabe: { art: 'ziehen', ding: 'gear', ziel: 'zapfen', ton: 'zahnrad' }, kamera: [[[2.6, 5, 11], [2.7, 2.4, -3]]], paula: { geht: true, x: .7, z: -1.6, yaw: .6 }, lage: WITH_PIP },
  { id: 'hebel', tusch: 'tusch', ort: 'werkstatt', aufgabe: { art: 'tippen', ziel: 'hebel', ton: 'hebel' }, kamera: [[[3.6, 4.6, 10], [4.8, 2.7, -3]]], paula: { geht: true, x: .7, z: -1.6, yaw: 1, gesicht: 'froehlich' }, lage: RUNNING },
  { id: 'zeit', ort: 'werkstatt', satz: 'zeit', dauer: 5, ton: 'sprung', ab: 'white', kamera: [[[3.6, 4.6, 10], [4.2, 2.9, -3]], [[3.6, 3.2, 2], [3.6, 3.1, -4.6]]], paula: { geht: true, x: 1.4, z: -1.6, yaw: 2.4, pose: 'jubeln' }, lage: { ...RUNNING, hebel: 1, kraft: 1 } },
  { id: 'steinzeit', kapitel: true, tusch: 'ankunft', ort: 'tal', satz: 'steinzeit', dauer: 7, auf: 'white', ab: 'black', kamera: [[[-30, 14, 26], [0, 3, -8]], [[4, 9, 24], [-1, 0, 0]]] },
];
export const LINES = STEPS.flatMap(({ satz }) => satz ?? []);
export const TASKS = STEPS.filter(({ aufgabe }) => aufgabe).map(({ id }) => id);
// Namen der Kapitel stehen als kapitel_… in texts.js.
export const CHAPTERS = STEPS.filter(({ kapitel }) => kapitel).map(({ id }) => id);
// Das Kapitel, zu dem ein Schritt gehört. Ohne Schritt läuft das Spiel im Tal, also das letzte. Das Titelbild gehört zu keinem.
export function chapterAt(id) {
  if (id === null) return CHAPTERS.at(-1);
  return STEPS.slice(0, STEPS.findIndex((step) => step.id === id) + 1).findLast(({ kapitel }) => kapitel)?.id ?? null;
}
