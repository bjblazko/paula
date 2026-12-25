// Alle Texte, die Spielerinnen sehen, auf Deutsch und Englisch. Das Studio ist ein Werkzeug und bleibt deutsch.
export const TEXTS = {
  de: {
    drive: 'Losgehen', rebuild: 'Umbauen', undo: 'Rückgängig', example: 'Beispiel', camera: 'Kamera', cameraBuild: 'Bauen', cameraDrive: 'Mitlaufen', forces: 'Kräfte', on: 'An', off: 'Aus', language: 'Sprache',
    scene: 'Spielszene mit Paula und Pip',
    bauen: 'Baue eine Brücke! Zieh von Punkt zu Punkt für einen Balken. Antippen entfernt ihn.',
    fahrt: 'Linie: Der Balken wird gedrückt. Gestrichelt: Er wird gezogen. Dick heißt viel Kraft.',
    platsch: 'Platsch! Nichts ist verloren. Umbauen und noch mal.',
    geschafft: 'Drüben! Tippe auf den Boden, dann läuft Paula dorthin. Pip kommt mit.',
    dropBall: 'Kugel los',
    kugelbahn: 'Baue der Kugel einen Weg bis zur Glocke! Zieh mit der Maus oder dem Finger von Punkt zu Punkt, zum Beispiel entlang der gestrichelten Linie.',
    kugelprobe: 'Probier es aus: „Kugel los“! Fällt sie daneben, leg noch eine Latte. Antippen nimmt eine Latte weg.',
    kling: 'Kling! Die Kugel hat die Glocke getroffen.',
    werkstatt: 'Zu Hause in der Werkstatt. Tippe auf den Boden, dann läuft Paula dorthin.',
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
    loading: 'Der Wald wächst ...', menu: 'Menü', chapters: 'Kapitel', previousChapter: 'Voriges Kapitel', nextChapter: 'Nächstes Kapitel', back: 'Zurück', close: 'Schließen', cancel: 'Abbrechen', resume: 'Weiterspielen', settings: 'Einstellungen', savegame: 'Spielstand', about: 'Über das Spiel',
    kapitel_wald: 'Wald', kapitel_plumps: 'Werkstatt', kapitel_schlaeft: 'Pip', kapitel_maschine: 'Zeitmaschine', kapitel_steinzeit: 'Steinzeit',
    jumpTo: 'Springen zu:', jumpHint: 'Deine Brücke kann so bleiben, oder du fängst ganz neu an.', jumpKeep: 'Springen', jumpReset: 'Springen und alles zurücksetzen',
    quality: 'Bild', qualityAuto: 'Automatisch', qualityHigh: 'Schön', qualityFast: 'Schnell', daytime: 'Tageszeit im Tal', morning: 'Morgen', noon: 'Mittag', evening: 'Abend', night: 'Nacht',
    weather: 'Wetter im Tal', sunny: 'Sonne', cloudy: 'Wolken', rain: 'Regen', storm: 'Gewitter', fog: 'Nebel', snow: 'Schnee', devMode: 'Entwicklermodus',
    saveHint: 'Deine Brücke wird von selbst auf diesem Gerät gespeichert.', saveToFile: 'Als Datei sichern', loadFromFile: 'Aus Datei laden', resetAll: 'Alles zurücksetzen', saveLoaded: 'Geladen!', saveWrong: 'Das ist kein Spielstand. Es wurde nichts geändert.', saveReset: 'Alles steht wieder am Anfang. Mit „Rückgängig“ kommt deine Brücke zurück.',
    aboutGame: 'Ein Spiel zum Bauen, Tüfteln und Ausprobieren. Ohne Werbung, ohne Käufe, ohne Anmeldung.',
    aboutMade: 'Von Timo Böwing. Die gemalte Figur und die Stimme sind mit künstlicher Intelligenz erzeugt.',
    privacy: 'Datenschutz',
    privacyLocal: 'Das Spiel sendet nichts über dich. Spielstand und Einstellungen bleiben in deinem Browser. Löschst du dort die Daten der Seite, sind auch sie weg.',
    privacyHost: 'Die Webseite liegt bei GitHub Pages. Beim Aufruf erhält GitHub (GitHub B.V., Niederlande, und GitHub, Inc., USA) deine IP-Adresse und speichert sie aus Sicherheitsgründen. Grundlage ist das berechtigte Interesse an einer sicheren Webseite (Art. 6 Abs. 1 f DSGVO). Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung und Widerspruch und kannst dich bei einer Aufsichtsbehörde beschweren. Verantwortlich ist, wer im Impressum steht.',
    legal: 'Lizenz und Links',
    aboutLicense: 'Der Programmcode steht unter der Apache-Lizenz 2.0. Bilder, Stimme und die Figur Paula gehören nicht dazu. Das Spiel ist kostenlos und kommt ohne Gewähr, soweit das Gesetz es erlaubt.',
    imprint: 'Impressum', githubPrivacy: 'Datenschutz bei GitHub (Englisch)', sourceCode: 'Quellcode', thanks: 'Danke', thanksHint: 'Diese freien Bibliotheken stecken im Spiel:',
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
    bauen: 'Build a bridge! Drag from dot to dot for a beam. Tap a beam to remove it.',
    fahrt: 'Solid line: the beam is pushed. Dashed: it is pulled. Thick means a strong force.',
    platsch: 'Splash! Nothing is lost. Rebuild and try again.',
    geschafft: 'You made it! Tap the ground and Paula walks there. Pip will follow.',
    dropBall: 'Drop a ball',
    kugelbahn: 'Build the ball a path to the bell! Drag with the mouse or your finger from dot to dot, for example along the dashed line.',
    kugelprobe: 'Try it: “Drop a ball”! If it misses, lay another slat. Tap a slat to remove it.',
    kling: 'Ding! The ball rang the bell.',
    werkstatt: 'At home in the workshop. Tap the ground and Paula walks there.',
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
    loading: 'The forest is growing ...', menu: 'Menu', chapters: 'Chapters', previousChapter: 'Previous chapter', nextChapter: 'Next chapter', back: 'Back', close: 'Close', cancel: 'Cancel', resume: 'Keep playing', settings: 'Settings', savegame: 'Saved game', about: 'About the game',
    kapitel_wald: 'Forest', kapitel_plumps: 'Workshop', kapitel_schlaeft: 'Pip', kapitel_maschine: 'Time machine', kapitel_steinzeit: 'Stone Age',
    jumpTo: 'Jump to:', jumpHint: 'You can keep your bridge, or start all over.', jumpKeep: 'Jump', jumpReset: 'Jump and reset everything',
    quality: 'Picture', qualityAuto: 'Automatic', qualityHigh: 'Pretty', qualityFast: 'Fast', daytime: 'Time of day in the valley', morning: 'Morning', noon: 'Noon', evening: 'Evening', night: 'Night',
    weather: 'Weather in the valley', sunny: 'Sun', cloudy: 'Clouds', rain: 'Rain', storm: 'Storm', fog: 'Fog', snow: 'Snow', devMode: 'Developer mode (German)',
    saveHint: 'Your bridge is saved on this device all by itself.', saveToFile: 'Save as a file', loadFromFile: 'Load from a file', resetAll: 'Reset everything', saveLoaded: 'Loaded!', saveWrong: 'This is not a saved game. Nothing was changed.', saveReset: 'Everything is back at the start. “Undo” brings your bridge back.',
    aboutGame: 'A game about building, tinkering and trying things out. No ads, no purchases, no account.',
    aboutMade: 'By Timo Böwing. The painted character and the voice were made with artificial intelligence.',
    privacy: 'Privacy',
    privacyLocal: 'The game sends nothing about you. Your saved game and settings stay in your browser. If you delete the data of this site there, they are gone too.',
    privacyHost: 'This website is hosted on GitHub Pages. When you open it, GitHub (GitHub B.V., Netherlands, and GitHub, Inc., USA) receives your IP address and stores it for security purposes. The legal basis is the legitimate interest in a secure website (Art. 6(1)(f) GDPR). You have the right of access, rectification, erasure, restriction and objection, and you can complain to a supervisory authority. The person named in the imprint is responsible.',
    legal: 'License and links',
    aboutLicense: 'The program code is licensed under the Apache License 2.0. The pictures, the voice and the character Paula are not part of it. The game is free and comes without warranty, as far as the law allows.',
    imprint: 'Imprint', githubPrivacy: 'Privacy at GitHub', sourceCode: 'Source code', thanks: 'Thanks', thanksHint: 'These free libraries are part of the game:',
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

const STORE = 'paula-sprache';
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
