import math
import wave

import numpy as np

RATE = 44100
BEAT_SECONDS = 0.5
SWELL, FALL = 0.55, 0.5
DIP = 0.3
BED, WHOOSH, DROP, RISER, IMPACT = 0.05, 0.8, 0.45, 0.5, 0.95
BEATS = {
    "tick": 0.08,
    "hit": 0.16,
    "pulse": 0.16,
    "snap": 0.08,
    "shaker": 0.035,
    "ping": 0.05,
    "tom": 0.16,
}
BODY = 2.5
FRAME_SAMPLES, HOP_SAMPLES = 2048, 512

rng = np.random.default_rng(198)


def times(seconds):
    return np.arange(int(seconds * RATE)) / RATE


def shaped(seconds, center, width, level):
    count = int(seconds * RATE)
    out = np.zeros((count + FRAME_SAMPLES, 2))
    window = np.hanning(FRAME_SAMPLES)
    freqs = np.fft.rfftfreq(FRAME_SAMPLES, 1 / RATE)
    octaves = np.log2(np.maximum(freqs, 1.0))
    for start in range(0, count, HOP_SAMPLES):
        t = start / RATE
        band = np.exp(-0.5 * ((octaves - np.log2(center(t))) / width) ** 2) * level(t)
        for side in range(2):
            spectrum = np.fft.rfft(rng.standard_normal(FRAME_SAMPLES) * window) * band
            out[start : start + FRAME_SAMPLES, side] += np.fft.irfft(spectrum) * window
    return out[:count]


def peaked(sound):
    return sound / np.abs(sound).max()


def tick(accent):
    t = times(0.05)
    noise = rng.standard_normal(len(t))
    bright = np.diff(noise, prepend=0.0)
    ring = np.sin(2 * np.pi * rng.uniform(3200, 4200) * t)
    sound = (bright * 0.6 + ring * 0.5) * np.exp(-t / 0.008) * accent
    return np.stack([sound * rng.uniform(0.7, 1.0), sound * rng.uniform(0.7, 1.0)], axis=1)


def hit(accent):
    t = times(0.28)
    pitch = 55 + 95 * np.exp(-t / 0.03)
    body = np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * np.exp(-t / 0.09)
    click = rng.standard_normal(len(t)) * np.exp(-t / 0.004) * 0.3
    sound = (body + click) * accent
    return np.stack([sound, sound], axis=1)


def pulse(accent):
    t = times(0.22)
    pitch = 48 + 30 * np.exp(-t / 0.02)
    sound = np.tanh(2 * np.sin(2 * np.pi * np.cumsum(pitch) / RATE)) * np.exp(-t / 0.07) * accent
    sound *= np.minimum(t / 0.003, 1.0)
    return np.stack([sound, sound], axis=1)


def snap(accent):
    t = times(0.18)
    noise = rng.standard_normal(len(t))
    bursts = sum(np.exp(-np.maximum(t - lag, 0) / 0.006) * (t >= lag) for lag in (0, 0.008, 0.017))
    tail = np.exp(-np.maximum(t - 0.017, 0) / 0.05) * (t >= 0.017)
    sound = np.convolve(noise, [1, 0, -1], "same") * (bursts * 0.5 + tail * 0.5) * accent
    return np.stack([sound * 0.9, sound], axis=1)


def shaker(accent):
    t = times(0.06)
    hiss = np.diff(rng.standard_normal(len(t) + 2), 2)
    sound = hiss * np.exp(-t / 0.012) * accent
    side = rng.uniform(0.3, 0.7)
    return np.stack([sound * (1 - side), sound * side], axis=1) * 2


def ping(accent):
    t = times(0.4)
    base = rng.uniform(900, 1300)
    sound = sum(
        np.sin(2 * np.pi * base * ratio * t) * np.exp(-t / decay) * share
        for ratio, decay, share in ((1, 0.15, 1.0), (2.76, 0.07, 0.5), (5.4, 0.03, 0.3))
    )
    sound *= np.minimum(t / 0.002, 1.0) * accent
    side = 0.2 if rng.random() < 0.5 else 0.8
    return np.stack([sound * (1 - side), sound * side], axis=1) * 1.4


