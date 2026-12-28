"""Compose the music and sound effects, then mix them under the voices.

Everything here is synthesised from scratch, so there is nothing to license.
Usage: python audio/mix.py wide|vertical   ->  output/audio/mix-<format>.wav
"""
import json
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, sosfilt

DEMO = Path(__file__).resolve().parents[1]
AUDIO = DEMO / "output" / "audio"
SR = 48000
BEAT = 0.5  # 120 bpm
rng = np.random.default_rng(7)


def filt(x, kind, freq, order=2):
    return sosfilt(butter(order, freq, kind, fs=SR, output="sos"), x)


def t_axis(seconds):
    return np.arange(int(seconds * SR)) / SR


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def saw(freq, t, phase=0.0):
    """Band-limited enough for this use: saw built from a few dozen harmonics."""
    out = np.zeros_like(t)
    for k in range(1, max(2, min(28, int(15000 / freq)))):
        out += np.sin(2 * np.pi * k * freq * t + phase * k) / k
    return out * 0.6


# ── Instruments (cached mono or stereo one-shots) ───────────────────────────────
@lru_cache(None)
def kick():
    t = t_axis(0.38)
    body = np.sin(2 * np.pi * (46 * t + 30 * (1 - np.exp(-t * 34)) / 8)) * np.exp(-t * 9)
    return np.tanh(1.7 * (body + 0.25 * filt(rng.standard_normal(len(t)), "highpass", 3000) * np.exp(-t * 260)))


@lru_cache(None)
def clap():
    t = t_axis(0.3)
    noise = filt(rng.standard_normal(len(t)), "bandpass", [900, 7500])
    env = sum(np.where(t >= d, np.exp(-(t - d) * r), 0) for d, r in [(0, 150), (0.011, 150), (0.022, 20)])
    return noise * env * 0.55


@lru_cache(None)
def hat(length=0.05):
    t = t_axis(length * 4)
    return filt(rng.standard_normal(len(t)), "highpass", 8000) * np.exp(-t / length * 2.2) * 0.4


@lru_cache(None)
def bass(midi, seconds):
    t = t_axis(seconds + 0.05)
    tone = filt(saw(hz(midi), t), "lowpass", 420) + 0.8 * np.sin(2 * np.pi * hz(midi) * t)
    return np.tanh(tone * 1.3) * np.minimum(1, t * 250) * np.clip((seconds + 0.05 - t) * 25, 0, 1)


@lru_cache(None)
def pluck(midi):
    t = t_axis(0.42)
    bright, dark = filt(saw(hz(midi), t), "lowpass", 5200), filt(saw(hz(midi), t), "lowpass", 1100)
    return (bright * np.exp(-t * 26) + dark * np.exp(-t * 10)) * np.minimum(1, t * 900)


@lru_cache(None)
def bell(midi):
    t = t_axis(1.6)
    f = hz(midi)
    return np.sin(2 * np.pi * f * t + 1.6 * np.exp(-t * 6) * np.sin(2 * np.pi * 3.0 * f * t)) * np.exp(-t * 3.2) * np.minimum(1, t * 700)


@lru_cache(None)
def pad(chord, seconds, cutoff):
    t = t_axis(seconds + 0.5)
    sides = []
    for side in (0, 1):
        x = np.zeros_like(t)
        for n in chord:
            for i, cents in enumerate((-11, -4, 5, 12)):
                x += saw(hz(n + cents / 100 * (1 if side else -1)), t, phase=i * 1.7 + side * 0.9 + n)
        sides.append(filt(x, "lowpass", cutoff) / (len(chord) * 4))
    env = np.minimum(1, t / 0.06) * np.clip((seconds + 0.5 - t) / 0.5, 0, 1)
    return np.stack(sides, 1) * env[:, None]


def riser(seconds):
    t = t_axis(seconds)
    u = t / seconds
    noise = rng.standard_normal((len(t), 2))
    low, high = filt(noise.T, "bandpass", [400, 2500]).T, filt(noise.T, "bandpass", [2500, 11000]).T
    return (low * (1 - u)[:, None] + high * u[:, None]) * (u[:, None] ** 2.4) * 0.45


def crash():
    t = t_axis(2.6)
    return filt(rng.standard_normal((2, len(t))), "highpass", 4500).T * np.exp(-t * 2.3)[:, None] * 0.35


def reverb(x, seconds=1.8, tone=6000):
    t = t_axis(seconds)
    ir = filt(rng.standard_normal((2, len(t))), "lowpass", tone).T * np.exp(-t * 4.6 / seconds)[:, None]
    ir /= np.sqrt((ir**2).sum(0))
    return np.stack([fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in (0, 1)], 1)


