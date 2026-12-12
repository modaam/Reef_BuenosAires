// Headless-Chrome renders of the robots, built only from the geometry JSON + compressed GLBs.
// usage: node scripts/render.mjs [model ...] [--extra "name|query"]   (default: ur10e irb6700, standard set)
// Starts a static server on a random local port for the duration of the run and stops it afterwards.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const TOOLS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.resolve(TOOLS, '..', '..');
const OUT = path.join(TOOLS, 'renders');
fs.mkdirSync(OUT, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.png': 'image/png' };
function resolve(url) {
  const p = decodeURIComponent(new URL(url, 'http://x').pathname);
  if (p.startsWith('/__tools/')) return path.join(TOOLS, p.slice(9));
  if (p.startsWith('/__src/')) return path.join(APP, 'src', p.slice(7));
  return path.join(APP, 'public', p);
}
const server = http.createServer((req, res) => {
  const f = resolve(req.url);
  if (!f.startsWith(APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const args = process.argv.slice(2);
const extras = [];
const models = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--extra') extras.push(args[++i]);
  else models.push(args[i]);
}
const POSES = {
  ur10e: { other: 'q=0.6,-1.2,-1.4,-1.9,1.2,0.5' },
  irb6700: { other: 'q=-0.75,0.45,-0.3,1.0,0.9,0.4' },
};
const jobs = [];
for (const m of (models.length ? models : ['ur10e', 'irb6700'])) {
  const geom = `/__src/sim/robots/${m}.geometry.json`;
  if (!extras.length) {
    for (const [pose, pq] of [['home', 'pose=home'], ['other', POSES[m].other]]) {
      jobs.push([`${m}_${pose}_front`, `geom=${geom}&${pq}&az=35&el=16`]);
      jobs.push([`${m}_${pose}_rear`, `geom=${geom}&${pq}&az=215&el=28`]);
    }
  }
  for (const e of extras) {
    const [name, q] = e.split('|');
    jobs.push([`${m}_${name}`, `geom=${geom}&${q}`]);
  }
}

let browser;
const launchArgs = [[], ['--use-angle=metal'], ['--enable-unsafe-swiftshader']];
for (const a of launchArgs) {
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true, args: a });
    const p = await browser.newPage();
    const ok = await p.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
    await p.close();
    if (ok) break;
    await browser.close();
    browser = null;
  } catch (e) { browser = null; }
}
if (!browser) throw new Error('could not start Chrome with WebGL');

try {
  for (const [name, query] of jobs) {
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
    const msgs = [];
    page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') msgs.push(m.text()); });
    page.on('pageerror', (e) => msgs.push('pageerror: ' + e.message));
    await page.goto(`http://127.0.0.1:${port}/__tools/render/index.html?${query}`);
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
    const file = path.join(OUT, `${name}.png`);
    await page.locator('canvas').screenshot({ path: file });
    const info = await page.evaluate(() => window.__info);
    console.log(`${name}.png  bbox(three Y-up)=${JSON.stringify(info.box.map((v) => v.map((x) => +x.toFixed(3))))}${msgs.length ? '  console: ' + msgs.join(' | ') : ''}`);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
