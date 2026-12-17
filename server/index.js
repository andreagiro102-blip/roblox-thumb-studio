import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { detectProviders, runProviderStream } from './providers.js';
import { runDirectApiStream } from './apiProviders.js';
import { SCENE_SYSTEM_PROMPT, buildScenePrompt, extractSceneJson } from './prompts.js';
import { getRobloxAvatarUrl, getRobloxGameIconUrl, proxyImageResponse } from './roblox.js';
import {
  FONTS,
  FRAME_TYPES,
  POPULAR_AVATARS,
  PRESETS,
  SHAPE_TYPES,
  TEXT_STYLE_PRESETS,
  THREE_SCENE_PRESETS,
  VFX_TYPES,
  createDefaultLayer,
  createEmptyScene,
  normalizeScene,
  reflowSceneToSize,
} from '../shared/sceneCore.js';
import { TEMPLATES } from '../shared/templates.js';
import { configureMcpTarget, getMcpSetupStatus } from './setupMcp.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const THUMB_DIR = path.join(ROOT_DIR, 'thumbnails');
const EXPORTS_DIR = path.join(ROOT_DIR, 'exports');
const ACTIVE_SCENE_FILE = path.join(THUMB_DIR, 'active.scene.json');
const CACHE_DIR = path.join(ROOT_DIR, '.bloxthumb');
const PREVIEW_IMAGE_PATH = path.join(CACHE_DIR, 'last-preview.png');
const AGENT_PREVIEW_PATH = path.join(CACHE_DIR, 'agent-preview.png');

fs.mkdirSync(THUMB_DIR, { recursive: true });
fs.mkdirSync(EXPORTS_DIR, { recursive: true });
fs.mkdirSync(CACHE_DIR, { recursive: true });

const PORT = Number(process.env.PORT || 3847);
const SERVE_DIST = process.argv.includes('--serve-dist') || process.env.SERVE_DIST === '1';

const app = express();

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  next();
});
app.use(cors({ origin: true, credentials: false }));
app.use(express.json({ limit: '35mb' }));

// ---- Live SSE Clients, Activity Log & Browser Render RPC ----
const watcherClients = new Set();
const agentActivity = [];
const pendingRenders = new Map();
let lastSavedText = '';

function recordActivity(agent, action, detail = '') {
  const entry = {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(),
    agent: agent || 'AI Agent',
    action,
    detail,
  };
  agentActivity.unshift(entry);
  if (agentActivity.length > 40) agentActivity.length = 40;

  const payload = JSON.stringify(entry);
  for (const res of watcherClients) {
    try {
      res.write(`event: agent_activity\ndata: ${payload}\n\n`);
    } catch {
      watcherClients.delete(res);
    }
  }
  return entry;
}

function broadcastScene(scene, source = 'disk', meta = {}) {
  const payload = JSON.stringify({ scene, source, ...meta, updatedAt: Date.now() });
  for (const res of watcherClients) {
    try {
      res.write(`event: scene_updated\ndata: ${payload}\n\n`);
    } catch {
      watcherClients.delete(res);
    }
  }
}

function readCurrentScene() {
  if (fs.existsSync(ACTIVE_SCENE_FILE)) {
    try {
      const raw = fs.readFileSync(ACTIVE_SCENE_FILE, 'utf8');
      const parsed = normalizeScene(JSON.parse(raw));
      if (parsed) return parsed;
    } catch {
      // fall back to blank canvas
    }
  }
  const fallback = createEmptyScene();
  writeCurrentScene(fallback, { broadcast: false });
  return fallback;
}

function writeCurrentScene(scene, { broadcast = true, source = 'agent', agentName = '' } = {}) {
  const normalized = normalizeScene(scene);
  if (!normalized) throw new Error('Invalid scene object');
  const serialized = JSON.stringify(normalized, null, 2);
  lastSavedText = serialized;
  fs.writeFileSync(ACTIVE_SCENE_FILE, serialized, 'utf8');
  if (broadcast) {
    broadcastScene(normalized, source, { agentName });
  }
  return normalized;
}

