/**
 * A hidden Chrome that draws the canvas when no studio tab is open, so an agent can work on its own.
 *
 * Chrome listens on a pipe held by this process: if the bridge dies, even killed, the pipe breaks and
 * Chrome quits by itself instead of staying behind.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** In the user agent, so the bridge can tell this page from a tab the user opened. */
export const RENDERER_MARK = 'BloxThumbRenderer';
const PROFILE_PREFIX = 'bloxthumb-chrome-';
const IDLE_MS = 5 * 60 * 1000;
const START_MS = 40000;

export function findBrowser(env = process.env, platform = process.platform) {
  if (env.BLOXTHUMB_CHROME) return fs.existsSync(env.BLOXTHUMB_CHROME) ? env.BLOXTHUMB_CHROME : '';
  const candidates = [];
  if (platform === 'win32') {
    for (const base of [env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA].filter(Boolean)) {
      candidates.push(path.join(base, 'Google/Chrome/Application/chrome.exe'), path.join(base, 'Microsoft/Edge/Application/msedge.exe'), path.join(base, 'Chromium/Application/chrome.exe'));
    }
  } else if (platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium'
    );
  } else {
    const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'];
    for (const dir of String(env.PATH || '').split(':').filter(Boolean)) candidates.push(...names.map((n) => path.join(dir, n)));
  }
  return candidates.find((file) => fs.existsSync(file)) || '';
}

/** A bridge that was killed could not delete its profile folder. */
function removeOldProfiles() {
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  for (const name of fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith(PROFILE_PREFIX))) {
    const folder = path.join(os.tmpdir(), name);
    try {
      if (fs.statSync(folder).mtimeMs < dayAgo) fs.rmSync(folder, { recursive: true, force: true });
    } catch {
      // still in use by another studio
    }
  }
}

/**
 * @param getUrl address of the studio, with a one-time login code when a token is required
 * @param canServe false when the interface has not been built or is served by Vite
 */
export function createHeadlessRenderer({ getUrl, canServe, env = process.env }) {
  let child = null;
  let profile = '';
  let idleTimer = null;
  let starting = null;
  let onPage = null;
  let pageOpen = false;

  function stop() {
    clearTimeout(idleTimer);
    const [running, folder] = [child, profile];
    child = null;
    pageOpen = false;
    if (!running) return;
    running.once('exit', () => fs.rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }, () => {}));
    running.kill();
  }

  function keepAlive() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(stop, IDLE_MS);
    idleTimer.unref();
  }

  async function launch() {
    if (env.BLOXTHUMB_HEADLESS === '0') throw new Error('No studio tab is open and the hidden browser is disabled (BLOXTHUMB_HEADLESS=0).');
    if (!canServe()) throw new Error('No studio tab is open. Start the studio with "npm start", or open the page of "npm run dev" in a browser.');
    const browser = findBrowser(env);
    if (!browser) throw new Error('No studio tab is open and no Chrome, Edge or Chromium was found. Open the studio in a browser, or set BLOXTHUMB_CHROME to the program to use.');

    removeOldProfiles();
    profile = fs.mkdtempSync(path.join(os.tmpdir(), PROFILE_PREFIX));
    const args = [
      '--headless=new',
      '--remote-debugging-pipe',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-timer-throttling',
      '--mute-audio',
      '--ignore-gpu-blocklist',
      '--enable-unsafe-swiftshader',
      '--window-size=1600,900',
      `--user-agent=Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 ${RENDERER_MARK}`,
      `--user-data-dir=${profile}`,
      // Chrome does not start as root, as in a container, without giving up its sandbox: only on request
      ...(env.BLOXTHUMB_NO_SANDBOX === '1' ? ['--no-sandbox'] : []),
      getUrl(),
    ];
    const started = spawn(browser, args, { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true });
    child = started;
    for (const pipe of [started.stdio[3], started.stdio[4]]) pipe?.on('error', () => {});
    started.stdio[4]?.resume();

    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => done(new Error('The hidden browser did not open the studio in time.')), START_MS);
      const done = (err) => {
        clearTimeout(timer);
        onPage = null;
        if (err) stop();
        err ? reject(err) : resolve();
      };
      onPage = () => done();
      started.once('error', (err) => done(new Error(`The hidden browser did not start: ${err.message}`)));
      started.once('exit', () => {
        if (child === started) {
          child = null;
          pageOpen = false;
        }
        if (onPage) done(new Error('The hidden browser closed while starting.'));
      });
    });
  }

  process.once('exit', () => child?.kill());

  return {
    /** Resolves when the hidden page is connected. */
    async ensure() {
      if (child && !pageOpen && !starting) {
        // The page reconnects by itself after a hiccup. If it does not, it has crashed
        for (let i = 0; i < 20 && !pageOpen; i++) await new Promise((r) => setTimeout(r, 200));
        if (!pageOpen && !starting) stop();
      }
      if (!child || starting) await (starting ||= launch().finally(() => (starting = null)));
      keepAlive();
    },
    /** The bridge calls this when a page with RENDERER_MARK starts listening. */
    connected() {
      pageOpen = true;
      onPage?.();
    },
    disconnected() {
      pageOpen = false;
    },
    ready: () => pageOpen,
    touch: () => child && keepAlive(),
    stop,
  };
}
