import * as THREE from 'three';
import { photo } from '../stage/card';
import { Laptop } from '../stage/laptop';
import { Logo } from '../stage/logo';
import { FLAT, Sheet, Stream, turned } from '../stage/paper';
import { Classroom } from '../stage/room';
import { Words, rise } from '../stage/words';
import { dice } from '../stage/world';
import { Path } from './path';
import { LINE, OUT, SMOOTH, mix, run } from './time';
import content from '../../content.json';

const HALL = '/hall'; const { words: SAY } = content;
/** The desk of the film: fifth row, right of the aisle. */
const DESK = 2.352; const SPOT = [1.35, DESK, 2.64]; const PILE = [1.86, DESK + 0.002, 2.70];

/** The large screen at the front, in metres. What stands on it keeps well clear of its edges. */
const TV = { y: 4.35, z: -8.70, wide: 9.0 };
const AXIS = TV.y + 0.26; const MARK = 0.98; let NAME; let LAST_NAME; let LAST_LINE;

export async function hallSet(lens) {
  // Measured here, once the letters are there to be measured.
  NAME = Math.min(1.15, Words.size(SAY.name, TV.wide * 0.44)); LAST_NAME = Math.min(0.87, Words.size(SAY.name, TV.wide * 0.33)); LAST_LINE = Math.min(0.32, Words.size(SAY.line, TV.wide * 0.35, 500, -0.02));
  const world = lens.world({ shaded: true }); const room = await Classroom.load(HALL); room.addTo(world); world.addSplats(room.sample(420000, dice(5)), dice(6));
  const [pages, start, report] = [await Promise.all([1, 2, 3].map((n) => photo(`page-${n}`))), await photo('home'), await photo('last')];
  const riders = (stream, size = 1.12, cover = () => false) => stream.riders.map((_, index) => ({ stream, index, sheet: new Sheet(world, pages[cover(index) ? 0 : 1], size) }));
  const random = dice(21);
  // In through the windows on the left, down over the front rows, then round to the right and by the camera. A few go on along the front, under the screen.
  const low = new Stream(random, [[-10.9, 5.6, -3.2], [-7.8, 4.7, -3.6], [-4.4, 3.3, -3.5], [-0.8, 2.25, -2.7], [2.6, 2.45, -1.2], [4.5, 3.1, 1.2], [4.7, 3.7, 3.9], [3.7, 4.2, 9.2]], { size: 0.72, takes: 6.2, first: 1.9, every: 0.14, count: 24 });
  const high = new Stream(random, [[-10.9, 6.2, -5.2], [-7.6, 4.6, -6.0], [-3.2, 2.2, -6.4], [1.6, 1.55, -6.0], [5.8, 2.4, -4.6], [8.2, 3.6, -1.6]], { size: 0.6, takes: 6.6, first: 2.1, every: 0.34, count: 9 });
  // Later the same draught brings the pages of the report to the desk, and carries on through the hall.
  const home = new Stream(random, [[-10.4, 5.6, 0.0], [-6.8, 4.7, 0.8], [-3.0, 3.8, 1.7], [-0.2, 3.42, 1.35], [1.60, 3.12, 1.70], [PILE[0], PILE[1] + 0.05, PILE[2]]], { size: 0.24, takes: 3.1, first: -1.3, every: 0.40, count: 7, exact: true, ease: (k) => 1 - (1 - k) ** 1.7, rest: { at: PILE, turn: 0.10, spread: 0.05 } });
  const wind = new Stream(random, [[-10.9, 5.6, -2.6], [-7.2, 4.4, -3.0], [-3.2, 2.5, -2.6], [1.0, 1.9, -1.8], [4.6, 2.6, -0.3], [6.4, 3.6, 2.2], [6.0, 4.3, 5.0], [5.0, 4.8, 9.4]], { size: 0.78, takes: 7.8, first: -6.2, every: 0.33, count: 48 });
  const it = new Laptop(world, start, report); it.place(SPOT, 0, 1); const toHall = it.screen.pose.clone();
  const lying = [[0.98, 2.70, 0.28, 1], [1.01, 2.76, -0.10, 1]].map(([x, z, turn, page], index) => { const sheet = new Sheet(world, pages[page]); sheet.place([x, DESK + 0.002 + index * 0.0014, z], turned(0, turn, 0).multiply(FLAT)); return sheet; });
  return { world, it, lying, toHall, toPage: toHall.clone().invert(), opening: [...riders(low), ...riders(high)], ending: [...riders(home, 1, (index) => index === home.riders.length - 1), ...riders(wind)],
    first: new Words(world, SAY.first, { size: Words.fit(SAY.first, 0.36, 'Introducing'), veil: 0.42 }), name: new Words(world, SAY.name, { size: NAME }), write: new Words(world, SAY.artefact, { size: Words.fit(SAY.artefact, 0.27, 'Write it.'), veil: 0.45 }),
    logo: new Logo(world, MARK, { shine: 1.2 }), last: new Words(world, SAY.name, { size: LAST_NAME }), line: new Words(world, SAY.line, { size: LAST_LINE, weight: 500, tight: -0.02, ink: [0.74, 0.80, 0.74] }) };
}

