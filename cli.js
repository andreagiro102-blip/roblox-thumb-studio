#!/usr/bin/env node
/**
 * BloxThumb Studio — CLI for agents and scripts
 *
 * Allows any terminal-capable AI agent (Codex, Claude Code, Antigravity, scripts)
 * to inspect real pixel visualBounds, load local PNGs/.GLB/.OBJ, fetch Roblox official
 * assets, align layers by real ink bounds, capture guided previews, and export PNG/JPG.
 */
import fs from 'node:fs';
import path from 'node:path';
import { BRIDGE_URL, bridgeRequest } from './server/bridgeClient.js';
import { compactCatalog } from './server/agentGuide.js';
import { VERSION } from './server/paths.js';
import { closestOption } from './shared/layerInput.js';

const AGENT_NAME = process.env.BLOXTHUMB_AGENT_NAME || 'CLI Agent';

function parseFlags(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
    } else {
      pos.push(a);
    }
  }
  return { pos, flags };
}

async function api(endpoint, options) {
  try {
    return await bridgeRequest(endpoint, options);
  } catch (err) {
    console.error(err.status ? `Error (${err.status}): ${err.message}` : err.message);
    process.exit(1);
  }
}

/** Without the preview pictures, which would fill the terminal. */
function printProjects({ projects }) {
  console.log(JSON.stringify(projects.map(({ previewDataUrl: _picture, ...info }) => info), null, 2));
}

const idsOf = (list) => (Array.isArray(list) ? list : Object.keys(list)).join(', ');

/** Options of the commands that choose names. A misspelled one would be dropped in silence. */
const LOOK_FLAGS = ['pose', 'expression', 'outfit', 'hair', 'hat', 'eyewear', 'prop'];
const KNOWN_FLAGS = {
  cover: [...LOOK_FLAGS, 'title', 'concept', 'world', 'time', 'creatures', 'creature-color', 'style', 'title-color', 'badge', 'tagline', 'format', 'user', 'left', 'seed', 'background', 'hero-image', 'json', 'export'],
  character: [...LOOK_FLAGS, 'right-prop', 'left-prop', 'name', 'joints', 'user', 'slot', 'yaw', 'pitch', 'roll', 'zoom', 'json'],
  pose: [...LOOK_FLAGS, 'right-prop', 'left-prop', 'joints', 'mirror', 'reset', 'yaw', 'pitch', 'roll', 'zoom'],
};

function checkFlags(cmd, flags) {
  const known = KNOWN_FLAGS[cmd];
  const wrong = known ? Object.keys(flags).filter((f) => !known.includes(f)) : [];
  if (!wrong.length) return;
  for (const flag of wrong) {
    const near = closestOption(flag, known);
    console.error(`"${cmd}" has no option --${flag}.${near ? ` Did you mean --${near}?` : ''}`);
  }
  console.error(`Valid: ${known.map((f) => `--${f}`).join(' ')}`);
  process.exit(1);
}

