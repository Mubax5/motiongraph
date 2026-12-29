---
name: one-take-film
description: Make a 3D motion-graphics launch film (about 40 s, English titles, one unbroken camera move) in the exact look of the Laprakin film, for any product. A room is scanned by light, the product's name stands on its big screen, the camera flies through the logo into a laptop, through the real UI, and back out with flying pages, cut to a song. Ships the working engine; only the content is swapped. Use for a SaaS launch video, product film, 3D motion graphic, animated product trailer or landing-page hero film, for "bikin video 3D", "motion graphic kayak yang Laprakin", "video peluncuran", "gaussian scan / depth scan intro", and whenever someone wants "that same video" with a different product, colours or story. For a filmed laptop or hard cuts between real shots use filming-software instead.
---

# One-take film

One camera, one move, five places. The viewer is carried from a dark room to the product's name, through its logo, into its interface, and out again with something in hand. Nothing cuts, nothing stands still, nothing appears out of nowhere.

**Look first.** Open `references/frames/film-every-second.jpg` (tile *n* is second *n*, left to right, from 0) and `references/frames/joins.jpg` (each passage from one place to the next). That is the target. Words below explain it; the pictures decide.

**Use the engine.** `assets/kit` is the program that drew that film, with everything about the product moved into `content.json`, `mark.svg` and `shots/`. Copy it and swap those. Fed the original content it gives back the original film. Rebuilding the look from the description in another tool costs days and lands beside it, so do that only when the kit cannot run.

## The laws

These came out of five rounds of rejection and approval by the film's owner. When a choice is unclear, the higher one wins.

1. **One move from A to B.** Each camera move is one bent line with one curve of speed. A point in the middle may bend the line, never the speed. Even a small dip reads as a stumble.
2. **No join may show.** Where two places meet, both are drawn at the same moment, and the camera is already moving in the next one. Every join has a physical reason: dots, the hole in the logo, a laptop screen, a passing page.
3. **Never still, never rushed.** Something always drifts. Fast at first, then slower and slower, is the film's handwriting; a real rush happens four or five times and is earned by a slow stretch before it.
4. **Things travel, they do not pop.** Whatever appears came from somewhere on screen: a card out of the button, files from the side, pages through the window.
5. **Change shape, do not swap.** The input box grows taller for the files. It is the same box. Two pictures cross-fading is a cut in disguise.
6. **The interface is real.** Photographs of the running product, cut into pieces that become slabs with thickness and shadow. Never redraw it, never invent a screen the product lacks.
7. **Every place has its own light and angle.** Neutral daylight, white, warm, dark, cool. The accent colour is what they share.
8. **Few words, large.** One line at a time, two to four words, then gone. The film shows; it does not explain.
9. **Weight.** Paper bends, slabs have edges, the camera has a hand's inertia, near things blur. Flat things floating in front of a gradient are what makes a film look machine-made.
10. **The end is calm and roomy.** Mark, name, one short line, wide margins. The last page lands before the camera leaves.

## What stays, what changes

| Stays (this is the look) | Changes (this is the product) |
| --- | --- |
| Five places, their order and the passages | All words |
| Camera lines, speed curves, timing | Name, mark, accent and all place colours |
| Scan, dots, depth of field, bloom, grain | Every screen of the interface |
| How letters, slabs, pages arrive and leave | What is asked, shown, chosen and handed over |
| Layers and loudness of the sound | Key, melody and chords of the song |

Then there are the variations that need work but keep the look: another room, another flying object, another order, another length. Read `references/variations.md` before promising one.

## Work

### 1. Brief

Find what you can yourself: the running product, its logo file, colours, tone. Then settle these, asking only what is missing:

- **The one sentence.** `<what people struggle with>` / `that finally` / `<verb>` / `<rest>`. "Lab reports that finally make sense." It is split round the mark, so the last two parts are one short word each.
- **The four beats of the product:** something goes *in* (a question, files), a *result* comes out, the person makes one *choice* or check, and they walk away with an *artefact*. If the product has no such beat, read "Mapping another product" in `references/variations.md`; do not bend the product to fit.
- **Captions:** same verb form, one rhythm: "Ask it. Get it. Learn it. Write it."
- **Closing line:** under 26 letters, says the whole thing in one turn: "Learn it, then report it."

Claims must be true of the product today. No invented numbers, customers, ratings or partner logos, in the film or in the filmed data.

### 2. Set up

```
cp -r <this skill>/assets/kit <project>/film && cd <project>/film && npm install
node capture.mjs                     photographs a made-up demo product, so the kit runs at once
node film.mjs still 2 10.3 23        three moments, into out/film
python sheet.py film 3               on one sheet: out/film/sheet.png
```

