import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function getHomeDir() {
  return os.homedir();
}

export function getMcpServerPath() {
  return path.join(ROOT_DIR, 'server', 'mcp.js');
}

export function getTargets(bridgeUrl = 'http://127.0.0.1:3847') {
  const home = getHomeDir();
  const mcpPath = getMcpServerPath();
  const mcpPosix = mcpPath.replace(/\\/g, '/');

  return {
    antigravity: {
      id: 'antigravity',
      name: 'Antigravity',
      configPath: path.join(home, '.gemini', 'antigravity', 'mcp_config.json'),
      format: 'json',
      mcpPath: mcpPosix,
      bridgeUrl,
    },
    claude: {
      id: 'claude',
      name: 'Claude Code',
      configPath: path.join(home, '.claude.json'),
      format: 'json',
      mcpPath: mcpPosix,
      bridgeUrl,
    },
    codex: {
      id: 'codex',
      name: 'Codex',
      configPath: path.join(home, '.codex', 'config.toml'),
      format: 'toml',
      mcpPath: mcpPosix,
      bridgeUrl,
    },
    cursor: {
      id: 'cursor',
      name: 'Cursor',
      configPath: path.join(home, '.cursor', 'mcp.json'),
      format: 'json',
      mcpPath: mcpPosix,
      bridgeUrl,
    },
  };
}

function readJsonSafe(filePath) {
  if (!fs.existsSync(filePath)) return {};
  try {
    const raw = fs.readFileSync(filePath, 'utf8').trim();
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return null;
  }
}

function checkConfigured(target) {
  if (!fs.existsSync(target.configPath)) {
    return { exists: false, configured: false };
  }
  try {
    if (target.format === 'toml') {
      const content = fs.readFileSync(target.configPath, 'utf8');
      const configured = /\[mcp_servers\.["']?bloxthumb-studio["']?\]/.test(content);
      return { exists: true, configured };
    }
    const parsed = readJsonSafe(target.configPath);
    const configured = Boolean(parsed?.mcpServers?.['bloxthumb-studio']);
    return { exists: true, configured };
  } catch {
    return { exists: true, configured: false };
  }
}

export function getMcpSetupStatus(bridgeUrl = 'http://127.0.0.1:3847') {
  const targets = getTargets(bridgeUrl);
  const result = {};
  for (const [id, t] of Object.entries(targets)) {
    const st = checkConfigured(t);
    const parentExists = fs.existsSync(path.dirname(t.configPath));
    result[id] = {
      id,
      name: t.name,
      configPath: t.configPath,
      configExists: st.exists,
      dirExists: parentExists,
      configured: st.configured,
    };
  }
  return result;
}

export function configureMcpTarget(targetId, { bridgeUrl = 'http://127.0.0.1:3847', dryRun = false } = {}) {
  const targets = getTargets(bridgeUrl);
  const target = targets[targetId];
  if (!target) {
    throw new Error(`Unknown MCP target "${targetId}". Valid: ${Object.keys(targets).join(', ')}`);
  }

  const serverEntry = {
    command: 'node',
    args: [target.mcpPath],
    env: {
      BLOXTHUMB_BRIDGE_URL: bridgeUrl,
    },
  };

  if (target.format === 'json') {
    const existing = readJsonSafe(target.configPath);
    if (existing === null) {
      throw new Error(`Config file ${target.configPath} contains invalid JSON. Edit it manually.`);
    }
    const next = {
      ...existing,
      mcpServers: {
        ...(existing.mcpServers || {}),
        'bloxthumb-studio': serverEntry,
      },
    };
    const serialized = JSON.stringify(next, null, 2) + '\n';
    if (!dryRun) {
      fs.mkdirSync(path.dirname(target.configPath), { recursive: true });
      fs.writeFileSync(target.configPath, serialized, 'utf8');
    }
    return {
      ok: true,
      target: target.id,
      name: target.name,
      configPath: target.configPath,
      dryRun,
    };
  }

  // TOML (Codex ~/.codex/config.toml)
  const block = [
    '[mcp_servers.bloxthumb-studio]',
    'command = "node"',
    `args = ["${target.mcpPath}"]`,
    '',
    '[mcp_servers.bloxthumb-studio.env]',
    `BLOXTHUMB_BRIDGE_URL = "${bridgeUrl}"`,
  ].join('\n');

  let content = fs.existsSync(target.configPath)
    ? fs.readFileSync(target.configPath, 'utf8')
    : '';

  // Remove any previous bloxthumb-studio sections cleanly before re-appending
  const cleaned = content
    .replace(/\r?\n?\[mcp_servers\.["']?bloxthumb-studio["']?\.env\][\s\S]*?(?=\r?\n\[|\s*$)/g, '')
    .replace(/\r?\n?\[mcp_servers\.["']?bloxthumb-studio["']?\][\s\S]*?(?=\r?\n\[|\s*$)/g, '')
    .trimEnd();

  const nextToml = cleaned ? `${cleaned}\n\n${block}\n` : `${block}\n`;
  if (!dryRun) {
    fs.mkdirSync(path.dirname(target.configPath), { recursive: true });
    fs.writeFileSync(target.configPath, nextToml, 'utf8');
  }

  return {
    ok: true,
    target: target.id,
    name: target.name,
    configPath: target.configPath,
    dryRun,
  };
}
