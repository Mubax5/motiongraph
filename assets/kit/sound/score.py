"""The effects, and the mix of effects and song.

    node film.mjs cues; python sound/tune.py
    python sound/score.py            writes out/sound/film.wav and one file for each layer
    python sound/look.py             draws it

Every moment comes from the film itself. Five layers: air (what the camera does), data (the waves of dots), hands (keys and
buttons), paper, and weight (felt more than heard). The song makes room whenever one of them has something to say.
"""
import json
import pathlib
import sys
import wave as files

import numpy as np

import space
from band import digital, pop
from voices import SR, button, colour, db, deep, key, level, pan, paper, rng, seconds, sheet_down, smooth, sparks, stereo, tap, whoosh

HERE = pathlib.Path(__file__).resolve().parent.parent
cues = json.loads((HERE / 'out/film/cues.json').read_text()); LENGTH = cues['length']; N = int(round(LENGTH * SR))
WHITE, APP, HOME, DOTS, THROUGH, CUT = (cues[name] for name in ('white', 'app', 'home', 'dots', 'through', 'cut'))
SAY = cues['titles']  # how many letters each line has
bell = lambda middle, width: lambda t: np.exp(-(((np.asarray(t) - middle) / width) ** 2))


class Mix:
    ROOMS = {'hall': space.hall, 'plate': space.plate, 'small': space.small}

    def __init__(self):
        self.layers = {name: np.zeros((2, N)) for name in ('air', 'data', 'hands', 'paper', 'weight')}; self.sends = {name: {room: None for room in self.ROOMS} for name in self.layers}; self.log = []; self.dips = np.zeros(N)

    def add(self, layer, sound, at, loud, side=0.0, name=None, **rooms):
        """`loud` in decibels; `rooms` says how much of it goes to which echo, in decibels under the sound itself."""
        sound = np.asarray(sound); sound = (pan(sound, side) if sound.ndim == 1 else sound) * db(loud); i = int(round(at * SR)); a, b = max(0, -i), min(sound.shape[1], N - i)
        if b <= a: return
        self.layers[layer][:, i + a:i + b] += sound[:, a:b]
        for room, under in rooms.items():
            if self.sends[layer][room] is None: self.sends[layer][room] = np.zeros((2, N))
            self.sends[layer][room][:, i + a:i + b] += sound[:, a:b] * db(under)
        if name: self.log.append((at, layer, name))

    def dip(self, at, depth, back=0.35):
        """The rest makes room for a moment."""
        t = np.arange(N) / SR - at; self.dips = np.minimum(self.dips, -depth * np.where(t < 0, smooth(1 + t / 0.05), np.exp(-np.maximum(t, 0) / back)))

    def finish(self):
        echo = {name: space.Room(make()) for name, make in self.ROOMS.items()}; done = {}
        for name, dry in self.layers.items():
            wet = sum((echo[room](sent) for room, sent in self.sends[name].items() if sent is not None), np.zeros((2, N))); done[name] = (dry + wet)
        return done


mix = Mix()
hall = dict(hall=-9); close = dict(small=-13); wide = dict(plate=-13)

# --- The air. One breath that follows the camera, frame by frame.
rows = np.array(cues['camera']); clock, speed, across = rows[:, 0], rows[:, 1], rows[:, 2]
big = np.where(clock > HOME + 0.9, 1.9, 1.0); push = speed * big; drive = np.maximum(0, push / (push + 1.6) - 0.20) * 1.27
edge = [0] + [i for i in range(2, len(speed) - 2) if speed[i] < speed[i - 1] and speed[i] <= speed[i + 1]] + [int(np.argmin(abs(clock - THROUGH))), len(speed)]; side = np.zeros(len(speed))
for a, b in zip(sorted(edge), sorted(edge)[1:]):
    if b - a < 6: continue
    way = np.cumsum(speed[a:b]) / speed[a:b].sum(); lean = (across[a:b] * speed[a:b]).sum() / (speed[a:b] ** 2).sum(); side[a:b] = np.clip(lean * 1.7, -0.9, 0.9) * (1 - 2 * way)
