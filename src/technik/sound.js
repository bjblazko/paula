// Der gemeinsame Tonausgang. Browser erlauben Ton erst nach einem Klick oder Tastendruck.
let audio = null;
export function output() {
  if (!globalThis.AudioContext) return null;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  return audio;
}

// Ein Ton aus ausklingenden Teiltönen: [Verhältnis, Anteil, Sekunden]. glide zieht die Tonhöhe auf ein Vielfaches.
export function play(tones, pitch, loud, glide = 1) {
  const out = output();
  if (!out) return;
  for (const [ratio, share, length] of tones) {
    const tone = out.createOscillator(), volume = out.createGain(), now = out.currentTime;
    tone.frequency.setValueAtTime(pitch * ratio, now);
    if (glide !== 1) tone.frequency.exponentialRampToValueAtTime(pitch * ratio * glide, now + length);
    volume.gain.setValueAtTime(share * loud, now);
    volume.gain.exponentialRampToValueAtTime(.0001, now + length);
    tone.connect(volume).connect(out.destination);
    tone.start(now);
    tone.stop(now + length);
  }
}