function printHelp() {
  const names = compactCatalog();
  console.log(`BloxThumb Studio CLI v${VERSION} (Bridge: ${BRIDGE_URL})

A whole cover in one command:
  cover "VOLCANO ESCAPE" --concept "obby where you run from lava" [--world volcano] [--time sunset]
  Leave out what the user did not ask for: the words of the concept choose it.
        [--pose running] [--expression shocked] [--outfit armor] [--hair spiky] [--hat cap] [--prop sword] [--creatures dragon,cat]
        [--style lava-boss] [--badge "UPDATE"] [--format icon-1-1] [--left] [--seed 3] [--user TanqR]
        [--title-color HEX] [--creature-color HEX] [--background shot.png] [--json '{...}'] [--export name]
  Then look (render --out look.png), fix (pose hero ..., layer patch title ...), and export.

Names (a wrong one is corrected or ignored: read "notes" in the answer):
  --world       ${idsOf(names.worlds)}
  --time        ${idsOf(names.times)}
  --creatures   ${idsOf(names.creatures)}
  --pose        ${idsOf(names.poses)}
  --expression  ${idsOf(names.expressions)}
  --outfit      ${idsOf(names.outfits)}
  --hat         ${idsOf(names.hats)}
  --hair        ${idsOf(names.hair)}
  --eyewear     ${idsOf(names.eyewear)}
  --prop        ${idsOf(names.props)}
  --style       ${idsOf(names.textStyles)}
  --format      ${idsOf(names.formats)}

Orientation & Real Visual Bounds Audit:
  guide                                   Full agent manual, visualBounds rules, slots & live state
  status                                  Bridge status, renderer connection, active scene & layout score
  catalog [kind]                          Every valid name in full, or only one kind: ${idsOf(names)}
  audit                                   Find layout defects (cut subject, hidden face, covered text...) + 16x9 ASCII map
  autofix                                 Auto-fix z-order, clipping & collisions using real visualBounds

Visual Assets & Poseable 3D Roblox Character Rig:
  character [--pose hero-idle] [--expression happy] [--outfit jacket] [--hat crown] [--prop sword] [--user TanqR] [--slot hero-right]
  pose <layerId> [--pose victory-jump] [--mirror] [--reset] [--expression excited] [--hat ...] [--prop ...] [--joints '{...}']
  image <path.png> [--backdrop] [--slot hero-right] [--name ...]   Load local screenshot/PNG/AI render onto canvas
  model <path.glb|obj> [--slot hero-right] [--yaw 0.4] [--zoom 1]  Load external .GLB/.GLTF/.OBJ from Roblox Studio/Blender
  generate-image --prompt "..." [--backdrop] [--ratio 16:9]        Optional AI image generation (GEMINI_API_KEY / OPENAI_API_KEY)
  avatar <user> [--type full|bust|headshot] [--slot hero-right] [--add]
  asset <idOrSlug> [--slot prop-corner]                            Official Roblox Catalog/UGC item (dominus, valkyrie, etc.)
  game <universeOrPlaceId> [--slot hero-right] [--add]

Composition & Surgical Layer Control:
  compose --title "TITLE" [--hero TanqR] [--badge "UPDATE"] [--layout hero-right] [--style gold-mythic]
  clear [--format preset|WxH]             Reset canvas to blank (0 layers)
  format <preset|WxH> [--no-reflow]       Switch resolution with smart reflow (e.g. icon-1-1, 1080x1920)
  scene get [--summary]                   Print active scene JSON (or compact summary + visualBounds)
  scene set <file.json>                   Apply complete Scene v2 JSON file live
  layer add --json '{...}' [--slot ...] [--index N]
  layer patch <id> --json '{...}'         Patch properties on an existing layer
  layer align <id> [--slot title-left] [--align center] [--rel <targetId> --relation below --gap 16]
  layer delete <id>                       Delete a layer
  layer reorder <id> --pos top|bottom|up|down | --index N
  batch --json '[{"op":"update",...}]'    Run multiple edits atomically in 1 turn
  undo | redo                             Undo or redo recent agent edits

Snapshots, Vision & Export:
  project list | save <name> | load <id> | delete <id>
  render [--out path.png] [--ratio 0.65] [--guides]   Capture live screenshot + real visualBounds
  export [--name file] [--format png|jpg]             Export full-res thumbnail into exports/
`);
}