side = np.convolve(side, np.hanning(13) / np.hanning(13).sum(), 'same')
# What the air blows over is different in every place: rising to the mark, wooden in the hall, tight at the buttons, low and
# wide into the dark, silky around the quiz. (moment, pitch, weight, silk)
PLACES = [(0, 170, 1.0, 1.0), (9.0, 210, 0.8, 1.4), (THROUGH - 0.02, 260, 0.7, 1.8), (THROUGH + 0.05, 120, 1.4, 0.6), (18.2, 330, 0.5, 2.0), (19.25, 330, 0.5, 2.0), (19.6, 110, 1.9, 1.1), (21.0, 150, 1.3, 0.7), (24.0, 280, 0.6, 1.6), (25.05, 280, 0.6, 1.6), (25.5, 210, 0.6, 2.4), (27.0, 210, 0.6, 2.4), (30.4, 130, 1.5, 0.9), (LENGTH, 130, 1.5, 0.9)]
place = lambda n: lambda t: np.interp(t, [row[0] for row in PLACES], [row[n] for row in PLACES])
mix.add('air', whoosh(LENGTH, lambda t: np.interp(t, clock, drive), lambda t: np.interp(t, clock, side), place(2), place(1), place(3)), 0, -4.5, name='camera', hall=-15)


def rush(peak, long=0.24, loud=-6, start=-0.8, end=0.8, root=220, silk=1.8, body=0.8, strong=0.72, name='rush', **rooms):
    """A quick one of its own: slow to come, quick to go."""
    mix.add('air', whoosh(long * 6, lambda t: strong * np.where(t < long * 3.6, np.exp(-((t - long * 3.6) / long / 1.25) ** 2), np.exp(-((t - long * 3.6) / long / 0.62) ** 2)), lambda t: start + (end - start) * smooth((t / long - 2.2) / 2.6), body, root, silk), peak - long * 3.6, loud, name=name, **rooms)


def wave(at, long, loud, low, high, gate, shape, hit=None, **rooms):
    """The dots. A growl in steps, its grains behind it, and the song steps back for it."""
    mix.add('data', digital(long, shape, low, high, gate), at, loud, name='digital wave', **rooms); mix.add('data', sparks(long, lambda t: 260 * float(shape(np.array(min(1.0, t / long)))), lambda t: 0, lambda t: 1.0, 0.9), at, loud - 9, plate=-12)
    peak = at + long * float(np.argmax(shape(np.linspace(0, 1, 200)))) / 200; mix.dip(peak, 3.5, long * 0.4)
    if hit is not None: mix.add('weight', deep(0.5, 130, 52, 0.10, 0.6), hit, loud + 2, name='wave sets off')


def title(at, count, step, loud=-24, room=close, spread=0.45):
    """A line that comes in: a flick of air, a dry tick for every letter, and one round stop."""
    rush(at + 0.16, 0.10, loud + 11, -spread, spread * 0.6, 380, 2.2, 0.3, 0.6, 'line', **room)
    for n in range(count): mix.add('hands', key(rng.uniform(0.5, 0.8)), at + n * step + 0.10 + rng.normal(0, 0.004), loud + rng.normal(0, 1.2), (n / max(1, count - 1) * 2 - 1) * spread, name='letter', **room)
    mix.add('hands', pop(150, 430), at + count * step + 0.13, loud + 7, spread * 0.3, name='line stops', **room)


def press(at, low=1.0):
    """A button, with the whole mix leaning back from it."""
    mix.dip(at, 7, 0.16); mix.add('hands', button(low), at, -1.5, 0.0, name='button', small=-12, plate=-20); mix.add('hands', pop(120, 620, 0.030), at, -8, name='button'); mix.add('weight', deep(0.5, 120, 50, 0.10, 0.5), at + 0.01, -8, name='button')