Needs Node 20+, Chrome or Edge, a GPU (a laptop's own is enough), ffmpeg, and Python with numpy, Pillow and opencv-python. Blender only for a new room. If the demo renders, everything after this is content.

### 3. Fill in the product

1. `content.json`: words, eight signs of the product's world for the dots, colours. `looks.json` has four tested sets; paste one into `colours` and adjust. How to build a fifth: `references/look.md`.
2. `mark.svg`: the logo as one filled path **with an opening**, because the camera leaves through it.
3. `shots.mjs`: the steps through the real product. Read `references/capture.md` first; the film has expectations about proportions and themes.

### 4. Storyboard, and a yes

Render one still for each beat and lay them on a sheet:

```
node film.mjs still 1.2 2.6 5.6 7.6 9.4 10.3 11.8 14.3 16.6 18.4 21.2 23.2 26 28.2 30.7 34.3 39.5
python sheet.py film 4
```

Show it with the word list and get agreement before animating anything new or rendering large. The owner's first film was thrown away whole because this step was skipped. Expect two or three rounds; change what was named and leave the rest alone.

### 5. Motion

`node film.mjs clip film` gives a small film in a few minutes; `clip ask`, `clip quiz` or `clip 9 14` a part. Watch it, or if you cannot, read `references/motion.md` and measure. Then:

```
node film.mjs check                  does a page go through the laptop or the lens, appear, vanish or jump?
node film.mjs moves                  the camera as numbers, in out/film/moves.json
```

### 6. Sound

```
node film.mjs cues && python sound/tune.py && python sound/score.py && python sound/look.py
```

It is computed from the film's own moments, so run it after the picture is settled. A film never goes out with effects alone. Rules and how to write another song: `references/sound.md`.

### 7. Render and measure the finished file

```
WIDTH=1920 FPS=60 SAMPLES=5 CRF=16 node film.mjs clip film     about 45 minutes on a laptop GPU; run it in the background
sh finish.sh                         out/final/film.mp4 and film-web.mp4, with sound
python measure.py                    stands still anywhere? jumps? Look at what it names before believing it
```

Measure the encoded file and look at frames taken from it, not from the preview. Then report: the files, length, size, what was checked and with what result, and anything approximate.

## The film, second by second

| s | Place | What happens | Camera |
| --- | --- | --- | --- |
| 0 – 3.7 | Room, dark | A scan runs from the viewer to the far wall: outlines, points, then real light | Down the aisle at eye level, barely moving, gathering |
| 2.0 – 4.3 | Room | "Introducing" stands in the aisle. The letters part and the camera walks through | The same move |
| 4.3 – 6.3 | Room, daylight | The name on the big screen, pages drifting in from the windows | The same move, slowing |
| 6.3 – 7.4 | Passage | Dots open from the name outwards; the next place is already behind them | Both places drift |
| 6.4 – 11 | White | The sentence, line by line, colour running through the letters. The mark spins down between the last two words | One acceleration, straight through the hole in the mark |
| 11 – 13.1 | Room again | A laptop opens on a desk | Flies in, fast, braking all the way to the screen |
| 13.1 – 19.2 | Warm | The page falls apart in dots and the input stays. Two files fly in, words are typed, caption 1 | To the first letter, then back in an arc |
| 19.2 – 20.6 | Passage | Send is pressed. A wave of dots grows until the picture is dark | Dive to the button, then up |
| 20.6 – 25.2 | Dark | The result turns to face the camera. Chart and callout step out of the page, caption 2 | Along the chart, out to the whole, back to a button |
| 25.2 – 30.4 | Cool | A card spins out of the button. Four rows land; the right one is pressed and rises; the card flips to its outcome, caption 3 | Chases the card, then circles slowly |
| 30.4 – 31.2 | Passage | A page wipes across, the room behind it | Goes with the page |
| 31.2 – 34.1 | Desk | Pages land on a pile, one every 0.4 s, the cover last, caption 4 | One descent |
| 34.1 – 40 | Room, golden | Up and back until the whole room is there. The mark lands, the name, then the line | One long retreat, ending almost still |

## Look at these every time

Go through the sheet and the small film with this list. Each has failed before.

- **Text fits.** No line touches the edge at its *largest* moment, not only when it arrives.
- **Read time.** Every line is sharp and whole for at least 0.7 s, the name and the closing line for 1.5 s.
- **Focus** lies on what matters in that second. The typed word, the chart, the pressed row, never the wall behind.
- **Seams.** Two frames either side of each passage: same brightness trend, same direction of travel.
- **Holes in the interface.** Where a piece has lifted off, the place below it is empty and in the page's own colour, with no ghost of old text.
- **Contrast** of captions against their place, and of the name against the screen, daylight on it included.
- **Colour** of the accent on its own complement: does it still glow on the warm and the cool place?
- **Hands.** Does each press have a cause and an effect the eye can follow?
- **Pages** bend in one direction, vary in size on screen, and clear the furniture.
- **The last frame** works alone as a poster.

## Never

- Cuts, cross-dissolves, whip pans, glitches, flashes, light leaks, shaking.
- A scene that settles before the next one starts, or a camera that waits.
- Elements that fade or scale in from nothing; bounces and elastic overshoot beyond the one small press.
- Redrawn or made-up interface; placeholder text; cursors gliding about on their own.
- Purple-to-blue gradients, neon outlines, glass panels, particles for decoration, stock icons, emoji.
- Meadows, clouds and server-room tunnels as the opening. They are every other launch film.
- Paragraphs, feature lists, spoken explanations, "revolutionary", "AI-powered", exclamation marks.
- More than one accent colour, more than one typeface, thin or italic type.
- A plain white circle as a passage. Use the dots, and let the next place show through.
- Pages that are flat cards, or that fly through a desk, a laptop or the camera.
- A crowded ending: no web address, badges, buttons and social icons round the name unless the owner asks.
- Copying a reference film's logo, text, footage, melody or characters. Take what it does, not what it shows.
- Filming real customers' data, secrets or accounts. Use an empty database with made-up, plausible content.
- Rendering large before the storyboard is agreed, or calling it done on the preview alone.

## Files

| Read | When |
| --- | --- |
| `references/motion.md` | Changing a move, a time, or how something arrives; when it feels "patah" or slow |
| `references/look.md` | Colours, type, light, lens, and what each reference film taught |
| `references/capture.md` | Before writing `shots.mjs` |
| `references/variations.md` | Another room, object, order, length, format, language or kind of product |
| `references/sound.md` | Before touching the song or the effects |
