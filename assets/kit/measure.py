"""python measure.py [film.mp4]: does the picture ever stand still, or jump? (needs opencv-python)

Movement is measured only where there is something to see: on an empty white or dark place nothing seems to move.
A jump it names is a place to look at, not a verdict: a card that turns edge-on changes a lot in one frame too."""
import sys

import cv2
import numpy as np

film = cv2.VideoCapture(sys.argv[1] if len(sys.argv) > 1 else 'out/final/film.mp4'); fps = film.get(cv2.CAP_PROP_FPS); before = None; moved, changed = [], []
while True:
    ok, frame = film.read()
    if not ok: break
    grey = cv2.cvtColor(cv2.resize(frame, (320, 180), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    if before is not None:
        flow = np.linalg.norm(cv2.calcOpticalFlowFarneback(before, grey, None, .5, 3, 21, 2, 5, 1.1, 0), axis=2); detail = np.hypot(cv2.Sobel(before, cv2.CV_32F, 1, 0), cv2.Sobel(before, cv2.CV_32F, 0, 1)) > 40
        moved.append(float(np.percentile(flow[detail], 75)) if detail.sum() > 40 else float(flow.max())); changed.append(float(np.abs(grey.astype(int) - before).mean()))
    before = grey
if not moved: sys.exit('no film there')
moved, changed = np.array(moved), np.array(changed); still, run = [], 0
for i, v in enumerate([*moved, 9]):
    if v < .05: run += 1; continue
    if run > fps * .4: still.append(f'{(i - run) / fps:.2f}-{i / fps:.2f}')
    run = 0
usual = np.array([np.median(changed[max(0, i - 6):i + 7]) for i in range(len(changed))])
print(len(moved) + 1, 'frames; still:', still or 'nowhere', '; jumps:', [f'{(i + 1) / fps:.2f} s' for i in range(len(changed)) if changed[i] > 14 and changed[i] > usual[i] * 3] or 'none')
half = int(fps / 2); print('movement per half second:', ' '.join(f'{moved[i:i + half].mean():.1f}' for i in range(0, len(moved), half)))
