import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { startBridge } from './helpers/bridge.mjs';

let bridge;
before(async () => {
  bridge = await startBridge();
});
after(() => bridge?.stop());

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

test('only the studio itself can call the bridge from a browser', async () => {
  const from = (origin) => bridge.call('POST', '/api/agent/clear', {}, { Origin: origin });
  assert.equal((await from('https://evil.example')).status, 403);
  assert.equal((await from('null')).status, 403);
  assert.equal((await from('http://localhost.evil.example')).status, 403);
  const { port } = new URL(bridge.url);
  assert.equal((await from(`http://localhost:${port}`)).status, 200);
  assert.equal((await from(`http://127.0.0.1:${port}`)).status, 200);
  assert.equal((await from('http://localhost:8080')).status, 403, 'another app on this computer');
  assert.equal((await from('http://localhost')).status, 403);
  assert.equal((await from('http://localhost:5173')).status, 403, 'Vite only with --dev');
  assert.equal((await from('https://andreagiro102-blip.github.io')).status, 200);
  assert.equal((await bridge.call('POST', '/api/agent/clear', {})).status, 200, 'terminals send no Origin');
});

test('a hostile domain pointing at 127.0.0.1 is refused', async () => {
  const status = await new Promise((resolve, reject) => {
    const url = new URL(bridge.url);
    http.get({ host: url.hostname, port: url.port, path: '/api/agent/scene', headers: { Host: `evil.example:${url.port}` } }, (res) => {
      res.resume();
      resolve(res.statusCode);
    }).on('error', reject);
  });
  assert.equal(status, 403);
});

test('build a cover: compose, add, patch, reorder, undo, redo, format', async () => {
  const composed = await bridge.call('POST', '/api/agent/compose', { title: 'BOSS RAID', badge: 'UPDATE 1' });
  assert.equal(composed.status, 200);
  const added = await bridge.call('POST', '/api/agent/layers', { type: 'vfx', props: { fxType: 'embers' } });
  assert.equal(added.data.layer.color, '#ff8a1f');
  const read = async () => (await bridge.call('GET', '/api/agent/scene')).data.scene;
  let scene = await read();
  const at = (id) => scene.layers.findIndex((l) => l.id === id);
  assert.ok(at(added.data.layer.id) < scene.layers.findIndex((l) => l.type === 'text'), 'particles behind the title');

  const title = scene.layers.find((l) => l.type === 'text');
  assert.equal((await bridge.call('PATCH', `/api/agent/layers/${title.id}`, { patch: { text: 'NEW BOSS' } })).status, 200);
  scene = await read();
  assert.equal(scene.layers[at(title.id)].text, 'NEW BOSS');
  await bridge.call('POST', '/api/agent/undo', {});
  scene = await read();
  assert.equal(scene.layers[at(title.id)].text, title.text);
  await bridge.call('POST', '/api/agent/redo', {});
  scene = await read();
  assert.equal(scene.layers[at(title.id)].text, 'NEW BOSS');

  assert.equal((await bridge.call('POST', '/api/agent/format', { preset: 'icon-1-1' })).status, 200);
  scene = await read();
  assert.deepEqual([scene.width, scene.height], [512, 512]);
  assert.equal((await bridge.call('POST', '/api/agent/format', { preset: 'nope' })).status, 400);
});

test('batch edits and audit answer with usable data', async () => {
  await bridge.call('POST', '/api/agent/clear', {});
  const batch = await bridge.call('POST', '/api/agent/batch', {
    ops: [
      { op: 'add', type: 'text', props: { id: 'title', text: 'HI' } },
      { op: 'update', id: 'title', patch: { x: 200 } },
      { op: 'update', id: 'missing', patch: { x: 1 } },
    ],
  });
  assert.deepEqual(batch.data.results.map((r) => r.ok), [true, true, false]);
  const { audit } = (await bridge.call('GET', '/api/agent/audit')).data;
  assert.ok(audit.issues.some((i) => i.code === 'NO_HERO_SUBJECT'));
  assert.ok(audit.issues.every((i) => i.message && i.suggestion));
});