const HIDDEN = () => ({ seen: 0 });
/** Only what belongs to the act that is on. */
function clearStage({ it, lying, opening, ending, first, name, write, logo, last, line }, act) {
  for (const [group, own] of [[opening, 'open'], [ending, 'end']]) if (own !== act) group.forEach(({ sheet }) => { sheet.mesh.visible = false; });
  for (const part of [it.base.mesh, it.lid.mesh, it.rim.mesh, it.screen.mesh]) part.visible = true; it.place(SPOT, 0, 0, 0); if (act === 'open') it.screen.mesh.visible = false;
  lying.forEach((sheet) => { sheet.mesh.visible = act !== 'open'; }); [first, name, write, last, line].forEach((words) => words.place([0, 0, 0], null, HIDDEN)); logo.place([0, 0, 0], [0, 0, 0], 0);
}
const ride = (group, t) => group.forEach(({ stream, index, sheet }) => { const pose = stream.at(index, t); sheet.mesh.visible = Boolean(pose); if (pose) sheet.place(...pose); });

/** Down the aisle in one move: it sets off gently, is quickest as it goes by the first word, and from there only ever slows, all the while the name is read and until the dots have closed. */
const WALK = new Path(0, { eye: [0, 4.35, 8.60], at: [0, 2.75, -8.7], fov: 57 }, 0.055, [{ to: 8.4, way: [{ eye: [0, 3.42, 3.0], at: [0, 3.80, -8.7], fov: 53 }, { eye: [0, 3.10, -0.7], at: [0, 4.28, -8.7], fov: 50 }], speed: 0.05, peak: 0.46 }]);
const WORD = [0, 3.74, 2.35];
/** When the dots begin to let the next place through. */
export const DOTS = 6.25;
/** The scan, then Introducing in the aisle, which the camera walks through, and then the name on the screen at the front. */
export function opening(lens, set, t, into) {
  const { world, first, name } = set; clearStage(set, 'open'); ride(set.opening, t); const view = WALK.read(t);
  // The letters make way for the camera: the nearer it comes, the further they stand apart.
  const gap = view.eye[2] - WORD[2]; const part = Math.max(0, Math.min(1, (2.1 - gap) / 1.9)) ** 2; const come = rise(t, 2.05, 99, { size: 0.36, step: 0.05, takes: 1.2 });
  first.place([WORD[0], WORD[1] - 0.10, WORD[2]], null, (index, count) => { const own = come(index, count); const side = (index - (count - 1) / 2) / (count / 2); return { ...own, x: own.x + side * part * 0.95 + Math.sign(side) * part * 0.16, y: own.y + Math.sin(index * 2.1) * part * 0.07, tip: own.tip - part * 0.25, blur: own.blur + part * 1.3, seen: own.seen * (1 - Math.max(0, Math.min(1, (0.85 - gap) / 0.50))) }; });
  name.place([0, TV.y - NAME * 0.02, TV.z], null, rise(t, 4.30, 99, { size: NAME * 0.8, step: 0.055, takes: 1.3 }));
  // Quick, but never hurried: it sets off at once and keeps on running until the last corner is lit.
  const scan = t < 5.0 ? 2.4 + 25 * run(t, 0, 3.7, (k) => 0.62 * k + 0.38 * k * k) + Math.max(0, t - 3.7) * 9 : 99;
  lens.shoot(world, { ...view, focus: mix(3.4, mix(4.2, 10, run(t, 3.4, 4.6, SMOOTH)), run(t, 0.5, 2.4, SMOOTH)), wide: 0.0080, time: t, scan, from: [0, 3.0, 9.4], show: run(t, 3.7, 5.0, SMOOTH), dust: 0.022, expose: 1.22, glow: 0.42, dots: t > DOTS ? run(t, DOTS, DOTS + 1.2, LINE) : -1, dotNext: 1, into });
}

