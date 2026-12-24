/** How the MCP server and the CLI talk to the bridge. If it is not running on this computer, they start it. */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { isLoopbackHost, tokenHeaders } from './accessToken.js';
import { ROOT_DIR } from './paths.js';

export const BRIDGE_URL = (process.env.BLOXTHUMB_BRIDGE_URL || `http://127.0.0.1:${process.env.PORT || 3847}`).replace(/\/$/, '');
const START_MS = 20000;
let starting = null;

const offline = (err) => ['ECONNREFUSED', 'ECONNRESET'].includes(err?.cause?.code);
export const offlineMessage = `BloxThumb is not running at ${BRIDGE_URL}. Start it with: npm start`;

const DIST = path.join(ROOT_DIR, 'dist');

/** When the newest file of the interface was changed. */
function newestSource(entry) {
  const stat = fs.statSync(entry);
  if (!stat.isDirectory()) return stat.mtimeMs;
  return Math.max(0, ...fs.readdirSync(entry).map((name) => newestSource(path.join(entry, name))));
}

/** An old build does not know the layers of a newer version, and draws covers with holes. */
function isBuilt() {
  const built = path.join(DIST, 'index.html');
  if (!fs.existsSync(built)) return false;
  const sources = ['src', 'shared', 'index.html', 'vite.config.js'].map((name) => path.join(ROOT_DIR, name)).filter((file) => fs.existsSync(file));
  return Math.max(...sources.map(newestSource)) <= fs.statSync(built).mtimeMs;
}

/** Builds the interface on first use and after an update. Returns false when there is none to show. */
export function ensureInterface({ stdio = 'ignore' } = {}) {
  if (isBuilt()) return true;
  const vite = path.join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  const usable = () => fs.existsSync(path.join(DIST, 'index.html'));
  if (!fs.existsSync(vite)) return usable();
  // Built aside and then swapped: two agents starting together must not empty each other's folder
  const fresh = `${DIST}-${process.pid}`;
  try {
    const { status } = spawnSync(process.execPath, [vite, 'build', '--outDir', fresh, '--emptyOutDir'], { cwd: ROOT_DIR, stdio, windowsHide: true });
    if (status !== 0) return usable();
    fs.rmSync(DIST, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    fs.renameSync(fresh, DIST);
  } catch {
    // Another process has just put its own build there
  } finally {
    fs.rmSync(fresh, { recursive: true, force: true });
  }
  return usable();
}

async function startBridge() {
  const { hostname, port, protocol } = new URL(BRIDGE_URL);
  if (process.env.BLOXTHUMB_AUTOSTART === '0' || protocol !== 'http:' || !isLoopbackHost(hostname)) throw new Error(offlineMessage);
  ensureInterface();
  // Detached: the studio outlives the agent session that opened it, and closes itself when nobody uses it
  spawn(process.execPath, [path.join(ROOT_DIR, 'server', 'index.js'), '--serve-dist', '--idle-exit'], {
    cwd: ROOT_DIR,
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
    env: { ...process.env, PORT: port || '80' },
  }).unref();
  const deadline = Date.now() + START_MS;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 150));
    const up = await fetch(`${BRIDGE_URL}/api/ping`, { headers: tokenHeaders() }).catch(() => null);
    if (up) return;
  }
  throw new Error(offlineMessage);
}

export async function bridgeRequest(endpoint, { method = 'GET', body } = {}) {
  const send = () =>
    fetch(`${BRIDGE_URL}${endpoint}`, {
      method,
      headers: { ...tokenHeaders(), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  let res;
  try {
    res = await send();
  } catch (err) {
    if (!offline(err)) throw err;
    await (starting ||= startBridge().finally(() => (starting = null)));
    res = await send();
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 404 && !data.error) throw new Error(`The studio running at ${BRIDGE_URL} is an older version. Close it, then try again.`);
  if (!res.ok || data.ok === false) throw Object.assign(new Error(data.error || `Bridge HTTP ${res.status}`), { status: res.status });
  return data;
}
