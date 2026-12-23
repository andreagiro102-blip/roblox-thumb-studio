import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFile, fork } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';
import { ROOT, startBridge } from './helpers/bridge.mjs';
import { isAllowedOrigin, parseAllowedOrigins } from '../server/originGuard.js';
import { loginUrl, resolveAccessToken } from '../server/accessToken.js';
import { detectImageExtension } from '../server/paths.js';

const run = promisify(execFile);
const TOKEN = 'test-token-1234567890';
let bridge;
before(async () => {
  bridge = await startBridge({ env: { BLOXTHUMB_TOKEN: TOKEN } });
});
after(() => bridge?.stop());

const auth = { Authorization: `Bearer ${TOKEN}` };
const addImage = async (name, content) => {
  const filePath = path.join(bridge.dataDir, name);
  fs.writeFileSync(filePath, content);
  return bridge.call('POST', '/api/agent/image-file', { filePath }, auth);
};
function bmp() {
  const file = Buffer.alloc(58);
  file.write('BM');
  file.writeUInt32LE(58, 2);
  file.writeUInt32LE(54, 10);
  file.writeUInt32LE(40, 14);
  return file;
}

test('a token is required as soon as the bridge is open to the network', () => {
  assert.equal(resolveAccessToken({}), '');
  assert.equal(resolveAccessToken({ HOST: '127.0.0.1' }), '');
  assert.equal(resolveAccessToken({ HOST: 'localhost' }), '');
  const first = resolveAccessToken({ HOST: '0.0.0.0' });
  assert.ok(first.length >= 32);
  assert.notEqual(first, resolveAccessToken({ HOST: '0.0.0.0' }));
  for (const HOST of ['::', '192.168.1.10', '127.evil.example']) assert.ok(resolveAccessToken({ HOST }), HOST);
  assert.equal(resolveAccessToken({ HOST: '0.0.0.0', BLOXTHUMB_TOKEN: TOKEN }), TOKEN);
  assert.equal(resolveAccessToken({ HOST: '0.0.0.0', BLOXTHUMB_TOKEN: 'off' }), '');
  assert.throws(() => resolveAccessToken({ BLOXTHUMB_TOKEN: 'short' }), /16/);
});

test('without the token nothing answers', async () => {
  assert.equal((await bridge.call('GET', '/api/agent/scene')).status, 401);
  assert.equal((await bridge.call('POST', '/api/agent/clear', {})).status, 401);
  assert.equal((await bridge.call('GET', '/api/agent/scene', null, { Authorization: 'Bearer wrong' })).status, 401);
  assert.equal((await bridge.call('GET', '/api/login?token=wrong')).status, 401);
  assert.equal((await fetch(`${bridge.url}/`)).status, 401);
  assert.equal((await bridge.call('GET', '/api/agent/scene', null, auth)).status, 200);
});

test('the link opens a browser session without storing the token', async () => {
  const login = await fetch(loginUrl(bridge.url, TOKEN), { redirect: 'manual' });
  assert.equal(login.status, 302);
  assert.equal(login.headers.get('location'), '/');
  const cookie = login.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly; SameSite=Strict/);
  assert.ok(!cookie.includes(TOKEN));
  const second = await fetch(loginUrl(bridge.url, TOKEN), { redirect: 'manual' });
  assert.notEqual(second.headers.get('set-cookie'), cookie, 'every login gets its own session');
  const session = { Cookie: cookie.split(';')[0] };
  assert.equal((await bridge.call('GET', '/api/agent/scene', null, session)).status, 200);
  assert.equal((await bridge.call('POST', '/api/agent/clear', {}, { ...session, Origin: 'http://localhost:8080' })).status, 403);
});

test('the CLI sends the token', async () => {
  const cli = (env) => run(process.execPath, ['cli.js', 'status'], { cwd: ROOT, env: { ...bridge.env, ...env } });
  await cli({});
  await assert.rejects(cli({ BLOXTHUMB_TOKEN: '' }), /401/);
});

test('the Vite server is accepted only in development', () => {
  const host = '127.0.0.1:3847';
  assert.equal(isAllowedOrigin('http://localhost:5173', parseAllowedOrigins(''), host), false);
  assert.equal(isAllowedOrigin('http://localhost:5173', parseAllowedOrigins('', { dev: true }), host), true);
  assert.equal(isAllowedOrigin('http://localhost:8080', parseAllowedOrigins(''), 'localhost:8080'), true, 'docker -p 8080:3847');
});

test('uploads take the extension of their real content', async () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
  const renamed = await addImage('page.html', png);
  assert.match(renamed.data.layer.src, /-page\.png$/);
  assert.equal(renamed.data.layer.name, 'page');
  assert.match((await addImage('real.bmp', bmp())).data.layer.src, /\.bmp$/);
  assert.equal((await addImage('fake.html', 'BM<script>alert(1)</script>'.padEnd(80))).status, 400);
});

test('an SVG with a script is served sandboxed', async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>';
  const { data } = await addImage('logo.svg', svg);
  const res = await fetch(bridge.url + data.layer.src, { headers: auth });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /image\/svg\+xml/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  const csp = res.headers.get('content-security-policy');
  assert.match(csp, /(^|;)\s*sandbox\s*(;|$)/);
  assert.match(csp, /default-src 'none'/);
});

test('SVG detection accepts real prologs and stays fast on hostile ones', () => {
  const file = path.join(bridge.dataDir, 'probe.svg');
  const detect = (text) => {
    fs.writeFileSync(file, text);
    return detectImageExtension(file);
  };
  assert.equal(detect('\uFEFF<?xml version="1.0"?>\n<!-- a > b --><!-- c -->\n<!DOCTYPE svg PUBLIC "x" "y">\n<svg xmlns="x">'), '.svg');
  assert.equal(detect('<svg>'), '.svg');
  assert.equal(detect('<!-- never closed <svg>'), '');
  assert.equal(detect('<html><svg></svg></html>'), '');
  const start = performance.now();
  assert.equal(detect('<!---->'.repeat(73)), '');
  assert.ok(performance.now() - start < 500);
});

test('a chosen token is not printed, the launcher gets a link that works once', async () => {
  const { port } = new URL(bridge.url);
  const env = { ...bridge.env, PORT: String(Number(port) + 1) };
  const child = fork('server/index.js', { cwd: ROOT, env, silent: true });
  let log = '';
  child.stdout.on('data', (d) => (log += d));
  const [msg] = await once(child, 'message');
  const open = async () => (await fetch(msg.url, { redirect: 'manual' })).status;
  assert.deepEqual([await open(), await open()], [302, 401]);
  child.kill();
  await once(child, 'exit');
  assert.ok(!msg.url.includes(TOKEN));
  assert.match(log, /Open the studio/);
  assert.ok(!log.includes(TOKEN));
});

test('the launcher never gives the token to another program on the port', async () => {
  const seen = [];
  const other = http.createServer((req, res) => {
    seen.push(req.url + JSON.stringify(req.headers));
    res.writeHead(401).end();
  });
  await new Promise((r) => other.listen(0, '127.0.0.1', r));
  const env = { ...bridge.env, PORT: String(other.address().port), CI: '' };
  const out = await run(process.execPath, ['bin/bloxthumb.js', 'start'], { cwd: ROOT, env }).catch((err) => err);
  other.close();
  assert.equal(out.code, 1);
  assert.ok(!out.stdout.includes('Apertura browser'));
  assert.ok(!seen.join().includes(TOKEN));
});
