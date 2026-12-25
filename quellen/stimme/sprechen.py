"""Spricht texte.json mit der Stimme Lyra (Qwen3-TTS). Läuft auf dem Rechner mit der Grafikkarte:
braucht daneben synthesize.py und voices/lyra-de.* aus dem Projekt ToBoldlyGlow. Aufruf: python sprechen.py [kennung ...]"""
import json
import sys
from pathlib import Path

import soundfile as sf
import synthesize as lyra

here, wanted = Path(__file__).parent, set(sys.argv[1:])
out = here / "roh"
out.mkdir(exist_ok=True)
model = lyra.load(lyra.CLONE_MODEL)
prompt = lyra.clone_prompt(model, "lyra", "de")
for line in json.loads((here / "texte.json").read_text()):
    if wanted and line["id"] not in wanted:
        continue
    audio, rate = lyra.speak(model, prompt, line["text"], "German")
    sf.write(out / f"{line['id']}.wav", audio, rate)
    print(line["id"], round(len(audio) / rate, 2), flush=True)
print("FERTIG", flush=True)
