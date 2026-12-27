/**
 * Draws covers from their briefs, without a server, and saves them: to judge the engine by eye.
 *   node tests/browser/bench.mjs out-folder briefs.json [name,name]
 * briefs.json: { "name": { "title": "...", "concept": "...", "_patch": { "hero": {...} } } }
 */
import fs from 'node:fs';
import path from 'node:path';
import { serveRepo, chrome } from '../helpers/chromePage.mjs';

const [out, briefs, only] = process.argv.slice(2);
const { createRequire } = await import('node:module');
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await serveRepo();
const browser = await chromium.launch({ executablePath: chrome || undefined, args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage();
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 600)));
page.on('pageerror', (e) => console.log(String(e.stack).slice(0, 800)));
await page.goto(`http://127.0.0.1:${server.address().port}/tests/browser/cover.html`);
await page.waitForFunction(() => window.ready, null, { timeout: 20000 });
fs.mkdirSync(out, { recursive: true });
for (const [name, { _patch, ...spec }] of Object.entries(JSON.parse(fs.readFileSync(briefs, 'utf8')))) {
  if (only && !only.split(',').includes(name)) continue;
  const r = await page.evaluate(([s, p]) => window.drawCover(s, { patch: p, format: 'png' }), [spec, _patch || null]);
  fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(r.dataUrl.split(',')[1], 'base64'));
  console.log(name, `${r.ms}ms`, r.notes.join(' '));
}
await browser.close();
server.close();
