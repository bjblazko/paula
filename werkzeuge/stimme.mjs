// Macht aus den gesprochenen Rohfassungen die Tondateien des Spiels: Stille am Rand weg, gleiche Lautstärke, klein.
//   node werkzeuge/stimme.mjs
// Die Rohfassungen spricht quellen/stimme/sprechen.py auf einem Rechner mit Grafikkarte.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

const SOURCE = new URL('../quellen/stimme/', import.meta.url).pathname, TARGET = new URL('../assets/stimme/de/', import.meta.url).pathname;
const TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05', CLEAN = `${TRIM},areverse,${TRIM},areverse,loudnorm=I=-16:TP=-1.5:LRA=11`;
mkdirSync(TARGET, { recursive: true });
for (const { id } of JSON.parse(readFileSync(`${SOURCE}texte.json`))) {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${SOURCE}roh/${id}.wav`, '-af', CLEAN, '-map_metadata', '-1', '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '64k', `${TARGET}${id}.mp3`]);
}
