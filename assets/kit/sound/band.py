"""The band: drums, basses, a chord machine and a voice, each worked out from nothing. Every function returns one or two
channels, about 1 at its loudest.
"""
import numpy as np

from voices import SR, TAU, Spectrum, colour, level, rng, seconds, slow, smooth

fade = lambda t, length, out=0.01: np.clip((length - t) / out, 0, 1)


def kick(hard=1.0, length=0.36):
    t = seconds(length); pitch = 47 + 62 * np.exp(-t / 0.045) + 330 * np.exp(-t / 0.0095); body = np.sin(TAU * np.cumsum(pitch) / SR) * np.exp(-t / 0.125) * np.minimum(1, t / 0.0006)
    click = colour(rng.normal(size=len(t)) * np.exp(-t / 0.0022), 1800, 9000) * 0.55 * hard; return level(np.tanh(body * 2.1) + click) * fade(t, length, 0.06)


def clap(length=0.34):
    t = seconds(length); both = []
    for ear in range(2):
        burst = sum(np.exp(-np.clip(t - at, 0, None) / 0.0065) * (t >= at) for at in (0, 0.0105 + ear * 0.0012, 0.0215 - ear * 0.0010)) * 0.8 + np.exp(-np.clip(t - 0.030, 0, None) / 0.075) * (t >= 0.030) * 0.75
        both.append(colour(rng.normal(size=len(t)) * burst, 850, 6500, 2) + 0.45 * colour(rng.normal(size=len(t)) * burst, 5000, 14000, 1))
    crack = np.sin(TAU * np.cumsum(185 + 160 * np.exp(-t / 0.008)) / SR) * np.exp(-t / 0.040) * 0.42; return level(np.stack(both) + crack) * fade(t, length, 0.05)


def hat(ring=0.032, tone=1.0):
    length = min(0.5, ring * 7 + 0.02); t = seconds(length); metal = sum(np.sign(np.sin(TAU * f * tone * t + rng.uniform(0, 6))) for f in (3170, 4210, 5390, 6240, 7830, 8950)) / 6
    return level(colour(metal * 0.55 + rng.normal(size=len(t)) * 0.5, 7200, 15000, 3) * np.exp(-t / ring) * np.minimum(1, t / 0.0004)) * fade(t, length)


def shaker(length=0.10):
    t = seconds(length); return level(colour(rng.normal(size=len(t)), 4200, 11000, 2) * np.exp(-((t - 0.026) / 0.018) ** 2)) * fade(t, length)


def knock(pitch=320.0, ring=0.028):
    """A dry block of wood or plastic, the small answer to the drums."""
    t = seconds(0.16); bend = pitch * (1 + 0.9 * np.exp(-t / 0.006)); return level(np.tanh(np.sin(TAU * np.cumsum(bend) / SR) * np.exp(-t / ring) * 1.8) + colour(rng.normal(size=len(t)) * np.exp(-t / 0.003), 900, 7000) * 0.4) * fade(t, 0.16)


def crash(length=2.4):
    s = Spectrum(length); shape = s.band(np.full(s.frames, 6800.0), 1.4, 0.8) * (np.exp(-np.clip(s.t, 0, None) / 0.55))[:, None]; return level(np.stack([s.noise(shape), s.noise(shape)])) * fade(seconds(length), length, 0.4)


def sub(pitch, length, start=None, slide=0.07, dirt=2.2, ring=9.0):
    """A bass that can slide into its note; the dirt is what a small speaker can play of it."""
    t = seconds(length); f = pitch * ((start or pitch) / pitch) ** np.exp(-t / slide); phase = TAU * np.cumsum(f) / SR; wave = np.sin(phase); shape = np.minimum(1, t / 0.005) * np.exp(-t / ring) * smooth((length - t) / 0.03)
    grit = colour(np.tanh(wave * dirt + 0.35 * np.sin(phase * 2 + 0.6)) ** 3, 90, 900, 1); return level((wave * 0.85 + 1.25 * grit) * shape)


