/** How the MCP server and the CLI talk to the bridge. If it is not running on this computer, they start it. */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { isLoopbackHost, tokenHeaders } from './accessToken.js';
import { ROOT_DIR } from './paths.js';

export const BRIDGE_URL = (process.env.BLOXTHUMB_BRIDGE_URL || 'http://127.0.0.1:3847').replace(/\/$/, '');
const START_MS = 20000;
let starting = null;

const offline = (err) => ['ECONNREFUSED', 'ECONNRESET'].includes(err?.cause?.code);
export const offlineMessage = `BloxThumb is not running at ${BRIDGE_URL}. Start it with: npm start`;

/** The interface is built once, on first use. Returns false when the build tools are not installed. */
export function ensureInterface({ stdio = 'ignore' } = {}) {
  if (fs.existsSync(path.join(ROOT_DIR, 'dist', 'index.html'))) return true;
  const vite = path.join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!fs.existsSync(vite)) return false;
  return spawnSync(process.execPath, [vite, 'build'], { cwd: ROOT_DIR, stdio, windowsHide: true }).status === 0;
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
  if (!res.ok || data.ok === false) throw Object.assign(new Error(data.error || `Bridge HTTP ${res.status}`), { status: res.status });
  return data;
}
