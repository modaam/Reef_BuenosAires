#!/usr/bin/env node
/**
 * Headless screenshot of the running app, so you can LOOK at what you built.
 *
 *   node scripts/shot.mjs --url http://127.0.0.1:5181/?mock --out /abs/path/shot.png
 *        [--w 1600] [--h 900] [--wait 4000] [--eval "js to run in the page before the shot"]
 *        [--eval-file path.js] [--wait-after 1500] [--scale 1] [--console]
 *
 * --eval may return a promise. Use it to click things or set state, e.g.
 *   --eval "window.__reef.ui.getState().selectRobot('A2')"
 * (`window.__reef` is exposed by the app in dev: { ui, engine(), ops() }).
 * Uses the installed Google Chrome through playwright-core. WebGL runs on the GPU (Metal).
 */
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : dflt;
};
const flag = (name) => args.includes(`--${name}`);

const url = opt('url');
const out = opt('out');
if (!url || !out) {
  console.error('usage: node scripts/shot.mjs --url <url> --out <png> [--w 1600 --h 900 --wait 4000 --eval "<js>" --wait-after 1500]');
  process.exit(2);
}
const width = Number(opt('w', 1600));
const height = Number(opt('h', 900));
const wait = Number(opt('wait', 4000));
const waitAfter = Number(opt('wait-after', 1500));
const scale = Number(opt('scale', 1));
let evalJs = opt('eval', '');
const evalFile = opt('eval-file', '');
if (evalFile) evalJs = readFileSync(evalFile, 'utf8');

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--hide-scrollbars'],
});
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
    else if (flag('console')) console.log(`[page ${m.type()}] ${m.text()}`);
  });
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(wait);
  if (evalJs) {
    const result = await page.evaluate(`(async () => { ${evalJs} })()`);
    if (result !== undefined) console.log('eval result:', JSON.stringify(result));
    await page.waitForTimeout(waitAfter);
  }
  await page.screenshot({ path: out, fullPage: false });
  console.log(`saved ${out} (${width}x${height})`);
  if (errors.length) {
    console.log(`page errors (${errors.length}):`);
    for (const e of errors.slice(0, 20)) console.log('  ' + e);
  } else {
    console.log('no page errors');
  }
} finally {
  await browser.close();
}