rise, fall, hump = lambda k: smooth(k / 0.75) * (1 - smooth((k - 0.86) / 0.14)), lambda k: smooth(k / 0.07) * (1 - k) ** 1.1, lambda k: np.sin(np.pi * np.clip(k, 0, 1)) ** 1.2

# --- The scan: a machine that reads the hall, quicker and quicker, until the light is there.
mix.add('data', digital(3.75, lambda k: 0.30 + 0.70 * k ** 1.4, 62, 330, lambda k: 6 + 22 * k ** 1.5, 0.75, 40, 74), 0, -11, name='scan', hall=-10)
mix.add('data', sparks(4.6, lambda t: 40 + 260 * smooth(t / 3.0) if t < 3.5 else 300 * (1 - smooth((t - 3.5) / 1.1)), lambda t: 0.5 * np.sin(t * 2.3), lambda t: 0.2 + 1.0 * smooth(t / 3.6), 0.7), 0.0, -20, name='scan', hall=-7)
mix.add('weight', deep(1.1, 95, 40, 0.24), 0.02, -7, name='start', hall=-10); mix.add('weight', deep(1.6, 100, 38, 0.42, 0.5), 3.70, -4.5, name='light is there', hall=-9)
rush(3.70, 0.42, -8, 0, 0, 260, 1.8, 0.8, 0.70, 'light', hall=-9)
title(2.05, SAY['first'], 0.05, room=hall)
for ear in (-1, 1): rush(4.06, 0.24, -4, 0.1 * ear, 0.98 * ear, 190, 1.6, 1.1, 0.72, 'past the word', hall=-12)
title(4.30, SAY['name'], 0.055, -22, hall)

# --- White.
wave(DOTS - 0.05, 1.35, -7, 520, 85, lambda k: 26 - 14 * k, hump, DOTS, plate=-14); rush(DOTS + 0.55, 0.24, -7, 0.7, -0.7, 210, name='dots close', **wide)
title(WHITE + 0.3, SAY['a'], 0.045); title(WHITE + 0.8, SAY['b'], 0.045); title(WHITE + 2.05, SAY['c'], 0.045, -22); title(WHITE + 2.3, SAY['d'], 0.045, -22); rush(WHITE + 1.75, 0.16, -8, 0.5, -0.7, name='words leave', **close)
spin = seconds(1.0); mix.add('air', whoosh(1.0, lambda t: 0.62 * bell(0.28, 0.24)(t), lambda t: 0.5 * np.sin(t * 24), 0.5, 380, 2.0) * (0.35 + 0.65 * np.abs(np.sin(np.pi * np.cumsum(17 * np.exp(-spin * 1.5)) / SR))), WHITE + 2.52, -5, name='the mark spins down', **close)
mix.add('hands', pop(130, 520, 0.06), WHITE + 3.02, -8, name='the mark lands', **wide); wave(WHITE + 2.98, 1.5, -12, 110, 260, lambda k: 14 + 6 * k, fall, plate=-14)
mix.add('weight', deep(2.2, 120, 36.7, 0.50, 0.55), THROUGH, -1.0, name='through the mark', hall=-9)

# --- The laptop.
s = seconds(1.1); mix.add('hands', colour(rng.normal(size=len(s)) * (0.5 + 0.5 * np.sin(s * 160 + 3 * np.sin(s * 7))) * bell(0.40, 0.28)(s), 260, 1500), THROUGH + 0.05, -20, 0.25, name='hinge', **hall)
mix.add('hands', tap(260, 1.0), THROUGH + 0.95, -9, 0.2, name='lid is open', **hall); rush(CUT - 0.05, 0.22, -7, 0, 0, 170, 1.0, 1.2, 0.66, 'into the screen', **close); mix.add('weight', deep(0.8, 105, 44, 0.16, 0.4), CUT, -7, name='inside', small=-12)

