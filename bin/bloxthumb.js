#!/usr/bin/env node
/**
 * BloxThumb Studio — Unified Zero-Friction Launcher & Setup CLI
 *
 * Commands:
 *   bloxthumb [start] [--port 3847] [--no-open] [--blank]
 *   bloxthumb setup [--status | --all | --antigravity | --claude | --codex | --cursor] [--dry-run]
 *   bloxthumb mcp
 *   bloxthumb cli <args...>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { createEmptyScene } from '../shared/sceneCore.js';
import { configureMcpTarget, getMcpSetupStatus } from '../server/setupMcp.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_INDEX = path.join(ROOT_DIR, 'dist', 'index.html');
const ACTIVE_SCENE_FILE = path.join(ROOT_DIR, 'thumbnails', 'active.scene.json');

function openBrowser(url) {
  const plat = process.platform;
  try {
    if (plat === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    } else if (plat === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {
    // non-fatal
  }
}

/**
 * The link may contain a login code, so it must come from the process started here: whatever else
 * answers on that port could be another program. Resolves to '' if the bridge stops before it is ready.
 */
function waitForStudioUrl(child) {
  return new Promise((resolve) => {
    child.on('message', (msg) => msg?.type === 'ready' && resolve(msg.url));
    child.once('exit', () => resolve(''));
    child.once('error', () => resolve(''));
  });
}

async function isStudioRunning(url) {
  try {
    const res = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(3000) });
    return res.ok && Boolean((await res.json()).ok);
  } catch {
    return false;
  }
}

function parseArgs(argv) {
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

function printHelp() {
  console.log(`BloxThumb Studio CLI

Usage:
  bloxthumb [start] [--port 3847] [--no-open] [--blank]
      Builds frontend automatically if needed, starts BloxThumb Studio + Local Bridge,
      and opens http://127.0.0.1:<port> in your browser.
      Use --blank to start from a fresh empty canvas.

  bloxthumb setup [--status | --all | --antigravity | --claude | --codex | --cursor] [--dry-run]
      Checks or auto-configures the BloxThumb MCP server for your AI agents.

  bloxthumb mcp
      Starts the official stdio MCP server (server/mcp.js).

  bloxthumb cli <command...>
      Runs the direct Agent CLI (guide, status, catalog, character, pose, image, model, avatar, asset, clear, format, layer, audit, autofix, render, export).
`);
}

async function runStart(flags) {
  const port = Number(flags.port || process.env.PORT || 3847);
  const url = `http://127.0.0.1:${port}`;

  if (flags.blank) {
    fs.mkdirSync(path.dirname(ACTIVE_SCENE_FILE), { recursive: true });
    fs.writeFileSync(ACTIVE_SCENE_FILE, JSON.stringify(createEmptyScene(), null, 2), 'utf8');
    console.log('[BloxThumb] Canvas resettato a vuoto (1920x1080).');
  }

  if (!fs.existsSync(DIST_INDEX)) {
    console.log('[BloxThumb] Prima esecuzione: build dell\'interfaccia Web Studio in corso...');
    const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const build = spawnSync(npmCmd, ['run', 'build'], {
      cwd: ROOT_DIR,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    if (build.status !== 0) {
      console.error('[BloxThumb] Build fallita. Esegui "npm install" prima di riprovare.');
      process.exit(build.status || 1);
    }
  }

  console.log(`[BloxThumb] Avvio Studio & Local Bridge su ${url} ...`);
  const child = spawn(process.execPath, [path.join(ROOT_DIR, 'server', 'index.js'), '--serve-dist'], {
    cwd: ROOT_DIR,
    stdio: ['inherit', 'inherit', 'inherit', 'ipc'],
    env: { ...process.env, PORT: String(port), SERVE_DIST: '1' },
  });

  const forwardSignal = (sig) => {
    if (!child.killed) child.kill(sig);
  };
  process.on('SIGINT', () => forwardSignal('SIGINT'));
  process.on('SIGTERM', () => forwardSignal('SIGTERM'));

  if (!flags['no-open'] && !process.env.CI) {
    const studioUrl = await waitForStudioUrl(child);
    if (studioUrl) {
      console.log(`[BloxThumb] Pronto! Apertura browser -> ${url}`);
      openBrowser(studioUrl);
    } else if (await isStudioRunning(url)) {
      console.log(`[BloxThumb] Già in esecuzione. Apertura browser -> ${url}`);
      openBrowser(url);
    }
  }

  if (child.exitCode !== null) process.exit(child.exitCode);
  child.on('exit', (code) => process.exit(code ?? 0));
}

function runSetup(flags) {
  const port = Number(flags.port || process.env.PORT || 3847);
  const bridgeUrl = (flags.bridge || `http://127.0.0.1:${port}`).replace(/\/$/, '');
  const dryRun = Boolean(flags['dry-run']);

  const explicitTargets = ['antigravity', 'claude', 'codex', 'cursor'].filter((t) => flags[t]);
  const status = getMcpSetupStatus(bridgeUrl);

  if (flags.status || (!flags.all && explicitTargets.length === 0)) {
    console.log(`\nBloxThumb MCP Auto-Setup (Bridge: ${bridgeUrl})\n`);
    for (const item of Object.values(status)) {
      const badge = item.configured ? '[CONFIGURATO]' : item.dirExists ? '[RILEVATO]   ' : '[NON TROVATO]';
      console.log(`  ${badge} ${item.name.padEnd(13)} -> ${item.configPath}`);
    }
    console.log(`\nPer configurare automaticamente in 1 comando:`);
    console.log(`  node bin/bloxthumb.js setup --all`);
    console.log(`  node bin/bloxthumb.js setup --codex --claude --antigravity --cursor\n`);
    return;
  }

  const targetsToRun = flags.all
    ? Object.values(status)
        .filter((s) => s.dirExists || s.configExists)
        .map((s) => s.id)
    : explicitTargets;

  if (targetsToRun.length === 0) {
    console.log('Nessun client MCP rilevato automaticamente. Specifica esplicitamente --claude, --codex, --antigravity o --cursor.');
    return;
  }

  for (const id of targetsToRun) {
    try {
      const res = configureMcpTarget(id, { bridgeUrl, dryRun });
      console.log(
        `${dryRun ? '[DRY-RUN] ' : '[OK] '}Configurato ${res.name} -> ${res.configPath}`
      );
    } catch (err) {
      console.error(`[ERRORE] ${id}: ${err.message}`);
    }
  }
}

const rawArgs = process.argv.slice(2);
const first = rawArgs[0];

if (first === 'mcp') {
  const child = spawn(process.execPath, [path.join(ROOT_DIR, 'server', 'mcp.js'), ...rawArgs.slice(1)], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });
  child.on('exit', (code) => process.exit(code ?? 0));
} else if (first === 'cli') {
  const child = spawn(process.execPath, [path.join(ROOT_DIR, 'cli.js'), ...rawArgs.slice(1)], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });
  child.on('exit', (code) => process.exit(code ?? 0));
} else {
  const { pos, flags } = parseArgs(rawArgs);
  const cmd = pos[0] || 'start';

  if (cmd === 'help' || flags.help) {
    printHelp();
  } else if (cmd === 'setup') {
    runSetup(flags);
  } else if (cmd === 'start') {
    await runStart(flags);
  } else {
    console.error(`Comando sconosciuto: ${cmd}`);
    printHelp();
    process.exit(1);
  }
}
