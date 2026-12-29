import * as THREE from 'three';
import { Backdrop, DotField } from '../stage/set';
import { Logo } from '../stage/logo';
import { Portal } from '../stage/portal';
import { Words, rise } from '../stage/words';
import { Path } from './path';
import { LINE, OUT, SMOOTH, mix, run } from './time';

import content from '../../content.json';
import { ACCENT, SWEEP1 } from '../stage/brand';

export const LIT = { dust: 0, grade: 0, glow: 0.10, expose: 1 };
const INK = [0.012, 0.016, 0.009];
/** From here on the next scene shows through the logo, and at the second moment the camera is through. */
export const HOLE = [3.05, 4.935];
/** How long the opening takes to clear. */
const CLEAR = 1.25;
const DEEP = -2.55;

export async function sentenceSet(lens) {
  const world = lens.world();
  new Backdrop(world, content.colours.white);
  const line = (text, size) => new Words(world, text, { size, ink: INK, weight: 600 });
  const coin = new Logo(world, 0.50); const portal = new Portal(world, coin.hole, coin.reach); portal.pose = null; portal.mesh.userData.material.uniforms.uPose.value = coin.pose;
  const words = { a: line(content.words.a, Words.fit(content.words.a, 0.50, 'Lab reports')), b: line(content.words.b, Words.fit(content.words.b, 0.50, 'that finally')), c: line(content.words.c, Words.fit(content.words.c, 0.56, 'sense.')), d: line(content.words.d, Words.fit(content.words.d, 0.56, 'sense.')) }; const middle = (words.c.width - words.d.width) / 2;
  // One move that only ever gathers speed: a drift while the words are read, and then straight through the mark.
  const through = [middle + coin.eye[0], 0.12 + coin.eye[1], DEEP]; const path = new Path(-0.4, { eye: [-0.66, -0.38, 5.5], at: [0.03, 0.0, -1.7], roll: -0.05 }, 0.24, [{ to: 4.95, way: [{ eye: [through[0], through[1], DEEP + 0.05], at: through }], speed: 9.0, late: true }]);
  return { world, ...words, coin, portal, middle, path, field: new DotField(world, { wide: 13, high: 11, step: 0.085, ...content.colours.dots.white }) };
}

/** One sentence. The camera goes by the first words, meets the last ones, and leaves through the logo between them. */
export function sentence(lens, { world, a, b, c, d, coin, portal, middle, path, field }, t, into) {
  const sweep = (from, base) => (index, count) => { const own = base(index, count); const k = run(t, from + index * 0.05, from + index * 0.05 + 1.0, LINE); const hue = k < 0.5 ? mix(SWEEP1, ACCENT.map((v) => v * 0.78), k * 2) : mix(ACCENT.map((v) => v * 0.78), INK, (k - 0.5) * 2); return { ...own, ink: hue }; };
  a.place([-0.05, 0.20, 0], null, sweep(0.35, rise(t, 0.3, 1.62, { size: 0.50 }))); b.place([0.30, -0.30, -0.5], null, sweep(0.85, rise(t, 0.8, 1.72, { size: 0.50 })));
  const come = run(t, 2.55, 3.65, OUT); const apart = 0.11 + 0.33 * come;
  c.place([middle - c.width / 2 - apart, -0.06, DEEP], null, sweep(2.1, rise(t, 2.05, 99, { size: 0.56 }))); d.place([middle + d.width / 2 + apart, -0.06, DEEP], null, sweep(2.35, rise(t, 2.3, 99, { size: 0.56 })));
  coin.place([middle, 0.12 + (1 - come) * 1.5, DEEP], [0, (1 - come) * 9, (1 - come) * 0.8], Math.min(1, come * 1.4));
  portal.mesh.visible = t > HOLE[0]; portal.open.value = run(t, HOLE[0], HOLE[0] + CLEAR, SMOOTH);
  field.set({ z: -4.4, y: -1.15, tilt: -1.38, hit: [middle, -1.8], wave: t > 2.95 ? (t - 2.95) * 2.8 : 0, calm: 2.0 });
  const view = path.read(t); lens.shoot(world, { ...LIT, ...view, wide: 0.009 * (1 - run(t, 2.5, 3.3, SMOOTH)), focus: Math.max(0.05, view.eye[2] - mix(-0.2, DEEP, run(t, 1.4, 2.5, SMOOTH))), time: t, into });
}
