import * as THREE from 'three';
import { Card, photo } from '../stage/card';
import { Backdrop, DotField } from '../stage/set';
import { Portal } from '../stage/portal';
import { Sheet, Stream, turned } from '../stage/paper';
import { Typed } from '../stage/typed';
import { Words, rise } from '../stage/words';
import { dice } from '../stage/world';
import { Path } from './path';
import { LIT } from './sentence';
import { ACCENT, sample } from '../stage/brand';
import content from '../../content.json';
import { LINE, OUT, SMOOTH, mix, press, run } from './time';

/* Ask it, Get it, and the quiz: three places in one space, and a camera that travels between them. One unit is 1000 pixels of the app.
   The first place is the app's start page exactly as it stood on the laptop, so the way in through the screen has no seam. */
export const START = -4.1;
const SEND = 5.35; const GO = 11.3; const RIGHT = 14.0; const FLIP = 14.95; export const WIPE = [16.55, 17.35];
const ANSWER = [0.38, 2.1, -0.25];
const boxes = () => fetch('/shots/boxes.json').then((response) => response.json());
const add = (a, b) => a.map((v, i) => v + b[i]);
/** Where a piece of a page stands in the space of that page, from its middle. */
const spot = (box) => [(box.x + box.width / 2 - 720) / 1000, -(box.y + box.height / 2 - 450) / 1000, 0];