# --- Ask it.
wave(APP - 0.42, 1.65, -8, 140, 620, lambda k: 12 + 16 * k, hump, APP - 0.35, plate=-15)
for n in range(2): rush(APP + 0.86 + n * 0.20, 0.13, -7, 0.8, -0.2 + 0.4 * n, 300, name='file flies', **close); mix.add('hands', pop(150 + 30 * n, 480 + 90 * n), APP + 0.98 + n * 0.20, -7.5, -0.25 + n * 0.35, name='file', **close); mix.add('hands', tap(420 + 70 * n, 1.0), APP + 0.98 + n * 0.20, -10, -0.25 + n * 0.35, **close)
mix.add('hands', button(1.3), APP + 1.55, -9, name='both let in', **close)
k = np.linspace(0, 1, 4000); pen = (k + 0.055 * np.sin(k * np.pi * 6) * (1 - k) - 0.05 * np.sin(k * np.pi * 2)) * (cues['letters'] + 7.5)
for n in range(cues['letters']):
    at = APP + 1.75 + 2.70 * np.interp(n + 1.2, pen, k); gap = n and cues['spaces'][n - 1] > 3.6
    if gap: mix.add('hands', key(1.0, True), at - 0.045, -9.5, -0.05, name='space', **close)
    mix.add('hands', key(1.0 if gap or n == 0 else rng.uniform(0.68, 0.95)), at + rng.normal(0, 0.004), -8.5, -0.30 + 0.6 * n / cues['letters'] + rng.normal(0, 0.06), name='key', **close)
mix.dips = np.minimum(mix.dips, -2.2 * smooth((np.arange(N) / SR - APP - 1.7) / 0.2) * (1 - smooth((np.arange(N) / SR - APP - 4.4) / 0.3)))
title(APP + 4.05, SAY['input'], 0.05, -21)
SEND = APP + 5.35; press(SEND); wave(SEND + 0.12, 1.38, -4.5, 95, 760, lambda k: 14 + 20 * k, rise, SEND + 0.12, plate=-14)

# --- Get it.
DARK = SEND + 1.42; mix.add('weight', deep(2.0, 125, 34, 0.50, 0.6), DARK, -1.5, name='into the dark', plate=-18)
rush(APP + 8.55, 0.22, -8, -0.4, 0.4, 170, 1.0, 1.0, name='graph steps out', **close)
for n in range(5): mix.add('hands', pop(140 + 26 * n, 380 + 80 * n, 0.03), APP + 8.10 + n * 0.21, -12, -0.5 + n * 0.25, name='point', **close)
title(APP + 8.85, SAY['result'], 0.06, -20, wide, 0.6)
GO = APP + 11.22; mix.add('hands', pop(190, 420, 0.03), GO - 0.72, -9, 0.1, name='button comes up', **close); press(GO, 1.12); wave(GO + 0.10, 1.15, -6, 560, 120, lambda k: 24 - 10 * k, hump, GO + 0.1, plate=-14)
spin = seconds(1.7); mix.add('air', whoosh(1.7, lambda t: 0.72 * bell(0.78, 0.36)(t), lambda t: 0.8 - 1.2 * smooth(t / 1.4), 0.6, 340, 1.8) * (0.25 + 0.75 * np.abs(np.sin(np.pi * np.cumsum(9.5 - 4.2 * np.clip(spin / 1.5, 0, 1)) / SR)) ** 1.6), APP + 11.35, -5, name='card spins', small=-13)