def place(track, sound, at, gain=1.0, pan=0.0):
    i = int(round(at * SR))
    if i < 0:
        sound, i = sound[-i:], 0
    n = min(len(sound), len(track) - i)
    if n <= 0:
        return
    if sound.ndim == 1:
        track[i : i + n, 0] += sound[:n] * gain * (1 - max(0, pan))
        track[i : i + n, 1] += sound[:n] * gain * (1 + min(0, pan))
    else:
        track[i : i + n] += sound[:n] * gain


# ── Arrangement ─────────────────────────────────────────────────────────────────
CHORDS = [(45, (57, 60, 64, 67)), (41, (57, 60, 65, 67)), (48, (55, 60, 64, 67)), (43, (55, 59, 62, 67))]  # Am7 F C G
# level of: kick, clap, hats, bass, arp, pad, pad brightness (Hz), bells
ENERGY = {
    "hook":       (0.9, 0.0, 0.5, 0.9, 0.55, 0.35, 900, 0.0),
    "problem":    (1.0, 0.5, 0.7, 1.0, 0.65, 0.45, 1300, 0.0),
    "solution":   (1.0, 1.0, 1.0, 1.0, 0.9, 1.0, 4200, 0.8),
    "talk":       (0.0, 0.0, 0.35, 0.4, 0.4, 0.5, 1100, 0.0),
    "ticket":     (0.9, 0.5, 0.7, 0.9, 0.7, 0.6, 2200, 0.0),
    "analytics":  (1.0, 0.8, 0.9, 1.0, 0.8, 0.8, 3000, 0.4),
    "reports":    (1.0, 0.8, 0.9, 1.0, 0.8, 0.8, 3000, 0.4),
    "industries": (1.0, 1.0, 1.0, 1.0, 0.95, 1.0, 4200, 0.8),
    "why":        (1.0, 1.0, 1.0, 1.0, 0.9, 0.9, 3600, 0.5),
    "cta":        (1.0, 1.0, 1.0, 1.0, 0.95, 1.0, 4600, 0.9),
}
MELODY = {0: 76, 3: 79, 6: 76, 8: 74, 11: 72, 14: 74}