export async function studioSet(lens) {
  const world = lens.world(); const at = await boxes(); const whole = { x: 0, y: 0, width: 1440, height: 900 };
  const [home, files, asked, send, file0, file1, answered, chart, formula, open, right, result, ...rest] = await Promise.all(['home', 'input', 'input-asked', 'send', 'file-0', 'file-1', 'result', 'chart', 'callout', 'choice-open', 'choice-right', 'choice-result', ...[1, 2, 3, 4].flatMap((n) => [`option-${n}`, `option-${n}-after`]), 'page-1', 'page-2'].map(photo));
  const back = new Backdrop(world, [content.colours.input, content.colours.result, content.colours.choice], 0.9);
  const light = { edge: [0.90, 0.90, 0.88] }; const dark = { edge: [0.10, 0.12, 0.14], shadow: [0, 0, 0, 0.75], gloss: 1.3 };
  const start = new Card(world, home, { box: whole, radius: 14, thick: 0.004, gloss: 0.5, shadow: null, ...light });
  const composer = new Card(world, files, { b: asked, box: at.input, radius: 18, thick: 0.026, shadow: [0.30, 0.10, 0.02, 0.34], spread: 0.11, ...light });
  const button = new Card(world, send, { box: at.send, radius: 9, thick: 0.006, edge: ACCENT.map((v) => v * 0.8), shadow: [0.05, 0.12, 0, 0.32], spread: 0.012, gloss: 0.7 });
  const chips = [file0, file1].map((image, n) => new Card(world, image, { box: at[`file-${n}`], radius: 12, thick: 0.007, shadow: [0.20, 0.08, 0.02, 0.35], spread: 0.03, ...light }));
  const page = new Card(world, answered, { bright: 1.25, box: whole, radius: 16, thick: 0.022, ...dark, spread: 0.22 });
  const graph = new Card(world, chart, { bright: 1.3, box: at.chart, radius: 14, thick: 0.014, ...dark, spread: 0.06 }); const law = new Card(world, formula, { bright: 1.3, box: at.callout, radius: 8, thick: 0.010, ...dark, spread: 0.03 });
  // The button on the page, cut out of the photograph so that it can be pressed.
  const cut = (image, box) => { const k = image.image.width / 1440; const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(box.width * k), height: Math.round(box.height * k) }); canvas.getContext('2d').drawImage(image.image, -box.x * k, -box.y * k); const texture = new THREE.CanvasTexture(canvas); texture.anisotropy = 16; return texture; };
  const begin = new Card(world, cut(answered, at.next), { bright: 1.5, box: at.next, radius: 8, thick: 0.007, ...dark, spread: 0.018 });
  const slab = { edge: [0.07, 0.08, 0.06], gloss: 1.2, thick: 0.03, radius: 16, shadow: [0.02, 0.07, 0.16, 0.45], spread: 0.12 };
  const card = new Card(world, open, { b: right, box: at['choice-open'], ...slab }); const score = new Card(world, result, { box: { ...at['choice-result'] }, ...slab });
  const keys = [0, 1, 2, 3].map((n) => new Card(world, rest[n * 2], { b: rest[n * 2 + 1], box: at[`option-${n + 1}`], radius: 10, thick: 0.018, edge: [0.07, 0.08, 0.06], gloss: 1.2, shadow: [0, 0, 0, 0.7], spread: 0.025 }));
  const typed = new Typed(world, composer, asked, [at.text.y - at.input.y, at.text.y + at.text.height - at.input.y], Math.max(4, at.text.x - at.input.x - 2), at.text.x + at.text.width - at.input.x);
  const ink = { page: sample(home, at['input-empty'].x - 12, at['input-empty'].y + 30, 1440), box: sample(files, at.text.x - at.input.x + at.text.width - 6, at.text.y - at.input.y + at.text.height - 4, at.input.width), result: sample(answered, at.chart.x - 6, at.chart.y + at.chart.height / 2, 1440), choice: sample(open, at['option-1'].x - at['choice-open'].x - 8, at['option-1'].y - at['choice-open'].y + 20, at['choice-open'].width) };
  const tall = (at.input.height - at['input-empty'].height) / 1000; const drop = (at.input.y + at.input.height - at['input-empty'].y - at['input-empty'].height) / 1000; start.uniforms.uBlankInk.value.set(...ink.page); composer.uniforms.uBlankInk.value.set(...ink.box);
  const goAt = add(ANSWER, spot(at.next)); const chartAt = add(ANSWER, spot(at.chart)); const quizAt = add(goAt, [1.05, -0.02, 0.55]); const pressAt = spot(at.send); const cardAt = spot(at.input);
  const random = dice(909); const papers = new Stream(random, [add(quizAt, [-2.6, -0.5, 0.3]), add(quizAt, [-1.2, -0.12, 0.34]), add(quizAt, [0, 0.16, 0.36]), add(quizAt, [1.3, 0.12, 0.30]), add(quizAt, [3.2, 0.5, 0.2])], { size: 0.26, takes: 1.9, first: WIPE[0] - 1.05, every: 0.085, count: 12 });
  const sheets = papers.riders.map((_, index) => new Sheet(world, rest[9], 0.95, 1)); const veil = new Sheet(world, rest[9], 3.4, 1);
  const wipe = new Portal(world, new THREE.PlaneGeometry(1, 1));
  const quizFrom = (x, y, z) => add(quizAt, [x, y, z]);
  const inside = [
    // to the first letter
    { to: 1.75, way: [{ eye: add(cardAt, [-0.335, -0.096, 0.275]), at: add(cardAt, [-0.248, 0.001, 0]), roll: -0.12, wide: 0.018 }], speed: 0.24, peak: 0.42 },
    // round the words while they are written, wider all the time, until the whole box is there
    { to: 4.62, way: [{ eye: add(cardAt, [-0.10, -0.061, 0.50]), at: add(cardAt, [-0.15, 0.014, 0]), roll: 0.02, wide: 0.016 }, { eye: add(cardAt, [-0.055, 0.094, 1.05]), at: add(cardAt, [-0.005, 0.097, 0]), roll: 0.0, wide: 0.010 }], speed: 0.38, peak: 0.52 },
    // down to the button
    { to: SEND + 0.06, way: [{ eye: add(pressAt, [-0.115, -0.080, 0.33]), at: add(pressAt, [-0.035, 0.012, 0]), roll: 0.07, wide: 0.016 }], speed: 0.45 },
    // up with the question to the answer
    { to: 7.15, way: [{ eye: [0.16, 0.92, 0.98], at: [0.16, 1.20, -0.1], roll: 0.06, wide: 0.011 }, { eye: add(chartAt, [-0.58, -0.332, 0.69]), at: add(chartAt, [-0.17, -0.062, 0.05]), roll: 0.13, wide: 0.018 }], speed: 0.42 },
    // along the graph and out to the whole of it
    { to: 9.75, way: [{ eye: add(chartAt, [-0.08, -0.212, 0.71]), at: add(chartAt, [0.02, -0.022, 0.05]), roll: 0.05, wide: 0.016 }, { eye: [-0.27, 2.05, 1.56], at: [-0.09, 2.05, -0.1], roll: -0.02, wide: 0.010 }], speed: 0.14, peak: 0.46 },
    // to the button that starts the quiz
    { to: GO + 0.05, way: [{ eye: add(goAt, [-0.09, -0.07, 0.35]), at: add(goAt, [-0.01, 0.004, 0]), roll: 0.06, wide: 0.016 }], speed: 0.45, peak: 0.60 },
    // after the card that comes out of it
    { to: 13.55, way: [{ eye: quizFrom(-0.52, -0.30, 0.80), at: quizFrom(-0.05, 0.01, 0), roll: -0.10, wide: 0.012 }, { eye: quizFrom(-0.24, -0.15, 0.97), at: quizFrom(0, 0.055, 0), roll: -0.04, wide: 0.010 }], speed: 0.15, peak: 0.40 },
    // slowly round it, and away with the paper
    { to: 17.6, way: [{ eye: quizFrom(0.24, 0.06, 0.93), at: quizFrom(0.03, 0.05, 0), roll: 0.02, wide: 0.009 }, { eye: quizFrom(0.98, 0.05, 1.00), at: quizFrom(0.98, 0.03, 0), roll: 0.02, wide: 0.009 }], speed: 1.9, late: true },
  ];
  return { world, at, back, start, composer, button, chips, page, graph, law, begin, card, score, keys, typed, sheets, papers, veil, wipe, inside, goAt, quizAt, pressAt, cardAt, tall, drop, ink, correct: at.correct,
    field: new DotField(world, { ...content.colours.dots.input, step: 0.034, wide: 6.4, high: 5.2 }), ring: new DotField(world, { ...content.colours.dots.choice, step: 0.036, wide: 5.4, high: 3.6 }),
    ask: new Words(world, content.words.input, { size: Words.fit(content.words.input, 0.155, 'Learn it.'), ink: content.colours.inks.input }), get: new Words(world, content.words.result, { size: Words.fit(content.words.result, 0.175, 'Get it.'), ink: content.colours.inks.result }), learn: new Words(world, content.words.choice, { size: Words.fit(content.words.choice, 0.125, 'Learn it now.'), ink: content.colours.inks.choice }) };
}

