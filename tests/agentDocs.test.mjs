/** Everything an agent reads names what exists today, and nothing else. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers/bridge.mjs';
import { AGENT_GUIDE, compactCatalog } from '../server/agentGuide.js';
import { TOOLS } from '../server/mcpTools.js';
import { SCENE_SYSTEM_PROMPT } from '../server/prompts.js';
import { cleanLayerProps } from '../shared/layerInput.js';

const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const AGENTS = read('AGENTS.md');
const SKILL = read('.claude/skills/bloxthumb/SKILL.md');
const catalog = compactCatalog();
const idsOf = (list) => (Array.isArray(list) ? list : Object.keys(list));
/** Property of a layer or of create_cover -> the names it takes. */
const NAMES = Object.fromEntries(
  Object.entries({
    world: 'worlds', time: 'times', creature: 'creatures', pose: 'poses', expression: 'expressions', outfit: 'outfits', hair: 'hair',
    hat: 'hats', eyewear: 'eyewear', rightProp: 'props', leftProp: 'props', textStyle: 'textStyles',
  }).map(([key, kind]) => [key, idsOf(catalog[kind])])
);

test('the two copies of the skill are the same', () => {
  assert.equal(read('.agents/skills/bloxthumb/SKILL.md'), SKILL);
});

test('AGENTS.md lists exactly the names of the catalogs', () => {
  for (const [key, names] of Object.entries({ ...NAMES, creatures: NAMES.creature })) {
    if (['time', 'creature', 'eyewear', 'leftProp'].includes(key)) continue;
    const line = AGENTS.match(new RegExp(`^- \`${key}\`: (.+)$`, 'm'));
    assert.ok(line, `no list of ${key}`);
    assert.deepEqual(line[1].split(', ').sort(), [...names].sort(), key);
  }
  assert.match(AGENTS, new RegExp(`\\b${TOOLS.length} tools\\b`));
});

test('guide, prompt and CLI help name everything that can be asked for', () => {
  const help = execFileSync(process.execPath, ['cli.js', 'help'], { cwd: ROOT, encoding: 'utf8' });
  for (const [where, text] of Object.entries({ guide: AGENT_GUIDE, prompt: SCENE_SYSTEM_PROMPT, help })) {
    const words = new Set(text.split(/[^\w-]+/));
    for (const key of ['world', 'creature', 'pose', 'expression', 'outfit', 'hat', 'hair', 'rightProp']) {
      assert.deepEqual(NAMES[key].filter((id) => !words.has(id)), [], `${where}: ${key}`);
    }
  }
});

test('the examples in the docs use real tools and real names', () => {
  const tools = TOOLS.map((t) => t.name);
  for (const [where, text] of Object.entries({ AGENTS, SKILL, AGENT_GUIDE })) {
    for (const [name] of text.matchAll(/bloxthumb_[a-z]+(_[a-z]+)*/g)) assert.ok(tools.includes(name), `${where}: ${name}`);
    for (const [, key, value] of text.matchAll(/"(\w+)": ?"([\w-]+)"/g)) {
      if (NAMES[key]) assert.ok(NAMES[key].includes(value), `${where}: ${key} ${value}`);
    }
  }
});

test('every tool option that takes a name lists the valid ones', () => {
  let checked = 0;
  const visit = (props, tool) => {
    for (const [key, schema] of Object.entries(props || {})) {
      const names = key === 'creatures' ? NAMES.creature : NAMES[key];
      if (names) {
        assert.deepEqual([...((schema.items || schema).enum || [])].sort(), [...names].sort(), `${tool} ${key}`);
        checked++;
      }
      visit(schema.properties, tool);
    }
  };
  for (const { name, inputSchema } of TOOLS) visit(inputSchema.properties, name);
  assert.ok(checked > 20);
});

test('a wrong name is answered with the closest one, or with all the valid ones', () => {
  const layerOf = { world: 'world3d', time: 'world3d', creature: 'creature3d', textStyle: 'text' };
  for (const [key, names] of Object.entries(NAMES)) {
    const type = layerOf[key] || 'rig3d';
    const { notes } = cleanLayerProps(type, { [key]: 'qqqqqqqqqq' });
    assert.equal(notes.length, 1, key);
    for (const id of names) assert.ok(notes[0].includes(id), `${key}: ${id} missing from "${notes[0]}"`);
    if (key === 'textStyle') continue;
    const longest = [...names].sort((a, b) => b.length - a.length)[0];
    const typo = cleanLayerProps(type, { [key]: `${longest}x` });
    assert.equal(typo.props[key], longest);
    assert.match(typo.notes.join(), new RegExp(`used "${longest}"`));
  }
});

test('the CLI stops at an option that does not exist and suggests the right one', () => {
  const run = (...args) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, ['cli.js', ...args], { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' }) };
    } catch (err) {
      return { code: err.status, out: err.stderr };
    }
  };
  const wrong = run('cover', 'A B', '--hatt', 'crown');
  assert.equal(wrong.code, 1);
  assert.match(wrong.out, /--hatt.*--hat\b/);
  assert.deepEqual(JSON.parse(run('catalog', 'outfits').out), catalog.outfits);
  assert.match(run('catalog', 'qqqqqq').out, /worlds/);
});

test('the field guide of the character lists every name', async () => {
  const core = await import('../shared/sceneCore.js');
  const lists = { pose: 'POSE_PRESETS', outfit: 'OUTFITS', hat: 'HATS', hair: 'HAIR', eyewear: 'EYEWEAR', rightProp: 'PROPS', leftProp: 'PROPS', expression: 'EXPRESSIONS' };
  for (const [field, list] of Object.entries(lists)) {
    const line = core.LAYER_FIELD_GUIDE.rig3d.keyProps.find((l) => l.startsWith(`${field} (`));
    const names = line.slice(field.length + 2, -1).split('|').sort();
    assert.deepEqual(names, core[`CHARACTER_${list}`].map((o) => o.id).sort(), field);
  }
});
