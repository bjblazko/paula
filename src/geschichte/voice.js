// Lyras Stimme. Es gibt sie nur auf Deutsch, auf Englisch bleibt es beim Text.
import { fileUrl } from '../technik/files.js';
import { output } from '../technik/sound.js';

const STORE = 'wald-magasti-stimme';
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
  function stop() { playing?.stop(); playing = null; }

  return {
    get on() { return on; },
    set on(value) { on = value; if (!on) stop(); try { localStorage.setItem(STORE, on ? 'an' : 'aus'); } catch { /* privater Modus: gilt bis zum Neuladen */ } },
    // Muss aus einem Klick heraus beginnen, sonst bleibt der Ton stumm.
    prepare() { const out = output(); return out ? loading ??= load(out) : Promise.resolve(); },
    // Liefert die Länge in Sekunden, oder 0, wenn nichts zu hören ist.
    speak(id, language) {
      stop();
      const clip = clips.get(id), out = on && language === 'de' && clip ? output() : null;
      if (!out) return 0;
      playing = out.createBufferSource();
      playing.buffer = clip;
      playing.connect(out.destination);
      playing.start();
      return clip.duration;
    },
    stop,
  };
}
