"""Spricht texte.json mit der Stimme Lyra (Qwen3-TTS), auf Deutsch und Englisch, jede Zeile in ihrer Stimmung. Läuft auf dem
Rechner mit der Grafikkarte: braucht daneben synthesize.py und voices/lyra-*.* aus dem Projekt ToBoldlyGlow und die Vorlagen
aus stimmungen.py.

Das Sprechmodell übernimmt den Tonfall seiner Vorlage. Darum bekommt jede Zeile die Vorlage ihrer Stimmung, dazu aber Lyras
eigene Stimmfarbe. Zeilen ohne Stimmung nehmen eine lebhafte Vorlage. Jede Zeile wird mehrmals gesprochen; es bleibt die
Aufnahme, die am besten zur Stimmung passt, nach Lyra klingt und weder hastig noch schleppend ist.
Alle Aufnahmen liegen danach in alle/, falls man von Hand eine andere wählen will.   Aufruf: python sprechen.py [kennung ...]"""
import json
import random
import sys
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf
import synthesize as lyra
import torch

here, wanted, TAKES = Path(__file__).parent, set(sys.argv[1:]), 5
LANGUAGES = {"de": "German", "en": "English"}
LIVELY = {
    "de": "Oh! Hast du das gesehen? Da hinten, ganz leise ... da bewegt sich etwas! Was kann das nur sein?",
    "en": "Oh! Did you see that? Over there, very quietly ... something is moving! Whatever could it be?",
}
LYRA = {"de": 166, "en": 157}  # Hertz, mittlere Lage der ruhigen Vorlage
WILD = 4.0  # Halbtöne Streuung; darüber hat sich fast immer die Messung an Zischlauten verschluckt
# Erlaubte Lage im Verhältnis zu Lyra, Zeichen je Sekunde, und wie viel Bewegung in der Tonhöhe zählt
MOODS = {None: ((.8, 1.18), (7, 16.5), 1), "fluestern": ((.88, 1.3), (5, 14), .3), "traurig": ((.86, 1.15), (5, 13), .3),
         "staunen": ((.8, 1.25), (6, 16), 1), "erschrocken": ((.85, 1.35), (7, 18), 1), "froh": ((.85, 1.3), (7, 18), 1)}


def take(model, prompt, text, language, seed, heat):
    random.seed(seed), np.random.seed(seed), torch.manual_seed(seed)
    torch.cuda.empty_cache()
    # Die Obergrenze (12,5 Schritte je Sekunde) hält Ausreißer kurz, sonst läuft der Grafikspeicher über.
    wavs, rate = model.generate_voice_clone(text=text, language=language, voice_clone_prompt=prompt, max_new_tokens=int(12.5 * (len(text) / 4 + 3)), temperature=heat)
    return np.asarray(wavs[0], dtype=np.float32), rate


def measure(model, audio, rate, own):
    pitch, voiced, _ = librosa.pyin(audio, fmin=90, fmax=520, sr=rate, frame_length=2048)
    pitch = pitch[voiced & ~np.isnan(pitch)]
    steps = 12 * np.log2(pitch / np.median(pitch)) if len(pitch) > 8 else np.zeros(1)
    print_ = torch.as_tensor(model.model.extract_speaker_embedding(librosa.resample(audio, orig_sr=rate, target_sr=24000), 24000)).float().flatten().cpu()
    spoken = librosa.effects.trim(audio, top_db=35)[0]
    return {"streuung": float(np.percentile(steps, 90) - np.percentile(steps, 10)) / 2.56, "hoehe": float(np.median(pitch)) if len(pitch) else 0.0,
            "aehnlich": float(torch.nn.functional.cosine_similarity(print_, own, dim=0)), "dauer": len(spoken) / rate}


def best(takes, text, code, mood=None):
    LAGE, TEMPO, moving = MOODS[mood]

    def faults(t):
        lage, tempo = t["hoehe"] / LYRA[code], len(text) / max(t["dauer"], .1)
        slow = TEMPO[0] if len(text) > 25 else 3  # kurze Ausrufe dürfen sich Zeit lassen
        return (max(LAGE[0] - lage, lage - LAGE[1], 0) * 10 + max(slow - tempo, tempo - TEMPO[1], 0) + max(t["streuung"] - WILD, 0) + max(.94 - t["aehnlich"], 0) * 20)
    return max(takes, key=lambda t: moving * min(t["streuung"], WILD) - 4 * faults(t) + 10 * t["aehnlich"])


model, texts, report = lyra.load(lyra.CLONE_MODEL), json.loads((here / "texte.json").read_text()), {}
for code, language in LANGUAGES.items():
    out = here / "roh" / code
    every, prompts = here / "alle" / code, {}
    for folder in (out, every):
        folder.mkdir(parents=True, exist_ok=True)
    calm = lyra.clone_prompt(model, "lyra", code)
    own = torch.as_tensor(calm[0].ref_spk_embedding).float().flatten().cpu()
    lively_file = here / f"lebhaft-{code}.wav"
    if not lively_file.exists():
        takes = []
        for i in range(8):
            audio, rate = take(model, calm, LIVELY[code], language, 100 + i, 1.0)
            takes.append({**measure(model, audio, rate, own), "ton": audio})
            print("Vorlage", code, i, {k: round(v, 2) for k, v in takes[-1].items() if k != "ton"}, flush=True)
        sf.write(lively_file, best(takes, LIVELY[code], code)["ton"], rate)
    lively = model.create_voice_clone_prompt(ref_audio=str(lively_file), ref_text=LIVELY[code])
    for line in texts[code]:
        if (wanted and line["id"] not in wanted) or (not wanted and (out / f"{line['id']}.wav").exists()):
            continue
        takes, mood = [], line.get("stimmung")
        if mood and mood not in prompts:
            file = here / "stimmungen" / f"{mood}-{code}.wav"
            [item] = model.create_voice_clone_prompt(ref_audio=str(file), ref_text=file.with_suffix(".txt").read_text().strip())
            item.ref_spk_embedding = calm[0].ref_spk_embedding  # die Stimmung von der Vorlage, die Farbe von Lyra
            prompts[mood] = [item]
        for i in range(TAKES):
            audio, rate = take(model, prompts[mood] if mood else lively, line["text"], language, 1977 + i, .95)
            takes.append({**measure(model, audio, rate, own), "ton": audio, "nr": i})
            sf.write(every / f"{line['id']}-{i}.wav", audio, rate)
        chosen = best(takes, line["text"], code, mood)
        sf.write(out / f"{line['id']}.wav", chosen["ton"], rate)
        report[f"{code}/{line['id']}"] = {k: round(v, 2) for k, v in chosen.items() if k != "ton"}
        print(code, line["id"], mood or "lebhaft", report[f"{code}/{line['id']}"], flush=True)
print("FERTIG", flush=True)
