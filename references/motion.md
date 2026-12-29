# Motion

Everything is in seconds. Code: `src/film/path.js` (camera), `time.js` (curves), `hall.js`, `sentence.js`, `studio.js` (places), `index.js` (timeline).

## The camera

A move is described as an operator would: where it ends, how fast it is then, and when it is fastest.

```
{ to: 23.6, way: [bend, end], speed: 0.14, peak: 0.46 }
```

- `way`: places `{ eye, at, roll, fov, wide }`. The last is where the move ends. Those before it bend the line and have **no** influence on the speed.
- `speed`: at the end of the move. The next move starts with that same speed, which is why no join stumbles.
- `peak`: where the move is fastest, 0.5 is the middle. `late: true` is a move that only gathers speed.
- Speed is measured in **how fast the picture changes** (turn, approach and sideways travel as the eye sees them), so 0.3 feels the same in a hall and a hand's width from a page.
- A soft filter of 0.085 s takes the last trace of a corner away: the weight of a hand.

### Speeds in the finished film

| Move | Ends at | Average | Fastest | Slowest |
| --- | --- | --- | --- | --- |
| Down the aisle | 8.4 | 0.10 | 0.14 | 0.05 |
| Through the mark | 11.0 | 1.27 | 9.0 (at the end) | 0.24 |
| Into the laptop, to the first letter | 15.6 | 0.80 | 1.25 (at the start) | 0.24 |
| Round the typing | 18.5 | 0.56 | 0.83 | 0.24 |
| Dive to send | 19.3 | 1.63 | 2.85 | 0.38 |
| Up to the result | 21.0 | 2.16 | 3.87 | 0.42 |
| Along the chart and out | 23.6 | 0.63 | 0.99 | 0.14 |
| Dive to the next button | 25.2 | 1.49 | 2.96 | 0.14 |
| After the card | 27.4 | 1.45 | 2.57 | 0.15 |
| Round the card, away with the page | 31.5 | 0.39 | 1.90 (at the end) | 0.15 |
| Down to the pile | 33.6 | 0.62 | 1.02 | 0.13 |
| Back through the room | 40.0 | 0.57 | 1.07 | 0.02 |

Read the rhythm: slow, burst, slow, burst, burst, slow, burst, slow, medium, long exhale. Reading happens below 0.3. Nothing between two bursts lasts under 1.5 s. Speeds never reach 0 before the last second.

### Changing a move

1. Change the end place first. Look at stills at the end time.
2. Add one bend only if the straight line passes through something or looks mechanical. Two bends at most.
3. Set `peak` by what the move is for: 0.36–0.46 arrives early and looks around, 0.6 hurries at the end.
4. `node film.mjs moves`, then look at `parts[].track` (time, speed, eye, at, fov, roll). One hill per move. A second hill or a notch is the stumble the owner calls "nyentak" or "patah".
5. `blender -b -P room/path.py -- <room>.glb out/film/moves.json out/camera.blend` draws the lines in the room, which is the quickest way to explain a move to someone.

Roll stays within ±0.13 rad, and is largest close to an object. Lens: 57° to 38° (the opening is wide, the end long). Low angle that rises to face height is the favourite approach to a surface.

## Curves

| Name | cubic-bezier | For |
| --- | --- | --- |
| `OUT` | .16, 1, .3, 1 | Nearly everything that arrives |
| `SMOOTH` | .45, 0, .2, 1 | Things that change shape or place in view |
| `MOVE` | .72, 0, .12, 1 | A value that travels from stop to stop |
| `LINE` | none | Only for what another curve drives already |
| `press` | own | Back 20 % in 0.13 s, forward 10 % too far, at rest after 0.8 s |

## Arrivals

- **Letters** (`rise`): one by one, 0.045–0.06 s apart, 1.1–1.3 s each. From 0.55 of their height below, closer to the lens, tipped by 0.9 rad, out of focus. They leave upwards in 0.42 s, 0.018 s apart. Leaving is always quicker than arriving.
- **Colour through the letters:** warm, then the accent, then ink, in 1 s, 0.05 s later per letter. Only in the white place and while typing.
- **Typing** speeds up and hesitates like a person; each letter grows from 35 %, lifts off the page and settles. 33 letters take 2.7 s.
- **Files and rows** come from the side and near, turned, 0.14–0.20 s apart, land in 0.9–1 s, and their shadow meets them.
- **Slabs step out** of the page by 0.28 (chart) and 0.42 (callout) in 1.45 s, and drift by 0.007 afterwards.
- **A page of the interface leaves in dots**, from the place that was pressed outwards. The part that stays does not move at that moment.
- **A press** makes a wave in the dots that starts 0.12 s later and travels 1.9 units a second.
- **The card** follows where the camera looks (`led` in `studio.js`), so they can never lose each other.
- **Flying pages** ride one draught (`Stream`): the same way, each at its own height, with its own sway, never evenly spaced. Entry through the windows, exit past the camera.
- **The mark** spins down (9 rad to 0) over 1.1 s while it drops between the words.

## If you have no engine

In After Effects, Blender or anything else, keep: one camera for the whole film on a curve with one ease per move, measured in picture change; velocity carried through every join; motion blur with a shutter of a half (180°); both places rendered in every passage. If the tool cannot carry the camera across places, hide the join behind something that passes the lens, at full speed.
