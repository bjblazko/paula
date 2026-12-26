// Lyras Stimme auf Deutsch und Englisch.
import { fileUrl } from '../technik/files.js';
import { output, say } from '../klang/klang.js';

const STORE = 'paula-stimme';
const remembered = () => { try { return localStorage.getItem(STORE) !== 'aus'; } catch { return true; } };

// getLanguage: Sprache des Spiels. Geladen wird nur die Sprache, die gebraucht wird.
export function createVoice(ids, getLanguage) {
  const files = new Map(), clips = new Map(), ready = new Map();
  let on = remembered(), playing = null;

  function fetchAll(language) {
    if (!files.has(language)) files.set(language, ids.map((id) => fetch(fileUrl(`assets/stimme/${language}/${id}.mp3`)).then((answer) => answer.arrayBuffer()).catch(() => null)));
    return files.get(language);
  }
  async function decode(out, language) {
    const wanted = fetchAll(language);
    await Promise.all(ids.map(async (id, i) => {
      try { clips.set(`${language}/${id}`, await out.decodeAudioData(await wanted[i])); } catch (error) { console.warn(`Stimme ${language}/${id} fehlt: ${error.message}`); }
    }));
  }
  // Muss aus einem Klick heraus beginnen, sonst bleibt der Ton stumm.
  function prepare() {
    const out = output(), language = getLanguage();
    if (!out) return Promise.resolve();
    if (!ready.has(language)) ready.set(language, decode(out, language));
    return ready.get(language);
  }
  function stop() { playing?.(); playing = null; }
  const clipOf = (id) => (on ? clips.get(`${getLanguage()}/${id}`) : null);
  fetchAll(getLanguage()); // schon während des Titelbilds, damit es nach dem Klick sofort losgeht

  return {
    get on() { return on; },
    set on(value) { on = value; if (!on) stop(); try { localStorage.setItem(STORE, on ? 'an' : 'aus'); } catch { /* privater Modus: gilt bis zum Neuladen */ } },
    prepare, stop,
    // So lang wird die Zeile, 0 ohne Stimme. Nach einem Wechsel der Sprache lädt die neue nach.
    lengthOf(id) { if (on && !ready.has(getLanguage())) prepare(); return clipOf(id)?.duration ?? 0; },
    speak(id) { stop(); const clip = clipOf(id); if (clip) playing = say(clip); },
  };
}
