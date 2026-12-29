"""The instruments. No recordings and no generated clips: every sound is worked out here from what would make it.

Air is noise that a moving thing stirs up, keys and buttons are small bodies that ring for a few hundredths of a second,
paper is a sheet that flaps, and the notes are struck bars and slow, slightly uneven strings. All of them return an array
of two channels, about 1 at its loudest.
"""
import numpy as np

SR = 48000
TAU = 2 * np.pi
rng = np.random.default_rng(41)


def seconds(n): return np.arange(int(n * SR + 0.5)) / SR
def db(value): return 10 ** (value / 20)
def stereo(mono): return np.stack([mono, mono])
def level(sound, to=1.0): return sound * (to / (np.abs(sound).max() + 1e-9))
def smooth(k): k = np.clip(k, 0, 1); return k * k * (3 - 2 * k)


def slow(n, rate):
    """A value that wanders: random, but never faster than `rate` times a second. About -1 to 1."""
    count = int(n / SR * rate) + 4
    points = rng.normal(0, 0.5, count); x = np.arange(n) / SR * rate; i = x.astype(int); k = smooth(x - i)
    return points[i] * (1 - k) + points[i + 1] * k


def pan(mono, where):
    """`where` is -1 left to 1 right, a number or one for every sample. The far ear hears it a little later and duller."""
    where = np.clip(where, -1, 1) * np.ones(len(mono)); angle = (where + 1) * np.pi / 4
    late = 13; dull = np.convolve(np.concatenate([np.zeros(late), mono])[:len(mono)], np.ones(5) / 5, 'same'); far = np.abs(where)
    left = np.where(where > 0, mono * (1 - far) + dull * far, mono); right = np.where(where < 0, mono * (1 - far) + dull * far, mono)
    return np.stack([left * np.cos(angle), right * np.sin(angle)]) * 1.25


class Spectrum:
    """Noise with a shape that changes from moment to moment."""
    SIZE, HOP = 2048, 512

    def __init__(self, length):
        self.n = int(length * SR + 0.5); self.frames = self.n // self.HOP + 5; self.window = np.sqrt(np.hanning(self.SIZE + 1)[:-1])
        self.f = np.maximum(np.fft.rfftfreq(self.SIZE, 1 / SR), 12.0); self.octave = np.log2(self.f); self.t = (np.arange(self.frames) - 2 + self.SIZE / self.HOP / 2) * self.HOP / SR

    def noise(self, gain):
        """`gain` is one row of the spectrum for every frame."""
        shape = (self.frames, len(self.f)); spectrum = (rng.normal(size=shape) + 1j * rng.normal(size=shape)) * gain
        pieces = np.fft.irfft(spectrum, axis=1) * self.window; out = np.zeros((self.frames + 4) * self.HOP)
        for i, piece in enumerate(pieces): out[i * self.HOP:i * self.HOP + self.SIZE] += piece
        return out[self.HOP * 2:][:self.n] * 90

    def band(self, centre, below, above):
        """A hill in the spectrum around `centre` (one for every frame), so many octaves wide on either side."""
        off = self.octave[None, :] - np.log2(np.maximum(centre, 20))[:, None]
        return np.exp(-0.5 * (off / np.where(off < 0, below, above)) ** 2) / np.sqrt(np.maximum(centre, 20) / 400)[:, None]


def colour(sound, low=None, high=None, order=2):
    """Everything below `low` and above `high` fades away, without moving anything in time."""
    n = sound.shape[-1]; size = 2 ** int(np.ceil(np.log2(n + 4800))); f = np.fft.rfftfreq(size, 1 / SR); g = np.ones(len(f))
    if low: g = g / np.sqrt(1 + (low / np.maximum(f, 1e-3)) ** (2 * order))
    if high: g = g / np.sqrt(1 + (f / high) ** (2 * order))
    return np.fft.irfft(np.fft.rfft(sound, size) * g, size)[..., :n]


