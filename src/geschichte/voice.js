// Lyras Stimme. Es gibt sie nur auf Deutsch, auf Englisch bleibt es beim Text.
import { fileUrl } from '../technik/files.js';
import { output, say } from '../klang/klang.js';

const STORE = 'paula-stimme';
const remembered = () => { try { return localStorage.getItem(STORE) !== 'aus'; } catch { return true; } };

export function createVoice(ids) {
  // Die Dateien kommen schon während des Titelbilds, damit es nach dem Klick sofort losgeht.
  const clips = new Map(), files = ids.map((id) => fetch(fileUrl(`assets/stimme/de/${id}.mp3`)).then((answer) => answer.arrayBuffer()).catch(() => null));
  let on = remembered(), playing = null, loading = null;

  async function load(out) {
    await Promise.all(ids.map(async (id, i) => {
      try { clips.set(id, await out.decodeAudioData(await files[i])); } catch (error) { console.warn(`Stimme ${id} fehlt: ${error.message}`); }
    }));
  }
  function stop() { playing?.(); playing = null; }

  return {
    get on() { return on; },
    set on(value) { on = value; if (!on) stop(); try { localStorage.setItem(STORE, on ? 'an' : 'aus'); } catch { /* privater Modus: gilt bis zum Neuladen */ } },
    // Muss aus einem Klick heraus beginnen, sonst bleibt der Ton stumm.
    prepare() { const out = output(); return out ? loading ??= load(out) : Promise.resolve(); },
    // So lang wird die Zeile, 0 ohne Stimme.
    lengthOf: (id, language) => (on && language === 'de' && clips.get(id)?.duration) || 0,
    // Liefert die Länge in Sekunden, oder 0, wenn nichts zu hören ist.
    speak(id, language) {
      stop();
      const clip = on && language === 'de' ? clips.get(id) : null;
      playing = clip ? say(clip) : null;
      if (!playing) return 0;
      return clip.duration;
    },
    stop,
  };
}
