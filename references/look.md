# Look

## Light and lens

- **One sun**, low and from the left, warm (1 : 0.76 : 0.47), through tall windows, with cool light from the sky. The rest of the light in the room is baked beforehand, so it bounces as it does in reality. Moving things are lit live and throw real shadows.
- Towards the end the sun gets warmer and lower in colour. The room of the ending is the room of the opening, later in the day.
- **Dust in the beams**, hardly there (0.022–0.05).
- **Depth of field in every shot.** Close to the interface `wide` is 0.016–0.018, further off 0.009–0.012, the hall 0.007–0.008.
- **Motion blur** from five moments per frame, shutter half open. Four are enough for a preview.
- **Bloom** 0.42 in the hall, 0.10–0.20 in the studio places. White letters glow, black ones do not.
- **Film curve, a light vignette and grain** only in the room. The studio places stay clean and exact in colour.

## The scan

It is the opening's whole idea: the room is measured before it exists.

1. Nothing but faint outlines and a grid in the accent colour, for half a second.
2. A front runs from behind the viewer to the far wall in 3.7 s, foreground first. It is ragged: noise shifts it by over a metre, and the room switches on in cubes of 22 cm, each at its own moment.
3. 420,000 points fly to their places as squares, turn round, and take on the colour that is really there.
4. Behind the front the picture is first cold and in the accent colour, then real, then the light comes up. Light must arrive **gradually**; a scan that ends in full brightness at once looks cheap.
5. Signs of the product's world sit in the front for a tenth of a second each.

## Dots

They are the film's second material: passages, waves after a press, a page that dissolves, a calm field that breathes. Hexagonal grid, uneven edge. In a passage each begins as a sign, becomes a point in the accent colour, and then a window to the next place.

## Colour

One accent. Four places that each stand in another temperature, so that the accent looks new each time.

| Place | Rule | Lime film |
| --- | --- | --- |
| White | Off-white with a breath of the accent, one warm spot | `#fbfbf6 #f3f5ea #fff3e2 #eef3df` |
| Input | Soft and light, far from the accent on the wheel | peach `#ffd9b8 #ffb98f #fff0cf #f7d6c9` |
| Result | Nearly black, with one deep colour moving in it | navy `#0a1730 #164d7c #1f8a84 #070d1c` |
| Choice | Light again, cool if the input was warm, and the other way round | sky `#cfe6fb #a5cdf6 #eef7ea #86b8ee` |

- The four colours of a place drift into each other: base, second, highlight, foot.
- Captions are not black: a very dark tone of the place itself (`inks`, given as light, 0–1).
- `sweep` is what runs through new letters before the accent: two colours on the far side of the wheel, bright and warm if the accent is cool.
- `dots.input.full` is the base of the result place, because that wave turns into it.
- `seats` tint the furniture: the accent, dark and dull, as light (0.05–0.22).
- A pale or greyish brand colour does not work as `accent`; it is taken at full strength. Use the brand's strongest tone and keep the pale one for a place.
- If brand and rules collide (a violet brand, say), the brand wins for the accent and the places stay on the opposite side.

`looks.json`: `lime` (the original), `blue`, `coral`, `amber`.

## Type

One sturdy grotesque, weight 600, letters 4.5 % closer than normal, sentence case. Closing line 500. The original is Plus Jakarta Sans, free to use. Another is fine if it is open, round and strong: set it in `font.css` and `content.json`. No thin, serif, italic, monospace or all-capitals titles.

Lines are shortened to fit automatically (`Words.fit`), but a fitted line is a small line. Write short.

## Objects

- **Slabs:** rounded, 6–30 px thick (one unit is 1000 px of the app), a soft sheen that wanders, a shadow in the place's own colour, never grey.
- **The mark:** thick, glossy, solid, with soft boxes mirrored in it. Not chrome, not frosted glass.
- **Paper:** bends along one direction only, a little light comes through, the print is real and readable for a moment.
- **Furniture:** oak, walnut, brushed steel, wool. Modern, plain, slightly used by the sun. No brand on the laptop.

## What the references taught

Five launch films were studied. Take the behaviour, never the pictures.

| Film | What it does well |
| --- | --- |
| "Reserve" opening | A landscape revealed by depth, near to far; "Introducing", then the name; signs in the corners; an object that joins the sentence |
| A sound-design editor's launch film | The camera leans into the input while words are typed; the send button colours the field around it; big rests on dark and white |
| fostrAI | One colour deep enough to live in; interface tilted back like a table; pill shapes that grow out of each other |
| Lovio | Each claim gets its own world, all held by one input box; fast build-up, then one calm logo |
| LangEase | Colour running through words; interface pieces flying round a sentence; one gesture handed to the next; a dense song that carries everything |

All five: English, under a minute, two to four words at a time, never a full explanation, never a scene that waits.
