"""A picture of the sound: its spectrum, and how loud each layer is from moment to moment (as the ear weighs it). out/sound/look.png"""
import json
import pathlib
import wave

import numpy as np
from PIL import Image, ImageDraw

out = pathlib.Path(__file__).resolve().parent.parent / 'out/sound'; SR = 48000; W, H = 1900, 560


def read(name):
    with wave.open(str(out / f'{name}.wav')) as file: raw = np.frombuffer(file.readframes(file.getnframes()), np.uint8).reshape(-1, 3)
    return ((raw[:, 0].astype(np.int32) << 8 | raw[:, 1].astype(np.int32) << 16 | raw[:, 2].astype(np.int32) << 24) >> 8).reshape(-1, 2).T / 8388608


def spectrum(sound, size=4096):
    mono = sound.mean(0); at = np.linspace(0, len(mono) - size, W).astype(int); return np.abs(np.fft.rfft(np.stack([mono[i:i + size] for i in at]) * np.hanning(size), axis=1)) / size * 4


def heard(power, f):
    a = 12194 ** 2 * f ** 4 / ((f ** 2 + 20.6 ** 2) * np.sqrt((f ** 2 + 107.7 ** 2) * (f ** 2 + 737.9 ** 2)) * (f ** 2 + 12194 ** 2)); return 10 * np.log10((power ** 2 * a ** 2).sum(1) + 1e-10)


whole = read('film'); length = whole.shape[1] / SR; s = spectrum(whole); f = np.maximum(np.fft.rfftfreq(4096, 1 / SR), 1); rows = np.searchsorted(f, np.geomspace(16000, 30, H)); level = np.clip((20 * np.log10(s[:, rows] + 1e-7) + 100) / 80, 0, 1).T
picture = Image.new('RGB', (W, H * 2 + 40), (14, 15, 16)); picture.paste(Image.fromarray(np.stack([level ** 1.6 * 255, level ** 1.05 * 235, level ** 2.4 * 170], -1).astype(np.uint8)), (0, 0)); pen = ImageDraw.Draw(picture)
for hz in (60, 200, 1000, 4000, 10000): y = int(np.log(16000 / hz) / np.log(16000 / 30) * H); pen.text((3, y), f'{hz} Hz', fill=(200, 200, 200))
colours = dict(air=(120, 190, 255), data=(180, 240, 60), hands=(255, 255, 255), paper=(255, 190, 90), weight=(255, 90, 90), music=(200, 130, 255))
for n, (name, ink) in enumerate(colours.items()):
    line = heard(spectrum(read(name), 2048), np.fft.rfftfreq(2048, 1 / SR)[:] + 1); y = H + 20 + np.clip(-line - 15, 0, 60) / 60 * H; pen.line([(x, v) for x, v in enumerate(y)], fill=ink, width=1); pen.text((10 + n * 80, H + 4), name, fill=ink)
for t in range(0, int(length) + 1): x = int(t / length * W); pen.line([(x, 0), (x, H * 2 + 40)], fill=(60, 60, 60) if t % 5 else (110, 110, 110)); pen.text((x + 2, H * 2 + 25), str(t), fill=(200, 200, 200))
picture.save(out / 'look.png')
f = f[:, None].T[0]; total = (s ** 2).mean(0); print('share of energy:', {f'{a}-{b}': f'{10 * np.log10(total[(f >= a) & (f < b)].sum() / total.sum()):.0f} dB' for a, b in ((20, 80), (80, 250), (250, 1000), (1000, 4000), (4000, 16000))}); print('left and right alike:', round(float(np.corrcoef(whole)[0, 1]), 2))
