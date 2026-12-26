"""Entwirft Lyra in fünf Stimmungen, je Sprache eine Vorlage je Stimmung (stimmungen/<stimmung>-<sprache>.wav und .txt).
Das Entwurfsmodell versteht Regieanweisungen, das schnelle Sprechmodell nicht; es übernimmt den Tonfall der Vorlage.
Jede Stimmung wird mehrmals entworfen, es bleibt der Entwurf, der Lyra am ähnlichsten klingt und weder zu hoch noch zu tief liegt. Läuft auf dem Prozessor,
weil das Modell nicht auf die Grafikkarte passt. Aufruf: python stimmungen.py"""
import json
import sys
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf
import synthesize as lyra
import torch
from qwen_tts import Qwen3TTSModel

here, TAKES, LYRA = Path(__file__).parent, 4, {"de": 166, "en": 157}  # Hertz
MOODS = {
    "fluestern": ("She speaks very softly, almost whispering, close to the listener, slowly and full of mystery, as if sharing a secret with a child, with long pauses.",
                  "Pst ... ganz leise jetzt. Hörst du das? Da ist jemand ... gleich hinter der Tür.", "Shh ... very quiet now. Do you hear that? Somebody is there ... right behind the door."),
    "staunen": ("She is full of quiet wonder and gentle amazement, her melody rising and sinking, drawing out the important words, like a storyteller reading to children. Warm, never shrill.",
                "Oh! Sieh doch nur! So etwas Wunderbares ... das habe ich noch nie gesehen!", "Oh! Just look at that! Something so wonderful ... I have never seen it before!"),
    # Lauter Schreck klang nach einer anderen, viel zu hellen Frau. Halblaut und angespannt bleibt sie Lyra.
    "erschrocken": ("She speaks in a low, hushed and tense voice, worried and a little breathless, urgent but quiet, close to the listener, like a storyteller reading to children at an exciting moment. Her voice stays deep.",
                    "Oh nein ... was ist das denn? Da stimmt etwas nicht. Bleib ganz nah bei mir, hörst du?", "Oh no ... what is that? Something is not right. Stay very close to me, do you hear?"),
    "traurig": ("She is sad and hushed, speaking low and slowly, with a heavy heart and long pauses, like a storyteller for children at the saddest moment.",
                "Und dann war es still. Ganz still. Niemand wusste, ob das Licht je wiederkommt.", "And then it was quiet. So very quiet. Nobody knew whether the light would ever return."),
    "froh": ("She is delighted, warm and playful, with an audible smile and a lively melody, like a storyteller reading to children. Never shrill.",
             "Ja, tatsächlich! Es hat geklappt! Ist das nicht großartig? Schau, wie es sich dreht!", "Yes, it really worked! Is that not marvellous? Look how it is spinning!"),
}
# Lyras Beschreibung ohne „calm“ und „slowly“, sonst dämpft sie jede Stimmung.
WHO = {"de": "A warm female narrator in her forties. Her voice is low-pitched, dark and velvety, with a rich chest resonance - not bright, not airy. A native German speaker from Germany: flawless standard High German pronunciation, no foreign accent at all. ",
       "en": "A warm female narrator in her forties. Her voice is low-pitched, dark and velvety, with a rich chest resonance - not bright, not airy. A native British English speaker: Received Pronunciation. "}
LANGUAGES = {"de": "German", "en": "English"}

torch.set_num_threads(8)
out = here / "stimmungen"
out.mkdir(exist_ok=True)
judge = Qwen3TTSModel.from_pretrained(lyra.CLONE_MODEL, device_map="cpu", dtype=torch.float32, attn_implementation="sdpa")
voice = lambda audio, rate: torch.as_tensor(judge.model.extract_speaker_embedding(audio=librosa.resample(audio, orig_sr=rate, target_sr=24000), sr=24000)).float().flatten()
own = {code: voice(*(lambda a: (a[0].astype(np.float32), a[1]))(sf.read(here / "voices" / f"lyra-{code}.wav"))) for code in LANGUAGES}
model = Qwen3TTSModel.from_pretrained(sys.argv[1] if len(sys.argv) > 1 else lyra.DESIGN_MODEL, device_map="cpu", dtype=torch.float32, attn_implementation="sdpa")
print("GELADEN", flush=True)
for code, language in LANGUAGES.items():
    for mood, (how, german, english) in MOODS.items():
        target, text, takes = out / f"{mood}-{code}.wav", german if code == "de" else english, []
        if target.exists():
            continue
        for i in range(TAKES):
            torch.manual_seed(1977 + i), np.random.seed(1977 + i)
            wavs, rate = model.generate_voice_design(text=text, language=language, instruct=WHO[code] + how, max_new_tokens=220)
            audio = np.asarray(wavs[0], dtype=np.float32)
            pitch, voiced, _ = librosa.pyin(audio, fmin=90, fmax=520, sr=rate, frame_length=2048)
            high = float(np.nanmedian(pitch[voiced])) / LYRA[code] if voiced.any() else 1.0
            takes.append((float(torch.nn.functional.cosine_similarity(voice(audio, rate), own[code], dim=0)) - .25 * max(high - 1.2, 0) - .4 * max(1 - high, 0), audio, high))
            sf.write(out / f"{mood}-{code}-{i}.wav", audio, rate)
        _, audio, _ = max(takes, key=lambda t: t[0])
        sf.write(target, audio, rate)
        target.with_suffix(".txt").write_text(text + "\n")
        print(mood, code, [(round(t[0], 3), round(t[2], 2)) for t in takes], round(len(audio) / rate, 1), flush=True)
print("FERTIG", flush=True)
