import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { finishMargin } from '../shared/layerBleed.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** 8-bit alpha left at `distance` from a straight silhouette edge after `copies` stacked canvas shadows. */
function shadowAlpha(distance, shadowBlur, copies) {
  const z = distance / (shadowBlur / 2);
  // Upper tail of the normal distribution, integrated numerically
  let tail = 0;
  for (let x = z; x < z + 8; x += 0.001) tail += (Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI)) * 0.001;
  const once = Math.round(tail * 255) / 255;
  return Math.round((1 - (1 - once) ** copies) * 255);
}

test('the margin of a 3D character lets glow and shadow fade out completely', () => {
  for (const blur of [6, 18, 40, 60]) {
    const glow = finishMargin({ strokeWidth: 7, rimLightColor: '#fff', rimLightSize: blur });
    for (const side of ['left', 'top', 'right', 'bottom']) assert.equal(shadowAlpha(glow[side] - 7, blur, 16), 0, `glow ${blur} ${side}`);

    const shadow = finishMargin({ strokeWidth: 7, shadow: { enabled: true, blur, offsetX: 10, offsetY: 18 } });
    const offset = { left: -10, right: 10, top: -18, bottom: 18 };
    for (const side of Object.keys(offset)) assert.equal(shadowAlpha(shadow[side] - 7 - offset[side], blur, 16), 0, `shadow ${blur} ${side}`);
  }
});

function findChrome() {
  const windows = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
  return [
    process.env.CHROME_PATH,
    ...windows.map((dir) => path.join(dir, 'Google/Chrome/Application/chrome.exe')),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].find((file) => file && fs.existsSync(file));
}

const TYPES = { '.js': 'text/javascript', '.html': 'text/html' };
function serveRepo() {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(ROOT + path.sep) || !TYPES[path.extname(file)] || !fs.existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

const chrome = findChrome();
test('no layer is cut at the edge of its canvas (real pixels)', { skip: chrome ? false : 'Chrome not found, set CHROME_PATH', timeout: 120_000 }, async () => {
  const server = await serveRepo();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'bloxthumb-chrome-'));
  try {
    const url = `http://127.0.0.1:${server.address().port}/tests/browser/edges.html`;
    const args = ['--headless=new', '--no-first-run', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', `--user-data-dir=${profile}`, '--virtual-time-budget=60000', '--dump-dom', url];
    const html = await new Promise((resolve, reject) =>
      execFile(chrome, args, { maxBuffer: 1e7, timeout: 100_000 }, (error, stdout) => (error ? reject(error) : resolve(stdout)))
    );
    const text = html.match(/<pre id="out">([\s\S]*?)<\/pre>/)?.[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    assert.ok(text?.startsWith('{'), `the page did not finish: ${text}`);
    const { results, error } = JSON.parse(text);
    assert.equal(error, undefined);
    assert.equal(Object.keys(results).length, 14);
    for (const [name, { drawn, ...sides }] of Object.entries(results)) {
      assert.equal(drawn, 255, `${name}: nothing was drawn`);
      for (const [side, alpha] of Object.entries(sides)) assert.ok(alpha <= 1, `${name}: cut on the ${side} side (alpha ${alpha})`);
    }
  } finally {
    server.close();
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
});