function summarizeScene(scene) {
  return {
    name: scene.name,
    width: scene.width,
    height: scene.height,
    layerCount: scene.layers.length,
    layers: scene.layers.map((l, idx) => ({
      index: idx,
      id: l.id,
      name: l.name,
      type: l.type,
      x: l.x,
      y: l.y,
      width: l.width,
      height: l.height,
      visible: l.visible,
      locked: l.locked,
      ...(l.type === 'text' || l.type === 'badge' ? { text: l.text } : {}),
      ...(l.type === 'three3d' ? { scenePreset: l.scenePreset } : {}),
      ...(l.type === 'image' ? { robloxUser: l.robloxUser, robloxGameId: l.robloxGameId } : {}),
      ...(l.type === 'vfx' ? { fxType: l.fxType } : {}),
      ...(l.type === 'shape' ? { shapeType: l.shapeType } : {}),
      ...(l.type === 'frame' ? { frameType: l.frameType } : {}),
    })),
  };
}

function requestBrowserRender({ format = 'png', pixelRatio = 0.65, timeoutMs = 12000 } = {}) {
  if (watcherClients.size === 0) {
    return Promise.reject(
      new Error(
        `No live BloxThumb Studio browser tab is connected at http://127.0.0.1:${PORT}. Open the app in a browser so WebGL/DOM rendering can capture screenshots.`
      )
    );
  }
  const requestId = crypto.randomUUID();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pendingRenders.delete(requestId);
      reject(new Error('Timed out waiting for connected browser tab to render canvas.'));
    }, timeoutMs);

    pendingRenders.set(requestId, {
      resolve: (result) => {
        clearTimeout(timer);
        pendingRenders.delete(requestId);
        resolve(result);
      },
      reject: (err) => {
        clearTimeout(timer);
        pendingRenders.delete(requestId);
        reject(err);
      },
    });

    const payload = JSON.stringify({ requestId, format, pixelRatio });
    // Broadcast to all connected clients (newest first); first valid response resolves the request
    const clients = Array.from(watcherClients).reverse();
    let sent = 0;
    for (const client of clients) {
      try {
        client.write(`event: render_request\ndata: ${payload}\n\n`);
        sent++;
      } catch {
        watcherClients.delete(client);
      }
    }
    if (sent === 0) {
      clearTimeout(timer);
      pendingRenders.delete(requestId);
      reject(new Error('No active browser renderer connection available.'));
    }
  });
}

// Watch external edits to thumbnails/active.scene.json
let watchDebounce = null;
try {
  fs.watch(THUMB_DIR, (_eventType, filename) => {
    if (filename !== 'active.scene.json') return;
    clearTimeout(watchDebounce);
    watchDebounce = setTimeout(() => {
      try {
        if (!fs.existsSync(ACTIVE_SCENE_FILE)) return;
        const content = fs.readFileSync(ACTIVE_SCENE_FILE, 'utf8');
        if (content !== lastSavedText) {
          const parsed = normalizeScene(JSON.parse(content));
          if (parsed) {
            lastSavedText = content;
            broadcastScene(parsed, 'external_file');
            recordActivity('File Sync', 'scene_updated', 'thumbnails/active.scene.json');
          }
        }
      } catch {
        // ignore partial writes
      }
    }, 200);
  });
} catch {
  // ignore if watch unavailable
}

// ---- Health & CLI Discovery ----
app.get('/api/health', async (_req, res) => {
  const providers = await detectProviders();
  const readyCount = Object.values(providers).filter((p) => p.status === 'ready').length;
  res.json({
    ok: true,
    service: 'bloxthumb-bridge',
    version: '3.1.0',
    port: PORT,
    workspaceFile: 'thumbnails/active.scene.json',
    readyCount,
    rendererClients: watcherClients.size,
    paths: {
      rootDir: ROOT_DIR,
      mcpScript: path.join(ROOT_DIR, 'server', 'mcp.js'),
      cliScript: path.join(ROOT_DIR, 'cli.js'),
      binScript: path.join(ROOT_DIR, 'bin', 'bloxthumb.js'),
      sceneFile: ACTIVE_SCENE_FILE,
      exportsDir: EXPORTS_DIR,
    },
    providers,
  });
});

