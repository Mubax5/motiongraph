# Variations

From cheapest to dearest. The first group needs no code. For anything below it, say what it costs before starting, and render a storyboard again.

## Contents only

| Vary | How | Keep |
| --- | --- | --- |
| Accent and places | `looks.json`, or a new set by the rules in `look.md` | One accent, four temperatures |
| Mark | `mark.svg` | It needs an opening, and strokes at least a tenth of its height thick |
| Mark without an opening | The counter of the first letter, a ring round the mark, or the mark cut out of a disc. Ask the owner; do not alter a logo silently | One filled path, `fill-rule="evenodd"` or opposite winding |
| Signs in the dots | Eight characters: currency for finance, notes for music, brackets for code | Single characters the typeface has |
| Words | `content.json` | Two to four words, one breath each |
| Language | Same file. Long words shrink to fit; find a shorter one | One language in titles, interface and pages |
| Song | `key` −4 to +4; new melody and chords in `sound/tune.py` | About 119 beats a minute, or the beats leave the picture |
| Light of the ending | `warm` and `expose` in `ending()` | Later in the day than the opening |

## The flying object

Pages are right for reports, invoices, contracts, recipes, tickets. The kit's `Sheet` is any thin rectangle that bends:

- Tickets, receipts, postcards, photos, playing cards, fabric swatches: change `A4` in `stage/paper.js` to the size in metres and photograph their faces as `page-1` to `page-3`. Smaller things fly quicker: shorten `takes` by about a fifth.
- Leaves, petals, feathers: the same sheet with a mask in its shader.
- Solid things (parcels, keys, coins) do not bend and need another way of falling. That is new code; the `Stream` can carry them, but `check` must learn their size.

Always one kind of object in the film, always something the product really makes, always the cover of it landing last.

## The room

Choose where the product is really used, with three things in it: **a long view** for the scan, **a big surface** for the name, and **a desk** for the laptop and the pile.

| Product | Room | Surface for the name | Comes in through |
| --- | --- | --- | --- |
| Learning | lecture hall (in the kit) | projection screen | high windows |
| Office, finance | open office at the end of the day | video wall | doors to a terrace |
| Shop, logistics | warehouse aisle | roller door, hanging banner | the loading gate |
| Food | restaurant before opening | menu wall | the street door |
| Design, media | studio with a tall north window | paper backdrop on a roll | the window |
| Health | bright waiting hall | sign wall | glass doors |
| Music, events | empty theatre from the stalls | the stage curtain or screen | the stage doors |
| Home | long living room, evening | projector on a wall | a balcony door |

To build one:

1. Rewrite the furniture in `room/build.py`. Real measurements in metres; bevel every edge; vary what repeats (a seat folded up here and there); keep the names of the materials or add them in `src/stage/room.js` too.
2. `blender -b -P room/build.py -- hall 1280 96`, then `python room/pack.py hall`. About 20 minutes on a laptop. Try 512 and 16 first.
3. Tell the film where things are. In `src/film/hall.js`: `DESK`, `SPOT` (laptop), `PILE`, `TV`, `WORD`, the points of the four `Stream`s, `SOLID`, and the `WALK` and `LAST` moves. In `src/stage/glsl.js`: `LEFT`, `RIGHT`, `DEEP` and `pane()` (where the windows are). In `src/stage/paper.js`: `clear()`, how high pages must fly. In `src/stage/room.js`: the middle and size of the glowing screen, and the laptop's soft shadow on the desk.
4. `node film.mjs check`, and look at the shadow of the windows on the floor: if it does not line up with them, `pane()` is wrong.

Rooms that failed: a meadow (every launch film has one), a small school class (childish; wide and tall looks grown up), an empty showroom (nothing for the scan to find).

## Order and length

- **Keep the bookends:** scan, name, sentence, mark at the start; artefact, room, name at the end. The interface in between is what may be reordered.
- **Three beats instead of four:** drop the choice. In `studio.js` the button of the result then sets off the page wipe, and `WIPE` moves forward by about 5.4 s. The last moves of `inside` have to be written again, from the speed the previous one ends with.
- **15–20 s for a feed:** sentence, laptop, one beat, ending. Do not speed the long film up; time the moves anew.
- **Loop for a page:** cut `film-web.mp4` to end at 39 s and start at 0; dark to dark does not join, so let the page fade it.
- After any change of time: the moments in `tune.py` (`MEET` and the beats after it) and `score.py` (`ARC`, `PLACES`) have to be moved as well.

## Format

The kit draws 16:9. A tall film is not a crop: the lines of text would leave the picture. Change the height in `film.mjs`, bring `Words.fit` down to the new width, pull every `eye` back by about the ratio of the widths, and check the storyboard at every beat. Plan it as a second film.

## Mapping another product

Ask in this order: what does a person put in? What do they get that they could not see before? Where do they decide? What do they leave with? If there is no choice, a second look at the result works (a filter, a comparison). If nothing is put in, start with a list the person taps on, in place of typing. If the product has no screen, this is not its film: say so and propose another form.

## So that two films are not the same film

For a second film by the same owner change at least three of: room, flying object, colours, melody, the way through the mark. The laws and the handwriting stay.