def whoosh(length, speed, side, body=1.0, root=170.0, silk=1.0, fall=0.30, tune=None, sing=0.0):
    """What a move of the camera does to the air. `speed` (0 to 1) and `side` (-1 to 1) are functions of time.

    `root`, `body`, `silk` and `sing` may change over time too: they are what makes one move sound like another. With
    `tune` the air also blows over something hollow, and a few pitches ring in it.
    The quicker, the higher and the louder; past its peak it drops in pitch, as anything does that goes by.
    """
    s = Spectrum(length); v = np.clip(speed(s.t), 0, 1); slope = np.gradient(v, s.t); going = np.convolve(np.clip(-slope / (np.abs(slope).max() + 1e-6), 0, 1), np.hanning(17) / np.hanning(17).sum(), 'same')
    root, body, silk, sing = (x(s.t) if callable(x) else np.full(s.frames, float(x)) for x in (root, body, silk, sing)); hollow = sum((np.exp(-0.5 * ((s.octave - np.log2(p)) / 0.035) ** 2) for p in tune or []), np.zeros(len(s.f)))
    centre = root * 2 ** (v * 3.9) * (1 - fall * going); air = v ** 2.0; both = []
    for ear in range(2):
        gust = 1 + 0.42 * slow(s.n, 9) + 0.22 * slow(s.n, 23)
        low = s.noise(s.band(centre * 0.36, 0.8, 0.5) * (air * 0.85 * body)[:, None]); mid = s.noise(s.band(centre * (1 + 0.05 * ear), 0.75, 0.62) * air[:, None]); top = s.noise(s.band(centre * 3.4, 0.55, 0.70) * (v ** 3.2 * 0.46 * silk)[:, None]) + (s.noise(hollow[None, :] * (v ** 1.7 * sing)[:, None]) * (1 + 0.3 * slow(s.n, 5)) if tune else 0)
        both.append(low * (1 + 0.25 * slow(s.n, 6)) + mid * gust + top * (1 + 0.5 * slow(s.n, 31)))
    left, right = both; middle = (left + right) * 0.5; angle = (np.clip(side(np.arange(s.n) / SR), -1, 1) + 1) * np.pi / 4
    return np.stack([(middle * 0.65 + left * 0.55) * np.cos(angle), (middle * 0.65 + right * 0.55) * np.sin(angle)]) * 1.4


def body(modes, length=0.12, strike=0.0012, bright=0.5):
    """A small thing that is hit: `modes` are (pitch, loudness, how long it rings)."""
    t = seconds(length); out = np.zeros(len(t))
    for pitch, loud, ring in modes: out += loud * np.sin(TAU * pitch * t + rng.uniform(0, 1.2)) * np.exp(-t / ring)
    tick = rng.normal(size=len(t)) * np.exp(-t / strike) * bright; out = (out + np.convolve(tick, [0.5, 0.0, -0.5], 'same')) * np.minimum(1, t / 0.00025)
    return out * np.minimum(1, (length - t) / 0.01)


def key(hard=1.0, wide=False):
    """One key of a flat laptop keyboard: down on its rubber, and up again. No two are alike."""
    r = lambda spread: rng.uniform(1 - spread, 1 + spread); deep = 0.72 if wide else 1.0
    down = body([(152 * deep * r(.08), 0.9, .013), (410 * deep * r(.10), 0.50, .010), (1180 * deep * r(.12), 0.30, .0060), (2650 * r(.12), 0.16, .0040), (4300 * r(.1), 0.07, .0025)], 0.09, 0.0011, 0.55 * hard)
    up = body([(520 * deep * r(.1), 0.30, .006), (1750 * r(.12), 0.20, .0040), (3900 * r(.12), 0.09, .0025)], 0.05, 0.0007, 0.35)
    out = np.zeros(int(0.19 * SR)); out[:len(down)] += down * hard; at = int(rng.uniform(.058, .082) * SR); out[at:at + len(up)] += up * 0.42 * hard
    return out


