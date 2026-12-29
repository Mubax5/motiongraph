"""The song under the film, at about 119 beats a minute.

    python sound/tune.py             writes out/sound/tune-*.npy, one for each part, and tune.json with its beats

Beat 0 is the moment the camera goes through the mark. The tempo gives way by a hair here and there, so that the beats that
matter fall on the pictures that matter: into the dark, the paper that wipes the screen, the last page, the name at the end.
"""
import json
import pathlib

import numpy as np

from band import clap, crash, echoes, hat, kick, knock, pad, riser, saws, shaker, stab, sub, voice
from space import Room, hall, plate
from voices import SR, colour, db, level, pan, rng, seconds, smooth, stereo

HERE = pathlib.Path(__file__).resolve().parent.parent; cues = json.loads((HERE / 'out/film/cues.json').read_text()); LENGTH = cues['length']; N = int(round(LENGTH * SR)); BEAT = 60 / 119.25
THROUGH, APP, HOME = cues['through'], cues['app'], cues['home']
MEET = [(-14.5, 3.70, 1), (-13, 4.44, 1), (0, THROUGH, 9), (16.25, APP + 5.35, 2), (19, APP + 6.77, 8), (28, APP + 11.22, 3), (31, APP + 12.72, 2), (33.5, APP + 14.0, 2), (39, HOME + 0.60, 2), (46, cues['landings'][-1], 3), (51, HOME + 6.62, 9)]


def tempo():
    grid = np.arange(-24, 62, 0.5); rows, goal = [], []
    for beat, moment, weight in MEET: i = (beat - grid[0]) / 0.5; row = np.zeros(len(grid)); j = min(int(i), len(grid) - 2); row[j], row[j + 1] = 1 - i + j, i - j; rows.append(row * weight); goal.append((moment - THROUGH - beat * BEAT) * weight)
    for i in range(1, len(grid) - 1): row = np.zeros(len(grid)); row[i - 1:i + 2] = 14 * np.array([1, -2, 1]); rows.append(row); goal.append(0)
    late = np.linalg.lstsq(np.array(rows), np.array(goal), rcond=None)[0]; return grid, THROUGH + grid * BEAT + late


GRID, WHEN = tempo()
at = lambda beat: float(np.interp(beat, GRID, WHEN))
KEY = json.loads((HERE / 'content.json').read_text(encoding='utf8')).get('key', 0)  # the whole song, so many half tones up or down
E2, FS2, G2, A2, B2, CS3, D3, E3, FS3, G3, A3, B3, CS4, D4, E4, FS4, G4, A4, B4 = (440 * 2 ** ((n + KEY) / 12) for n in (-29, -27, -26, -24, -22, -20, -19, -17, -15, -14, -12, -10, -8, -7, -5, -3, -2, 0, 2))
CHORDS = {'G': (G2 / 2, [G3, B3, D4, FS4]), 'A': (A2 / 2, [A3, CS4, E4, FS4]), 'B': (B2 / 2, [A3, B3, D4, FS4]), 'F': (FS2 / 2, [FS3, A3, CS4, E4]), 'D': (D3 / 2, [FS3, A3, D4, E4])}
PARTS = ('kick', 'drums', 'bass', 'chords', 'voice', 'rise'); parts = {name: np.zeros((2, N)) for name in PARTS}; sends = {(name, room): np.zeros((2, N)) for name in PARTS for room in ('hall', 'plate')}; kicks = []


def play(part, sound, beat, loud, side=0.0, room=None, plate=None, moment=None):
    sound = np.asarray(sound); sound = (pan(sound, side) if sound.ndim == 1 and side else stereo(sound) if sound.ndim == 1 else sound) * db(loud); i = int(round((at(beat) if moment is None else moment) * SR)); a, b = max(0, -i), min(sound.shape[1], N - i)
    if b <= a: return
    parts[part][:, i + a:i + b] += sound[:, a:b]
    for name, under in (('hall', room), ('plate', plate)):
        if under is not None: sends[part, name][:, i + a:i + b] += sound[:, a:b] * db(under)


KICKS = [kick(1.0) for _ in range(3)]; CLAPS = [clap() for _ in range(4)]; SHUT = [hat(0.022 + 0.004 * n, 1 + 0.02 * n) for n in range(5)]; OPEN = [hat(0.13, 0.97), hat(0.14, 1.0)]; SHAKE = [shaker() for _ in range(5)]; WOOD = {p: knock(p) for p in (230, 310, 420)}; pick = lambda some: some[rng.integers(len(some))]
SWING = 0.045