# --- Learn it.
for n in range(4): mix.add('hands', tap(330 + 45 * n, 1.0), APP + 12.72 + n * 0.14, -7, -0.24 + n * 0.16, name='answer', **close); mix.add('hands', pop(130 + 18 * n, 420 + 60 * n), APP + 12.72 + n * 0.14, -9, -0.24 + n * 0.16, **close)
title(APP + 12.65, SAY['choice'], 0.045, -25)
RIGHT = APP + 14.0; press(RIGHT, 1.05); mix.add('hands', pop(300, 620, 0.05), RIGHT + 0.16, -9, name='right', **wide); wave(RIGHT + 0.12, 1.0, -9, 150, 420, 16, fall, plate=-14)
FLIP = APP + 14.95; rush(FLIP + 0.58, 0.20, -4.5, -0.7, 0.7, 210, name='card turns', **close); mix.add('hands', tap(240, 1.0), FLIP + 0.86, -7, name='card is round', **close); mix.add('weight', deep(0.5, 110, 50, 0.10, 0.4), FLIP + 0.86, -9); wave(FLIP + 0.78, 1.0, -9, 170, 560, 18, fall, plate=-14)

# --- Paper. Each sheet is heard as far as it is from the camera, on the side where it goes by.
rustle = paper(24.0)
for track in cues['sheets']:
    when, where, near, fast = np.array(track).T
    if len(when) < 8: continue
    loud = np.clip(fast / 2.2, 0, 1.6) * np.clip(1.15 / np.maximum(near, 0.42), 0, 2.2) ** 1.45
    if loud.max() < 0.05: continue
    inside_hall = when[0] < 9 or when[0] > HOME; n = int((when[-1] - when[0]) * SR); own = np.linspace(when[0], when[-1], n); i = rng.integers(0, len(rustle) - n); env = np.interp(own, when, loud) * smooth((own - own[0]) / 0.1) * smooth((own[-1] - own) / 0.1)
    mix.add('paper', rustle[i:i + n] * env, when[0], -13, np.interp(own, when, where) * 1.2, name='sheet goes by' if loud.max() > 0.8 else None, **(dict(hall=-9) if inside_hall else dict(small=-14)))
WIPE = APP + 16.25; s = seconds(1.5); mix.add('paper', rustle[:len(s)] * bell(0.52, 0.25)(s), WIPE, 0, -0.9 + 1.8 * smooth((s - 0.1) / 0.9), name='the last sheet', hall=-13); rush(WIPE + 0.56, 0.26, -2.5, -0.9, 0.9, 180, 1.4, 1.4, 0.8, 'the last sheet', hall=-13); mix.dip(WIPE + 0.5, 3, 0.3)

# --- Write it: the pages come down one after the other, and the cover last.
title(HOME + 0.5, SAY['artefact'], 0.05, -23, hall)
for n, at in enumerate(cues['landings']):
    sound, touch = sheet_down(); cover = n == len(cues['landings']) - 1; mix.add('paper', sound, at - touch, 0 if cover else -4 + rng.normal(0, 0.8), 0.12 + rng.normal(0, 0.05), name='page lands', hall=-14); mix.add('hands', tap(190 + 12 * n, 1.0), at, -8 if cover else -12, 0.1, hall=-14)
mix.add('weight', deep(1.1, 115, 38, 0.26, 0.5), cues['landings'][-1], -5, name='the cover', hall=-10)

# --- The end.
LOGO = HOME + 6.62; rush(LOGO - 0.05, 0.34, -6, 0, 0, 200, 1.4, 1.2, 0.72, 'the name', hall=-12); title(HOME + 6.55, SAY['name'], 0.05, -22, hall); title(HOME + 7.35, SAY['line'], 0.018, -28, hall); mix.add('weight', deep(2.4, 118, 36.7, 0.60, 0.5), LOGO, -1.5, name='the name', hall=-9)


# How far the whole stands back, so that it has somewhere to go. (moment, decibels)
ARC = [(0, -6.0), (3.6, -3.5), (3.7, -1.5), (6.0, -3.0), (6.4, -5.5), (10.4, -1.5), (10.95, -1.5), (10.98, 0), (19.1, -0.5), (19.3, -2.5), (20.6, -1.5), (20.62, 0.6), (25.0, 0.3), (25.2, -2.5), (26.5, 0), (30.6, 0), (31.4, -4.5), (34.0, -4.0), (36.5, -1.0), (36.67, 0.8), (LENGTH, 0)]


