/* node capture.mjs        photographs the product into shots/, as shots.mjs says (APP_URL=http://localhost:3000 for a running app) */
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { once } from 'node:events';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';
import shots, { url } from './shots.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)); const out = path.join(here, 'shots'); mkdirSync(out, { recursive: true });
const server = http.createServer((request, response) => { const file = path.join(here, decodeURIComponent(new URL(request.url, 'http://film').pathname)); if (!file.startsWith(here) || !existsSync(file) || !statSync(file).isFile()) { response.writeHead(404); response.end(); return; } response.writeHead(200, { 'content-type': { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' }[path.extname(file)] || 'application/octet-stream' }); createReadStream(file).pipe(response); }).listen(0, '127.0.0.1');
await once(server, 'listening');
const base = url === 'demo' ? `http://127.0.0.1:${server.address().port}/demo/app.html` : url;
const browser = await launch(); const WINDOW = { width: 1440, height: 900 };
const context = await browser.newContext({ viewport: WINDOW, deviceScaleFactor: 3 }); const page = await context.newPage(); page.setDefaultTimeout(30000);
const boxes = {}; const name3 = (name) => path.join(out, `${name}.png`); const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
/** Goes to an address and waits until its letters and pictures are there. */
async function open(to = '', size = WINDOW) { await page.setViewportSize(size); await page.goto('about:blank'); await page.goto(new URL(to, base).href); await page.evaluate(() => document.fonts.ready); await wait(350); }
/** Where a piece stands on the page, in pixels of the app. */
async function box(name, selector) { boxes[name] = await page.locator(selector).first().boundingBox(); if (!boxes[name]) throw new Error(`${name}: nothing at ${selector}`); return boxes[name]; }
/** The whole window, or one piece of it. Where it stood is kept, so the film can put it back in its place. */
async function shoot(name, selector) { if (!selector) { boxes[name] = { x: 0, y: 0, ...WINDOW }; await page.screenshot({ path: name3(name) }); return; } await box(name, selector); await page.locator(selector).first().screenshot({ path: name3(name), omitBackground: false }); }
try { await shots({ page, context, open, box, boxes, shoot, wait }); } finally { await browser.close(); server.close(); }
writeFileSync(path.join(out, 'boxes.json'), JSON.stringify(boxes, null, 1));
const WANTED = ['home', 'input', 'input-asked', 'send', 'file-0', 'file-1', 'result', 'chart', 'callout', 'choice-open', 'choice-right', 'choice-result', ...[1, 2, 3, 4].flatMap((n) => [`option-${n}`, `option-${n}-after`]), 'page-1', 'page-2', 'page-3', 'last'];
const missing = [...WANTED.filter((name) => !existsSync(name3(name)) || !boxes[name]), ...['input-empty', 'text', 'next', 'correct'].filter((name) => boxes[name] === undefined)];
console.log(missing.length ? `missing: ${missing.join(', ')}` : `${WANTED.length} pictures, nothing missing`); process.exit(missing.length ? 1 : 0);