def compose(timeline):
    total = timeline["duration"]
    n = int(total * SR)
    drums, low, wet, pads = (np.zeros((n, 2)) for _ in range(4))
    scenes = timeline["scenes"]

    def scene_at(t):
        return next(s for s in reversed(scenes) if s["start"] <= t + 1e-6)

    final = total - 2.5  # last chord rings out
    pump = np.ones(n)
    t = 0.0
    step = 0
    while t < final - 1e-6:
        scene = scene_at(t)
        k, c, h, b, a, p, cutoff, m = ENERGY[scene["id"]]
        local = step - round(scene["start"] / (BEAT / 4))
        root, chord = CHORDS[(local // 16) % 4]
        in_bar = local % 16
        if in_bar == 0:
            length = min(2.0, scene["start"] + scene["duration"] - t, final - t)
            place(pads, pad(chord, length, cutoff), t, p * 0.55)
        if in_bar % 4 == 0 and k:
            place(drums, kick(), t, k * 0.62)
            i = int(t * SR)
            duck = 1 - 0.55 * np.exp(-t_axis(0.42) * 9)
            pump[i : i + len(duck)] = np.minimum(pump[i : i + len(duck)], duck[: n - i])
        if in_bar in (4, 12) and c:
            place(drums, clap(), t, c * 0.42)
        if h:
            place(drums, hat(0.09 if in_bar % 4 == 2 else 0.035), t, h * (0.34 if in_bar % 4 == 2 else 0.13), pan=0.2)
        if b and in_bar % 2 == 0:
            place(low, bass(root - 12 + (12 if in_bar in (6, 14) else 0), 0.21), t, b * 0.36)
        if a:
            note = (chord + (chord[0] + 12, chord[1] + 12))[(in_bar * 5 + local // 16) % 6] + 12
            place(wet, pluck(note), t, a * (0.17 if in_bar % 4 == 0 else 0.11), pan=0.45 * np.sin(in_bar * 0.8))
        if m and in_bar in MELODY and (local // 16) % 2 == 0:
            place(wet, bell(MELODY[in_bar]), t, m * 0.13)
        step += 1
        t = step * BEAT / 4

    for s in scenes[1:]:
        if s["id"] in ("solution", "industries", "cta"):
            place(wet, riser(2.0), s["start"] - 2.0, 0.30)
            place(wet, crash(), s["start"], 0.5)
    place(wet, crash(), 0, 0.45)
    place(drums, kick(), final, 0.7)
    place(wet, crash(), final, 0.5)
    place(pads, pad((48, 55, 60, 64, 67, 72), 1.9, 4200), final, 0.6)
    place(wet, bell(84), final, 0.2)

    echo = np.zeros_like(wet)
    for i, g in ((1, 0.34), (2, 0.16)):
        d = int(BEAT * 0.75 * i * SR)
        echo[d:] += wet[:-d, ::-1] * g
    wet = wet + echo
    music = drums + (low + pads + wet) * pump[:, None] + reverb(wet * 0.5 + pads * 0.25 + drums * 0.05) * 0.5 * pump[:, None]
    fade = int(0.9 * SR)
    music[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
    return music


# ── Sound effects ───────────────────────────────────────────────────────────────
def sweep(seconds, lo, hi, peak=0.55):
    t = t_axis(seconds)
    u = t / seconds
    noise = rng.standard_normal((2, len(t)))
    a, b = filt(noise, "bandpass", [lo, lo * 3]).T, filt(noise, "bandpass", [hi / 3, hi]).T
    env = np.where(u < peak, (u / peak) ** 2, ((1 - u) / (1 - peak)) ** 1.6)[:, None]
    pan = np.stack([1 - 0.6 * u, 0.4 + 0.6 * u], 1)
    return (a * (1 - env) + b * env) * env * pan


def make_effects():
    t = t_axis(0.09)
    tap = np.sin(2 * np.pi * 900 * t) * np.exp(-t * 70) + 0.4 * np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 110)
    click = filt(rng.standard_normal(len(t)), "bandpass", [1800, 6000]) * np.exp(-t * 320) + 0.4 * np.sin(2 * np.pi * 320 * t) * np.exp(-t * 90)
    tp = t_axis(0.16)
    pop = np.sin(2 * np.pi * (420 * tp + 900 * tp**2)) * np.exp(-tp * 28) * np.minimum(1, tp * 900)
    ts = t_axis(1.3)
    success = sum(np.where(ts >= d, np.sin(2 * np.pi * hz(n) * (ts - d)) * np.exp(-(ts - d) * 5.5), 0) for d, n in ((0, 76), (0.09, 79), (0.18, 84)))
    ti = t_axis(1.4)
    impact = np.sin(2 * np.pi * (38 * ti + 5 * (1 - np.exp(-ti * 18)))) * np.exp(-ti * 3.4) + filt(rng.standard_normal(len(ti)), "lowpass", 900) * np.exp(-ti * 9) * 0.8
    td = t_axis(0.8)
    door = filt(rng.standard_normal(len(td)), "lowpass", 380) * np.exp(-td * 16) * 2.4 + np.sin(2 * np.pi * 62 * td) * np.exp(-td * 11)
    return {
        "tap": tap * 0.30, "click": click * 0.42, "pop": pop * 0.24, "success": success * 0.12,
        "impact": impact * 0.42, "thud": door * 0.32, "door": door * 0.62,
        "whoosh": sweep(0.62, 300, 7000) * 0.62, "swish": sweep(0.34, 700, 9000) * 0.42,
    }


def main(fmt):
    timeline = json.loads((DEMO / "output" / f"timeline-{fmt}.json").read_text())
    n = int(timeline["duration"] * SR)
    voice = np.zeros((n, 2))
    for scene in timeline["scenes"]:
        for v in scene["voices"]:
            line, _ = sf.read(AUDIO / f"{v['id']}.wav")
            pan = {"customer": -0.12, "agent": 0.12}.get(v["role"], 0.0)
            place(voice, line, v["start"], 1.0, pan)
    voice += reverb(voice, 0.35, 5000) * 0.05

    # Music steps back whenever someone speaks, a little more during the conversation.
    level = np.abs(voice).max(1)
    active = np.convolve(level > 0.01, np.ones(int(0.02 * SR)), "same") > 0
    target = np.where(active, 1.0, 0.0)
    smooth = np.zeros(n)
    block = 480
    state = 0.0
    for i in range(0, n, block):
        goal = target[i : i + block].max()
        state += (goal - state) * (0.22 if goal > state else 0.035)
        smooth[i : i + block] = state
    music = compose(timeline)
    music *= 0.16 / np.sqrt(np.mean(music**2))
    music *= (10 ** (-(6 + 9.0 * smooth) / 20))[:, None]

    effects = make_effects()
    fx = np.zeros((n, 2))
    for c in timeline["cues"]:
        place(fx, effects[c["sound"]], c["at"], c["gain"])

    mix = np.tanh((voice + music + fx) * 0.9) / 0.9
    raw = AUDIO / f"mix-{fmt}-raw.wav"
    sf.write(raw, mix, SR)
    out = AUDIO / f"mix-{fmt}.wav"
    # Two-pass loudness for social platforms: -14 LUFS, -1.5 dB true peak.
    probe = subprocess.run(["ffmpeg", "-hide_banner", "-i", raw, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                           capture_output=True, text=True, check=True).stderr
    m = json.loads(probe[probe.rindex("{"):])
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af",
                    f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
                    f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true", "-ar", str(SR), out], check=True)
    raw.unlink()
    rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9)
    spoken = smooth > 0.6
    print(f"{fmt}: {timeline['duration']}s, voice {rms(voice[spoken]):.1f} dB over music {rms(music[spoken]):.1f} dB while speaking")


if __name__ == "__main__":
    main(sys.argv[1])
