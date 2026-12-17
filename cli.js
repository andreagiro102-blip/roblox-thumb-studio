#!/usr/bin/env node
/**
 * BloxThumb Studio — Direct AI Agent CLI
 *
 * Allows any terminal-capable AI agent (Codex, Claude Code, Antigravity, scripts)
 * to control BloxThumb Studio directly without needing MCP setup.
 *
 * Examples:
 *   node cli.js status
 *   node cli.js catalog
 *   node cli.js scene get
 *   node cli.js scene set thumbnails/custom.json
 *   node cli.js template haunted-doors-horror
 *   node cli.js format icon-1-1
 *   node cli.js avatar TanqR --add
 *   node cli.js layer add --json '{"type":"text","text":"BOSS FIGHT","x":90,"y":200}'
 *   node cli.js layer patch title-main --json '{"text":"MEGA UPDATE"}'
 *   node cli.js layer delete badge-top
 *   node cli.js render --out .bloxthumb/preview.png
 *   node cli.js export --name my-thumb --format png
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
  console.log(`BloxThumb Studio Agent CLI (Bridge: ${BRIDGE_URL})

Commands:
  status                                  Show bridge, live renderer status, and active scene summary
  catalog                                 List all 3D worlds, VFX, shapes, frames, fonts, templates
  scene get [--summary]                   Print current active scene JSON (or compact summary)
  scene set <file.json>                   Apply complete Scene v2 JSON file live to canvas
  clear [--format preset|WxH]             Reset canvas to a clean blank state (0 layers)
  template <id>                           Load a starter template live (e.g. cyber-blade-clash, blank)
  format <preset|WxH> [--no-reflow]       Switch resolution with smart reflow (e.g. icon-1-1, 1080x1920)
  avatar <user> [--type full|bust|headshot] [--add] [--json '{...}']
  layer add --json '{...}' [--index N]    Add a layer (three3d|image|text|badge|shape|frame|vfx|code)
  layer patch <id> --json '{...}'         Patch properties on an existing layer
  layer delete <id>                       Delete a layer
  layer reorder <id> --pos top|bottom|up|down | --index N
  render [--out path.png] [--ratio 0.65]  Capture live WebGL+DOM screenshot from open browser tab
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

  if (cmd === 'status') {
    const data = await api('/api/agent/status');
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'catalog') {
    const data = await api('/api/agent/catalog');
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  if (cmd === 'scene') {
    if (sub === 'get' || !sub) {
      const data = await api('/api/agent/scene');
      console.log(JSON.stringify(flags.summary ? data.summary : data.scene, null, 2));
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
      console.log(JSON.stringify(data.summary, null, 2));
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
    console.log(JSON.stringify(data.summary, null, 2));
    return;
  }

  if (cmd === 'avatar') {
    if (!sub) {
      console.error('Usage: node cli.js avatar <username|userId> [--type full|bust|headshot] [--add]');
      process.exit(1);
    }
    const layerProps = flags.json ? JSON.parse(flags.json) : {};
    const data = await api('/api/agent/avatar', {
      method: 'POST',
      body: {
        user: sub,
        type: flags.type || 'full',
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
