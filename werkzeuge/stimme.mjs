// Macht aus den gesprochenen Rohfassungen die Tondateien des Spiels: Stille am Rand weg, gleiche Lautstärke, klein.
//   node werkzeuge/stimme.mjs
// Die Rohfassungen spricht quellen/stimme/sprechen.py auf einem Rechner mit Grafikkarte.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';

const SOURCE = new URL('../quellen/stimme/', import.meta.url).pathname, TARGET = new URL('../assets/stimme/', import.meta.url).pathname;
// Etwas mehr Wärme, etwas weniger Glanz.
const WARM = 'bass=g=1.5:f=180,treble=g=-2.5:f=4500';
const TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05', CLEAN = `${TRIM},areverse,${TRIM},areverse,${WARM},loudnorm=I=-16:TP=-1.5:LRA=11`;
for (const [language, lines] of Object.entries(JSON.parse(readFileSync(`${SOURCE}texte.json`)))) {
  const target = `${TARGET}${language}/`;
  mkdirSync(target, { recursive: true });
  for (const { id } of lines) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${SOURCE}roh/${language}/${id}.wav`, '-af', CLEAN, '-map_metadata', '-1', '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '64k', `${target}${id}.mp3`]);
  // Aufnahmen, die es im Drehbuch nicht mehr gibt.
  for (const file of readdirSync(target)) if (!lines.some(({ id }) => file === `${id}.mp3`)) rmSync(target + file);
}
