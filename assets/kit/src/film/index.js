import '../../font.css';
import content from '../../content.json';
import { Lens } from '../stage/world';
import { DOTS, LAST, SOLID, WALK, ending, hallSet, journey, laptop, opening } from './hall';
import { HOLE, sentence, sentenceSet } from './sentence';
import { START, WIPE, studio, studioSet } from './studio';

/* The film is one move of the camera through five places. When one place shows in another, both are drawn at the same moment. */
const WHITE = DOTS - 0.20; const APP = WHITE + 3.7 - START; const HOME = APP + WIPE[0] - 0.35;
export const LENGTH = HOME + 10.0;
const PARTS = { opening: [0, DOTS + 1.2], sentence: [WHITE, WHITE + 5], laptop: [WHITE + 3.6, APP + 0.3], ask: [APP - 0.2, APP + 7.0], get: [APP + 6.0, APP + 11.6], quiz: [APP + 11.0, HOME + 1.2], write: [HOME, HOME + 4.2], end: [HOME + 3.8, LENGTH] };

let lens; let hall; let white; let app; let path; let cut; const canvas = document.createElement('canvas'); document.body.append(canvas);
function draw(t) {
  const { next } = lens;
  if (t < DOTS + 1.22) { if (t > DOTS - 0.02) sentence(lens, white, t - WHITE, next); opening(lens, hall, t); return; }
  if (t < WHITE + HOLE[1]) { if (t > WHITE + HOLE[0] - 0.02) laptop(lens, hall, path, t - APP, START, cut, next); sentence(lens, white, t - WHITE); return; }
  if (t < APP + cut) { laptop(lens, hall, path, t - APP, START, cut); return; }
  if (t < APP + WIPE[1]) { if (t > APP + WIPE[0] - 0.32) ending(lens, hall, t - HOME, next); studio(lens, app, path, t - APP); return; }
  ending(lens, hall, t - HOME);
}
window.parts = { ...PARTS, film: [0, LENGTH] };
window.ready = async (width, height, sharp) => {
  await Promise.all(['500', '600', '700'].map((weight) => document.fonts.load(`${weight} 20px "${content.font}"`)));
  canvas.width = width; canvas.height = height; lens = new Lens(canvas, width, height, sharp); hall = await hallSet(lens); white = await sentenceSet(lens); app = await studioSet(lens); path = journey(hall, app.inside, START, app.cardAt);
  // The page fills the picture from here on.
  cut = START; while (cut < 0.5 && path.read(cut).eye[2] > 0.80) cut += 1 / 240;
  const gl = lens.renderer.getContext(); const info = gl.getExtension('WEBGL_debug_renderer_info'); return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
};
/** Where the camera is and how fast the picture changes, 60 times a second. */
window.moves = () => { const legs = [['opening', WALK, 0, 0, DOTS + 0.6], ['sentence', white.path, WHITE, DOTS + 0.6, WHITE + HOLE[1]], ['app', path, APP, WHITE + HOLE[1], APP + WIPE[1] - 0.25], ['ending', LAST, HOME, APP + WIPE[1] - 0.25, LENGTH]]; return { cut: APP + cut, length: LENGTH, parts: legs.map(([name, way, zero, from, to]) => ({ name, zero, from, to, moves: way.moves, track: Array.from({ length: Math.ceil((to - from) * 60) }, (_, i) => { const t = from + i / 60 - zero; const { eye, at, fov, roll } = way.read(t); return [from + i / 60, way.speed(t), ...eye, ...at, fov, roll]; }) })), toHall: hall.toHall.elements }; };
/** All that the sound has to follow, in seconds of the film: the way of the camera, every sheet as the camera hears it, and when each one lands. */
window.cues = () => {
  const legs = [[hall.opening, WALK, 0, 0, DOTS + 0.6], [[], white.path, WHITE, DOTS + 0.6, WHITE + HOLE[1]], [app.papers.riders.map((_, index) => ({ stream: app.papers, index })), path, APP, WHITE + HOLE[1], APP + WIPE[1] - 0.25], [hall.ending, LAST, HOME, APP + WIPE[1] - 0.25, LENGTH]];
  const camera = []; const sheets = []; const landings = []; const h = 1 / 120; const minus = (a, b) => a.map((v, i) => v - b[i]); const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0); const unit = (a) => { const long = Math.hypot(...a); return a.map((v) => v / long); }; const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
  for (const [group, way, zero, from, to] of legs) {
    const tracks = group.map(() => []);
    for (let n = Math.ceil(from * 60); n < to * 60; n += 1) {
      const t = n / 60 - zero; const { eye, at } = way.read(t); const ahead = unit(minus(at, eye)); const right = unit(cross(ahead, [0, 1, 0])); const up = cross(right, ahead); const far = Math.hypot(...minus(at, eye)); const move = minus(way.read(t + h).at, way.read(t - h).at).map((v) => v / (2 * h) / far);
      camera.push([n / 60, way.speed(t), dot(move, right), dot(move, up), dot(minus(way.read(t + h).eye, way.read(t - h).eye), ahead) / (2 * h) / far]);
      group.forEach(({ stream, index }, i) => { const [now, next] = [stream.at(index, t), stream.at(index, t + h)]; if (!now || !next) return; const off = minus(now[0], eye); const near = Math.hypot(...off); tracks[i].push([n / 60, dot(off, right) / near, near, Math.hypot(...minus(next[0], now[0])) / h]); });
    }
    tracks.forEach((track) => track.length && sheets.push(track.map((row) => row.map((v) => Number(v.toFixed(4))))));
  }
  hall.ending.filter(({ stream }) => stream.rest).forEach(({ stream, index }) => { const { start, takes } = stream.riders[index]; const rest = stream.lying(index)[0]; let t = start + takes; while (t > start && Math.hypot(...minus(stream.at(index, t)[0], rest)) < 0.012) t -= 1 / 240; landings.push(HOME + t); });
  return { white: WHITE, app: APP, home: HOME, dots: DOTS, through: WHITE + HOLE[1], cut: APP + cut, length: LENGTH, titles: Object.fromEntries(Object.entries(content.words).map(([name, text]) => [name, text.replaceAll(' ', '').length])), letters: app.typed.count, spaces: app.typed.spans.slice(1).map(([a], i) => a - app.typed.spans[i][1]), camera, sheets, landings };
};
window.frame = (t, samples = 4, type = 'image/jpeg', open = 1 / 60) => { lens.frame(draw, t, { samples, open }); return canvas.toDataURL(type, 0.96).split(',')[1]; };
/** Does any paper come through the laptop, or closer to the lens than a hand's width? */
window.check = () => {
  const wrong = []; const [[x0, y0, z0], [x1, y1, z1]] = SOLID.laptop;
  for (const [name, group, from, to] of [['opening', hall.opening, 0, DOTS + 1.2], ['ending', hall.ending, 0, 10]]) for (let t = from; t < to; t += 1 / 30) group.forEach(({ stream, index }) => {
    const pose = stream.at(index, t); if (!pose) return; const [[x, y, z]] = pose; const gap = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1), Math.max(z0 - z, 0, z - z1)); if (gap < 0.17 && !(stream.rest && y < 2.45)) wrong.push(`${name} ${t.toFixed(2)} laptop ${gap.toFixed(2)}`);
    { const [ex, ey, ez] = (name === 'ending' ? LAST : WALK).read(t).eye; const near = Math.hypot(x - ex, y - ey, z - ez); if (near < 0.35) wrong.push(`${name} ${t.toFixed(2)} lens ${near.toFixed(2)}`); }
  });
  // No sheet may come out of nowhere, vanish or jump while the camera sees it.
  const film = 1 / 60; const groups = [['opening', hall.opening, WALK, 0, DOTS + 0.9], ['ending', hall.ending, LAST, -0.4, 10], ['quiz', app.papers.riders.map((_, index) => ({ stream: app.papers, index })), path, WIPE[0] - 1.6, WIPE[1]]];
  for (const [name, group, way, from, to] of groups) group.forEach(({ stream, index }) => {
    let before = null; let last = null;
    for (let t = from; t < to; t += film) {
      const pose = stream.at(index, t); const spot = pose?.[0]; const seen = (point) => { const { eye, at } = way.read(t); const look = at.map((v, i) => v - eye[i]); const off = point.map((v, i) => v - eye[i]); const [l, o] = [Math.hypot(...look), Math.hypot(...off)]; return look.reduce((sum, v, i) => sum + v * off[i], 0) / l / o > 0.74 ? o : 0; };
      if (t > from && !spot !== !before) { const o = seen(spot || before); const point = spot || before; if (o && Math.abs(point[0]) < 9.3) wrong.push(`${name} ${t.toFixed(2)} sheet ${index} ${spot ? 'appears' : 'vanishes'} at ${point.map((v) => v.toFixed(1))}`); }
      if (spot && before) { const step = spot.map((v, i) => v - before[i]); const o = seen(spot); if (last && o) { const jolt = Math.hypot(...step.map((v, i) => v - last[i])) / o; if (jolt > 0.006) wrong.push(`${name} ${t.toFixed(2)} sheet ${index} jumps ${jolt.toFixed(3)}`); } last = step; } else last = null;
      before = spot || null;
    }
  });
  return wrong;
};