def saws(pitches, length, cutoff, voices=5, detune=11.0, spread=0.9, top=6500, start=None, slide=0.05):
    """Saw waves a little out of tune with each other, behind a filter: `cutoff` says where it closes, over time (hertz)."""
    # Worked out in as few steps as its highest tone allows, and drawn finely afterwards.
    full = seconds(length); high = min(top, cutoff(full).max() * 3.2); less = 4 if high < 5000 else 2; rate = SR // less; t = np.arange(len(full) // less + 260) / rate; close = np.interp(t, full, cutoff(full)); out = np.zeros((2, len(t)))
    for pitch in pitches:
        for n in range(voices):
            off = 0 if voices == 1 else (n / (voices - 1) * 2 - 1); f = pitch * 2 ** ((off * detune + rng.normal(0, 1)) / 1200); f = f * ((start or pitch) / pitch) ** np.exp(-t / slide) if start else f; phase = (TAU * np.cumsum(f * np.ones(len(t))) / rate if start else TAU * f * t) + rng.uniform(0, TAU); one = np.zeros(len(t))
            for h in range(1, int(high / pitch) + 1):
                x = h * pitch / close; one += np.sin(h * phase) / h * (1 + 0.55 * np.exp(-((x - 0.92) / 0.22) ** 2)) / np.sqrt(1 + x ** 6)
            angle = (off * spread * (1 if len(pitches) == 1 or rng.random() < 0.5 else -1) + 1) * np.pi / 4; out += np.stack([one * np.cos(angle), one * np.sin(angle)])
    edge = np.minimum(1, np.arange(len(t), 0, -1) / 200); size = len(t) * less; return np.fft.irfft(np.fft.rfft(out * edge, axis=1), size, axis=1)[:, :len(full)]


def stab(pitches, length=0.30, bright=4200.0, close=0.115, floor=420.0):
    """One short chord: the filter snaps open and shuts again."""
    t = seconds(length); return level(np.tanh(level(saws(pitches, length, lambda t: floor + bright * np.exp(-t / close))) * 1.5)) * np.minimum(1, t / 0.002) * smooth((length - t) / 0.07)


def pad(pitches, length, cutoff, rise=0.6, leave=0.8):
    t = seconds(length); return level(saws(pitches, length, cutoff, 4, 15, top=2600)) * smooth(t / rise) * smooth((length - t) / leave)


VOWELS = {'a': ((800, 1.0, 95), (1200, 0.62, 110), (2850, 0.20, 170), (3700, 0.10, 220)), 'o': ((470, 1.0, 80), (860, 0.55, 90), (2700, 0.08, 170), (3600, 0.05, 220)), 'e': ((520, 1.0, 80), (1950, 0.42, 120), (2700, 0.26, 170), (3700, 0.10, 220)), 'u': ((340, 1.0, 70), (820, 0.32, 90), (2600, 0.05, 170), (3500, 0.03, 220))}


def voice(notes, length, says='ao', loose=1.0):
    """Someone who sings a syllable, cut out and played like an instrument. `notes` are (moment, pitch), it slides between them."""
    t = seconds(length); steps = np.zeros(len(t)); steps[:] = np.log2(notes[0][1] * 0.86)
    for at, pitch in notes: steps = np.where(t >= at, np.log2(pitch) + (steps - np.log2(pitch)) * np.exp(-np.clip(t - at, 0, None) / 0.030), steps)
    k = smooth(t / max(0.12, length * 0.75)); out = np.zeros((2, len(t)))
    for n, off in enumerate((-9, 0, 8)):
        f = 2 ** (steps + (off + 13 * loose * np.sin(TAU * 5.4 * t + n) * smooth((t - 0.14) / 0.2) + 6 * slow(len(t), 9)) / 1200); phase = TAU * np.cumsum(f) / SR + rng.uniform(0, 6); one = np.zeros(len(t))
        for h in range(1, int(4800 / min(p for _, p in notes)) + 1):
            tone = h * f; gain = 0
            for (fa, la, wa), (fb, lb, wb) in zip(VOWELS[says[0]], VOWELS[says[-1]]): gain = gain + (la + (lb - la) * k) / (1 + ((tone - (fa + (fb - fa) * k)) / ((wa + wb) * 0.62)) ** 2)
            one += np.sin(h * phase + h * h * 0.35) * (gain + 0.02) / h ** 0.35
        side = (n - 1) * 0.6; angle = (side + 1) * np.pi / 4; out += np.stack([one * np.cos(angle), one * np.sin(angle)])
    breath = colour(rng.normal(size=(2, len(t))), 1800, 7500, 1) * 0.10 * np.abs(out).max() * (0.4 + np.exp(-t / 0.03)); return level(np.tanh(level(out + breath) * 1.3)) * smooth(t / 0.012) * smooth((length - t) / 0.05)


