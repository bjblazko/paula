// Findet Dateien des Spiels. In der Ein-Datei-Fassung liegen sie als Daten-Adressen in der Seite selbst.
export const fileUrl = (path) => globalThis.EINGEBETTET?.[path] ?? path;
export const loadJson = async (path) => (await fetch(fileUrl(path))).json();
