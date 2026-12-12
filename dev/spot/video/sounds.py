"""Makes the concept movie's sound design, which record.py lays under the video: an even beat of
small hits and ticks that runs from the first frame, a whoosh that peaks on each cut, hits that
quicken under a riser over the last scenes, and a heavy impact with a long tail on the closing
frame, over a soft bed, so that no stretch falls silent. A press or an answer gets no sound, as the
screen shows it. Each sound is synthesized here, so the video owes no one for it.
"""

import wave

import numpy as np

RATE = 44100
# The beat, in seconds: 120 beats a minute, on which record.py also cuts each scene.
BEAT = 0.5
# How long before the closing frame the riser starts and the hits quicken, in seconds.
RISE = 7.0
# How long the whoosh swells before the cut it peaks on, and fades after it, in seconds.
SWELL, FALL = 0.55, 0.4
# The levels of each layer, as gains of a full-scale sound, so that the ticks stay under the scenes,
# the whooshes and the riser lie above them, and the impact rings loudest.
BED, TICK, HIT, WHOOSH, RISER, IMPACT = 0.06, 0.16, 0.28, 0.55, 0.45, 0.95
# The frames of the shaped noise, in samples.
FRAME, HOP = 2048, 512

rng = np.random.default_rng(198)


def times(seconds):
    return np.arange(int(seconds * RATE)) / RATE


def shaped(seconds, center, width, level):
    """Noise whose band, around `center(t)` Hz with `width` octaves, and loudness `level(t)`
    follow time, in stereo, as a frame-by-frame filter of white noise."""
    count = int(seconds * RATE)
    out = np.zeros((count + FRAME, 2))
    window = np.hanning(FRAME)
    freqs = np.fft.rfftfreq(FRAME, 1 / RATE)
    octaves = np.log2(np.maximum(freqs, 1.0))
    for start in range(0, count, HOP):
        t = start / RATE
        band = np.exp(-0.5 * ((octaves - np.log2(center(t))) / width) ** 2) * level(t)
        for side in range(2):
            spectrum = np.fft.rfft(rng.standard_normal(FRAME) * window) * band
            out[start : start + FRAME, side] += np.fft.irfft(spectrum) * window
    return out[:count]


def peaked(sound):
    """The sound at full scale, so that its layer's level alone sets how loud it plays."""
    return sound / np.abs(sound).max()


def tick(accent):
    """A short, bright tick, as of a key, a little different each time."""
    t = times(0.05)
    noise = rng.standard_normal(len(t))
    bright = np.diff(noise, prepend=0.0)
    ring = np.sin(2 * np.pi * rng.uniform(3200, 4200) * t)
    sound = (bright * 0.6 + ring * 0.5) * np.exp(-t / 0.008) * accent
    return np.stack([sound * rng.uniform(0.7, 1.0), sound * rng.uniform(0.7, 1.0)], axis=1)


def hit(accent):
    """A small, soft hit: a falling low tone with a click on top."""
    t = times(0.28)
    pitch = 55 + 95 * np.exp(-t / 0.03)
    body = np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * np.exp(-t / 0.09)
    click = rng.standard_normal(len(t)) * np.exp(-t / 0.004) * 0.3
    sound = (body + click) * accent
    return np.stack([sound, sound], axis=1)


def whoosh():
    """Air that swells and rises to the cut, then falls away, and crosses from left to right."""
    seconds = SWELL + FALL
    swell = lambda t: (t / SWELL) ** 2.2 if t < SWELL else np.exp(-(t - SWELL) / (FALL / 3))
    rise = lambda t: 350 * 12 ** min(t / SWELL, 1.0) * (1 - 0.4 * max(t - SWELL, 0) / FALL)
    sound = shaped(seconds, rise, 0.9, swell)
    pan = np.linspace(0.0, 1.0, len(sound))
    sound[:, 0] *= np.sqrt(1 - pan) * 1.4
    sound[:, 1] *= np.sqrt(pan) * 1.4
    return peaked(sound)