def digital(length, strength, low, high, gate, dirt=0.55, sub_low=52.0, sub_high=96.0):
    """A wave of data going by: a growl that climbs or falls in steps, chopped up, ground down to a few bits and swirled.

    `strength`, `low`..`high` (hertz of the growl) and `gate` (chops a second) are functions of 0 to 1, or numbers.
    """
    n = len(seconds(length)); k = np.arange(n) / n; t = k * length; f = lambda x: x(k) if callable(x) else np.full(n, float(x)); power = f(strength); rate = f(gate); beat = np.cumsum(rate) / SR; tick = beat.astype(int); part = beat - tick
    dice = rng.integers(0, 5, tick[-1] + 2); size = rng.choice([1.0, 1.0, 0.75, 0.55, 0.3], tick[-1] + 2); lean = rng.uniform(-0.8, 0.8, tick[-1] + 2); step = np.array([1, 1.122, 1.335, 1.498, 2.0])[dice][tick]
    pitch = f(low) * (f(high) / f(low)) ** k * step; phase = TAU * np.cumsum(pitch) / SR; bend = (1.4 + 4.2 * (1 - part) ** 2) * power; out = []
    for ear in range(2):
        growl = np.sin(phase + bend * np.sin(phase * 1.5 + ear * 0.9) + 0.8 * np.sin(phase * 3.01 + ear)); fizz = rng.normal(size=n)[(np.arange(n) // np.maximum(2, (SR / (2200 + 9000 * power * (1 - part * 0.6)))).astype(int) * np.maximum(2, (SR / (2200 + 9000 * power * (1 - part * 0.6)))).astype(int)) % n]
        chop = np.minimum(1, part / 0.04) * smooth((size[tick] - part) / 0.10 + 0.5) * (1 - 0.45 * part); one = (growl * 0.8 + fizz * 0.26) * chop; bits = 2 ** (7 - 3.6 * dirt); one = np.round(one * bits) / bits * power * np.sqrt(1 + lean[tick] * (-1 if ear == 0 else 1))
        delay = (0.9 + 3.6 * (0.5 + 0.5 * np.sin(TAU * 0.9 * t + ear * 1.9))) * 0.001 * SR; at = np.arange(n) - delay; i = np.clip(at.astype(int), 0, n - 2); echo = one[i] * (1 - (at - i)) + one[i + 1] * (at - i); out.append(one + 0.75 * echo * (at > 0))
    out = colour(np.stack(out), 130, 9500, 1); under = np.sin(TAU * np.cumsum(sub_low + (sub_high - sub_low) * k) / SR) * power * (0.70 + 0.30 * np.cos(TAU * beat)); return level(out + 0.22 * under * np.abs(out).max())


def riser(length, low=180.0, high=5200.0, tone=None):
    """Something that is coming: air that climbs, and a note under it that is pulled up with it."""
    s = Spectrum(length); k = np.clip(s.t / length, 0, 1); shape = s.band(low * (high / low) ** (k ** 1.3), 0.7, 0.5) * (k ** 1.8)[:, None]; out = np.stack([s.noise(shape), s.noise(shape)]); out = out / np.abs(out).max()
    if tone: x = seconds(length) / length; pull = saws([tone], length, lambda t: 250 + 3000 * (t / length) ** 2, 5, 16, start=tone / 2, slide=length * 0.6, top=4000); out = out * 0.7 + pull / np.abs(pull).max() * x ** 1.6 * 0.6
    return level(out) * fade(seconds(length), length, 0.012)


def pop(low=170.0, high=520.0, ring=0.045):
    """A round, dry little sound for something that comes to rest."""
    t = seconds(0.20); return level(np.sin(TAU * np.cumsum(low + (high - low) * np.exp(-t / 0.012)) / SR) * np.exp(-t / ring) + colour(rng.normal(size=len(t)) * np.exp(-t / 0.0016), 1500, 9000) * 0.5) * fade(t, 0.2)


def echoes(sound, step, times=5, keep=0.52, high=2600):
    """Repeats, to one side and the other, each darker than the one before."""
    gap = int(step * SR); out = np.zeros((2, sound.shape[1] + gap * times)); one = sound
    for n in range(1, times + 1): one = colour(one, 220, high, 1) * keep; turn = one[::-1] if n % 2 else one; out[:, gap * n:gap * n + one.shape[1]] += turn * np.array([[1.0 if n % 2 else 0.45], [0.45 if n % 2 else 1.0]])
    return out
