/* The steps through the product, and what is photographed on the way. This one films demo/app.html.
   For a real product: keep the names, change how each state is reached and which selector is photographed. Read references/capture.md first. */
export const url = process.env.APP_URL || 'demo';
export default async function shots({ page, open, shoot, box, boxes }) {
  // 1. The start page and the input, in the light theme.
  await open('#home'); await shoot('home'); await box('input-empty', '.input');
  await open('#files'); await shoot('input', '.input'); await shoot('file-0', '.file >> nth=0'); await shoot('file-1', '.file >> nth=1');
  await open('#asked'); await shoot('input-asked', '.input'); await shoot('send', '.send'); await box('text', '.text');
  // 2. The result, in the dark theme: the whole window, its chart, a short callout, and the button that leads on.
  await open('#result'); await shoot('result'); await shoot('chart', '.chart'); await shoot('callout', '.callout'); await box('next', '.next');
  // 3. The choice: a card with four rows, one of them right, and what the card says afterwards.
  await open('#choice'); await shoot('choice-open', '.card'); for (const n of [1, 2, 3, 4]) await shoot(`option-${n}`, `.option >> nth=${n - 1}`);
  await open('#right'); await shoot('choice-right', '.card'); for (const n of [1, 2, 3, 4]) await shoot(`option-${n}-after`, `.option >> nth=${n - 1}`); boxes.correct = 2;
  await open('#score'); await shoot('choice-result', '.card');
  // 4. What it leaves behind: three real pages (the first is the cover), and the window that shows it finished.
  for (const n of [1, 2, 3]) { await open(`#page-${n}`, { width: 816, height: 1154 }); await shoot(`page-${n}`, '.page'); }
  await open('#last'); await shoot('last');
}
