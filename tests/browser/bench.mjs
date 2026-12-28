/**
 * Draws covers from their briefs, without a server, and saves them: to judge the engine by eye.
 *   node tests/browser/bench.mjs out-folder briefs.json [name,name] [--scale 0.5] [--jobs 3] [--quick 1]
 * briefs.json: { "name": { "title": "...", "concept": "...", "_patch": { "hero": {...} } } }
 * `--quick 1` averages few passes and `--jobs` opens more browsers: a dozen covers in half a minute without a graphics
 * card, enough to judge a composition. Judge light and details without it. `sheet.html` shows them all, as small as players see them.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { serveRepo, chrome } from '../helpers/chromePage.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at < 0 ? fallback : Number(args.splice(at, 2)[1]) || fallback;
};
const scale = flag('scale', 1);
const quick = Boolean(flag('quick', 0));
const jobs = flag('jobs', 1);
const [out, briefs, only] = args;
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await serveRepo();
fs.mkdirSync(out, { recursive: true });
const names = only?.split(',');
const queue = Object.entries(JSON.parse(fs.readFileSync(briefs, 'utf8'))).filter(([name]) => !names || names.includes(name));
const done = queue.map(([name]) => name);

async function worker() {
  const browser = await chromium.launch({ executablePath: chrome || undefined, args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage();
  page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log(m.text().slice(0, 600)));
  page.on('pageerror', (e) => console.log(String(e.stack).slice(0, 800)));
  await page.goto(`http://127.0.0.1:${server.address().port}/tests/browser/cover.html`);
  await page.waitForFunction(() => window.ready, null, { timeout: 20000 });
  while (queue.length) {
    const [name, { _patch, ...spec }] = queue.shift();
    const r = await page.evaluate(([s, p, pixelRatio, quick]) => window.drawCover(s, { patch: p, format: 'png', pixelRatio, quick }), [spec, _patch || null, scale, quick]);
    fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(r.dataUrl.split(',')[1], 'base64'));
    console.log(name, `${r.ms}ms`, JSON.stringify(r.choices), r.notes.join(' '));
  }
  await browser.close();
}
await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, worker));
server.close();
fs.writeFileSync(path.join(out, 'sheet.html'), `<body style="background:#111;color:#aaa;font:12px sans-serif">${done.map((n) => `<figure style="display:inline-block;margin:6px"><img src="${n}.png" width="330"><figcaption>${n}</figcaption></figure>`).join('')}`);
