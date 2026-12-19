#!/usr/bin/env node
/**
 * BloxThumb Studio — Direct AI Agent CLI v5.0
 *
 * Allows any terminal-capable AI agent (Codex, Claude Code, Antigravity, scripts)
 * to orient, compose, audit, visually inspect (with guides!), snapshot, and export
 * Roblox thumbnails directly without MCP config.
 */
import fs from 'node:fs';
import path from 'node:path';

const BRIDGE_URL = (process.env.BLOXTHUMB_BRIDGE_URL || 'http://127.0.0.1:3847').replace(/\/$/, '');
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

async function api(endpoint, { method = 'GET', body } = {}) {
  const res = await fetch(`${BRIDGE_URL}${endpoint}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    console.error(`Error (${res.status}): ${data.error || 'Request failed'}`);
    process.exit(1);
  }
  return data;
}

function printHelp() {
  console.log(`BloxThumb Studio Agent CLI v5.0 (Bridge: ${BRIDGE_URL})

Orientation & Audit:
  guide                                   Full agent orientation manual, slots, schemas & live state
  status                                  Bridge status, renderer connection, active scene & CTR score
  catalog                                 List 12 3D worlds, 10 3D props, UGC items, VFX, shapes, grades
  audit                                   Run spatial & Roblox CTR audit + 16x9 ASCII visual occupancy map
  autofix                                 Auto-fix z-order, clipping, and text collisions live

Fast Composition & Formats:
  compose --json '{...}'                  Build a full balanced thumbnail in 1 call (layout, world, title, heroUser, prop3d...)
  compose --title "BOSS" --world volcano-boss --hero TanqR --prop mythic-sword --badge "UPDATE 15" [--layout hero-right]
  clear [--format preset|WxH]             Reset canvas to a clean blank state (0 layers)
  template <id>                           Load a starter 3D template (or "blank")
  format <preset|WxH> [--no-reflow]       Switch resolution with smart reflow (e.g. icon-1-1, 1080x1920)

Scene, 3D Props, Roblox Assets & Surgical Layer Control:
  scene get [--summary]                   Print current active scene JSON (or compact summary)
  scene set <file.json>                   Apply complete Scene v2 JSON file live
  prop <propType> [--slot prop-corner] [--primary #hex] [--accent #hex]   Add PBR 3D Roblox Hero Prop
  asset <idOrSlug> [--slot prop-corner]   Add official Roblox Catalog/UGC item (e.g. dominus, valkyrie, 21070012)
  avatar <user> [--type full|bust|headshot] [--slot hero-right] [--add] [--json '{...}']
  game <universeOrPlaceId> [--slot hero-right] [--add]
  layer add --json '{...}' [--slot ...] [--index N]
  layer patch <id> --json '{...}'         Patch properties on an existing layer
  layer align <id> [--slot title-left] [--align center|center-x|center-y|full-bleed]
  layer delete <id>                       Delete a layer
  layer reorder <id> --pos top|bottom|up|down | --index N
  batch --json '[{"op":"update",...}]'    Run multiple edits atomically in 1 turn
  undo | redo                             Undo or redo recent agent edits

Projects / A-B Variants & Visual Output:
  project list                            List saved projects / A-B thumbnail variants
  project save <name>                     Save current canvas as a named snapshot
  project load <id>                       Load saved variant live onto canvas
  project delete <id>                     Delete saved variant
  render [--out path.png] [--ratio 0.65] [--guides]   Capture live WebGL screenshot (+ optional coordinate/ID guides!)
  export [--name file] [--format png|jpg] Export full-res thumbnail into exports/
`);
}

async function main() {
  const { pos, flags } = parseFlags(process.argv.slice(2));
  const [cmd, sub, arg3] = pos;

  if (!cmd || cmd === 'help' || flags.help) {
    printHelp();
    return;
  }

  if (cmd === 'guide') {
    console.log(JSON.stringify(await api('/api/agent/guide'), null, 2));
    return;
  }

  if (cmd === 'status') {
    console.log(JSON.stringify(await api('/api/agent/status'), null, 2));
    return;
  }

  if (cmd === 'catalog') {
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

  if (cmd === 'compose') {
    const spec = flags.json
      ? JSON.parse(flags.json)
      : {
          title: flags.title,
          subtitle: flags.subtitle,
          badge: flags.badge,
          world: flags.world,
          layout: flags.layout,
          format: flags.format,
          heroUser: flags.hero,
          rivalUser: flags.rival,
          prop3d: flags.prop,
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
    const data = await api(`/api/agent/${cmd}`, { method: 'POST', body: { agentName: AGENT_NAME } });
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'batch') {
    const ops = flags.json ? JSON.parse(flags.json) : [];
    const data = await api('/api/agent/batch', {
      method: 'POST',
      body: { ops, agentName: AGENT_NAME },
    });
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'project' || cmd === 'snapshot') {
    if (!sub || sub === 'list') {
      console.log(JSON.stringify(await api('/api/projects'), null, 2));
      return;
    }
    if (sub === 'save') {
      const name = arg3 || flags.name || 'Variant';
      const data = await api('/api/projects', {
        method: 'POST',
        body: { name, id: flags.id, agentName: AGENT_NAME },
      });
      console.log(JSON.stringify(data.project, null, 2));
      return;
    }
    if (sub === 'load') {
      if (!arg3) {
        console.error('Usage: node cli.js project load <id>');
        process.exit(1);
      }
      const data = await api(`/api/projects/${encodeURIComponent(arg3)}/load`, {
        method: 'POST',
        body: { agentName: AGENT_NAME },
      });
      console.log(JSON.stringify({ id: data.id, summary: data.summary, audit: data.audit }, null, 2));
      return;
    }
    if (sub === 'delete') {
      if (!arg3) {
        console.error('Usage: node cli.js project delete <id>');
        process.exit(1);
      }
      console.log(JSON.stringify(await api(`/api/projects/${encodeURIComponent(arg3)}`, { method: 'DELETE' }), null, 2));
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
      const data = await api('/api/agent/clear', { method: 'POST', body });
      console.log(JSON.stringify(data.summary, null, 2));
      return;
    }
    if (sub === 'set') {
      if (!arg3) {
        console.error('Usage: node cli.js scene set <file.json>');
        process.exit(1);
      }
      const raw = fs.readFileSync(path.resolve(arg3), 'utf8');
      const scene = JSON.parse(raw);
      const data = await api('/api/agent/scene', {
        method: 'PUT',
        body: { scene, agentName: AGENT_NAME },
      });
      console.log(JSON.stringify({ summary: data.summary, audit: data.audit }, null, 2));
      return;
    }
  }

  if (cmd === 'clear') {
    const dimMatch = flags.format ? /^(\d+)x(\d+)$/i.exec(String(flags.format)) : null;
    const body = dimMatch
      ? { width: Number(dimMatch[1]), height: Number(dimMatch[2]), agentName: AGENT_NAME }
      : { preset: flags.format || undefined, agentName: AGENT_NAME };
    const data = await api('/api/agent/clear', { method: 'POST', body });
    console.log(JSON.stringify(data.summary, null, 2));
    return;
  }

  if (cmd === 'template') {
    if (!sub) {
      console.error('Usage: node cli.js template <templateId>');
      process.exit(1);
    }
    const data = await api('/api/agent/template', {
      method: 'POST',
      body: { id: sub, agentName: AGENT_NAME },
    });
    console.log(JSON.stringify(data.summary, null, 2));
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
    const layerProps = flags.json ? JSON.parse(flags.json) : {};
    const data = await api('/api/agent/avatar', {
      method: 'POST',
      body: {
        user: sub,
        type: flags.type || 'full',
        slot: flags.slot || 'hero-right',
        addToScene: Boolean(flags.add),
        layerProps,
        agentName: AGENT_NAME,
      },
    });
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'prop') {
    if (!sub) {
      console.error('Usage: node cli.js prop <mythic-sword|pet-egg|pet-dragon|pet-cat|treasure-chest|dominus-crown|gem-cluster|mystery-crate|trophy-cup> [--slot prop-corner]');
      process.exit(1);
    }
    const data = await api('/api/agent/prop3d', {
      method: 'POST',
      body: {
        propType: sub,
        slot: flags.slot || 'prop-corner',
        primaryColor: flags.primary,
        accentColor: flags.accent,
        secondaryColor: flags.secondary,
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
      body: {
        idOrSlug: sub,
        slot: flags.slot || 'prop-corner',
        addToScene: true,
        agentName: AGENT_NAME,
      },
    });
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'game') {
    if (!sub) {
      console.error('Usage: node cli.js game <universeId|placeId> [--slot hero-right] [--add]');
      process.exit(1);
    }
    const layerProps = flags.json ? JSON.parse(flags.json) : {};
    const data = await api('/api/agent/game', {
      method: 'POST',
      body: {
        id: sub,
        slot: flags.slot || 'hero-right',
        addToScene: Boolean(flags.add),
        layerProps,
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
      const patch = JSON.parse(flags.json);
      const data = await api(`/api/agent/layers/${encodeURIComponent(arg3)}`, {
        method: 'PATCH',
        body: { patch, agentName: AGENT_NAME },
      });
      console.log(JSON.stringify(data, null, 2));
      return;
    }
    if (sub === 'align') {
      if (!arg3) {
        console.error('Usage: node cli.js layer align <id> --slot <slot> | --align center');
        process.exit(1);
      }
      const data = await api(`/api/agent/layers/${encodeURIComponent(arg3)}/align`, {
        method: 'POST',
        body: { slot: flags.slot, align: flags.align, agentName: AGENT_NAME },
      });
      console.log(JSON.stringify(data, null, 2));
      return;
    }
    if (sub === 'delete') {
      if (!arg3) {
        console.error('Usage: node cli.js layer delete <id>');
        process.exit(1);
      }
      const data = await api(
        `/api/agent/layers/${encodeURIComponent(arg3)}?agentName=${encodeURIComponent(AGENT_NAME)}`,
        { method: 'DELETE' }
      );
      console.log(JSON.stringify(data, null, 2));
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
        outPath: flags.out || '',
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
      body: {
        format: flags.format || 'png',
        filename: flags.name || '',
        agentName: AGENT_NAME,
      },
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