def master(sound):
    """Held together like a record: a little more air on top, and the quiet and the loud brought closer."""
    sound = colour(sound, 34, None, 2); sound = sound + 0.32 * colour(sound, 130, 520, 1); sound = sound + 0.80 * (sound - colour(sound, None, 3000, 1)); hop = 240; power = colour(sound, 90, None, 1); frames = np.sqrt(np.add.reduceat((power ** 2).mean(0), np.arange(0, N, hop)) / hop); w = np.hanning(25); held = np.sqrt(np.convolve(frames ** 2, w / w.sum(), 'same')); over = np.maximum(0, 20 * np.log10(held + 1e-6) + 15)
    return sound * db(np.interp(np.arange(N), np.arange(len(frames)) * hop, -over * 0.40))


def limit(sound, top):
    need = np.maximum(1, np.abs(sound).max(0) / top); pad = 240; roof = np.max(np.lib.stride_tricks.sliding_window_view(np.pad(need, pad, constant_values=1), pad * 2 + 1)[:, ::8], axis=1); w = np.hanning(481); w /= w.sum(); size = 2 ** 21; soft = np.fft.irfft(np.fft.rfft(np.pad(roof, 240, mode='edge'), size) * np.fft.rfft(w, size), size)[480:480 + N]; return np.clip(sound / np.maximum(soft, 1), -top, top)


def save(path, sound):
    data = (np.clip(sound + (rng.random(sound.shape) - rng.random(sound.shape)) / 8388608, -1, 1) * 8388607).astype(np.int32).T.reshape(-1); raw = data.view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    with files.open(str(path), 'wb') as file: file.setnchannels(2); file.setsampwidth(3); file.setframerate(SR); file.writeframes(raw)


if __name__ == '__main__':
    out = HERE / 'out/sound'; gain = float(sys.argv[1]) if len(sys.argv) > 1 else -1.0; song = {name: np.load(out / f'tune-{name}.npy').astype(float) for name in ('kick', 'drums', 'bass', 'chords', 'voice', 'rise')}; trim = dict(kick=1.5, drums=5.0, bass=-1.0, chords=3.0, voice=2.5, rise=1.0)
    layers = mix.finish(); room = db(mix.dips); music = sum(sound * db(trim[name] - 3) * (1 if name == 'kick' else room) for name, sound in song.items()); effects = sum(sound * db({'air': -4.0, 'data': -1.0, 'weight': -4.5, 'hands': -1.5, 'paper': -1.5}[name]) for name, sound in layers.items()); arc = db(np.interp(np.arange(N) / SR, *zip(*ARC))); music = music * arc; effects = effects * (0.5 + 0.5 * arc); end = smooth((LENGTH - seconds(LENGTH)[:N]) / 0.5)
    save(out / 'film.wav', limit(master((music + effects) * end) * db(gain), 10 ** (-2.0 / 20))); save(out / 'song.wav', limit(master(music * end) * db(gain), 10 ** (-2.0 / 20))); save(out / 'effects.wav', limit(master(effects * end) * db(gain), 10 ** (-2.0 / 20)))
    for name, sound in {**{f'song {n}': s * db(trim[n] - 3) for n, s in song.items()}, **layers}.items(): print(f'{name:12s} loudest {20 * np.log10(np.abs(sound).max()):6.1f} dB   whole {20 * np.log10(sound.std()):6.1f} dB')
    for name, sound in dict(layers, song=music).items(): save(out / f'{name}.wav' if name != 'song' else out / 'music.wav', sound * end * db(-3))
    (out / 'cues.txt').write_text('\n'.join(f'{at:6.2f}  {layer:7s} {name}' for at, layer, name in sorted(mix.log))); print(len(mix.log), 'sounds')