app.get('/api/setup/mcp', (_req, res) => {
  res.json({
    ok: true,
    bridgeUrl: `http://127.0.0.1:${PORT}`,
    targets: getMcpSetupStatus(`http://127.0.0.1:${PORT}`),
  });
});

app.post('/api/setup/mcp', (req, res) => {
  try {
    const { target } = req.body || {};
    if (!target) {
      return res.status(400).json({ ok: false, error: 'target is required (antigravity|claude|codex|cursor)' });
    }
    const result = configureMcpTarget(target, { bridgeUrl: `http://127.0.0.1:${PORT}` });
    recordActivity('Setup Wizard', 'configure_mcp', `${result.name} → ${result.configPath}`);
    res.json({
      ok: true,
      result,
      targets: getMcpSetupStatus(`http://127.0.0.1:${PORT}`),
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.get('/api/providers', async (_req, res) => {
  const providers = await detectProviders();
  res.json({ ok: true, providers });
});

// ---- Active Scene Sync ----
app.get('/api/workspace/active', (_req, res) => {
  const scene = readCurrentScene();
  res.json({ ok: true, exists: true, path: 'thumbnails/active.scene.json', scene });
});

app.post('/api/workspace/active', (req, res) => {
  const { scene } = req.body || {};
  if (!scene || typeof scene !== 'object') {
    return res.status(400).json({ ok: false, error: 'scene object required' });
  }
  const saved = writeCurrentScene(scene, { broadcast: false });
  res.json({
    ok: true,
    path: 'thumbnails/active.scene.json',
    bytes: Buffer.byteLength(JSON.stringify(saved), 'utf8'),
  });
});

app.get('/api/workspace/watch', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(
    `event: connected\ndata: ${JSON.stringify({
      path: 'thumbnails/active.scene.json',
      recentActivity: agentActivity.slice(0, 15),
    })}\n\n`
  );
  watcherClients.add(res);

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
      watcherClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    watcherClients.delete(res);
  });
});

// =========================================================================
// DIRECT AI AGENT CONTROL API (Used by MCP Server, Agent CLI, & External Agents)
// =========================================================================

app.get('/api/agent/status', (_req, res) => {
  const scene = readCurrentScene();
  res.json({
    ok: true,
    version: '3.0.0',
    bridgeUrl: `http://127.0.0.1:${PORT}`,
    rendererConnected: watcherClients.size > 0,
    rendererClients: watcherClients.size,
    sceneSummary: summarizeScene(scene),
    recentActivity: agentActivity.slice(0, 20),
    paths: {
      rootDir: ROOT_DIR,
      mcpScript: path.join(ROOT_DIR, 'server', 'mcp.js'),
      cliScript: path.join(ROOT_DIR, 'cli.js'),
      sceneFile: ACTIVE_SCENE_FILE,
      exportsDir: EXPORTS_DIR,
    },
  });
});

app.get('/api/agent/catalog', (_req, res) => {
  res.json({
    ok: true,
    presets: PRESETS,
    fonts: FONTS,
    threeScenePresets: THREE_SCENE_PRESETS,
    vfxTypes: VFX_TYPES,
    shapeTypes: SHAPE_TYPES,
    frameTypes: FRAME_TYPES,
    textStylePresets: TEXT_STYLE_PRESETS,
    popularAvatars: POPULAR_AVATARS,
    templates: TEMPLATES.map((t) => ({
      id: t.id,
      name: t.name,
      category: t.category,
      width: t.scene.width,
      height: t.scene.height,
      layerCount: t.scene.layers.length,
    })),
  });
});

app.get('/api/agent/scene', (_req, res) => {
  const scene = readCurrentScene();
  res.json({ ok: true, scene, summary: summarizeScene(scene) });
});

app.put('/api/agent/scene', (req, res) => {
  try {
    const { scene, agentName = 'External AI Agent' } = req.body || {};
    const target = scene || req.body;
    if (!target || !Array.isArray(target.layers)) {
      return res.status(400).json({ ok: false, error: 'Valid scene object with layers[] is required' });
    }
    const saved = writeCurrentScene(target, { broadcast: true, source: 'agent', agentName });
    recordActivity(agentName, 'set_scene', `${saved.name} (${saved.width}×${saved.height}, ${saved.layers.length} layers)`);
    res.json({ ok: true, scene: saved, summary: summarizeScene(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/format', (req, res) => {
  try {
    const { preset, width, height, reflow = true, agentName = 'External AI Agent' } = req.body || {};
    const scene = readCurrentScene();
    let targetW = Number(width) || scene.width;
    let targetH = Number(height) || scene.height;

    if (preset) {
      const found = PRESETS.find(
        (p) =>
          p.id === preset ||
          p.shortLabel.toLowerCase() === String(preset).toLowerCase() ||
          p.label.toLowerCase().includes(String(preset).toLowerCase())
      );
      if (!found) {
        return res.status(400).json({
          ok: false,
          error: `Unknown preset "${preset}". Valid: ${PRESETS.map((p) => p.id).join(', ')}`,
        });
      }
      targetW = found.width;
      targetH = found.height;
    }

    const updated = reflow
      ? reflowSceneToSize(scene, targetW, targetH)
      : { ...scene, width: targetW, height: targetH };
    const saved = writeCurrentScene(updated, { broadcast: true, source: 'agent', agentName });
    recordActivity(agentName, 'set_format', `${saved.width}×${saved.height}${reflow ? ' (smart reflow)' : ''}`);
    res.json({ ok: true, scene: saved, summary: summarizeScene(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/clear', (req, res) => {
  try {
    const { preset, width, height, name = 'Nuova Thumbnail', agentName = 'External AI Agent' } = req.body || {};
    const cur = readCurrentScene();
    let targetW = Number(width) || cur.width || 1920;
    let targetH = Number(height) || cur.height || 1080;
    if (preset) {
      const found = PRESETS.find(
        (p) =>
          p.id === preset ||
          p.shortLabel.toLowerCase() === String(preset).toLowerCase()
      );
      if (found) {
        targetW = found.width;
        targetH = found.height;
      }
    }
    const blank = createEmptyScene(targetW, targetH, name);
    const saved = writeCurrentScene(blank, { broadcast: true, source: 'agent', agentName });
    recordActivity(agentName, 'clear_scene', `Canvas vuoto (${saved.width}×${saved.height})`);
    res.json({ ok: true, scene: saved, summary: summarizeScene(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/template', (req, res) => {
  try {
    const { id, agentName = 'External AI Agent' } = req.body || {};
    if (id === 'blank' || id === 'empty') {
      const cur = readCurrentScene();
      const blank = createEmptyScene(cur.width, cur.height);
      const saved = writeCurrentScene(blank, { broadcast: true, source: 'agent', agentName });
      recordActivity(agentName, 'clear_scene', `Canvas vuoto (${saved.width}×${saved.height})`);
      return res.json({ ok: true, template: 'blank', scene: saved, summary: summarizeScene(saved) });
    }
    const tpl = TEMPLATES.find((t) => t.id === id);
    if (!tpl) {
      return res.status(404).json({
        ok: false,
        error: `Template "${id}" not found. Valid: blank, ${TEMPLATES.map((t) => t.id).join(', ')}`,
      });
    }
    const saved = writeCurrentScene(structuredClone(tpl.scene), {
      broadcast: true,
      source: 'agent',
      agentName,
    });
    recordActivity(agentName, 'apply_template', tpl.name);
    res.json({ ok: true, template: tpl.id, scene: saved, summary: summarizeScene(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/layers', (req, res) => {
  try {
    const { layer, type, props = {}, index, agentName = 'External AI Agent' } = req.body || {};
    const scene = readCurrentScene();
    const spec = layer || { type, ...props };
    const layerType = spec?.type || 'text';
    const fullSizeDefaults =
      layerType === 'three3d' || layerType === 'frame' || layerType === 'vfx'
        ? { x: 0, y: 0, width: scene.width, height: scene.height }
        : {};
    const created = createDefaultLayer(layerType, { ...fullSizeDefaults, ...spec });

    const layers = [...scene.layers];
    if (typeof index === 'number' && Number.isFinite(index)) {
      const clamped = Math.max(0, Math.min(layers.length, Math.round(index)));
      layers.splice(clamped, 0, created);
    } else if (layerType === 'three3d') {
      layers.unshift(created);
    } else {
      layers.push(created);
    }

    const saved = writeCurrentScene({ ...scene, layers }, { broadcast: true, source: 'agent', agentName });
    recordActivity(agentName, 'add_layer', `${created.name} (${created.type})`);
    res.json({ ok: true, layer: created, summary: summarizeScene(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.patch('/api/agent/layers/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { patch, agentName = 'External AI Agent', ...rest } = req.body || {};
    const updates = patch || rest;
    const scene = readCurrentScene();
    const idx = scene.layers.findIndex((l) => l.id === id);
    if (idx === -1) {
      return res.status(404).json({ ok: false, error: `Layer "${id}" not found` });
    }
    const cur = scene.layers[idx];
    const merged = {
      ...cur,
      ...updates,
      id: cur.id,
      shadow: updates.shadow ? { ...(cur.shadow || {}), ...updates.shadow } : cur.shadow,
    };
    const layers = [...scene.layers];
    layers[idx] = merged;
    const saved = writeCurrentScene({ ...scene, layers }, { broadcast: true, source: 'agent', agentName });
    recordActivity(agentName, 'update_layer', `${merged.name} (${Object.keys(updates).join(', ')})`);
    res.json({ ok: true, layer: merged, summary: summarizeScene(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.delete('/api/agent/layers/:id', (req, res) => {
  try {
    const { id } = req.params;
    const agentName = req.query.agentName || req.body?.agentName || 'External AI Agent';
    const scene = readCurrentScene();
    const target = scene.layers.find((l) => l.id === id);
    if (!target) {
      return res.status(404).json({ ok: false, error: `Layer "${id}" not found` });
    }
    const layers = scene.layers.filter((l) => l.id !== id);
    const saved = writeCurrentScene({ ...scene, layers }, { broadcast: true, source: 'agent', agentName });
    recordActivity(agentName, 'remove_layer', target.name);
    res.json({ ok: true, removedId: id, summary: summarizeScene(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/layers/:id/reorder', (req, res) => {
  try {
    const { id } = req.params;
    const { index, position, agentName = 'External AI Agent' } = req.body || {};
    const scene = readCurrentScene();
    const curIdx = scene.layers.findIndex((l) => l.id === id);
    if (curIdx === -1) {
      return res.status(404).json({ ok: false, error: `Layer "${id}" not found` });
    }
    const layers = [...scene.layers];
    const [item] = layers.splice(curIdx, 1);
    let nextIdx = curIdx;
    if (position === 'top') nextIdx = layers.length;
    else if (position === 'bottom') nextIdx = 0;
    else if (position === 'up') nextIdx = Math.min(layers.length, curIdx + 1);
    else if (position === 'down') nextIdx = Math.max(0, curIdx - 1);
    else if (typeof index === 'number') nextIdx = Math.max(0, Math.min(layers.length, Math.round(index)));

    layers.splice(nextIdx, 0, item);
    const saved = writeCurrentScene({ ...scene, layers }, { broadcast: true, source: 'agent', agentName });
    recordActivity(agentName, 'reorder_layer', `${item.name} → z:${nextIdx}`);
    res.json({ ok: true, summary: summarizeScene(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/avatar', async (req, res) => {
  try {
    const {
      user,
      type = 'full',
      addToScene = false,
      layerProps = {},
      agentName = 'External AI Agent',
    } = req.body || {};
    if (!user) return res.status(400).json({ ok: false, error: 'user (username or UserId) is required' });
    const info = await getRobloxAvatarUrl(user, { type, size: 720 });
    let addedLayer = null;
    let summary = null;

    if (addToScene) {
      const scene = readCurrentScene();
      const created = createDefaultLayer('image', {
        name: `Avatar (${info.name})`,
        robloxUser: info.name,
        robloxType: type,
        src: '',
        x: Math.round(scene.width * 0.54),
        y: Math.round(scene.height * 0.08),
        width: Math.round(scene.width * 0.44),
        height: Math.round(scene.height * 0.86),
        ...layerProps,
      });
      const saved = writeCurrentScene(
        { ...scene, layers: [...scene.layers, created] },
        { broadcast: true, source: 'agent', agentName }
      );
      addedLayer = created;
      summary = summarizeScene(saved);
      recordActivity(agentName, 'add_avatar', `${info.name} (${type})`);
    }
    res.json({ ok: true, avatar: info, addedLayer, summary });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/render', async (req, res) => {
  try {
    const {
      format = 'png',
      pixelRatio = 0.65,
      outPath = '',
      agentName = 'External AI Agent',
    } = req.body || {};

    const result = await requestBrowserRender({ format, pixelRatio });
    const match = String(result.dataUrl || '').match(/^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return res.status(500).json({ ok: false, error: 'Invalid image data returned by browser renderer' });
    }
    const buf = Buffer.from(match[2], 'base64');
    const targetPath = outPath
      ? path.resolve(ROOT_DIR, outPath)
      : AGENT_PREVIEW_PATH;
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, buf);

    recordActivity(agentName, 'render_preview', `${result.width}×${result.height} (${Math.round(buf.length / 1024)} KB)`);
    res.json({
      ok: true,
      path: targetPath,
      relativePath: path.relative(ROOT_DIR, targetPath),
      width: result.width,
      height: result.height,
      bytes: buf.length,
      mimeType: `image/${match[1]}`,
      base64: match[2],
    });
  } catch (err) {
    res.status(503).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/export', async (req, res) => {
  try {
    const {
      format = 'png',
      filename = '',
      agentName = 'External AI Agent',
    } = req.body || {};
    const ext = format === 'jpg' || format === 'jpeg' ? 'jpg' : 'png';
    const scene = readCurrentScene();
    const safeName = (filename || `${scene.name || 'thumbnail'}-${scene.width}x${scene.height}`)
      .replace(/\.(png|jpe?g)$/i, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-');
    const targetPath = path.join(EXPORTS_DIR, `${safeName}.${ext}`);

    const result = await requestBrowserRender({ format: ext, pixelRatio: 1 });
    const match = String(result.dataUrl || '').match(/^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return res.status(500).json({ ok: false, error: 'Invalid image data returned by browser renderer' });
    }
    const buf = Buffer.from(match[2], 'base64');
    fs.writeFileSync(targetPath, buf);

    recordActivity(agentName, 'export_thumbnail', `exports/${safeName}.${ext}`);
    res.json({
      ok: true,
      path: targetPath,
      relativePath: path.relative(ROOT_DIR, targetPath),
      width: result.width,
      height: result.height,
      bytes: buf.length,
      format: ext,
    });
  } catch (err) {
    res.status(503).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/client-render-result', (req, res) => {
  const { requestId, dataUrl, width, height, error } = req.body || {};
  const pending = pendingRenders.get(requestId);
  if (!pending) {
    return res.json({ ok: true, ignored: true });
  }
  if (error) {
    pending.reject(new Error(error));
  } else {
    pending.resolve({ dataUrl, width, height });
  }
  res.json({ ok: true });
});

// ---- Roblox Official API & CORS-Safe Image Proxy ----
app.get('/api/roblox/avatar', async (req, res) => {
  try {
    const { user, type = 'full', size = '720', raw = '1' } = req.query;
    const info = await getRobloxAvatarUrl(user, { type, size: Number(size) });
    if (raw === '0' || req.query.meta === '1') {
      return res.json({ ok: true, ...info });
    }
    await proxyImageResponse(info.imageUrl, res);
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.get('/api/roblox/game-icon', async (req, res) => {
  try {
    const { id, size = '512', raw = '1' } = req.query;
    const info = await getRobloxGameIconUrl(id, Number(size));
    if (raw === '0' || req.query.meta === '1') {
      return res.json({ ok: true, ...info });
    }
    await proxyImageResponse(info.imageUrl, res);
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// ---- Unified AI Chat Endpoint (Supports BOTH Account CLI AND Direct API Keys!) ----
app.post('/api/ai/chat', async (req, res) => {
  const {
    mode = 'cli',
    provider = 'codex',
    apiKey = '',
    baseUrl = '',
    message = '',
    currentScene = null,
    model = '',
    sessionId = null,
    useAccountUsage = true,
    previewDataUrl = null,
    syncWorkspace = true,
  } = req.body || {};

  if (!message.trim()) {
    return res.status(400).json({ ok: false, error: 'Prompt message is required' });
  }

  let savedPreviewPath = null;
  if (typeof previewDataUrl === 'string' && previewDataUrl.startsWith('data:image/')) {
    try {
      const base64 = previewDataUrl.split(',')[1];
      if (base64) {
        fs.writeFileSync(PREVIEW_IMAGE_PATH, Buffer.from(base64, 'base64'));
        savedPreviewPath = PREVIEW_IMAGE_PATH;
      }
    } catch {}
  }

  if (syncWorkspace && currentScene) {
    try {
      writeCurrentScene(currentScene, { broadcast: false });
    } catch {}
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendEvent = (event, data) => {
    if (res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  if (mode === 'api') {
    const controller = new AbortController();
    req.on('close', () => controller.abort());

    const userPrompt = buildScenePrompt({
      userMessage: message.trim(),
      currentScene,
      isFollowUp: true,
      previewImagePath: null,
    });

    await runDirectApiStream({
      provider,
      apiKey,
      baseUrl,
      model,
      systemPrompt: SCENE_SYSTEM_PROMPT,
      userPrompt,
      previewDataUrl,
      signal: controller.signal,
      onStatus: (text) => sendEvent('status', { text }),
      onDelta: (delta) => sendEvent('delta', { text: delta }),
      onDone: ({ fullText }) => {
        const extractedScene = extractSceneJson(fullText, currentScene);
        if (extractedScene && syncWorkspace) {
          try {
            writeCurrentScene(extractedScene, { broadcast: false });
          } catch {}
        }
        sendEvent('done', { fullText, extractedScene, sessionId: null });
        res.end();
      },
      onError: (error) => {
        sendEvent('error', { error });
        res.end();
      },
    });
    return;
  }

  const fullPrompt = buildScenePrompt({
    userMessage: message.trim(),
    currentScene,
    isFollowUp: Boolean(sessionId),
    previewImagePath: savedPreviewPath,
  });

  let activeChild = null;
  req.on('close', () => {
    if (activeChild && !activeChild.killed) {
      try {
        activeChild.kill();
      } catch {}
    }
  });

  activeChild = await runProviderStream({
    providerId: provider,
    prompt: fullPrompt,
    model,
    sessionId,
    cwd: ROOT_DIR,
    previewImagePath: savedPreviewPath,
    useAccountUsage,
    onStatus: (text) => sendEvent('status', { text }),
    onSession: (id) => sendEvent('session', { sessionId: id }),
    onDelta: (delta) => sendEvent('delta', { text: delta }),
    onDone: ({ fullText, sessionId: finalSessionId, usage }) => {
      const extractedScene = extractSceneJson(fullText, currentScene);
      if (extractedScene && syncWorkspace) {
        try {
          writeCurrentScene(extractedScene, { broadcast: false });
        } catch {}
      }
      sendEvent('done', {
        fullText,
        extractedScene,
        sessionId: finalSessionId,
        usage,
      });
      res.end();
    },
    onError: (error) => {
      sendEvent('error', { error });
      res.end();
    },
  });
});

// Serve static production bundle
const distDir = path.join(ROOT_DIR, 'dist');
if (SERVE_DIST && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '127.0.0.1', async () => {
  const providers = await detectProviders();
  console.log(`\n  BloxThumb Studio v3 (AI-First + MCP Agent Bridge) on http://127.0.0.1:${PORT}`);
  console.log(`  Live Scene Sync: thumbnails/active.scene.json`);
  console.log(`  MCP Server:      node server/mcp.js`);
  console.log(`  Agent CLI:       node cli.js status`);
  for (const p of Object.values(providers)) {
    const tag = p.status === 'ready' ? 'OK' : p.installed ? 'LOGIN' : '--';
    console.log(`    [${tag}] ${p.name.padEnd(12)} (${p.command}) -> ${p.version || 'not installed'}`);
  }
  console.log('');
});
