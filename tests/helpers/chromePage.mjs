/** Opens a page of the repository in headless Chrome and returns the JSON it writes in <pre id="out">. */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function findChrome() {
  const windows = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
  return [
    process.env.CHROME_PATH,
    process.env.BLOXTHUMB_CHROME,
    ...windows.map((dir) => path.join(dir, 'Google/Chrome/Application/chrome.exe')),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].find((file) => file && fs.existsSync(file));
}

export const chrome = findChrome();
/** Value for the `skip` option of a test that needs the browser. */
export const skipWithoutChrome = chrome ? false : 'Chrome not found, set CHROME_PATH or BLOXTHUMB_CHROME';

const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2' };
export function serveRepo() {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(ROOT + path.sep) || !TYPES[path.extname(file)] || !fs.existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

export async function runPage(page) {
  const server = await serveRepo();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'bloxthumb-chrome-'));
  try {
    const url = `http://127.0.0.1:${server.address().port}/${page}`;
    const args = ['--headless=new', '--no-first-run', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', `--user-data-dir=${profile}`, '--virtual-time-budget=60000', ...(process.env.BLOXTHUMB_NO_SANDBOX === '1' ? ['--no-sandbox'] : []), '--dump-dom', url];
    const html = await new Promise((resolve, reject) =>
      execFile(chrome, args, { maxBuffer: 1e7, timeout: 200_000 }, (error, stdout) => (error ? reject(error) : resolve(stdout)))
    );
    const text = html.match(/<pre id="out">([\s\S]*?)<\/pre>/)?.[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    if (!text?.startsWith('{')) throw new Error(`the page did not finish: ${text}`);
    const result = JSON.parse(text);
    if (result.error) throw new Error(result.error);
    return result;
  } finally {
    server.close();
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}
