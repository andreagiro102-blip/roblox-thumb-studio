import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

/** Real bridge on a free port with its own data folder: tests never touch the user's scenes. */
export async function startBridge({ env: extraEnv = {}, args = [] } = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bloxthumb-test-'));
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  const env = { ...process.env, PORT: String(port), HOST: '127.0.0.1', BLOXTHUMB_DATA_DIR: dataDir, BLOXTHUMB_BRIDGE_URL: url, BLOXTHUMB_HEADLESS: '0', ...extraEnv };
  const child = spawn(process.execPath, ['server/index.js', ...args], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  child.stdout.on('data', (d) => (log += d));
  child.stderr.on('data', (d) => (log += d));

  const call = async (method, endpoint, body, headers = {}) => {
    const res = await fetch(url + endpoint, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, headers: res.headers, data: await res.json().catch(() => null) };
  };

  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error(`Bridge exited early:\n${log}`);
    const up = await call('GET', '/api/agent/scene').catch(() => null);
    if (up?.status === 200 || up?.status === 401) break;
    if (i === 99) throw new Error(`Bridge did not start:\n${log}`);
    await new Promise((r) => setTimeout(r, 100));
  }

  return {
    url,
    env,
    dataDir,
    call,
    async stop() {
      const closed = new Promise((r) => child.once('exit', r));
      child.kill();
      await closed;
      fs.rmSync(dataDir, { recursive: true, force: true });
    },
  };
}