async function main() {
  const { pos, flags } = parseFlags(process.argv.slice(2));
  const [cmd, sub, arg3] = pos;

  if (!cmd || cmd === 'help' || flags.help) {
    printHelp();
    return;
  }
  checkFlags(cmd, flags);

  if (cmd === 'cover') {
    const given = (props) => Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined));
    const extra = flags.json ? JSON.parse(flags.json) : {};
    const hero = given({ pose: flags.pose, expression: flags.expression, outfit: flags.outfit, hair: flags.hair, hat: flags.hat, eyewear: flags.eyewear, rightProp: flags.prop });
    const data = await api('/api/agent/cover', {
      method: 'POST',
      body: {
        ...given({
          title: sub || flags.title,
          concept: flags.concept,
          world: flags.world,
          time: flags.time,
          creatures: typeof flags.creatures === 'string' ? flags.creatures.split(',') : undefined,
          creatureColor: flags['creature-color'],
          textStyle: flags.style,
          titleColor: flags['title-color'],
          badge: flags.badge,
          tagline: flags.tagline,
          format: flags.format,
          robloxUser: flags.user,
          heroSide: flags.left ? 'left' : undefined,
          seed: flags.seed === undefined ? undefined : Number(flags.seed),
          backgroundImage: flags.background ? path.resolve(flags.background) : undefined,
          heroImage: flags['hero-image'] ? path.resolve(flags['hero-image']) : undefined,
        }),
        ...extra,
        hero: { ...hero, ...(extra.hero || {}) },
        agentName: AGENT_NAME,
      },
    });
    console.log(JSON.stringify({ choices: data.choices, notes: data.notes, layerIds: data.layerIds, score: data.audit.score, issues: data.audit.issues }, null, 2));
    if (flags.export) {
      const filename = flags.export === true ? '' : String(flags.export);
      const file = await api('/api/agent/export', { method: 'POST', body: { filename, format: /\.jpe?g$/i.test(filename) ? 'jpg' : 'png', agentName: AGENT_NAME } });
      console.log(`Saved: ${file.path}`);
    }
    return;
  }
  if (cmd === 'guide') {
    console.log((await api('/api/agent/guide')).guide);
    return;
  }
  if (cmd === 'status') {
    console.log(JSON.stringify(await api('/api/agent/status'), null, 2));
    return;
  }
  if (cmd === 'catalog') {
    if (sub) {
      const names = compactCatalog();
      const kind = Object.keys(names).includes(sub) ? sub : closestOption(sub, Object.keys(names));
      if (!kind) {
        console.error(`No "${sub}" in the catalog. Valid: ${idsOf(names)}`);
        process.exit(1);
      }
      console.log(JSON.stringify(names[kind], null, 2));
      return;
    }
    console.log(JSON.stringify(await api('/api/agent/catalog'), null, 2));
    return;
  }
  if (cmd === 'audit') {
    console.log(JSON.stringify(await api('/api/agent/audit'), null, 2));
    return;
  }
  if (cmd === 'autofix') {
    console.log(JSON.stringify(await api('/api/agent/autofix', { method: 'POST', body: { agentName: AGENT_NAME } }), null, 2));
    return;
  }

  if (cmd === 'character') {
    const data = await api('/api/agent/character', {
      method: 'POST',
      body: {
        name: flags.name || undefined,
        pose: flags.pose || 'hero-idle',
        joints: flags.joints ? JSON.parse(flags.joints) : undefined,
        expression: flags.expression || 'happy',
        outfit: flags.outfit || 'jacket',
        hair: flags.hair || undefined,
        hat: flags.hat || 'none',
        eyewear: flags.eyewear || 'none',
        rightProp: flags.prop || flags['right-prop'] || 'none',
        leftProp: flags['left-prop'] || 'none',
        robloxUser: flags.user || '',
        slot: flags.slot || 'hero-right',
        layerProps: {
          ...Object.fromEntries(['yaw', 'pitch', 'roll', 'zoom'].filter((k) => flags[k] !== undefined).map((k) => [k, Number(flags[k])])),
          ...(flags.json ? JSON.parse(flags.json) : {}),
        },
        agentName: AGENT_NAME,
      },
    });
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'pose') {
    if (!sub) {
      console.error('Usage: node cli.js pose <layerId> [--pose victory-jump] [--mirror] [--joints \'{...}\']');
      process.exit(1);
    }
    const data = await api(`/api/agent/character/${encodeURIComponent(sub)}/pose`, {
      method: 'POST',
      body: {
        pose: flags.pose || undefined,
        joints: flags.joints ? JSON.parse(flags.joints) : undefined,
        mirror: Boolean(flags.mirror),
        reset: Boolean(flags.reset),
        expression: flags.expression || undefined,
        outfit: flags.outfit || undefined,
        hair: flags.hair || undefined,
        hat: flags.hat || undefined,
        eyewear: flags.eyewear || undefined,
        rightProp: flags.prop || flags['right-prop'] || undefined,
        leftProp: flags['left-prop'] || undefined,
        yaw: flags.yaw !== undefined ? Number(flags.yaw) : undefined,
        pitch: flags.pitch !== undefined ? Number(flags.pitch) : undefined,
        roll: flags.roll !== undefined ? Number(flags.roll) : undefined,
        zoom: flags.zoom !== undefined ? Number(flags.zoom) : undefined,
        agentName: AGENT_NAME,
      },
    });
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'image') {
    if (!sub) {
      console.error('Usage: node cli.js image <path.png> [--backdrop] [--slot hero-right]');
      process.exit(1);
    }
    const data = await api('/api/agent/image-file', {
      method: 'POST',
      body: {
        filePath: path.resolve(sub),
        asBackdrop: Boolean(flags.backdrop),
        slot: flags.slot || '',
        name: flags.name || '',
        layerProps: flags.json ? JSON.parse(flags.json) : {},
        agentName: AGENT_NAME,
      },
    });
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'model') {
    if (!sub) {
      console.error('Usage: node cli.js model <path.glb|gltf|obj> [--slot hero-right] [--yaw 0.4]');
      process.exit(1);
    }
    const data = await api('/api/agent/model-file', {
      method: 'POST',
      body: {
        filePath: path.resolve(sub),
        slot: flags.slot || 'hero-right',
        yaw: flags.yaw !== undefined ? Number(flags.yaw) : undefined,
        pitch: flags.pitch !== undefined ? Number(flags.pitch) : undefined,
        zoom: flags.zoom !== undefined ? Number(flags.zoom) : undefined,
        name: flags.name || '',
        layerProps: flags.json ? JSON.parse(flags.json) : {},
        agentName: AGENT_NAME,
      },
    });
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'generate-image') {
    if (!flags.prompt && !sub) {
      console.error('Usage: node cli.js generate-image --prompt "..." [--backdrop] [--ratio 16:9]');
      process.exit(1);
    }
    const data = await api('/api/agent/generate-image', {
      method: 'POST',
      body: {
        prompt: flags.prompt || sub,
        provider: flags.provider || 'auto',
        aspectRatio: flags.ratio || '16:9',
        asBackdrop: flags.backdrop !== undefined ? Boolean(flags.backdrop) : !flags.slot,
        slot: flags.slot || 'full-bleed',
        name: flags.name || 'AI Generated Artwork',
        agentName: AGENT_NAME,
      },
    });
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'compose') {
    const spec = flags.json
      ? JSON.parse(flags.json)
      : {
          title: flags.title,
          subtitle: flags.subtitle,
          badge: flags.badge,
          layout: flags.layout,
          format: flags.format,
          heroUser: flags.hero,
          rivalUser: flags.rival,
          robloxAssetId: flags.asset,
          textStyle: flags.style,
          colorGrade: flags.grade,
        };
    const data = await api('/api/agent/compose', {
      method: 'POST',
      body: { ...spec, agentName: AGENT_NAME },
    });
    console.log(JSON.stringify({ summary: data.summary, audit: data.audit }, null, 2));
    return;
  }

  if (cmd === 'undo' || cmd === 'redo') {
    console.log(JSON.stringify(await api(`/api/agent/${cmd}`, { method: 'POST', body: { agentName: AGENT_NAME } }), null, 2));
    return;
  }

  if (cmd === 'batch') {
    const ops = flags.json ? JSON.parse(flags.json) : [];
    console.log(JSON.stringify(await api('/api/agent/batch', { method: 'POST', body: { ops, agentName: AGENT_NAME } }), null, 2));
    return;
  }

  if (cmd === 'project' || cmd === 'snapshot') {
    if (!sub || sub === 'list') {
      printProjects(await api('/api/projects'));
      return;
    }
    if (sub === 'save') {
      const name = arg3 || flags.name || 'Variant';
      const data = await api('/api/projects', { method: 'POST', body: { name, id: flags.id, agentName: AGENT_NAME } });
      console.log(JSON.stringify(data.project, null, 2));
      return;
    }
    if (sub === 'load') {
      if (!arg3) {
        console.error('Usage: node cli.js project load <id>');
        process.exit(1);
      }
      const data = await api(`/api/projects/${encodeURIComponent(arg3)}/load`, { method: 'POST', body: { agentName: AGENT_NAME } });
      console.log(JSON.stringify({ id: data.id, summary: data.summary, audit: data.audit }, null, 2));
      return;
    }
    if (sub === 'delete') {
      if (!arg3) {
        console.error('Usage: node cli.js project delete <id>');
        process.exit(1);
      }
      printProjects(await api(`/api/projects/${encodeURIComponent(arg3)}`, { method: 'DELETE' }));
      return;
    }
  }

  if (cmd === 'scene') {
    if (sub === 'get' || !sub) {
      const data = await api('/api/agent/scene');
      console.log(JSON.stringify(flags.summary ? { summary: data.summary, audit: data.audit } : data.scene, null, 2));
      return;
    }
    if (sub === 'clear') {
      const dimMatch = flags.format ? /^(\d+)x(\d+)$/i.exec(String(flags.format)) : null;
      const body = dimMatch
        ? { width: Number(dimMatch[1]), height: Number(dimMatch[2]), agentName: AGENT_NAME }
        : { preset: flags.format || undefined, agentName: AGENT_NAME };
      console.log(JSON.stringify((await api('/api/agent/clear', { method: 'POST', body })).summary, null, 2));
      return;
    }
    if (sub === 'set') {
      if (!arg3) {
        console.error('Usage: node cli.js scene set <file.json>');
        process.exit(1);
      }
      const scene = JSON.parse(fs.readFileSync(path.resolve(arg3), 'utf8'));
      const data = await api('/api/agent/scene', { method: 'PUT', body: { scene, agentName: AGENT_NAME } });
      console.log(JSON.stringify({ summary: data.summary, audit: data.audit }, null, 2));
      return;
    }
  }

  if (cmd === 'clear') {
    const dimMatch = flags.format ? /^(\d+)x(\d+)$/i.exec(String(flags.format)) : null;
    const body = dimMatch
      ? { width: Number(dimMatch[1]), height: Number(dimMatch[2]), agentName: AGENT_NAME }
      : { preset: flags.format || undefined, agentName: AGENT_NAME };
    console.log(JSON.stringify((await api('/api/agent/clear', { method: 'POST', body })).summary, null, 2));
    return;
  }

  if (cmd === 'format') {
    if (!sub) {
      console.error('Usage: node cli.js format <thumb-16-9|icon-1-1|banner-hd|vertical-9-16|WxH>');
      process.exit(1);
    }
    const dimMatch = /^(\d+)x(\d+)$/i.exec(sub);
    const body = dimMatch
      ? { width: Number(dimMatch[1]), height: Number(dimMatch[2]), reflow: !flags['no-reflow'], agentName: AGENT_NAME }
      : { preset: sub, reflow: !flags['no-reflow'], agentName: AGENT_NAME };
    const data = await api('/api/agent/format', { method: 'POST', body });
    console.log(JSON.stringify({ summary: data.summary, audit: data.audit }, null, 2));
    return;
  }

  if (cmd === 'avatar') {
    if (!sub) {
      console.error('Usage: node cli.js avatar <username|userId> [--type full|bust|headshot] [--slot hero-right] [--add]');
      process.exit(1);
    }
    const data = await api('/api/agent/avatar', {
      method: 'POST',
      body: {
        user: sub,
        type: flags.type || 'full',
        slot: flags.slot || 'hero-right',
        addToScene: Boolean(flags.add),
        layerProps: flags.json ? JSON.parse(flags.json) : {},
        agentName: AGENT_NAME,
      },
    });
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'asset') {
    if (!sub) {
      console.error('Usage: node cli.js asset <assetId|dominus|valkyrie|darkheart|illumina|ban-hammer> [--slot prop-corner]');
      process.exit(1);
    }
    const data = await api('/api/agent/asset', {
      method: 'POST',
      body: { idOrSlug: sub, slot: flags.slot || 'prop-corner', addToScene: true, agentName: AGENT_NAME },
    });
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'game') {
    if (!sub) {
      console.error('Usage: node cli.js game <universeId|placeId> [--slot hero-right] [--add]');
      process.exit(1);
    }
    const data = await api('/api/agent/game', {
      method: 'POST',
      body: {
        id: sub,
        slot: flags.slot || 'hero-right',
        addToScene: Boolean(flags.add),
        layerProps: flags.json ? JSON.parse(flags.json) : {},
        agentName: AGENT_NAME,
      },
    });
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'layer') {
    if (sub === 'add') {
      const layer = flags.json ? JSON.parse(flags.json) : {};
      const data = await api('/api/agent/layers', {
        method: 'POST',
        body: {
          layer,
          slot: flags.slot || undefined,
          index: flags.index !== undefined ? Number(flags.index) : undefined,
          agentName: AGENT_NAME,
        },
      });
      console.log(JSON.stringify(data, null, 2));
      return;
    }
    if (sub === 'patch') {
      if (!arg3 || !flags.json) {
        console.error('Usage: node cli.js layer patch <id> --json \'{...}\'');
        process.exit(1);
      }
      const data = await api(`/api/agent/layers/${encodeURIComponent(arg3)}`, {
        method: 'PATCH',
        body: { patch: JSON.parse(flags.json), agentName: AGENT_NAME },
      });
      console.log(JSON.stringify(data, null, 2));
      return;
    }
    if (sub === 'align') {
      if (!arg3) {
        console.error('Usage: node cli.js layer align <id> --slot <slot> | --align center | --rel <targetId> --relation below --gap 16');
        process.exit(1);
      }
      const data = await api(`/api/agent/layers/${encodeURIComponent(arg3)}/align`, {
        method: 'POST',
        body: {
          slot: flags.slot,
          align: flags.align,
          relativeTo: flags.rel || flags.relativeTo,
          relation: flags.relation,
          gap: flags.gap !== undefined ? Number(flags.gap) : 16,
          agentName: AGENT_NAME,
        },
      });
      console.log(JSON.stringify(data, null, 2));
      return;
    }
    if (sub === 'delete') {
      if (!arg3) {
        console.error('Usage: node cli.js layer delete <id>');
        process.exit(1);
      }
      console.log(
        JSON.stringify(
          await api(`/api/agent/layers/${encodeURIComponent(arg3)}?agentName=${encodeURIComponent(AGENT_NAME)}`, { method: 'DELETE' }),
          null,
          2
        )
      );
      return;
    }
    if (sub === 'reorder') {
      if (!arg3) {
        console.error('Usage: node cli.js layer reorder <id> --pos top|bottom|up|down');
        process.exit(1);
      }
      const data = await api(`/api/agent/layers/${encodeURIComponent(arg3)}/reorder`, {
        method: 'POST',
        body: {
          position: flags.pos,
          index: flags.index !== undefined ? Number(flags.index) : undefined,
          agentName: AGENT_NAME,
        },
      });
      console.log(JSON.stringify(data, null, 2));
      return;
    }
  }

  if (cmd === 'render') {
    const data = await api('/api/agent/render', {
      method: 'POST',
      body: {
        format: flags.format || 'png',
        pixelRatio: flags.ratio ? Number(flags.ratio) : 0.65,
        withGuides: Boolean(flags.guides),
        outPath: flags.out ? path.resolve(flags.out) : '',
        agentName: AGENT_NAME,
      },
    });
    const { base64: _omit, ...meta } = data;
    console.log(JSON.stringify(meta, null, 2));
    return;
  }

  if (cmd === 'export') {
    const data = await api('/api/agent/export', {
      method: 'POST',
      body: { format: flags.format || 'png', filename: flags.name || '', agentName: AGENT_NAME },
    });
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
