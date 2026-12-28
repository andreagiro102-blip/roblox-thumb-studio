import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { ROOT, startBridge } from './helpers/bridge.mjs';

let bridge;
let client;
before(async () => {
  bridge = await startBridge();
  client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: ['server/mcp.js'], cwd: ROOT, env: bridge.env }));
});
after(async () => {
  await client?.close();
  await bridge?.stop();
});

const cli = (args, env = bridge.env) =>
  new Promise((resolve) => {
    execFile(process.execPath, ['cli.js', ...args], { cwd: ROOT, env }, (err, stdout, stderr) => resolve({ code: err?.code ?? 0, stdout, stderr }));
  });
const tool = async (name, args = {}) => {
  const res = await client.callTool({ name: `bloxthumb_${name}`, arguments: args });
  return { isError: Boolean(res.isError), text: res.content.map((c) => c.text || '').join('\n') };
};

// Agents and saved prompts rely on these names: removing one is a breaking change
const TOOLS = ['create_cover', 'get_guide', 'list_catalog', 'get_scene', 'audit_scene', 'autofix_scene', 'add_image_file', 'add_model_file', 'generate_image', 'compose_scene', 'set_scene', 'clear_scene', 'set_format', 'add_layer', 'add_character', 'pose_character', 'update_layer', 'align_layer', 'remove_layer', 'reorder_layer', 'batch_edit', 'fetch_roblox_avatar', 'fetch_roblox_asset', 'fetch_roblox_game', 'snapshot', 'render_preview', 'export_thumbnail'];

test('MCP exposes every documented tool with a description and a schema', async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), TOOLS.map((t) => `bloxthumb_${t}`).sort());
  for (const t of tools) {
    assert.ok(t.description.length > 20, t.name);
    assert.equal(t.inputSchema.type, 'object', t.name);
  }
});

test('MCP edits the live scene', async () => {
  assert.equal((await tool('clear_scene')).isError, false);
  const added = JSON.parse((await tool('add_character', { pose: 'hero-idle', rightProp: 'sword' })).text);
  assert.equal(added.layer.type, 'rig3d');
  const posed = await tool('pose_character', { id: added.layer.id, pose: 'victory-jump' });
  assert.equal(posed.isError, false);
  await tool('add_layer', { type: 'text', props: { id: 'title', text: 'WIN' } });
  const { scene } = (await bridge.call('GET', '/api/agent/scene')).data;
  assert.deepEqual(scene.layers.map((l) => l.type), ['rig3d', 'text']);
  assert.equal(scene.layers[0].pose, 'victory-jump');
  assert.match((await tool('audit_scene')).text, /score/);
});

test('MCP reports a wrong call as an error, not as a success', async () => {
  assert.equal((await tool('update_layer', { id: 'missing', patch: { x: 1 } })).isError, true);
});

test('a cover asked with wrong names is made anyway, and says which names are right', async () => {
  const res = await tool('create_cover', { title: 'Lava Run', concept: 'run from lava', world: 'vulcano', hero: { outfit: 'armour', pose: 'qqqqqqqq' }, creatures: ['zzzzzzzz'] });
  assert.equal(res.isError, false);
  const { choices, notes } = JSON.parse(res.text);
  assert.equal(choices.world, 'volcano');
  assert.equal(choices.hero.outfit, 'armor');
  assert.match(notes.join('\n'), /armour.*armor/);
  assert.match(notes.join('\n'), /qqqqqqqq.*victory-jump/);
  assert.match(notes.join('\n'), /zzzzzzzz.*zombie/);
  const posed = JSON.parse((await tool('pose_character', { id: 'hero', hair: 'bob', hat: 'qqqqqqqq' })).text);
  assert.match(posed.notes.join('\n'), /qqqqqqqq.*witch-hat/);
  assert.equal((await bridge.call('GET', '/api/agent/scene')).data.scene.layers.find((l) => l.id === 'hero').hair, 'bob');
});

test('CLI and MCP share the same scene', async () => {
  assert.equal((await cli(['clear'])).code, 0);
  const add = await cli(['layer', 'add', '--json', JSON.stringify({ type: 'text', id: 'from-cli', text: 'HELLO' })]);
  assert.equal(add.code, 0, add.stderr);
  assert.match((await tool('get_scene')).text, /from-cli/);
  const audit = JSON.parse((await cli(['audit'])).stdout);
  assert.equal(typeof audit.audit.score, 'number');
});

test('CLI explains mistakes and returns a failing exit code', async () => {
  const unknown = await cli(['frobnicate']);
  assert.equal(unknown.code, 1);
  const offline = await cli(['status'], { ...bridge.env, BLOXTHUMB_BRIDGE_URL: 'http://127.0.0.1:47999', BLOXTHUMB_AUTOSTART: '0' });
  assert.equal(offline.code, 1);
  assert.match(offline.stderr, /not running.*npm start/);
});