def tom(accent):
    t = times(0.45)
    pitch = 70 + 60 * np.exp(-t / 0.05)
    body = np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * np.exp(-t / 0.16)
    click = rng.standard_normal(len(t)) * np.exp(-t / 0.003) * 0.2
    sound = (body + click) * accent
    return np.stack([sound * 0.85, sound], axis=1)


SOUNDS = {
    "tick": tick,
    "hit": hit,
    "pulse": pulse,
    "snap": snap,
    "shaker": shaker,
    "ping": ping,
    "tom": tom,
}


def whoosh():
    seconds = SWELL + FALL
    swell = lambda t: (t / SWELL) ** 2.2 if t < SWELL else np.exp(-(t - SWELL) / (FALL / 3))
    rise = lambda t: 350 * 12 ** min(t / SWELL, 1.0) * (1 - 0.4 * max(t - SWELL, 0) / FALL)
    sound = shaped(seconds, rise, 0.9, swell)
    pan = np.linspace(0.0, 1.0, len(sound))
    sound[:, 0] *= np.sqrt(1 - pan) * 1.4
    sound[:, 1] *= np.sqrt(pan) * 1.4
    return peaked(sound)


def drop():
    t = times(0.6)
    pitch = 45 + 70 * np.exp(-t / 0.12)
    sound = np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * np.exp(-t / 0.22)
    sound *= np.minimum(t / 0.01, 1.0)
    return np.stack([sound, sound], axis=1)


def riser(seconds):
    t = times(seconds)
    climb = t / seconds
    band = lambda at: 300 * 20 ** ((at / seconds) ** 1.5)
    air = peaked(shaped(seconds, band, 0.7, lambda at: 0.25 + 0.75 * (at / seconds) ** 1.5))
    pitch = 110 * 2 ** (3 * climb**1.5)
    tone = np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * (0.25 + 0.75 * climb**1.5) * 0.35
    return peaked(air + np.stack([tone, tone], axis=1))


def impact(seconds):
    t = times(seconds)
    pitch = 38 + 80 * np.exp(-t / 0.06)
    boom = np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * np.exp(-t / 0.9)
    crack = peaked(shaped(0.5, lambda at: 1800, 1.6, lambda at: np.exp(-at / 0.06)))
    dry = np.stack([boom, boom], axis=1)
    dry[: len(crack)] += crack * 0.5
    room = shaped(seconds, lambda at: 500 * 0.6**at, 1.2, lambda at: np.exp(-at / 1.6))
    spectra = [
        np.fft.rfft(dry[:, side], 2 * len(t)) * np.fft.rfft(room[:, side], 2 * len(t))
        for side in range(2)
    ]
    tail = np.stack([np.fft.irfft(spectrum)[: len(t)] for spectrum in spectra], axis=1)
    tail /= np.abs(tail).max()
    return peaked(dry * 0.8 + tail * 0.55)


def bed(seconds):
    t = times(seconds)
    breath = 0.75 + 0.25 * np.sin(2 * np.pi * t / (8 * BEAT_SECONDS))
    air = peaked(shaped(seconds, lambda at: 420, 1.0, lambda at: 1.0))
    hum = (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 82.4 * t)) * 0.25
    return peaked((air + np.stack([hum, hum * 0.95], axis=1)) * breath[:, None])


def lay(track, sound, at, gain):
    start = int(at * RATE)
    if start >= len(track):
        return
    if start < 0:
        sound, start = sound[-start:], 0
    end = min(start + len(sound), len(track))
    track[start:end] += sound[: end - start] * gain


