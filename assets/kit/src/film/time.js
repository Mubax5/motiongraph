/** A curve of speed, as in CSS: cubic-bezier(x1, y1, x2, y2). */
function bezier(x1, y1, x2, y2) {
  const at = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  return (x) => { if (x <= 0 || x >= 1) return Math.max(0, Math.min(1, x)); let [low, high] = [0, 1]; for (let i = 0; i < 40; i += 1) { const s = (low + high) / 2; if (at(x1, x2, s) < x) low = s; else high = s; } return at(y1, y2, (low + high) / 2); };
}

/* Everything is timed in seconds. Fast at first and slower and slower: that is OUT, and nearly everything uses it. */
export const OUT = bezier(0.16, 1, 0.3, 1);
export const GLIDE = bezier(0.22, 0.9, 0.28, 1);
export const IN = bezier(0.7, 0, 0.84, 0);
export const MOVE = bezier(0.72, 0, 0.12, 1);
export const SMOOTH = bezier(0.45, 0, 0.2, 1);
export const LINE = (k) => k;
export const run = (t, from, to, ease = OUT) => ease(Math.max(0, Math.min(1, (t - from) / (to - from))));
export const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);
/** A value that travels through [moment, value, seconds it takes, ease] stops. */
export function travel(t, stops, ease = MOVE) { let value = stops[0][1]; for (const [at, to, takes = 1, how = ease] of stops.slice(1)) value = mix(value, to, run(t, at, at + takes, how)); return value; }
/** Pressed: it backs away, comes forward a little too far, and rests. */
export const press = (t, at) => 1 - 0.20 * (run(t, at, at + 0.13, OUT) - run(t, at + 0.13, at + 0.30, SMOOTH)) + 0.10 * (run(t, at + 0.22, at + 0.38, SMOOTH) - run(t, at + 0.38, at + 0.80, SMOOTH));
