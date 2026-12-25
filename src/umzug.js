// Früher hieß das Spiel im Speicher des Browsers "wald-magasti". Zieht Spielstand und Einstellungen auf "paula" um.
// Muss vor allen Modulen laden, die beim Start gespeicherte Werte lesen.
const OLD = 'wald-magasti-', NEW = 'paula-';

export function moveStorage(storage) {
  for (const key of Object.keys(storage).filter((name) => name.startsWith(OLD))) {
    const target = NEW + key.slice(OLD.length);
    if (storage.getItem(target) === null) storage.setItem(target, storage.getItem(key));
    storage.removeItem(key);
  }
}

try { moveStorage(localStorage); } catch { /* privater Modus: nichts umzuziehen */ }