STRETCHES = [
    {"hit": "x.......x.......", "tick": "......o.......o."},
    {"hit": "x.......x.......", "tick": "o.x.o.x.o.x.o.x."},
    {"hit": "x...x...x...x...", "pulse": "x.......x.......", "tick": "..o.x.o...o.x..o"},
    {
        "hit": "x...o...x...o...",
        "pulse": "x..o....x..o....",
        "snap": "....x.......x...",
        "ping": "......x.......o.",
        "tick": "..o.x.....o.x...",
    },
    {
        "hit": "x...x...x...x...",
        "pulse": "x...o...x...o...",
        "snap": "....x.......x...",
        "shaker": "o.x.o.x.o.x.o.x.",
        "ping": "..............x.",
    },
    {
        "hit": "x..ox...x..ox...",
        "pulse": "x.ox..o.x.ox..o.",
        "snap": "....x.......x..o",
        "shaker": "oxooxoxooxooxoxo",
        "ping": "..x...o...x.o...",
        "tick": "o.o..o.oo.o..o.o",
    },
    {
        "hit": "x...x..ox...x...",
        "pulse": "x.o.x.o.x.o.x.o.",
        "snap": "....x.......x...",
        "shaker": "o.x.o.x.o.x.o.x.",
        "tom": "......o...x..o.x",
    },
]


def stretch_steps(start, end, stretch):
    step = BEAT_SECONDS / 4
    first, last = math.ceil(start / step - 1e-6), math.ceil(end / step - 1e-6)
    for n in range(first, last):
        for layer, steps in stretch.items():
            mark = steps[n % len(steps)]
            if mark != ".":
                yield layer, n * step, 1.0 if mark == "x" else 0.6


def quickening(closing, rising):
    span = closing - rising
    quarter = math.ceil(rising / (BEAT_SECONDS / 4) - 1e-6)
    while quarter * BEAT_SECONDS / 4 < closing - 1e-6:
        at = quarter * BEAT_SECONDS / 4
        every = 2 if at < rising + span * 0.55 else 1
        if quarter % every == 0:
            yield at, (1.0 if quarter % 4 == 0 else 0.7), 1.0 + 1.5 * (at - rising) / span
        quarter += 1


def dips(length, cuts):
    t = times(length)
    level = np.ones(len(t))
    for cut in cuts:
        into = np.clip((t - (cut - SWELL)) / SWELL, 0, 1)
        out = np.clip((t - cut) / FALL, 0, 1)
        level = np.minimum(level, 1 - (1 - DIP) * np.where(t < cut, into, 1 - out))
    return level[:, None]


def soundtrack(length, cuts, closing, rising):
    track = np.zeros((int(length * RATE), 2))
    beat = np.zeros_like(track)
    bounds = [0.0, *(cut for cut in cuts if cut < rising), rising]
    for index, (start, end) in enumerate(zip(bounds, bounds[1:])):
        stretch = STRETCHES[min(index, len(STRETCHES) - 1)]
        for layer, at, accent in stretch_steps(start, end, stretch):
            lay(beat, SOUNDS[layer](accent), at, BEATS[layer])
    under = {layer: STRETCHES[-1][layer] for layer in ("pulse", "snap", "shaker")}
    for layer, at, accent in stretch_steps(rising, closing, under):
        swell = 1.0 + 0.8 * (at - rising) / (closing - rising)
        lay(beat, SOUNDS[layer](accent), at, BEATS[layer] * swell)
    for at, accent, swell in quickening(closing, rising):
        lay(beat, hit(accent), at, BEATS["hit"] * swell)
    track += beat * dips(length, [cut for cut in cuts if cut < closing])
    t = times(length)
    scenes = bounds[2:-1]
    grown = sum(np.clip((t - start) / BEAT_SECONDS, 0, 1) for start in scenes) / max(len(scenes), 1)
    lay(track, bed(length) * (1 + (BODY - 1) * grown)[:, None], 0.0, BED)
    for cut in cuts:
        lay(track, whoosh(), cut - SWELL, WHOOSH)
        if cut < closing:
            lay(track, drop(), cut, DROP)
    lay(track, riser(closing - rising), rising, RISER)
    lay(track, impact(length - closing + 0.5), closing, IMPACT)
    peak = np.abs(track).max()
    return np.tanh(track / peak * 1.2) / np.tanh(1.2) * 0.89


def write(path, samples):
    with wave.open(str(path), "wb") as out:
        out.setnchannels(2)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
