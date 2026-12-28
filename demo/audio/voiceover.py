"""Generate every spoken line with Kokoro and time each word for the subtitles.

Needs two free model downloads (see demo/README.md):
  KOKORO_DIR   kokoro.onnx + voices.bin
  ASR_DIR      sherpa-onnx parakeet model, used to find when each word is spoken
               and to check that the generated speech says what the script says
"""
import difflib
import json
import os
import re
import sys
from pathlib import Path

import numpy as np
import sherpa_onnx
import soundfile as sf
from kokoro_onnx import Kokoro
from scipy.signal import butter, resample_poly, sosfilt

DEMO = Path(__file__).resolve().parents[1]
OUT = DEMO / "output" / "audio"
KOKORO = Path(os.environ["KOKORO_DIR"])
ASR = Path(os.environ["ASR_DIR"])
RATE = 48000

config = json.loads((DEMO / "config" / "demo.json").read_text())
kokoro = Kokoro(str(KOKORO / "kokoro.onnx"), str(KOKORO / "voices.bin"))
recognizer = sherpa_onnx.OfflineRecognizer.from_transducer(
    encoder=str(ASR / "encoder.int8.onnx"), decoder=str(ASR / "decoder.int8.onnx"),
    joiner=str(ASR / "joiner.int8.onnx"), tokens=str(ASR / "tokens.txt"),
    model_type="nemo_transducer", num_threads=4,
)


def polish(audio: np.ndarray, role: str) -> np.ndarray:
    """Trim, light EQ and gentle compression; the customer gets a small-mic tone."""
    loud = np.flatnonzero(np.abs(audio) > 0.01)
    audio = audio[max(0, loud[0] - 480): loud[-1] + 2400]
    audio = resample_poly(audio, 2, 1)
    low_cut = 160 if role == "customer" else 70
    audio = sosfilt(butter(2, low_cut, "highpass", fs=RATE, output="sos"), audio)
    presence = sosfilt(butter(1, [2500, 7000], "bandpass", fs=RATE, output="sos"), audio)
    audio = audio + presence * (0.35 if role == "customer" else 0.22)
    envelope = np.sqrt(sosfilt(butter(1, 12, fs=RATE, output="sos"), audio**2).clip(1e-9))
    gain = np.minimum(1.0, (0.09 / envelope.clip(0.09)) ** 0.45)
    audio = audio * gain
    active = audio[np.abs(audio) > 0.02]
    audio = audio * (0.12 / np.sqrt(np.mean(active**2)))
    fade = np.linspace(0, 1, 240)
    audio[:240] *= fade
    audio[-240:] *= fade[::-1]
    return np.tanh(audio * 1.1) / 1.1


def normalise(word: str) -> str:
    return re.sub(r"[^a-z0-9]", "", word.lower())


def word_times(audio: np.ndarray, text: str) -> tuple[list[dict], str]:
    """Match script words to the recogniser's word times; fill gaps evenly."""
    stream = recognizer.create_stream()
    stream.accept_waveform(16000, resample_poly(audio, 1, 3).astype(np.float32))
    recognizer.decode_stream(stream)
    result = stream.result
    heard: list[list] = []
    for token, start in zip(result.tokens, result.timestamps):
        if token.startswith((" ", "\u2581")) or not heard:
            heard.append([token.strip(" \u2581"), start])
        else:
            heard[-1][0] += token
    heard = [h for h in heard if normalise(h[0])]
    words = text.split()
    starts: list[float | None] = [None] * len(words)
    matcher = difflib.SequenceMatcher(None, [normalise(w) for w in words], [normalise(h[0]) for h in heard], autojunk=False)
    for a, b, size in matcher.get_matching_blocks():
        for k in range(size):
            starts[a + k] = heard[b + k][1]
    duration = len(audio) / RATE
    if starts[0] is None:
        starts[0] = 0.02
    i = 0
    while i < len(words):
        if starts[i] is None:
            j = i
            while j < len(words) and starts[j] is None:
                j += 1
            left, right = starts[i - 1], starts[j] if j < len(words) else duration
            for k in range(i, j):
                starts[k] = left + (right - left) * (k - i + 1) / (j - i + 1)
            i = j
        i += 1
    ends = starts[1:] + [duration]
    return [{"w": w, "s": round(s, 3), "e": round(e, 3)} for w, s, e in zip(words, starts, ends)], result.text


def speak(line_id: str, role: str, text: str, say: str | None = None) -> dict:
    voice = config["voices"][role]
    audio, _ = kokoro.create(say or text, voice=voice["voice"], speed=voice["speed"], lang="en-us")
    audio = polish(audio, role)
    sf.write(OUT / f"{line_id}.wav", audio, RATE)
    words, heard = word_times(audio, text)
    print(f"{line_id:14s} {len(audio) / RATE:5.2f}s  heard: {heard}")
    return {"id": line_id, "role": role, "text": text, "duration": round(len(audio) / RATE, 3), "words": words}


def redo(ids: list[str]) -> None:
    """Speak only the named narration lines again and keep everything else."""
    path = OUT / "manifest.json"
    manifest = json.loads(path.read_text())
    script = {n["id"]: n for n in config["narration"]}
    fresh = {i: speak(i, "narrator", script[i]["text"], script[i].get("say")) for i in ids}
    manifest["lines"] = [fresh.get(line["id"], line) for line in manifest["lines"]]
    path.write_text(json.dumps(manifest, indent=1))


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    lines = [speak(n["id"], "narrator", n["text"], n.get("say")) for n in config["narration"]]
    sentences = []
    talk = config["conversation"]

    def agent(line_id: str, text: str) -> None:
        # The app fetches speech sentence by sentence, so the voice is cut the same way.
        for i, part in enumerate(re.findall(r"[^.!?]+[.!?]+", text)):
            sentences.append(speak(f"{line_id}_{i}", "agent", part.strip()))

    agent("greeting", talk["greeting"])
    for i, turn in enumerate(talk["turns"]):
        lines.append(speak(f"customer{i}", "customer", turn["customer"]))
        agent(f"agent{i}", turn["agent"])
    for tenant in json.loads((DEMO / "app" / "demo-tenants.json").read_text())[1:]:
        agent(tenant["id"], tenant["greeting"])
    (OUT / "manifest.json").write_text(json.dumps({"lines": lines, "sentences": sentences}, indent=1))
    print("narration total", round(sum(l["duration"] for l in lines if l["role"] == "narrator"), 1), "s")


if __name__ == "__main__":
    redo(sys.argv[1:]) if sys.argv[1:] else main()
