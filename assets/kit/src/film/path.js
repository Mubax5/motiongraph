import * as THREE from 'three';

/** A smooth line through a few values: no corner, and no change in how it bends, at any of them. */
class Line {
  constructor(at, values) {
    this.at = at; this.values = values; const n = at.length; const m = this.bend = Array(n).fill(0); if (n < 3) return;
    const c = Array(n).fill(0); const d = Array(n).fill(0);
    for (let i = 1; i < n - 1; i += 1) { const [a, b] = [at[i] - at[i - 1], at[i + 1] - at[i]]; const r = 6 * ((values[i + 1] - values[i]) / b - (values[i] - values[i - 1]) / a); const w = 2 * (a + b) - a * c[i - 1]; c[i] = b / w; d[i] = (r - a * d[i - 1]) / w; }
    for (let i = n - 2; i > 0; i -= 1) m[i] = d[i] - c[i] * m[i + 1];
  }

  read(u) {
    const { at, values, bend } = this; let i = 0; while (i < at.length - 2 && u > at[i + 1]) i += 1; const h = at[i + 1] - at[i]; const [a, b] = [(at[i + 1] - u) / h, (u - at[i]) / h];
    if (a > 1 || b > 1) { const end = b > 1; const k = end ? i + 1 : i; const slope = (values[i + 1] - values[i]) / h + (end ? h / 6 * (bend[i] + 2 * bend[i + 1]) : -h / 6 * (2 * bend[i] + bend[i + 1])); return values[k] + slope * (u - at[k]); }
    return a * values[i] + b * values[i + 1] + ((a ** 3 - a) * bend[i] + (b ** 3 - b) * bend[i + 1]) * h * h / 6;
  }
}

const NAMES = ['atX', 'atY', 'atZ', 'dirX', 'dirY', 'dirZ', 'far', 'roll', 'fov', 'wide'];
/** A camera as an operator thinks of it: what it looks at, from which side, and from how far. */
function pose({ eye, at, roll = 0, fov = 42, wide = 0.01 }) { const off = eye.map((v, i) => v - at[i]); const far = Math.hypot(...off); return [...at, ...off.map((v) => v / far), Math.log(far), roll, fov, wide]; }
/** How much the picture changes between two cameras: turning, coming closer, and moving aside, all as the eye sees them. */
function change(a, b) { const far = Math.exp((a[6] + b[6]) / 2); const aside = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / far; const round = Math.hypot(a[3] - b[3], a[4] - b[4], a[5] - b[5]); return Math.hypot(aside, round, a[6] - b[6], (a[7] - b[7]) * 0.5); }
const RATE = 240;

/**
 * The way of the camera, made of moves. A move goes from one place to the next along one bent line and with one curve of speed:
 *   { to: seconds, way: [places on the line, the last one is where it ends], speed: at its end, peak: where it is fastest (0.5 is the middle), late: true for one that only gathers speed }
 * The places in between bend the line and nothing else: they cannot make the camera slow down or hurry. Speed is measured in how
 * fast the picture changes, so the same number feels the same in a hall and a hand's width from a page.
 */
export class Path {
  /** `carried`: the line is that of the camera itself, for moves whose subject changes. Otherwise it is that of what it looks at, which the camera goes round. */
  constructor(from, start, speed, moves, { carried = false } = {}) {
    const places = [start, ...moves.flatMap(({ way }) => way)].map(pose); const at = [0]; for (let i = 1; i < places.length; i += 1) at.push(at[i - 1] + Math.sqrt(Math.max(0.02, change(places[i - 1], places[i]))));
    const swap = (place, side) => { const long = Math.hypot(place[3], place[4], place[5]); const far = Math.exp(place[6]); return place.map((v, k) => (k < 3 ? v + side * place[k + 3] / long * far : v)); };
    const kept = carried ? places.map((place) => swap(place, 1)) : places; const lines = NAMES.map((_, k) => new Line(at, kept.map((place) => place[k]))); const read = (u) => { const place = lines.map((line) => line.read(u)); return carried ? swap(place, -1) : place; };
    this.from = from; this.to = moves.at(-1).to; this.moves = []; const track = []; let index = 0; let begin = from; let a = speed;
    for (const { to, way, speed: b, peak = 0.5, late = false } of moves) {
      const [u0, u1] = [at[index], at[index + way.length]]; index += way.length; const steps = 900; const long = [0]; let last = read(u0);
      for (let i = 1; i <= steps; i += 1) { const now = read(u0 + (u1 - u0) * i / steps); long.push(long[i - 1] + change(last, now)); last = now; }
      const [whole, time] = [long[steps], to - begin]; const mean = whole / time; const bump = (x) => Math.sin(Math.PI * x ** (Math.log(0.5) / Math.log(peak))) ** 2; const ease = (x) => x * x * (3 - 2 * x);
      const power = (b - a) / Math.max(1e-6, mean - a) - 1; let height = 0; if (!late) { let area = 0; for (let i = 0; i < 400; i += 1) area += bump((i + 0.5) / 400) / 400; height = (mean - (a + b) / 2) / area; }
      const pace = (x) => (late ? a + (b - a) * x ** power : a + (b - a) * ease(x) + height * bump(x)); const count = Math.round(time * RATE); let gone = 0; let j = 0;
      for (let i = 0; i < count; i += 1) { while (j < steps - 1 && long[j + 1] < gone) j += 1; const part = Math.max(0, Math.min(1, (gone - long[j]) / Math.max(1e-9, long[j + 1] - long[j]))); track.push(read(u0 + (u1 - u0) * (j + part) / steps)); gone += pace((i + 0.5) / count) * time / count; }
      this.moves.push({ from: begin, to, mean, top: Math.max(...Array.from({ length: 50 }, (_, i) => pace(i / 49))), low: Math.min(...Array.from({ length: 50 }, (_, i) => pace(i / 49))) }); begin = to; a = b;
    }
    track.push(read(at.at(-1)));
    // A hand on the camera has some weight: the last trace of a corner where two moves meet goes here.
    const reach = Math.round(0.24 * RATE); const weight = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-(((i - reach) / (0.085 * RATE)) ** 2) / 2)); const sum = weight.reduce((x, y) => x + y); const end = track.length - 1;
    const near = (i, k) => (i < 0 ? track[0][k] + (track[1][k] - track[0][k]) * i : i > end ? track[end][k] + (track[end][k] - track[end - 1][k]) * (i - end) : track[i][k]);
    this.track = track.map((_, i) => NAMES.map((__, k) => weight.reduce((total, w, j) => total + w * near(i + j - reach, k), 0) / sum));
  }

  raw(t) {
    const { track } = this; const x = (t - this.from) * RATE; const end = track.length - 1; const i = Math.max(0, Math.min(end - 1, Math.floor(x))); const k = x - i; return track[i].map((v, n) => v + (track[i + 1][n] - v) * k);
  }

  /** Before its beginning and after its end the camera goes on as it was going. */
  read(t) { const [x, y, z, a, b, c, far, roll, fov, wide] = this.raw(t); const long = Math.hypot(a, b, c); const d = Math.exp(far); return { at: [x, y, z], eye: [x + a / long * d, y + b / long * d, z + c / long * d], roll, fov, wide: Math.max(0, wide) }; }

  /** How fast the picture changes at this moment. */
  speed(t) { const h = 1 / 120; return change(this.raw(t - h), this.raw(t + h)) / (2 * h); }
}
