# Sound

Computed in Python, no samples and no generated clips. `tune.py` is the song, `score.py` the effects and the mix, `voices.py` and `band.py` the instruments, `space.py` the rooms.

## What it has to be

The owner's words: dense, but not overdone. The first attempt, effects with a few soft notes, was turned down.

- **Always a song**, with a beat that carries the film. Effects alone sound empty.
- **119 beats a minute**, bent by a hair so that the beats that matter land on the pictures that matter (`MEET`).
- Kick on every beat, clap on two and four, open hat between, small wooden sounds in the gaps, a bass that ducks under the kick, short chords, a cut-up voice as melody.
- **It follows the places:** dark and filtered during the scan, half time for the name, a filter opening over the white, everything at once through the mark, a breath before the dark, weight in the dark, brightness for the choice, no kick under the pages, one last chord for the name.
- **No high strings, no mallets, bells or glockenspiel, no cinematic braams, no trailer risers on every join.**

## Effects

Five layers, each with one job:

| Layer | Follows |
| --- | --- |
| air | The speed of the camera, frame by frame. One breath, not a whoosh per move |
| data | Scan and waves of dots. A growl in steps, not a glitter |
| hands | Keys, buttons, files that land. Dry, close, no two alike |
| paper | Each sheet, as loud and as far to the side as it passes the camera |
| weight | Through the mark, into the dark, the cover, the name. Felt more than heard |

A press makes the whole mix step back by 7 dB for a sixth of a second. The room's echo is the echo of a room of that size.

## Numbers

About −13 LUFS, peaks at −2 dB, two thirds of the energy below 250 Hz but audible on a phone, because the bass has some dirt in it. Compare with a song in the same field by these numbers, not by feeling alone. `python sound/look.py` draws spectrum and layers.

## Another song

Change `key` for a different brightness. For a different song write new `HOOKS` (melody: beat, length, notes, syllable) and `CHORDS`, keep the beat grid. Do not copy the melody of a reference.

If you cannot hear, say so: give the numbers and ask someone to listen before it is published. If the owner brings music, they need the right to use it; put it under the film with `finish.sh <film> <wav>` and fit the cuts of the music to the times in `out/film/cues.json`, not the other way round.
