"""The rooms the sounds are in. The hall is the hall of the film: 19 by 18 metres and 8.4 high."""
import numpy as np

from voices import SR, colour, rng, seconds


def tail(length, low, high, smear):
    """The end of an echo: noise that dies away, the high part sooner than the low one, and starts without an edge."""
    n = int(length * SR); f = np.fft.rfftfreq(n, 1 / SR); t = np.arange(n) / SR; edges = [0, 180, 400, 800, 1600, 3200, 6400, 24000]; out = np.zeros((2, n))
    for i, (a, b) in enumerate(zip(edges, edges[1:])):
        dies = low + (high - low) * i / (len(edges) - 2); keep = (f >= a) & (f < b)
        for ear in range(2): out[ear] += np.fft.irfft(np.fft.rfft(rng.normal(size=n)) * keep, n) * 10 ** (-3 * t / dies)
    return out * (1 - np.exp(-t / smear))


def hall(size=(19.0, 8.4, 18.0), source=(9.5, 4.0, 5.0), ear=(9.6, 3.2, 12.5), order=7, keep=0.80):
    """Every wall, the floor and the ceiling throw the sound back; the first echoes come from where they really are."""
    out = np.zeros((2, int(2.6 * SR))); r = np.arange(-order, order + 1); direct = np.linalg.norm(np.subtract(source, ear))
    for i in r:
        for j in r:
            for k in r:
                bounces = abs(i) + abs(j) + abs(k)
                if not 0 < bounces <= order: continue
                spot = [n * side + (s if n % 2 == 0 else side - s) for n, side, s in zip((i, j, k), size, source)]; off = np.subtract(spot, ear); far = np.linalg.norm(off); at = int((far - direct) / 343 * SR + rng.uniform(0, 40)); loud = keep ** bounces * direct / far; side = off[0] / far
                for e, sign in ((0, -1), (1, 1)): out[e, at + int(max(0, -side * sign) * 28)] += loud * (0.72 + 0.28 * side * sign)
    early = colour(out, 90, 5200, 1); late = colour(tail(2.6, 1.9, 0.65, 0.055), 80, 3200, 1); late *= 0.055 / late.std() * 0.16
    return normal(early * 0.8 + late)


def plate(length=4.2): return normal(colour(tail(length, 3.6, 1.3, 0.030), 170, 3800, 1))
def small(length=0.5): return normal(colour(tail(length, 0.36, 0.18, 0.002), 160, 5000, 1))
def normal(echo): return echo / np.sqrt((echo ** 2).sum(axis=1).mean())


class Room:
    def __init__(self, echo): self.echo = echo

    def __call__(self, sound):
        n = sound.shape[1]; size = 2 ** int(np.ceil(np.log2(n + self.echo.shape[1]))); return np.fft.irfft(np.fft.rfft(sound, size) * np.fft.rfft(self.echo, size), size)[:, :n]