def button(low=1.0):
    """A finger on a button: a dull push, and the lighter sound of letting go."""
    down = body([(118 * low, 1.0, .022), (262 * low, 0.55, .016), (930 * low, 0.32, .0085), (2350, 0.17, .0045)], 0.14, 0.0010, 0.5); up = body([(340 * low, 0.40, .010), (1480 * low, 0.30, .0060), (3300, 0.15, .0032)], 0.07, 0.0007, 0.4)
    out = np.zeros(int(0.34 * SR)); out[:len(down)] += down; at = int(0.150 * SR); out[at:at + len(up)] += up * 0.55
    return level(out)


def tap(pitch=700.0, soft=0.5):
    """Something small and light that comes to rest on something else."""
    return level(body([(pitch, 0.7, .014), (pitch * 1.83, 0.32, .0085), (pitch * 3.1, 0.14, .0045), (165, 0.55 * soft, .018)], 0.12, 0.0009, 0.35))


def deep(length=1.6, top=88.0, floor=36.0, hold=0.42, dirt=0.35):
    """A weight that falls in a large room, more felt than heard; a little dirt keeps it there on small speakers."""
    t = seconds(length); pitch = floor + (top - floor) * np.exp(-t / 0.060); wave = np.sin(TAU * np.cumsum(pitch) / SR); shape = np.minimum(1, t / 0.004) * np.exp(-t / hold); warm = np.tanh(wave * 2.6 * shape) * dirt
    knock = colour(rng.normal(size=len(t)) * np.exp(-t / 0.018), 60, 420) * 0.9
    return level(wave * shape + warm + knock) * smooth((length - t) / 0.2)


def bar(pitch, length=2.2, soft=0.5):
    """A struck wooden bar with a glass edge. `soft` is how much felt there is on the stick."""
    t = seconds(length); out = np.zeros(len(t)); drift = rng.uniform(-0.0008, 0.0008)
    for ratio, loud, ring in [(1, 1.0, 0.62), (2.0, 0.10, 0.40), (3.93, 0.30 * (1 - soft), 0.16), (9.2, 0.10 * (1 - soft), 0.045)]:
        if pitch * ratio < 15000: out += loud * np.sin(TAU * pitch * ratio * (1 + drift) * t) * np.exp(-t / (ring * (440 / pitch) ** 0.35))
    felt = colour(rng.normal(size=len(t)) * np.exp(-t / 0.006), 250, 2600) * 0.28 * (1 - soft * 0.4)
    return level(out * np.minimum(1, t / (0.001 + 0.006 * soft)) + felt) * smooth((length - t) / 0.3)


def strings(pitches, length, swell, bright=1500.0):
    """A held chord. Every note is five strings that are not quite in tune, each a little to one side. `swell` is its loudness over time."""
    # Nothing in it is higher than 5000 Hz, so a quarter of the usual steps is enough to work it out.
    low = SR // 4; full = seconds(length); t = np.arange(len(full) // 4 + 2) / low; wander = lambda rate: np.interp(t, np.arange(0, t[-1] + 2 / rate, 1 / rate), rng.normal(0, 0.5, len(np.arange(0, t[-1] + 2 / rate, 1 / rate)))); out = np.zeros((2, len(t)))
    for pitch in pitches:
        for n in range(5):
            cents = rng.normal(0, 4.5) + 2.2 * wander(0.7); phase = TAU * np.cumsum(pitch * 2 ** (cents / 1200)) / low + rng.uniform(0, TAU); tone = np.zeros(len(t))
            for h in range(1, 9):
                if pitch * h < 5000: tone += np.sin(phase * h + rng.uniform(0, TAU)) / h ** 1.25 / np.sqrt(1 + (pitch * h / bright) ** 3)
            side = (n - 2) / 2 * 0.75; angle = (side + 1) * np.pi / 4; breath = 1 + 0.28 * wander(0.9); out += np.stack([tone * np.cos(angle), tone * np.sin(angle)]) * breath * (300 / pitch) ** 0.25
    whole = np.fft.irfft(np.fft.rfft(out, axis=1), len(t) * 4, axis=1)[:, :len(full)]
    return level(whole) * swell(full)