test('projects survive save, clear and load', async () => {
  await bridge.call('POST', '/api/agent/clear', {});
  await bridge.call('POST', '/api/agent/layers', { type: 'text', props: { id: 'title', text: 'KEEP ME' } });
  const { scene } = (await bridge.call('GET', '/api/agent/scene')).data;
  const saved = await bridge.call('POST', '/api/projects', { name: 'My cover', scene });
  assert.equal(saved.status, 200);
  const { projects } = (await bridge.call('GET', '/api/projects')).data;
  assert.equal(projects.length, 1);
  await bridge.call('POST', '/api/agent/clear', {});
  const loaded = await bridge.call('POST', `/api/projects/${projects[0].id}/load`, {});
  assert.equal(loaded.data.scene.layers[0].text, 'KEEP ME');
  assert.equal((await bridge.call('DELETE', `/api/projects/${projects[0].id}`)).status, 200);
});

test('only real images are copied into the public asset folder', async () => {
  const good = path.join(bridge.dataDir, 'ok.png');
  const secret = path.join(bridge.dataDir, 'secret.png');
  fs.writeFileSync(good, PNG);
  fs.writeFileSync(secret, 'API_KEY=123');
  const ok = await bridge.call('POST', '/api/agent/image-file', { filePath: good, asBackdrop: true });
  assert.equal(ok.status, 200);
  assert.equal((await fetch(bridge.url + ok.data.layer.src)).status, 200);
  assert.equal((await bridge.call('POST', '/api/agent/image-file', { filePath: secret })).status, 400);
  assert.equal((await bridge.call('POST', '/api/agent/image-file', { filePath: `${good}.missing` })).status, 404);
  for (const filePath of ['\\\\host\\share\\a.png', '//host/share/a.png']) {
    assert.equal((await bridge.call('POST', '/api/agent/image-file', { filePath })).status, 400);
    assert.equal((await bridge.call('POST', '/api/agent/render', { outPath: filePath })).status, 400);
  }
});

test('renders refuse non-image targets and explain a missing browser', async () => {
  const wrong = await bridge.call('POST', '/api/agent/render', { outPath: 'C:/x/.bashrc' });
  assert.equal(wrong.status, 400);
  const offline = await bridge.call('POST', '/api/agent/render', {});
  assert.equal(offline.status, 503);
  assert.ok(offline.data.error.length > 10);
});

test('survives the loss of its scenes folder', async () => {
  const own = await startBridge();
  try {
    fs.rmSync(path.join(own.dataDir, 'thumbnails'), { recursive: true, force: true });
    await new Promise((r) => setTimeout(r, 200));
    const added = await own.call('POST', '/api/agent/layers', { type: 'text', props: { text: 'STILL HERE' } });
    assert.equal(added.status, 200);
  } finally {
    await own.stop();
  }
});

test('bad requests and a broken scene file do no harm', async () => {
  const own = await startBridge();
  try {
    assert.equal((await own.call('POST', '/api/ai/chat', { message: 123 })).status, 400);
    assert.equal((await own.call('POST', '/api/ai/chat', { message: 'x', mode: 'api', currentScene: { layers: 5 } })).status, 400);
    assert.equal((await own.call('PUT', '/api/agent/scene', { scene: { width: 1920, height: 1080, layers: [{ type: 'character', id: 'a' }] } })).status, 400);

    const dir = path.join(own.dataDir, 'thumbnails');
    const file = path.join(dir, 'active.scene.json');
    const broken = '{"name":"mine","layers":[],}';
    fs.writeFileSync(file, broken);
    await own.call('GET', '/api/agent/scene');
    assert.equal(fs.readFileSync(file, 'utf8'), broken);
    await own.call('POST', '/api/agent/layers', { type: 'text', props: { text: 'HI' } });
    const kept = fs.readdirSync(dir).find((name) => name.includes('unreadable'));
    assert.equal(fs.readFileSync(path.join(dir, kept), 'utf8'), broken);
  } finally {
    await own.stop();
  }
});
