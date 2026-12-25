// Alle Texte, die Spielerinnen sehen, auf Deutsch und Englisch. Das Studio ist ein Werkzeug und bleibt deutsch.
export const TEXTS = {
  de: {
    drive: 'Losgehen', rebuild: 'Umbauen', undo: 'Rückgängig', example: 'Beispiel', camera: 'Kamera', cameraBuild: 'Bauen', cameraDrive: 'Mitlaufen', forces: 'Kräfte', on: 'An', off: 'Aus', language: 'Sprache',
    scene: 'Spielszene mit Paula und Pip',
    bauen: 'Baue eine Brücke, die Paula und Pip trägt! Zieh von Punkt zu Punkt für einen Balken, Antippen entfernt ihn. Dann „Losgehen“.',
    fahrt: 'Durchgezogene Linie: Balken wird gedrückt. Gestrichelt: Balken wird gezogen. Je dicker, desto mehr Kraft.',
    platsch: 'Platsch! Nichts ist verloren. Umbauen und noch mal.',
    geschafft: 'Drüben! Lauf mit den Pfeiltasten oder WASD weiter und sieh dich um, Pip kommt mit. Kamera wechseln mit C.',
    dropBall: 'Kugel los',
    kugelbahn: 'Baue der Kugel einen Weg bis zur Glocke! Zieh mit der Maus oder dem Finger von Punkt zu Punkt, zum Beispiel entlang der gestrichelten Linie.',
    kugelprobe: 'Probier es aus: „Kugel los“! Fällt sie daneben, leg noch eine Latte. Antippen nimmt eine Latte weg.',
    kling: 'Kling! Die Kugel hat die Glocke getroffen.',
    werkstatt: 'Zu Hause in der Werkstatt. Laufen mit Pfeiltasten oder WASD.',
    titel: 'Wald Magasti',
    untertitel: 'Prinzessin Paulas Zeit-Werkstatt',
    begin: 'Geschichte beginnen',
    toValley: 'Direkt ins Tal',
    skip: 'Überspringen',
    voice: 'Stimme',
    aufgabe_hin: 'Tippe auf das Licht!',
    aufgabe_lampe: 'Tippe auf die Lampe!',
    aufgabe_rad: 'Zieh das pinke Rad zum Roboter!',
    aufgabe_zahnrad: 'Zieh das Zahnrad an die Maschine!',
    aufgabe_hebel: 'Tippe auf den Hebel!',
    satz_wald: 'Weit hinter den Hügeln liegt der Wald Magasti.',
    satz_leuchten: 'Seine alten Bäume leuchten bei Nacht. Das war schon immer so.',
    satz_dunkel: 'Doch eines Abends ging ein Licht aus. Und der Bach wurde still.',
    satz_paula: 'Prinzessin Paula könnte jetzt im Schloss sitzen. Aber Paula baut lieber Sachen.',
    satz_wurzel: 'Und an diesem Abend entdeckte sie etwas. Tief unter einer Wurzel.',
    satz_werkstatt: 'Eine Werkstatt! Wer hat hier wohl gebaut?',
    satz_schlaeft: 'Da schläft ja jemand. Ihm fehlt ein Rad.',
    satz_pip: 'Das ist Pip.',
    satz_maschine: 'Und diese Maschine? Ihr fehlt ein Zahnrad.',
    satz_zeit: 'Die Werkstatt kann durch die Zeit reisen!',
    satz_steinzeit: 'Willkommen in der Steinzeit. Oh, diese Brücke sieht aber wackelig aus.',
  },
  en: {
    drive: 'Go', rebuild: 'Rebuild', undo: 'Undo', example: 'Example', camera: 'Camera', cameraBuild: 'Build', cameraDrive: 'Follow', forces: 'Forces', on: 'On', off: 'Off', language: 'Language',
    scene: 'Game scene with Paula and Pip',
    bauen: 'Build a bridge that carries Paula and Pip! Drag from dot to dot for a beam, tap a beam to remove it. Then press “Go”.',
    fahrt: 'Solid line: the beam is being pushed. Dashed: the beam is being pulled. The thicker the line, the stronger the force.',
    platsch: 'Splash! Nothing is lost. Rebuild and try again.',
    geschafft: 'You made it! Keep walking with the arrow keys or WASD and look around, Pip will follow. Press C to switch the camera.',
    dropBall: 'Drop a ball',
    kugelbahn: 'Build the ball a path to the bell! Drag with the mouse or your finger from dot to dot, for example along the dashed line.',
    kugelprobe: 'Try it: “Drop a ball”! If it misses, lay another slat. Tap a slat to remove it.',
    kling: 'Ding! The ball rang the bell.',
    werkstatt: 'At home in the workshop. Walk with the arrow keys or WASD.',
    titel: 'Magasti Forest',
    untertitel: "Princess Paula's Time Workshop",
    begin: 'Start the story',
    toValley: 'Go to the valley',
    skip: 'Skip',
    voice: 'Voice (German)',
    aufgabe_hin: 'Tap the light!',
    aufgabe_lampe: 'Tap the lamp!',
    aufgabe_rad: 'Drag the pink wheel to the robot!',
    aufgabe_zahnrad: 'Drag the gear to the machine!',
    aufgabe_hebel: 'Tap the lever!',
    satz_wald: 'Far beyond the hills lies the forest of Magasti.',
    satz_leuchten: 'Its old trees glow at night. They always have.',
    satz_dunkel: 'But one evening, a light went out. And the brook fell silent.',
    satz_paula: 'Princess Paula could be sitting in the castle right now. But Paula would rather build things.',
    satz_wurzel: 'And that evening, she discovered something. Deep beneath a root.',
    satz_werkstatt: 'A workshop! Who could have built this?',
    satz_schlaeft: 'Somebody is asleep here. A wheel is missing.',
    satz_pip: 'This is Pip.',
    satz_maschine: 'And this machine? It is missing a gear.',
    satz_zeit: 'The workshop can travel through time!',
    satz_steinzeit: 'Welcome to the Stone Age. Oh, that bridge looks wobbly.',
  },
};
export const chooseLanguage = (wanted, system = []) => [wanted, ...system.map((l) => l.slice(0, 2))].find((l) => Object.hasOwn(TEXTS, l ?? '')) ?? 'en';

const STORE = 'wald-magasti-sprache';
const remembered = () => { try { return localStorage.getItem(STORE); } catch { return null; } };
let language = chooseLanguage(remembered(), globalThis.navigator?.languages);
export const text = (key) => TEXTS[language][key];
export const currentLanguage = () => language;

export function setLanguage(next) {
  language = chooseLanguage(next);
  try { localStorage.setItem(STORE, language); } catch { /* privater Modus: gilt bis zum Neuladen */ }
}

export function translatePage(root = document) {
  document.documentElement.lang = language;
  for (const el of root.querySelectorAll('[data-text]')) el.textContent = text(el.dataset.text);
  for (const el of root.querySelectorAll('[data-label]')) el.setAttribute('aria-label', text(el.dataset.label));
}