/** `path` is the whole way of the camera, from the lecture hall on; the hall works it out, as it knows where the laptop stands. */
export function studio(lens, set, path, t, into) {
  const { world, at, back, start, composer, button, chips, page, graph, law, begin, card, score, keys, typed, quizAt, goAt, pressAt, cardAt, tall, drop, ink, correct } = set; const view = path.read(t);
  if (t < 9) back.turn(0, 1, run(t, SEND + 1.36, SEND + 1.52, SMOOTH)); else back.turn(1, 2, run(t, GO + 0.1, GO + 1.0, SMOOTH));

  // The start page comes apart in dots from the message box outwards; the box stays.
  const early = t < 7.2; const apart = run(t, -0.40, 1.20, (k) => k ** 1.35); start.place([0, 0, 0], [0, 0, 0], 1, 0); start.show(apart < 1 && t < 5); start.uniforms.uApart.value.set(cardAt[0], cardAt[1], 1.5, apart);
  const { x, y, width, height } = at['input-empty']; start.uniforms.uBlank.value.set((x + width / 2) / 1440, 1 - (y + height / 2) / 900, (width / 2 + 6) / 1440, (height / 2 + 6) / 900);
  // The box opens upwards while the two files are on their way to it: the same box, only taller. Nothing is swapped for something else.
  const lift = run(t, 0.0, 1.1, SMOOTH); const open = run(t, 0.22, 1.30, SMOOTH); const LAND = 1.45; const TYPE = 1.75; const DONE = 4.80;
  const sway = Math.sin(t * 0.9) * 0.012; const away = run(t, SEND + 0.42, SEND + 1.35, (k) => k * k * (2 - k)); const hit = press(t, SEND); const kick = (1 - press(t, SEND + 0.05)) * 0.09;
  const body = [cardAt[0] - away * 0.10, cardAt[1] + (drop - 0.001) * (1 - open) + away * 2.05, 0.004 + lift * 0.05 - kick - away * 0.42]; const lean = [kick * 0.5 - away * 0.5 + sway * lift, sway * 1.4 * lift, 0];
  composer.grow.value = -(tall - 0.001) * (1 - open); composer.place(body, lean, 1 - away * 0.55, 0.012 + lift * 0.15); composer.show(early && away < 0.98);
  const u = composer.uniforms; const c = composer.box; const b = at.send; u.uMix.value = t > DONE ? 1 : 0; const down = run(t, LAND, LAND + 0.30, SMOOTH);
  const [f0, f1] = [at['file-0'], at['file-1']]; composer.empty(0, [f0.x - c.x - 7, f0.y - c.y - 5, f1.x + f1.width - f0.x + 14, f0.height + 10], t < LAND + 0.32 ? 1 : 0); composer.empty(1, [at.text.x - c.x - 4, at.text.y - c.y - 1, at.text.width + 4, at.text.height + 2], t > DONE ? 0 : run(t, 1.25, 1.65, SMOOTH)); composer.empty(2, [b.x - c.x - 3, b.y - c.y - 3, b.width + 6, b.height + 6], 1);
  chips.forEach((chip, n) => { const k = run(t, 0.30 + n * 0.20, 1.22 + n * 0.20, (v) => 1 - (1 - v) ** 3.2); const own = 1 - k; const turn = Math.sin(k * Math.PI); chip.on(composer, 0.010 + own * 0.36 - down * 0.0095, 1 + own * 0.35, [own * (0.52 - n * 0.10) + turn * 0.015, own * (0.30 + n * 0.10)], [own * -0.6 + turn * 0.06, own * (n ? 0.8 : -0.7), own * (n ? -0.5 : 0.42)], 0.010 + own * 0.36); chip.fade(1 - down); chip.show(early && k > 0.004 && t < LAND + 0.33); });
  const pen = run(t, TYPE, 4.45, (k) => k + 0.055 * Math.sin(k * Math.PI * 6) * (1 - k) - 0.05 * Math.sin(k * Math.PI * 2)); typed.write(pen, t); typed.show(early && t > 1.55 && t <= DONE);
  button.on(composer, 0.010 + (hit - 1) * 0.02, hit * run(t, 1.0, 1.6, OUT)); button.show(early && away < 0.98 && t > 1.0);
  set.ask.place(add(cardAt, [0, 0.134, 0.02]), null, rise(t, 4.05, SEND - 0.15, { size: 0.155, step: 0.05 }));
  const wave = Math.max(0, t - SEND - 0.12); const deep = run(t, SEND + 0.5, SEND + 1.4, SMOOTH); set.field.mesh.visible = t < 7.7; set.field.set({ z: -0.24 - deep * 1.0, y: deep * 1.1, hit: [pressAt[0], pressAt[1] - deep * 0.5], wave: wave * 1.9, grow: run(t, SEND + 0.16, SEND + 1.42, (k) => k ** 2.1) * (1 - run(t, SEND + 1.55, SEND + 2.2, SMOOTH)), calm: run(t, 0.5, 1.6) * (1 - run(t, SEND + 1.2, SEND + 1.5)) });

  // The answer turns towards the camera as it comes up to it. Its graph and its law step out of the page.
  const middle = t > 5.6 && t < GO + 1.3; const turn = run(t, 5.75, 7.3, OUT); const out = run(t, 8.05, 9.5, SMOOTH); const bob = Math.sin(t * 1.2) * 0.007 * out; const gone = run(t, GO + 0.12, GO + 1.15, (k) => k * k);
  page.place([ANSWER[0], ANSWER[1] + (1 - turn) * 0.9, ANSWER[2] - gone * 0.35], [mix(-0.9, 0, turn), mix(0.55, 0, turn), 0], 1, 0.4); page.show(middle && gone < 1); page.uniforms.uApart.value.set(...spot(at.next).slice(0, 2), 1.7, gone);
  const g = graph.box; page.uniforms.uBlank.value.set((g.x + g.width / 2) / 1440, 1 - (g.y + g.height / 2) / 900, g.width / 2880, g.height / 1800); page.uniforms.uBlankInk.value.set(...ink.result);
  const leave = run(t, GO - 0.75, GO + 0.35, SMOOTH);
  graph.on(page, 0.001 + out * 0.28 + leave * 0.1, 1 + out * 0.10, [-out * 0.10 - leave * 1.7, out * 0.04 + bob - leave * 0.25], [out * 0.02, out * 0.10 + leave * 0.8, 0], 0.001 + out * 0.28); law.on(page, 0.001 + out * 0.42, 1 + out * 2.0, [-out * 0.42 - leave * 1.9, out * 0.03 - bob + leave * 0.3], [0, out * 0.22 + leave * 0.9, out * 0.03], 0.001 + out * 0.42);
  graph.fade(out); law.fade(out); graph.show(middle && leave < 0.98); law.show(middle && leave < 0.98);
  const ready = run(t, GO - 1.0, GO - 0.5, SMOOTH); const go = press(t, GO - 0.08); begin.on(page, 0.0006 + ready * 0.013 + (go - 1) * 0.045, go * (1 + ready * 0.05)); begin.fade(ready); begin.show(middle && t > 8.6 && gone < 0.10);
  set.get.place([-0.60, 1.90, 0.02], turned(0, 0.10, 0), rise(t, 8.85, GO - 1.15, { size: 0.175, step: 0.06 }));

  // The button that starts the quiz is the app's own. What it opens comes out of it.
  const late = t > GO - 0.4; // The card flies where the camera looks, so the two can never lose each other.
  const led = Math.max(0, Math.min(1, (path.read(t + 0.05).at[0] - goAt[0]) / (quizAt[0] - goAt[0]))); const born = t < GO ? 0 : mix(led, 1, run(t, GO + 1.0, GO + 1.8, SMOOTH)); const flip = run(t, FLIP, FLIP + 1.15, SMOOTH); const box = card.box; const float = Math.sin(t * 1.1) * 0.006;
  const where = mix(goAt, quizAt, born); where[1] += Math.sin(born * Math.PI) * 0.02 + float; where[2] += Math.sin(flip * Math.PI) * 0.16; const pose = [mix(-0.8, 0, born) + float * 2, mix(1.5, 0, born) + flip * Math.PI, mix(-0.35, 0, born)]; const grown = mix(0.05, 1, born) * (1 - Math.sin(flip * Math.PI) * 0.08);
  card.place(where, pose, grown, 0.34); card.show(late && born > 0.01 && flip < 0.5); score.place(where, [pose[0], pose[1] - Math.PI, pose[2]], grown, 0.34); score.show(late && flip >= 0.5);
  const top = 1 - (keys[0].box.y - 6 - box.y) / box.height; const low = 1 - (keys[3].box.y + keys[3].box.height + 6 - box.y) / box.height; card.uniforms.uBlank.value.set(0.5, (top + low) / 2, (keys[0].box.width / 2 + 5) / box.width, (top - low) / 2); card.uniforms.uBlankInk.value.set(...ink.choice);
  keys.forEach((key, n) => {
    const drop = run(t, GO + 0.95 + n * 0.14, GO + 1.95 + n * 0.14, OUT); const own = 1 - drop; const good = n === correct; const k = good ? press(t, RIGHT) : 1; const fall = good ? 0 : run(t, RIGHT + 0.12 + n * 0.05, RIGHT + 0.9 + n * 0.05, SMOOTH); const up = good ? run(t, RIGHT + 0.2, RIGHT + 0.85, OUT) * (1 - run(t, FLIP - 0.2, FLIP + 0.15, SMOOTH)) : 0;
    key.uniforms.uMix.value = run(t, RIGHT + 0.10, RIGHT + 0.26, LINE); key.uniforms.uBright.value = 1 - fall * 0.42;
    key.on(card, 0.012 + own * 0.62 + (k - 1) * 0.045 + up * 0.060 - fall * 0.008, mix(1.18, 1, drop) * k * (1 + up * 0.045) * (1 - fall * 0.02), [own * 0.42, own * 0.10], [own * -0.5, own * 1.1, own * 0.16]); key.show(late && drop > 0.01 && flip < 0.5);
  });
  const good = keys[correct].box; const beat = t > FLIP + 0.75 ? t - FLIP - 0.75 : t - RIGHT - 0.1; set.ring.mesh.visible = late && born > 0.5;
  set.ring.pose.makeTranslation(quizAt[0], quizAt[1], quizAt[2] - 0.42); set.ring.uniforms.uHit.value.set(t > FLIP + 0.75 ? 0 : (good.x + good.width / 2 - box.x - box.width / 2) / 1000, t > FLIP + 0.75 ? 0 : -(good.y + good.height / 2 - box.y - box.height / 2) / 1000); set.ring.uniforms.uWave.value = Math.max(0, beat) * 1.9; set.ring.uniforms.uCalm.value = 1.2 * run(t, GO + 0.6, GO + 1.6);

  set.learn.place(add(quizAt, [0, 0.232, 0.03]), null, rise(t, GO + 1.35, WIPE[0] - 0.55, { size: 0.125, step: 0.045 }));

  // Paper comes in from the left, and behind the last sheet the hall is already there.
  set.sheets.forEach((sheet, index) => { const ride = set.papers.at(index, t); sheet.mesh.visible = Boolean(ride); if (ride) { ride[0][1] = Math.max(ride[0][1], 0); sheet.place(...ride); } });
  const swipe = run(t, WIPE[0] - 0.30, WIPE[1], (k) => k * k * (3 - 2 * k)); const over = swipe > 0 && swipe < 1.001; set.veil.mesh.visible = over; set.wipe.mesh.visible = over;
  if (over) {
    const eye = new THREE.Vector3(...view.eye); const facing = new THREE.Matrix4().lookAt(eye, new THREE.Vector3(...view.at), new THREE.Vector3(0, 1, 0)).multiply(new THREE.Matrix4().makeRotationZ(view.roll)); const cam = facing.clone().setPosition(eye); const q = new THREE.Quaternion().setFromRotationMatrix(facing);
    const side = mix(-0.95, 1.05, swipe); const spotAt = new THREE.Vector3(side, 0.01, -0.62).applyMatrix4(cam).toArray();
    set.veil.place(spotAt, q.clone().multiply(turned(0.06, mix(0.75, -0.55, swipe), 0.10 - swipe * 0.16)), [0.12, 3.6 - swipe * 5, 3, 0.4], [0.10, 9, swipe * 7]);
    set.wipe.pose.copy(cam).multiply(new THREE.Matrix4().makeTranslation(side - 1.5, 0, -0.66)).multiply(new THREE.Matrix4().makeScale(3, 2, 1));
  }
  lens.shoot(world, { ...LIT, ...view, glow: mix(0.10, 0.20, run(t, 5.8, 6.8) * (1 - run(t, GO, GO + 0.8))), time: t + 3, into });
}
