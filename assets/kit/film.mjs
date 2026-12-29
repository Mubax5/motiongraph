/* node film.mjs still 0.5 1.2 3        moments of the film, into out/film (SAMPLES=1 without motion blur)
   node film.mjs clip film              the whole film, small, into out/film/film.mp4; also a part (see PARTS in src/film/index.js) or: clip 9 14
   node film.mjs check                  does any paper go through something?
   node film.mjs moves | cues            the way of the camera, and all that the sound follows, as numbers
   WIDTH=1920 for full size, FPS=30 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createReadStream, mkdirSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { launch } from './browser.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, 'out/film');
mkdirSync(out, { recursive: true });
const [mode, ...asked] = process.argv.slice(2);
const width = Number(process.env.WIDTH || (mode === 'clip' ? 960 : 1280)); const height = Math.round(width * 9 / 16); const fps = Number(process.env.FPS || 30);
await build({ entryPoints: [path.join(here, 'src/film/index.js')], bundle: true, outdir: path.join(out, 'page'), loader: { '.woff2': 'dataurl', '.svg': 'text' }, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'error' });
const server = http.createServer((request, response) => {
  const file = path.join(here, decodeURIComponent(new URL(request.url, 'http://film').pathname));
  if (request.url === '/') { response.writeHead(200, { 'content-type': 'text/html' }); response.end('<!doctype html><link rel="icon" href="data:,"><link rel="stylesheet" href="/out/film/page/index.css"><body><script type="module" src="/out/film/page/index.js"></script>'); return; }
  try { if (!file.startsWith(here) || !statSync(file).isFile()) throw new Error(); response.writeHead(200, { 'content-type': { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' }[path.extname(file)] || 'application/octet-stream' }); createReadStream(file).pipe(response); } catch { response.writeHead(404); response.end(); }
}).listen(0, '127.0.0.1');
await once(server, 'listening');
const browser = await launch(['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])]);
const page = await browser.newPage();
page.on('console', (line) => { if (['error', 'warning'].includes(line.type()) && !line.text().includes('X3595')) console.log(line.text().slice(0, 1500)); });
page.on('pageerror', (error) => console.log(String(error.stack).slice(0, 900)));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.ready);
const samples = Number(process.env.SAMPLES || (mode === 'still' ? 1 : 4));
const from = Date.now();
console.log(await page.evaluate(([w, h, s]) => window.ready(w, h, s), [width, height, mode === 'clip' ? 1 : 1.25]), `${Date.now() - from} ms`);
const frame = async (t, type) => Buffer.from(await page.evaluate(([at, n, kind, open]) => window.frame(at, n, kind, open), [t, samples, type, 0.5 / fps]), 'base64');
if (mode === 'moves') { writeFileSync(path.join(out, 'moves.json'), JSON.stringify(await page.evaluate(() => window.moves()))); console.log('moves.json'); }
else if (mode === 'cues') { writeFileSync(path.join(out, 'cues.json'), JSON.stringify(await page.evaluate(() => window.cues()))); console.log('cues.json'); }
else if (mode === 'check') { const wrong = await page.evaluate(() => window.check()); console.log(wrong.length ? wrong.slice(0, 30).join('\n') : 'nothing goes through anything'); }
else if (mode === 'still') for (const t of asked.map(Number)) { const at = Date.now(); writeFileSync(path.join(out, `film-${t.toFixed(2)}.png`), await frame(t, 'image/png')); console.log(t, `${Date.now() - at} ms`); }
else {
  const parts = await page.evaluate(() => window.parts); const name = parts[asked[0]] ? asked[0] : 'part'; const [begin, end] = parts[asked[0]] || asked.map(Number);
  const encoder = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', process.env.CRF || '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, `${process.env.NAME || name}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
  const at = Date.now(); const count = Math.round((end - begin) * fps);
  for (let n = 0; n < count; n += 1) { if (!encoder.stdin.write(await frame(begin + n / fps, 'image/jpeg'))) await once(encoder.stdin, 'drain'); if (n % 150 === 149) console.log(n + 1, 'of', count, Math.round((Date.now() - at) / (n + 1)), 'ms each'); }
  encoder.stdin.end(); await once(encoder, 'close'); console.log(name, count, 'frames', Math.round((Date.now() - at) / count), 'ms each');
}
await browser.close(); server.close(); process.exit(0);
