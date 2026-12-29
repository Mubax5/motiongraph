import content from '../../content.json';

/* The colours of the product, in the forms the film needs them. All of them come from content.json. */
const srgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
/** As light: what the shaders calculate with. */
const linear = (hex) => srgb(hex).map((v) => v ** 2.2);
/** The same hue at full strength, `white` of it washed out. */
const strong = (c, white = 0) => { const top = Math.max(...c, 1e-4); return c.map((v) => v / top + (1 - v / top) * white); };
const { accent, sweep } = content.colours;
export const ACCENT = strong(linear(accent));
export const SCAN = strong(linear(accent), 0.18);
export const RIM = strong(srgb(accent), 0.12);
export const SWEEP1 = linear(sweep[0]);
export const SWEEP2 = linear(sweep[1]);
const vec = (name, c) => `const vec3 ${name}=vec3(${c.map((v) => v.toFixed(4)).join(',')});`;
export const GLSL = [['ACCENT', ACCENT], ['SCAN', SCAN], ['RIM', RIM], ['SWEEP1', SWEEP1], ['SWEEP2', SWEEP2]].map(([name, c]) => vec(name, c)).join('\n');

/** The colour of a photograph at one spot, given in pixels of the app: what an empty place on it is filled with. */
export function sample({ image }, x, y, width) {
  const k = image.width / width; const canvas = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }); const c = canvas.getContext('2d', { willReadFrequently: true });
  c.drawImage(image, Math.round(x * k), Math.round(y * k), 1, 1, 0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255);
}
