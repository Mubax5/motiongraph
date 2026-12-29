# Photographing the product

`shots.mjs` drives the real product and photographs it; `capture.mjs` gives it a browser and checks that nothing is missing. `demo/app.html` is a stand-in that shows every state in its simplest form.

## Before you start

- Run the product locally on an **empty, throwaway database** with a made-up person and plausible content. Never a live account.
- If answers come from an AI or another service, put a small local server in its place that returns prepared answers. The film needs the same result every time.
- The filmed story is one story: the file that flies in is the one the chart is drawn from, and the pages at the end report it. Check the numbers against each other; people pause films.
- Interface in the film's language (English unless asked otherwise).

## What the film needs

Window 1440 × 900 at 3×. `shoot` saves the picture and where it stood, `box` only where.

| Name | What | Theme |
| --- | --- | --- |
| `home` | Whole window, start page with the empty input. Also what the laptop shows | light |
| `input-empty` (box) | The input before anything is in it | light |
| `input` | The input with two files in it, still without the question | light |
| `file-0`, `file-1` | Those two files alone | light |
| `input-asked` | The same input with the question typed | light |
| `text` (box) | The line the words stand in: wide enough for the **longest** of question and hint, 38 px or so high | light |
| `send` | The button, 32 × 32 | light |
| `result` | Whole window with the answer | dark |
| `chart` | The largest thing in the answer: chart, table, map, preview | dark |
| `callout` | A short piece from it: formula, total, name. About 110 × 37 | dark |
| `next` (box) | The button that leads on, on the right half of the window | dark |
| `choice-open` | A card with four rows | dark |
| `choice-right` | The same card after the right row was pressed | dark |
| `option-1` … `-4`, and `-after` | The rows alone, before and after | dark |
| `correct` | Which row, counted from 0 | |
| `choice-result` | What the card says afterwards; may be lower | dark |
| `page-1`, `-2`, `-3` | Three real pages of the artefact at 816 × 1154. Page 1 is the cover with the mark large | paper |
| `last` | Whole window with the artefact finished, for the laptop at the end | light |

## Proportions the camera is set for

The camera aims at the pieces, wherever they are, but its distance was chosen for these sizes. Stay within a fifth of them, by resizing the window or by the product's own compact layout, or re-aim the moves in `studio.js`.

| Piece | Size | Where |
| --- | --- | --- |
| Input | 680 × 117 empty, 680 × 182 with files | a little right of the middle |
| Chart | 728 × 350 | middle column, lower half |
| Choice card | 728 × 390, rows 692 × 48 | |
| Outcome card | 728 × 224 | |

**Why light, then dark:** the input is a white box on a warm place, and its typed letters are cut out of the photograph by their darkness; the result has to glow in the dark. A product with one theme only: film it as it is, then exchange the backgrounds in `content.json` so each still stands out. The typing needs dark letters on a light ground either way.

## Check the photographs

Look at every one before going on. Focus rings, scroll bars, loading skeletons, cookie bars, tooltips, half-finished animations, a chat bubble in the corner: all of them become huge on screen. Hide what floats over the page. A piece must be cut to its own edge without a strip of page around it.

## Different products

| Kind | In | Result | Choice | Artefact |
| --- | --- | --- | --- | --- |
| AI tool | question and files | answer with chart | quiz, variant, approval | document |
| Accounting | receipts | month at a glance | a booking to settle | claim, invoice |
| Shop builder | product photo, a sentence | finished page | one of four themes | parcel labels, order slips |
| Booking | dates and place | plan on a map | one of four rooms | tickets, itinerary |
| Developer tool | an error, a file | trace or diff | which fix | pull request, printed |
| Health, sport | measurements | trend | today's plan | weekly sheet |

No page-like artefact? See "The flying object" in `variations.md`.