NOTES = [587.33, 659.26, 739.99, 880.0, 987.77]


def sparks(length, density, where, pitch=lambda k: 2.0, spread=0.6, hard=0.5):
    """Numbers, made audible: thousands of specks a few thousandths of a second long, never the same twice.

    `density` is how many a second, `where` the side they come from and `pitch` how many octaves up, all over time. They
    keep to five notes, so however many there are they stay in tune with everything else.
    """
    out = np.zeros((2, int(length * SR) + SR // 4)); step = 0.01; at = 0.0
    while at < length:
        for _ in range(rng.poisson(max(0.0, density(at)) * step)):
            t0 = at + rng.uniform(0, step); octave = pitch(at) + rng.normal(0, 0.55); note = rng.choice(NOTES) * 2 ** round(octave); note = note if note < 9500 else note / 2
            long = rng.uniform(0.004, 0.016) * (1 + 1.2 * (rng.random() < 0.10)); t = seconds(long); bend = rng.uniform(0.6, 2.2) * hard; speck = np.sin(TAU * note * t + bend * np.sin(TAU * note * rng.choice([0.5, 1.5, 2.0, 3.0]) * t)) * np.hanning(len(t)) ** 0.7
            loud = min(1.0, rng.pareto(2.6) * 0.32 + 0.06) * (2200 / max(note, 1100)) ** 0.55; side = np.clip(where(at) + rng.normal(0, spread), -1, 1); angle = (side + 1) * np.pi / 4; i = int(t0 * SR); out[0, i:i + len(t)] += speck * loud * np.cos(angle); out[1, i:i + len(t)] += speck * loud * np.sin(angle)
        at += step
    return out[:, :int(length * SR)]


def paper(length):
    """A long stretch of paper being moved, to be cut from: a hiss that flaps, and small creases that crack."""
    n = int(length * SR + 0.5); s = Spectrum(length); hiss = s.noise(s.band(np.full(s.frames, 2600.0), 1.0, 0.8)); flap = np.clip(0.42 + 0.75 * slow(n, 13) + 0.35 * slow(n, 29), 0.03, None) ** 1.5; cracks = np.zeros(n)
    for _ in range(int(length * 34)):
        i = rng.integers(0, n - 900); long = rng.integers(60, 520); cracks[i:i + long] += rng.normal(size=long) * np.exp(-np.arange(long) / (long / 5)) * min(1.6, rng.pareto(2.2) * 0.4)
    return level(hiss / hiss.std() * flap * 0.5 + colour(cracks, 900, 8500) * 1.5)


def sheet_down(loose=1.0):
    """A sheet that lands on others: the air under it goes first, then the paper touches."""
    length = 0.42; t = seconds(length); s = Spectrum(length); k = s.t
    puff = s.noise(s.band(np.full(s.frames, 330.0), 0.9, 0.9) * np.exp(-((k - 0.085) / 0.045) ** 2)[:, None]); slide = s.noise(s.band(np.full(s.frames, 3000.0 * rng.uniform(.85, 1.15)), 0.9, 0.8) * (np.exp(-((k - 0.07) / 0.05) ** 2) * 0.55 * loose)[:, None])
    touch = np.zeros(len(t)); i = int(0.105 * SR); hit = body([(205 * rng.uniform(.9, 1.1), 0.8, .016), (480 * rng.uniform(.9, 1.1), 0.35, .009)], 0.09, 0.0035, 0.75); touch[i:i + len(hit)] = hit
    return level(puff / np.abs(puff).max() * 0.75 + slide / np.abs(slide).max() * 0.55 + touch * 0.8), 0.105