def riser():
    """Noise and a tone that climb together to the closing frame."""
    t = times(RISE)
    climb = (t / RISE) ** 2
    band = lambda at: 300 * 20 ** ((at / RISE) ** 1.5)
    air = peaked(shaped(RISE, band, 0.7, lambda at: (at / RISE) ** 2))
    pitch = 110 * 2 ** (3 * climb)
    tone = np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * climb * 0.35
    return peaked(air + np.stack([tone, tone], axis=1))


def impact(seconds):
    """A heavy low hit with a crack, and the long tail of a large room after it."""
    t = times(seconds)
    pitch = 38 + 80 * np.exp(-t / 0.06)
    boom = np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * np.exp(-t / 0.9)
    crack = peaked(shaped(0.5, lambda at: 1800, 1.6, lambda at: np.exp(-at / 0.06)))
    dry = np.stack([boom, boom], axis=1)
    dry[: len(crack)] += crack * 0.5
    room = shaped(seconds, lambda at: 500 * 0.6**at, 1.2, lambda at: np.exp(-at / 1.6))
    # The tail is the hit played in the room, a convolution done as a product of spectra.
    spectra = [
        np.fft.rfft(dry[:, side], 2 * len(t)) * np.fft.rfft(room[:, side], 2 * len(t))
        for side in range(2)
    ]
    tail = np.stack([np.fft.irfft(spectrum)[: len(t)] for spectrum in spectra], axis=1)
    tail /= np.abs(tail).max()
    return peaked(dry * 0.8 + tail * 0.55)


def bed(seconds):
    """A low, soft air and hum under the whole video, which breathes slowly."""
    t = times(seconds)
    breath = 0.75 + 0.25 * np.sin(2 * np.pi * t / (8 * BEAT))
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


def hits(closing):
    """When each hit of the beat plays until `closing`, how hard, and how loud: on each beat, then
    quickening under the riser to each half and each quarter of it, and swelling with it."""
    rising = closing - RISE
    quarter = 0
    while quarter * BEAT / 4 < closing - 1e-6:
        at = quarter * BEAT / 4
        # Each beat's quarters, of which the hits take every fourth, then every second, then all.
        every = 4 if at < rising else 2 if at < closing - RISE / 2 else 1
        if quarter % every == 0:
            swell = 1.0 + max(at - rising, 0.0) / RISE
            yield at, (1.0 if quarter % 4 == 0 else 0.7), swell
        quarter += 1


def ticks(until):
    """When each typing tick plays until `until`, and how hard: one on each off-beat, and soft ones
    around it, some of the time."""
    for beat in range(int(until / BEAT)):
        at = beat * BEAT
        yield at + BEAT / 2, 1.0
        for quarter in (1, 3):
            if rng.random() < 0.55:
                yield at + quarter * BEAT / 4, rng.uniform(0.3, 0.6)


def soundtrack(length, cuts, closing):
    """The sound design of a video of `length` seconds, which cuts at each second of `cuts` and
    shows its closing frame at `closing`, as stereo samples at RATE."""
    track = np.zeros((int(length * RATE), 2))
    lay(track, bed(length), 0.0, BED)
    for at, accent, swell in hits(closing):
        lay(track, hit(accent), at, HIT * swell)
    for at, accent in ticks(closing - RISE):
        lay(track, tick(accent), at, TICK)
    for cut in cuts:
        lay(track, whoosh(), cut - SWELL, WHOOSH)
    lay(track, riser(), closing - RISE, RISER)
    lay(track, impact(length - closing + 0.5), closing, IMPACT)
    peak = np.abs(track).max()
    return np.tanh(track / peak * 1.2) / np.tanh(1.2) * 0.89


def write(path, samples):
    with wave.open(str(path), "wb") as out:
        out.setnchannels(2)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