def boom(beat, loud=-4.5): play('kick', pick(KICKS), beat, loud); kicks.append((at(beat), db(loud + 4.5)))


def groove(start, end, floor=True, claps=True, hats=1.0, shake=1.0, wood=1.0, skip=()):
    """Four on the floor, the clap on two and four, the open hat between the kicks, and small things in the gaps."""
    for n in range(int(round((end - start) * 4))):
        beat = start + n / 4; four = n % 4; bar = (n // 4) % 4; late = SWING if four % 2 else 0.0
        if floor and four == 0 and beat not in skip: boom(beat)
        if claps and four == 0 and bar % 2 == 1: play('drums', pick(CLAPS), beat, -9.5, room=-15, plate=-19)
        if hats and four == 2: play('drums', pick(OPEN), beat, -20 + 20 * np.log10(hats), 0.18)
        if hats: play('drums', pick(SHUT), beat + late, -25 + (3.5 if four == 0 else 0) + rng.normal(0, 1.2) + 20 * np.log10(hats), -0.2 + rng.normal(0, 0.05))
        if shake: play('drums', pick(SHAKE), beat + late - 0.03, -24 + (2 if four % 2 else 0) + rng.normal(0, 1) + 20 * np.log10(shake), 0.4)
        if wood and (n % 16) in (3, 6, 11, 14): play('drums', WOOD[(310, 420, 230, 310)[(3, 6, 11, 14).index(n % 16)]], beat + late, -20 + 20 * np.log10(wood), 0.45 if n % 3 else -0.45, room=-12)


BASS = {'bounce': [(0.5, 0.42, 1, None), (1.0, 0.18, 1, None), (1.5, 0.42, 1, 0.5), (2.25, 0.2, 2, None), (2.5, 0.42, 1, 2), (3.25, 0.2, 1, None), (3.5, 0.45, 1.5, None)], 'slide': [(0.0, 0.70, 1, 2), (0.75, 0.22, 1, None), (1.5, 0.45, 2, 1), (2.0, 0.60, 1, 3), (2.75, 0.22, 1.5, None), (3.25, 0.65, 1, 2)]}


def bass(name, start, beats=4, how='bounce', loud=-7.5, dirt=2.4):
    root = CHORDS[name][0]
    for on, long, up, slide in BASS[how]:
        if on < beats: play('bass', sub(root * up, long * BEAT, root * up * slide if slide else None, 0.045, dirt), start + on, loud)


STABS = {}
def chop(name, beat, loud=-11.5, long=0.30, bright=4200.0, close=0.115):
    code = (name, long, round(bright, -2), close)
    if code not in STABS: STABS[code] = stab(CHORDS[name][1], long, bright, close)
    play('chords', STABS[code], beat, loud, room=-14, plate=-15)


HOOKS = {'one': [(0.0, 0.55, [(0, D4)], 'ao'), (0.75, 0.34, [(0, E4)], 'oa'), (1.25, 0.34, [(0, FS4)], 'ea'), (1.75, 1.15, [(0, A4), (0.26, FS4), (0.42, E4)], 'ao'), (3.25, 0.5, [(0, D4)], 'ou')],
         'two': [(0.0, 0.40, [(0, FS4)], 'ea'), (0.5, 0.22, [(0, FS4)], 'ae'), (0.75, 0.34, [(0, E4)], 'oa'), (1.5, 0.95, [(0, D4), (0.22, B3)], 'ao'), (2.75, 0.24, [(0, CS4)], 'ao'), (3.0, 0.85, [(0, D4), (0.24, E4)], 'ao')],
         'low': [(0.0, 0.8, [(0, B3), (0.2, A3)], 'ou'), (1.5, 0.34, [(0, D4)], 'oa'), (2.0, 0.34, [(0, D4)], 'ea'), (2.5, 1.1, [(0, E4), (0.28, D4), (0.44, B3)], 'ao')]}


def sing(name, start, loud=-10.5, first=0, last=99, repeat=True):
    for on, long, notes, says in HOOKS[name]:
        if not first <= on < last: continue
        word = voice(notes, long * BEAT, says); play('voice', word, start + on, loud, plate=-11)
        if repeat: play('voice', echoes(word, BEAT * 0.75, 4, 0.50), start + on, loud - 9, plate=-10)


def roll(start, end, loud=-20):
    """The snare that runs faster and faster towards what comes."""
    beat = start
    while beat < end - 0.01: k = (beat - start) / (end - start); hit = CLAPS[0][:, :int((0.13 - 0.05 * k) * SR)]; play('drums', hit * smooth((np.arange(hit.shape[1], 0, -1)) / 900), beat, loud + 9 * k, room=-16); beat += 0.5 if k < 0.35 else 0.25 if k < 0.75 else 0.125


# --- 0 s. The scan: a low chord behind a closed filter, a heart, and a clock.
play('chords', pad(CHORDS['G'][1][:3] + [G2], at(-14.5) + 0.35, lambda t: 260 + 520 * (t / t[-1]) ** 2, 0.5, 0.35), 0, -14, moment=0.0, plate=-14)
play('bass', sub(G2 / 2, at(-14.5), None, dirt=1.4), 0, -13, moment=0.0)
for beat in np.arange(-21, -14.6, 0.25): k = (beat + 21) / 6.4; play('drums', pick(SHUT), beat + (SWING if beat % 0.5 else 0), -31 + 9 * k + (3 if beat % 1 == 0 else 0), -0.3 if beat % 0.5 else 0.3, room=-10)
for beat in (-20, -19.5, -18, -17.5, -16, -15.5): play('kick', colour(KICKS[0], None, 160), beat, -10)
# --- 3.7 s. The light, and the name: half the beat, all of the room.
play('drums', crash(), -14.5, -17, room=-12); boom(-14.5, -3)
play('rise', riser(1.5 * BEAT, 300, 6000), 0, -17, moment=at(-13) - 1.5 * BEAT); play('chords', stab(CHORDS['B'][1] + [B2], 1.5, 3800, 0.42, 380), -13, -8.5, room=-10, plate=-9); boom(-13, -2.5); play('bass', sub(B2 / 2, 2.6 * BEAT, B2, 0.08), -13, -7)
for beat in (-12, -10): play('drums', pick(CLAPS), beat, -12, room=-11, plate=-14)
boom(-11.25, -6); boom(-10.5, -6); play('bass', sub(G2 / 2, 1.4 * BEAT, None), -10.4, -9)
for beat in np.arange(-13, -9, 0.25): play('drums', pick(SHUT), beat + (SWING if beat % 0.5 else 0), -26 + (3 if beat % 1 == 0 else 0), -0.2)
sing('low', -12.5, -14, last=2.2)
# --- 6 s. White: the same song, heard through a door that opens.
for n, name in enumerate(('G', 'A')):
    start = -9 + n * 4
    for on in (0, 0.75, 1.5, 2.5, 3.25): k = (n * 4 + on) / 8; chop(name, start + on, -15 + 4 * k, 0.24 + 0.1 * k, 500 + 3300 * k ** 1.5, 0.07 + 0.05 * k)
    bass(name, start, 4, 'bounce', -12 + 3 * n, 1.8)
for beat in range(-9, -1): k = (beat + 9) / 8; play('kick', colour(KICKS[0], 40 + 30 * k, 220 + 5000 * k ** 2), beat, -9 + 3 * k); kicks.append((at(beat), 0.6))
groove(-9, -5, False, True, 0.45, 0.5, 0.5); groove(-5, -1, False, True, 0.8, 0.9, 0.7); roll(-5, -0.75); play('rise', riser(5.0 * BEAT, 160, 5600, D3), 0, -10.5, moment=at(-0.55) - 5.0 * BEAT)
sing('two', -5, -15, first=0, last=1.6); play('voice', voice([(0, A3), (0.10, D4)], 0.42 * BEAT, 'ua'), -0.5, -9, plate=-14)
# --- 11 s. Through the mark: everything.
play('drums', crash(2.8), 0, -11, room=-13); play('chords', stab(CHORDS['G'][1] + [G2], 0.9, 4600, 0.30, 420), 0, -9, room=-12, plate=-12)
groove(0, 16); STAB = (0.75, 1.5, 2.5, 3.25)
for n, name in enumerate(('G', 'A', 'B', 'F')):
    bass(name, n * 4)
    for on in ((0,) if n else ()) + STAB: chop(name, n * 4 + on, -12.5 + rng.normal(0, 0.6), 0.30, 3000 + 900 * (on == 1.5))
sing('one', 0); sing('two', 4); sing('low', 8.0, -14); play('drums', crash(1.6), 8, -20)
for beat in (15.25, 15.5, 15.75): play('drums', WOOD[230], beat, -13, 0.3 * (beat - 15.5) * 4, room=-12)
# --- 19.2 s. Send: the band holds its breath, and drops into the dark.
play('rise', riser(2.45 * BEAT, 200, 6400, B2), 0, -11, moment=at(18.72) - 2.45 * BEAT); roll(17.25, 18.6, -18); play('voice', voice([(0, FS4), (0.16, B3)], 0.8 * BEAT, 'eo'), 16.5, -13, plate=-6)
play('drums', crash(2.6), 19, -11, room=-13)
groove(19, 27, False, True, 1.0, 1.0, 1.0)
for start in (19, 23):
    for on in (0, 0.75, 1.5, 2.0, 2.75, 3.5) if start == 19 else (0, 0.75, 1.75, 2.0, 3.0, 3.5): boom(start + on, -4.5 if on in (0, 2.0) else -7.5)
for name, start in (('B', 19), ('G', 23)):
    bass(name, start, 4, 'slide', -6, 3.4); growl = saws([CHORDS[name][0] * 2], 4 * BEAT, lambda t: 240 + 900 * (0.5 - 0.5 * np.cos(2 * np.pi * t / (BEAT * 0.75))) ** 2, 4, 18, 0.7, 2600); play('bass', level(np.tanh(level(growl) * 2.2)), start, -16.5)
    for on in (0.5, 1.25, 2.5, 3.25): chop(name, start + on, -14.5, 0.20, 2400, 0.08)
sing('low', 19.0, -9.5); sing('two', 23.0, -10)
# --- 25.1 s. Start the quiz: another breath, shorter.
bass('A', 27, 1, 'slide', -7); boom(27); play('drums', pick(CLAPS), 27.5, -14); play('rise', riser(2.7 * BEAT, 260, 6400, A2), 0, -13, moment=at(30.9) - 2.7 * BEAT)
for beat in (28.75, 29.5, 30, 30.5, 30.75): play('drums', WOOD[420 if beat % 0.5 else 310], beat, -15, rng.uniform(-0.5, 0.5), room=-12); 
for beat in (29, 30): play('drums', pick(CLAPS), beat, -13, room=-13)
for on in (28.5, 29.25, 30): chop('A', on, -16 + (on - 28.5) * 2, 0.22, 900 + 1100 * (on - 28.5), 0.08)
# --- 26.6 s. The quiz, bright.
play('drums', crash(2.0), 31, -14); groove(31, 38.5, skip=(38,))
for name, start in (('G', 31), ('A', 35)):
    bass(name, start, 4 if start == 31 else 3.4)
    for on in (0,) + STAB: chop(name, start + on, -12, 0.30, 3900)
sing('one', 31.0, -10.5, last=1.7); chop('D', 33.5, -8.5, 0.6, 4600, 0.24); sing('two', 35, -10.5, last=2.0); play('voice', voice([(0, E4), (0.13, FS4), (0.3, A4)], 1.2 * BEAT, 'oa'), 37.1, -10.5, plate=-9); roll(38, 38.9, -16); play('rise', riser(1.6 * BEAT, 400, 7000), 0, -14, moment=at(39) - 1.6 * BEAT)
# --- 30.6 s. Paper: the floor goes away, and the pages keep the time.
play('drums', crash(2.6), 39, -13, room=-11); boom(39, -3.5)
for name, start, beats in (('B', 39, 4), ('G', 43, 4)):
    play('chords', pad(CHORDS[name][1] + [CHORDS[name][0] * 2], beats * BEAT + 0.5, lambda t, s=start: (520 if s == 39 else 900) + (300 if s == 39 else 1100) * t / t[-1], 0.15, 0.5), start, -13, plate=-13); play('bass', sub(CHORDS[name][0], 1.6 * BEAT, CHORDS[name][0] * 2, 0.06, 1.8), start, -9); play('bass', sub(CHORDS[name][0], 1.2 * BEAT, None, dirt=1.8), start + 2.5, -11)
for beat in np.arange(39, 47, 0.25): play('drums', pick(SHAKE), beat + (SWING if (beat * 4) % 2 else 0), -24 + (2 if beat % 1 == 0.5 else 0), 0.35)
for beat in (40, 42, 44, 46): play('drums', pick(CLAPS), beat, -15, room=-10)
for beat in (41, 41.75, 43, 45, 45.75): boom(beat, -9)
sing('low', 40.5, -13, last=2.2); sing('two', 44.5, -13.5, last=1.4)
# --- 34.1 s. The cover is down: back through the hall, all the way up.
for beat in (47, 48, 49, 50): boom(beat, -7 + (beat - 47) * 0.6)
for on in (0, 0.75, 1.5, 2.25, 3.0): k = on / 3; chop('A', 47 + on, -15 + 3.5 * k, 0.26, 900 + 3000 * k, 0.09)
bass('A', 47, 3.4, 'bounce', -10); groove(47, 50, False, True, 0.9, 1.0, 0.5); roll(47, 50.4, -19); play('rise', riser(4.6 * BEAT, 150, 6000, A2), 0, -10, moment=at(50.55) - 4.6 * BEAT); play('voice', voice([(0, E4), (0.10, D4)], 0.42 * BEAT, 'ua'), 50.5, -10, plate=-14)
# --- 36.7 s. The name: one last time, and it rings out.
play('drums', crash(3.2), 51, -10, room=-11); boom(51, -2.5); play('bass', sub(D3 / 2, 3.1 * BEAT, D3, 0.09, 2.2, 1.4), 51, -6); play('chords', stab(CHORDS['D'][1] + [D3], 2.6, 4200, 0.75, 360), 51, -7.5, room=-10, plate=-8)
for beat, loud in ((52, -8), (52.75, -10), (54, -11)): boom(beat, loud)
for beat, loud in ((52, -14), (54, -17)): play('drums', pick(CLAPS), beat, loud, room=-9, plate=-11)
for beat in np.arange(51.5, 55.5, 0.5): play('drums', pick(SHUT), beat, -24 - (beat - 51) * 2.2, 0.2, room=-10)
for beat, loud in ((52.5, -14), (53.25, -17), (54.5, -20)): chop('D', beat, loud, 0.3, 2400, 0.1)
sing('one', 51.75, -12, first=1.2, last=3.0); play('chords', pad(CHORDS['D'][1] + [D3], LENGTH - at(51) - 0.1, lambda t: 1300 * np.exp(-t / 1.6) + 260, 0.1, 1.2), 51, -14, plate=-12)

if __name__ == '__main__':
    t = np.arange(N) / SR; pump = np.ones(N)
    for moment, hard in kicks: i = int(moment * SR); n = min(N - i, int(0.36 * SR)); k = np.arange(n) / SR; pump[i:i + n] = np.minimum(pump[i:i + n], 1 - 0.86 * min(1, hard) * (1 - smooth((k - 0.035) / 0.27)) * np.minimum(1, k / 0.002))
    rooms = {'hall': Room(hall()), 'plate': Room(plate())}; out = HERE / 'out/sound'; out.mkdir(parents=True, exist_ok=True)
    for name in PARTS:
        wet = sum(rooms[room](sends[name, room]) for room in rooms if np.abs(sends[name, room]).max() > 0) if any(np.abs(sends[name, room]).max() > 0 for room in rooms) else 0
        whole = parts[name] + wet; whole = whole * {'kick': 1, 'drums': 0.75 + 0.25 * pump, 'bass': pump, 'chords': 0.12 + 0.88 * pump, 'voice': 0.45 + 0.55 * pump, 'rise': 0.6 + 0.4 * pump}[name]; np.save(out / f'tune-{name}.npy', whole.astype(np.float32)); print(f'{name:7s} loudest {20 * np.log10(np.abs(whole).max()):6.1f} dB  whole {20 * np.log10(whole.std()):6.1f} dB')
    (out / 'tune.json').write_text(json.dumps(dict(kicks=kicks, beats=[[float(b), float(w)] for b, w in zip(GRID, WHEN)]))); print('tempo between', round(30 / np.diff(WHEN).max(), 1), 'and', round(30 / np.diff(WHEN).min(), 1), ' off by', {beat: round((at(beat) - moment) * 1000) for beat, moment, _ in MEET}, 'ms')