/** From the logo through the hall and the laptop's screen to the first letter that is typed: one move, quick at first and slower all the way in. The rest of the app follows. Measured from the page on the screen. */
export function journey({ toPage }, moves, start, cardAt) {
  const by = (x, y, z) => [cardAt[0] + x, cardAt[1] + y, z];
  const page = (point) => new THREE.Vector3(...point).applyMatrix4(toPage).toArray(); const [first, ...rest] = moves;
  return new Path(start, { eye: page([-0.98, 2.92, 6.55]), at: page([-0.35, 2.52, 2.9]), roll: 0.02, fov: 50, wide: 0.008 }, 1.25, [
    { ...first, way: [{ eye: page([0.22, 2.17, 3.98]), at: page([1.02, 2.42, 2.55]), roll: -0.07, fov: 47, wide: 0.010 }, { eye: by(-0.35, 0.069, 2.10), at: by(-0.15, 0.029, 0), roll: -0.03, fov: 43, wide: 0.007 }, { eye: by(-0.215, 0.014, 0.80), at: by(-0.175, 0.014, 0), roll: -0.03, fov: 42, wide: 0.006 }, ...first.way] }, ...rest]);
}

/** `cut` is the moment the page on the screen fills the picture. */
export function laptop(lens, set, path, t, start, cut, into) {
  const { world, it, toHall } = set; clearStage(set, 'laptop'); const s = t - start; it.screen.uniforms.uMix.value = 0;
  it.place(SPOT, 0, run(s, 0.75, 2.5, OUT), run(s, 1.35, 2.1, LINE) * 1.0); const view = path.read(t); const hall = (point) => new THREE.Vector3(...point).applyMatrix4(toHall).toArray(); const near = run(t, cut - 1.0, cut - 0.06, SMOOTH);
  lens.shoot(world, { ...view, eye: hall(view.eye), at: hall(view.at), time: t + 12, dust: 0.04 * (1 - near), glow: mix(0.4, 0.10, near), grade: 1 - near, expose: mix(1.75, 1, near), wide: view.wide * (1 - near * 0.7), into });
}

/** Two moves: down to the pile of pages, and from there back and up in one sweep until the whole hall is there. */
const LAST = new Path(-0.4, { eye: [-1.15, 3.14, 4.62], at: [0.05, 2.92, 1.7], roll: 0.04, fov: 46, wide: 0.012 }, 1.0, [
  { to: 3.5, way: [{ eye: [1.70, 3.04, 3.16], at: [1.84, DESK, 2.735], roll: -0.05, fov: 42, wide: 0.012 }], speed: 0.13, peak: 0.36 },
  { to: 10.4, way: [{ eye: [0, 3.98, 6.10], at: [0, 4.16, -8.7], roll: 0, fov: 38, wide: 0.007 }], speed: 0.018, peak: 0.30 },
], { carried: true });
/** Write it, and the end: from the pile of pages back up to the hall. The screen carries one line with the mark beside it, and far below it the promise, small. */
export function ending(lens, set, t, into) {
  const { world, it, write, logo, last, line } = set; clearStage(set, 'end'); ride(set.ending, t); it.screen.uniforms.uMix.value = 1; it.place(SPOT, 0, 1, 0.95);
  write.place([2.75, 3.0, 0.3], turned(0, -0.20, 0), rise(t, 0.5, 1.85, { size: 0.27, step: 0.05 }));
  const mark = MARK * logo.aspect; const space = 0.42; const whole = mark + space + last.width; const left = -whole / 2; const spin = run(t, 5.1, 7.3, OUT); const aside = run(t, 5.8, 6.95, SMOOTH);
  logo.place([mix(0, left + mark / 2, aside), AXIS + Math.sin(t * 1.1) * 0.008, TV.z + 0.12], [0.04 + (1 - spin) * 0.7, (1 - spin) * -7 + Math.sin(t * 0.8) * 0.18, 0], mix(1.18, 1, aside) * Math.min(1, run(t, 5.1, 6.2, OUT)));
  last.place([left + mark + space + last.width / 2, AXIS - LAST_NAME * 0.262, TV.z], null, rise(t, 6.55, 99, { size: LAST_NAME * 0.8, step: 0.05, takes: 1.2 })); line.place([0, AXIS - 0.98, TV.z], null, rise(t, 7.35, 99, { size: LAST_LINE * 0.8, step: 0.018, takes: 1.2 }));
  const view = LAST.read(t); lens.shoot(world, { ...view, focus: t > 4 ? mix(1.4, 12, run(t, 4, 5.8, SMOOTH)) : undefined, time: t + 30, show: run(t, 4.2, 5.6, SMOOTH), dust: 0.026, warm: run(t, 3.6, 6.4, SMOOTH), glow: 0.42, expose: 1.25, into });
}
/** How near paper comes to things it must not go through. For film.mjs check. */
export const SOLID = { laptop: [[1.17, 2.34, 2.42], [1.53, 2.60, 2.78]] };
export { LAST, WALK };
