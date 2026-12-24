import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createHeadlessRenderer, findBrowser } from '../server/headless.js';
import { ROOT, startBridge } from './helpers/bridge.mjs';

const canRender = Boolean(findBrowser()) && fs.existsSync(path.join(ROOT, 'dist', 'index.html'));

test('says what to do when it cannot open a browser', async () => {
  const make = (env, canServe = true) => createHeadlessRenderer({ getUrl: () => '', canServe: () => canServe, env });
  await assert.rejects(make({ BLOXTHUMB_HEADLESS: '0' }).ensure(), /disabled/);
  await assert.rejects(make({}, false).ensure(), /npm start/);
  await assert.rejects(make({ BLOXTHUMB_CHROME: '/no/such/file' }).ensure(), /BLOXTHUMB_CHROME/);
});

test('makes and exports a cover with nobody watching', { skip: !canRender && 'needs Chrome and npm run build' }, async (t) => {
  // With a token too: the hidden page must log in by itself
  const token = 'test-token-0123456789';
  const bridge = await startBridge({ env: { BLOXTHUMB_HEADLESS: '1', BLOXTHUMB_TOKEN: token }, args: ['--serve-dist'] });
  t.after(() => bridge.stop());
  const call = (method, url, body) => bridge.call(method, url, body, { Authorization: `Bearer ${token}` });
  const cover = await call('POST', '/api/agent/cover', { title: 'Volcano Escape', concept: 'run from lava' });
  assert.equal(cover.status, 200);
  const exported = await call('POST', '/api/agent/export', { filename: 'cover' });
  assert.equal(exported.status, 200, exported.data.error);
  assert.deepEqual([exported.data.width, exported.data.height], [1920, 1080]);
  assert.ok(fs.statSync(exported.data.path).size > 100000);

  // Scenes can come from anybody: the HTML inside them is drawn, its scripts never run
  const attack = `fetch('/api/agent/clear',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})`;
  await call('POST', '/api/agent/layers', { type: 'code', props: { id: 'hud', html: `<b>HUD</b><img src="x" onerror="${attack}"><svg onload="${attack}"></svg>` } });
  const drawn = await call('POST', '/api/agent/render', { pixelRatio: 0.25 });
  assert.equal(drawn.status, 200, drawn.data.error);
  assert.ok((await call('GET', '/api/agent/scene')).data.scene.layers.some((l) => l.id === 'hud'));

  // The audit after an edit describes the new picture, not the previous one
  const turned = await call('PATCH', '/api/agent/layers/hero', { patch: { yaw: Math.PI } });
  assert.equal(turned.data.audit.boundsMode, 'live-pixel-alpha');
  assert.ok(turned.data.audit.issues.some((i) => i.code === 'BACK_TO_VIEWER'));
});

test('the CLI starts the bridge by itself', { skip: !canRender && 'needs npm run build' }, async () => {
  const bridge = await startBridge();
  const { env, url } = bridge;
  await bridge.stop();
  const { code, out } = await new Promise((resolve) => {
    execFile(process.execPath, ['cli.js', 'status'], { cwd: ROOT, env }, (err, stdout, stderr) => resolve({ code: err?.code ?? 0, out: stdout + stderr }));
  });
  assert.equal(code, 0, out);
  const { pid } = await (await fetch(`${url}/api/ping`)).json();
  process.kill(pid);
  await new Promise((r) => setTimeout(r, 300));
  fs.rmSync(env.BLOXTHUMB_DATA_DIR, { recursive: true, force: true });
});
