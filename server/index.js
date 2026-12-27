import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { detectProviders, runProviderStream } from './providers.js';
import { runDirectApiStream } from './apiProviders.js';
import { SCENE_SYSTEM_PROMPT, buildScenePrompt, extractSceneJson } from './prompts.js';
import {
  getRobloxAssetThumbnailUrl,
  getRobloxAvatarColors,
  getRobloxAvatarUrl,
  getRobloxGameIconUrl,
  proxyImageResponse,
} from './roblox.js';
import {
  CHARACTER_EXPRESSIONS,
  CHARACTER_EYEWEAR,
  CHARACTER_HATS,
  CHARACTER_OUTFITS,
  CHARACTER_POSE_PRESETS,
  CHARACTER_PROPS,
  COLOR_GRADE_PRESETS,
  FONTS,
  FRAME_TYPES,
  ICONIC_ROBLOX_ASSETS,
  LAYOUT_ARCHETYPES,
  LAYER_FIELD_GUIDE,
  POPULAR_AVATARS,
  PRESETS,
  SEMANTIC_SLOTS,
  SHAPE_TYPES,
  TEXT_STYLE_PRESETS,
  VFX_TYPES,
  createEmptyScene,
  normalizeScene,
} from '../shared/sceneCore.js';
import { analyzeSceneLayout } from '../shared/sceneAnalysis.js';
import { resolveLayerVisualBounds } from '../shared/visualBoundsEstimator.js';
import { AGENT_GUIDE } from './agentGuide.js';
import { registerAgentRoutes } from './agentRoutes.js';
import { RENDERER_MARK, createHeadlessRenderer } from './headless.js';
import { configureMcpTarget, getMcpSetupStatus } from './setupMcp.js';
import { createBoundsSync } from './boundsSync.js';
import { isAllowedOrigin, originGuard, parseAllowedOrigins } from './originGuard.js';
import { accessGuard, loginUrl, resolveAccessToken } from './accessToken.js';
import {
  ACTIVE_SCENE_FILE,
  ASSETS_DIR,
  CACHE_DIR,
  EXPORTS_DIR,
  PROJECTS_DIR,
  ROOT_DIR,
  THUMB_DIR,
  VERSION,
  isImagePath,
  localPath,
} from './paths.js';

const PREVIEW_IMAGE_PATH = path.join(CACHE_DIR, 'last-preview.png');
const AGENT_PREVIEW_PATH = path.join(CACHE_DIR, 'agent-preview.png');

fs.mkdirSync(THUMB_DIR, { recursive: true });
fs.mkdirSync(PROJECTS_DIR, { recursive: true });
fs.mkdirSync(EXPORTS_DIR, { recursive: true });
fs.mkdirSync(CACHE_DIR, { recursive: true });
fs.mkdirSync(ASSETS_DIR, { recursive: true });

const PORT = Number(process.env.PORT || 3847);
// Only containers need another address (HOST=0.0.0.0): the port stays closed to the local network.
// Any address beyond this computer also requires an access token.
const HOST = process.env.HOST || '127.0.0.1';
const ACCESS_TOKEN = resolveAccessToken();
const DEV = process.argv.includes('--dev');
const SERVE_DIST = process.argv.includes('--serve-dist') || process.env.SERVE_DIST === '1';

const app = express();

/** Express 4 does not catch the errors of async handlers: one bad request would end the whole bridge. */
const safely = (handler) => (req, res) =>
  Promise.resolve(handler(req, res)).catch((err) => {
    if (!res.headersSent) return res.status(500).json({ ok: false, error: err.message });
    res.end(`event: error\ndata: ${JSON.stringify({ error: err.message })}\n\n`);
  });

/** Not the 'close' of the request: that one fires as soon as its body has been read. */
const onClientGone = (res, action) => res.on('close', () => !res.writableFinished && action());

// Started by an agent: nobody will close it, so it leaves when it has not been used for a while
const IDLE_EXIT_MS = 30 * 60 * 1000;
let lastRequest = Date.now();
if (process.argv.includes('--idle-exit')) {
  setInterval(() => {
    const inUse = watcherClients.size > hiddenClients().length;
    if (!inUse && Date.now() - lastRequest > IDLE_EXIT_MS) process.exit(0);
  }, 60000).unref();
}

app.use((req, res, next) => {
  lastRequest = Date.now();
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});
const allowedOrigins = parseAllowedOrigins(undefined, { dev: DEV });
app.use(
  cors((req, done) => done(null, { origin: isAllowedOrigin(req.headers.origin, allowedOrigins, req.headers.host), credentials: false }))
);
app.use('/api', originGuard(allowedOrigins));
const access = accessGuard(ACCESS_TOKEN, PORT);
app.use(access);
app.use(express.json({ limit: '35mb' }));
app.use(
  '/api/agent/files',
  (_req, res, next) => {
    // An SVG opened on its own is a document that can run scripts: the sandbox disables them, <img> is unaffected
    res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:");
    next();
  },
  express.static(ASSETS_DIR)
);

// ---- Live SSE Clients, Activity Log, Visual Bounds Cache & Browser Render RPC ----
const watcherClients = new Set();
const agentActivity = [];
const pendingRenders = new Map();
const undoStack = [];
const redoStack = [];
let lastSavedText = '';
let latestVisualBounds = {};
const boundsSync = createBoundsSync();
const boundsSettled = (timeoutMs) => boundsSync.settled(watcherClients.size > 0, timeoutMs);

const headless = createHeadlessRenderer({
  getUrl: () => loginUrl(`http://127.0.0.1:${PORT}`, ACCESS_TOKEN && access.issueCode()),
  canServe: () => SERVE_DIST && fs.existsSync(path.join(ROOT_DIR, 'dist', 'index.html')),
});

/**
 * Waits until the pixels of the current scene have been measured. With `wait`, opens the hidden browser when
 * no page is there to measure them; without a browser at all, the audit uses estimated bounds.
 */
async function measured({ wait = false } = {}) {
  if (!wait) return boundsSettled();
  if (watcherClients.size === 0) await headless.ensure().catch(() => {});
  headless.touch();
  return boundsSettled(8000);
}

function pushUndoSnapshot(scene) {
  if (!scene) return;
  undoStack.push(structuredClone(scene));
  if (undoStack.length > 25) undoStack.shift();
  redoStack.length = 0;
}

function compactAudit(scene) {
  const full = analyzeSceneLayout(scene, latestVisualBounds);
  return {
    score: full.score,
    grade: full.grade,
    readyForExport: full.readyForExport,
    boundsMode: full.boundsMode,
    issueCount: full.issues.length,
    visualGrid: full.visualGrid,
    layerBounds: full.layerMap.map((m) => ({
      id: m.id,
      type: m.type,
      role: m.role,
      zone: m.zone,
      visualBounds: m.visualBounds,
      box: m.box,
      wastedPaddingPct: m.wastedPaddingPct,
    })),
    issues: full.issues.slice(0, 6).map((i) => ({
      severity: i.severity,
      code: i.code,
      message: i.message,
      layerIds: i.layerIds,
      suggestion: i.suggestion,
    })),
  };
}

function listProjectsDisk() {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  const files = fs.readdirSync(PROJECTS_DIR).filter((f) => f.endsWith('.json'));
  const items = [];
  for (const file of files) {
    try {
      const fullPath = path.join(PROJECTS_DIR, file);
      const raw = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      const stat = fs.statSync(fullPath);
      const sc = raw.scene || raw;
      items.push({
        id: raw.id || file.replace(/\.json$/, ''),
        name: raw.name || sc.name || file.replace(/\.json$/, ''),
        width: sc.width || 1920,
        height: sc.height || 1080,
        layerCount: Array.isArray(sc.layers) ? sc.layers.length : 0,
        updatedAt: raw.updatedAt || stat.mtimeMs,
        previewDataUrl: raw.previewDataUrl || '',
      });
    } catch {}
  }
  return items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

function slugProjectId(name) {
  const base = String(name || 'project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'project';
  return `${base}-${Date.now().toString(36).slice(-4)}`;
}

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

function broadcastScene(scene, source = 'disk', meta = {}, clients = watcherClients) {
  const payload = JSON.stringify({ scene, source, ...meta, revision: boundsSync.next(), updatedAt: Date.now() });
  for (const res of clients) {
    try {
      res.write(`event: scene_updated\ndata: ${payload}\n\n`);
    } catch {
      watcherClients.delete(res);
    }
  }
}

/** A file that cannot be read may be half written by another program: it is never replaced on reading. */
function readCurrentScene() {
  if (fs.existsSync(ACTIVE_SCENE_FILE)) {
    try {
      const parsed = normalizeScene(JSON.parse(fs.readFileSync(ACTIVE_SCENE_FILE, 'utf8')));
      if (parsed) return parsed;
    } catch {
      // see below
    }
    return lastSavedText ? normalizeScene(JSON.parse(lastSavedText)) : createEmptyScene();
  }
  const fallback = createEmptyScene();
  writeCurrentScene(fallback, { broadcast: false });
  return fallback;
}

function writeCurrentScene(
  scene,
  { broadcast = true, source = 'agent', agentName = '', recordUndo = false } = {}
) {
  const previous = recordUndo || broadcast ? readCurrentScene() : null;
  if (recordUndo) pushUndoSnapshot(previous);
  const normalized = normalizeScene(scene);
  if (!normalized) throw new Error('Invalid scene object');
  const serialized = JSON.stringify(normalized, null, 2);
  lastSavedText = serialized;
  keepUnreadableScene();
  fs.mkdirSync(THUMB_DIR, { recursive: true });
  fs.writeFileSync(ACTIVE_SCENE_FILE, serialized, 'utf8');
  if (broadcast) {
    forgetChangedBounds(previous, normalized);
    broadcastScene(normalized, source, { agentName });
  } else if (headless.ready()) {
    // The user's own tab already shows this scene; the hidden page has to be told
    broadcastScene(normalized, source, {}, hiddenClients());
  }
  return normalized;
}

const hiddenClients = () => [...watcherClients].filter((res) => res.isHiddenPage);

/** Before writing over a scene with a typing error, puts it aside: it may be hours of somebody's work. */
function keepUnreadableScene() {
  if (!fs.existsSync(ACTIVE_SCENE_FILE)) return;
  const content = fs.readFileSync(ACTIVE_SCENE_FILE, 'utf8');
  try {
    if (content.trim()) JSON.parse(content);
  } catch {
    fs.writeFileSync(ACTIVE_SCENE_FILE.replace(/\.json$/, `.unreadable-${Date.now()}.json`), content);
  }
}

/** A pose or a font can change without moving the box: old pixels must not describe the new layer. */
function forgetChangedBounds(before, after) {
  const old = new Map((before?.layers || []).map((l) => [l.id, JSON.stringify(l)]));
  latestVisualBounds = Object.fromEntries(
    Object.entries(latestVisualBounds).filter(([id]) => old.has(id) && old.get(id) === JSON.stringify(after.layers.find((l) => l.id === id)))
  );
}

/** One agent edit: a single undo step, a line in the activity feed, and an audit of the new picture. */
async function saveEdit(scene, { agentName, action, detail, recordUndo = true }) {
  const saved = writeCurrentScene(scene, { broadcast: true, source: 'agent', agentName, recordUndo });
  recordActivity(agentName, action, detail);
  await boundsSettled();
  return { summary: summarizeScene(saved), audit: compactAudit(saved) };
}

function liveState(scene) {
  return {
    bridgeUrl: `http://127.0.0.1:${PORT}`,
    studioTabOpen: watcherClients.size > hiddenClients().length,
    rendererConnected: watcherClients.size > 0,
    canvas: `${scene.width}x${scene.height}`,
    layerCount: scene.layers.length,
    savedSnapshots: listProjectsDisk().length,
  };
}

function summarizeScene(scene) {
  return {
    name: scene.name,
    width: scene.width,
    height: scene.height,
    layerCount: scene.layers.length,
    layers: scene.layers.map((l, idx) => {
      const vb = resolveLayerVisualBounds(l, latestVisualBounds);
      return {
        index: idx,
        id: l.id,
        name: l.name,
        type: l.type,
        box: { x: l.x, y: l.y, width: l.width, height: l.height },
        visualBounds: { x: vb.x, y: vb.y, width: vb.width, height: vb.height, right: vb.right, bottom: vb.bottom },
        visible: l.visible,
        locked: l.locked,
        ...(l.type === 'text' || l.type === 'badge' ? { text: l.text } : {}),
        ...(l.type === 'model3d' ? { modelFormat: l.modelFormat, hasModel: Boolean(l.modelUrl) } : {}),
        ...(l.type === 'rig3d' ? { pose: l.pose, expression: l.expression, hat: l.hat, rightProp: l.rightProp, robloxUser: l.robloxUser } : {}),
        ...(l.type === 'image' ? { robloxUser: l.robloxUser, robloxGameId: l.robloxGameId, robloxAssetId: l.robloxAssetId } : {}),
        ...(l.type === 'vfx' ? { fxType: l.fxType } : {}),
        ...(l.type === 'shape' ? { shapeType: l.shapeType } : {}),
        ...(l.type === 'frame' ? { frameType: l.frameType } : {}),
      };
    }),
  };
}

/** Without a graphics card, on a busy computer, a cover can take a minute. */
const RENDER_MS = 90000;

/** Uses the open tab; if there is none, or it does not answer (a minimised tab stops drawing), the hidden one. */
async function requestRender(options) {
  if (watcherClients.size > 0) {
    const hiddenAnswers = headless.ready();
    await boundsSettled(hiddenAnswers ? 8000 : undefined);
    headless.touch();
    try {
      return await requestBrowserRender({ ...options, timeoutMs: hiddenAnswers ? RENDER_MS : 25000 });
    } catch (err) {
      if (process.env.BLOXTHUMB_HEADLESS === '0') throw err;
      // It was asked too and failed: start a fresh one
      if (hiddenAnswers) headless.stop();
    }
  }
  await headless.ensure();
  await boundsSettled(8000);
  return requestBrowserRender({ ...options, timeoutMs: RENDER_MS });
}

function requestBrowserRender({
  format = 'png',
  pixelRatio = 0.65,
  withGuides = false,
  timeoutMs = 12000,
} = {}) {
  if (watcherClients.size === 0) {
    return Promise.reject(new Error('No studio page is connected.'));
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

    const payload = JSON.stringify({ requestId, format, pixelRatio, withGuides: Boolean(withGuides) });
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
  }).on('error', () => {
    // The folder was moved or deleted: only the sync with outside edits is lost, the studio keeps working
  });
} catch {
  // ignore if watch unavailable
}

// ---- Health & CLI Discovery ----
app.get('/api/ping', (_req, res) => res.json({ ok: true, version: VERSION, pid: process.pid }));

// Answers at once: pages wait for this before connecting. Asking the AI programs takes seconds, see /api/providers
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'bloxthumb-bridge',
    version: VERSION,
    port: PORT,
    workspaceFile: 'thumbnails/active.scene.json',
    rendererClients: watcherClients.size,
    paths: {
      rootDir: ROOT_DIR,
      mcpScript: path.join(ROOT_DIR, 'server', 'mcp.js'),
      cliScript: path.join(ROOT_DIR, 'cli.js'),
      binScript: path.join(ROOT_DIR, 'bin', 'bloxthumb.js'),
      sceneFile: ACTIVE_SCENE_FILE,
      exportsDir: EXPORTS_DIR,
    },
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

app.get('/api/providers', safely(async (_req, res) => {
  const providers = await detectProviders();
  res.json({ ok: true, providers });
}));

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
    revision: boundsSync.current(),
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
      revision: boundsSync.current(),
      recentActivity: agentActivity.slice(0, 15),
    })}\n\n`
  );
  watcherClients.add(res);
  res.isHiddenPage = String(req.headers['user-agent']).includes(RENDERER_MARK);
  if (res.isHiddenPage) headless.connected();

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
    if (res.isHiddenPage && hiddenClients().length === 0) headless.disconnected();
  });
});

// =========================================================================
// PROJECTS & A/B VARIANTS LIBRARY (Shared by Web Studio UI & AI Agents)
// =========================================================================

app.get('/api/projects', (_req, res) => {
  res.json({ ok: true, projects: listProjectsDisk() });
});

app.post('/api/projects', (req, res) => {
  try {
    const { id, name, scene, previewDataUrl = '', agentName = '' } = req.body || {};
    const targetScene = normalizeScene(scene || readCurrentScene());
    if (!targetScene) return res.status(400).json({ ok: false, error: 'Valid scene required' });
    const projName = (name || targetScene.name || 'Thumbnail Variant').trim();
    const projId = id
      ? String(id).replace(/[^a-zA-Z0-9_-]/g, '')
      : slugProjectId(projName);
    const record = {
      id: projId,
      name: projName,
      updatedAt: Date.now(),
      previewDataUrl: typeof previewDataUrl === 'string' && previewDataUrl.length < 350000 ? previewDataUrl : '',
      scene: { ...targetScene, name: projName },
    };
    fs.writeFileSync(path.join(PROJECTS_DIR, `${projId}.json`), JSON.stringify(record, null, 2), 'utf8');
    if (agentName) recordActivity(agentName, 'save_snapshot', `${projName} (${projId})`);
    res.json({
      ok: true,
      project: {
        id: record.id,
        name: record.name,
        width: record.scene.width,
        height: record.scene.height,
        layerCount: record.scene.layers.length,
        updatedAt: record.updatedAt,
        previewDataUrl: record.previewDataUrl,
      },
      projects: listProjectsDisk(),
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/projects/:id/load', (req, res) => {
  try {
    const safeId = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
    const filePath = path.join(PROJECTS_DIR, `${safeId}.json`);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ ok: false, error: `Project "${safeId}" not found` });
    }
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const agentName = req.body?.agentName || 'Project Library';
    const saved = writeCurrentScene(raw.scene || raw, {
      broadcast: true,
      source: 'agent',
      agentName,
      recordUndo: true,
    });
    recordActivity(agentName, 'load_snapshot', raw.name || safeId);
    res.json({ ok: true, id: safeId, scene: saved, summary: summarizeScene(saved), audit: compactAudit(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.delete('/api/projects/:id', (req, res) => {
  try {
    const safeId = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
    const filePath = path.join(PROJECTS_DIR, `${safeId}.json`);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    res.json({ ok: true, deletedId: safeId, projects: listProjectsDisk() });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// =========================================================================
// DIRECT AI AGENT CONTROL API (Used by MCP Server, Agent CLI, & External Agents)
// =========================================================================

app.get('/api/agent/guide', (_req, res) => {
  const scene = readCurrentScene();
  res.json({ ok: true, version: VERSION, guide: AGENT_GUIDE, liveState: liveState(scene), currentAudit: compactAudit(scene) });
});

app.post('/api/agent/visual-bounds', (req, res) => {
  const vb = req.body?.visualBounds;
  const revision = Number(req.body?.revision);
  // Pixels of a picture that has changed since: the page will measure the new one and report again
  const outdated = Number.isFinite(revision) && revision < boundsSync.current();
  if (vb && typeof vb === 'object' && !outdated) {
    latestVisualBounds = vb;
    boundsSync.report(revision);
  }
  res.json({ ok: true, count: Object.keys(latestVisualBounds).length });
});

app.get('/api/roblox/avatar-colors/:user', async (req, res) => {
  try {
    const info = await getRobloxAvatarColors(req.params.user);
    res.json({ ok: true, ...info });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.get('/api/agent/status', (_req, res) => {
  const scene = readCurrentScene();
  res.json({
    ok: true,
    version: VERSION,
    bridgeUrl: `http://127.0.0.1:${PORT}`,
    rendererConnected: watcherClients.size > 0,
    rendererClients: watcherClients.size,
    visualBoundsCount: Object.keys(latestVisualBounds).length,
    sceneSummary: summarizeScene(scene),
    audit: compactAudit(scene),
    savedSnapshots: listProjectsDisk().length,
    recentActivity: agentActivity.slice(0, 20),
    paths: {
      rootDir: ROOT_DIR,
      mcpScript: path.join(ROOT_DIR, 'server', 'mcp.js'),
      cliScript: path.join(ROOT_DIR, 'cli.js'),
      sceneFile: ACTIVE_SCENE_FILE,
      exportsDir: EXPORTS_DIR,
      assetsDir: ASSETS_DIR,
    },
  });
});

app.get('/api/agent/catalog', (_req, res) => {
  res.json({
    ok: true,
    presets: PRESETS,
    layoutArchetypes: LAYOUT_ARCHETYPES,
    semanticSlots: SEMANTIC_SLOTS,
    colorGradePresets: COLOR_GRADE_PRESETS,
    fonts: FONTS,
    iconicRobloxAssets: ICONIC_ROBLOX_ASSETS,
    vfxTypes: VFX_TYPES,
    shapeTypes: SHAPE_TYPES,
    frameTypes: FRAME_TYPES,
    characterPoses: CHARACTER_POSE_PRESETS,
    characterExpressions: CHARACTER_EXPRESSIONS,
    characterOutfits: CHARACTER_OUTFITS,
    characterHats: CHARACTER_HATS,
    characterEyewear: CHARACTER_EYEWEAR,
    characterProps: CHARACTER_PROPS,
    textStylePresets: TEXT_STYLE_PRESETS,
    popularAvatars: POPULAR_AVATARS,
    layerSchemas: LAYER_FIELD_GUIDE,
  });
});

registerAgentRoutes(app, {
  readScene: readCurrentScene,
  saveEdit,
  summarize: summarizeScene,
  audit: compactAudit,
  bounds: () => latestVisualBounds,
  settled: measured,
  undoStack,
  redoStack,
});

app.post('/api/agent/render', async (req, res) => {
  try {
    const {
      format = 'png',
      pixelRatio = 0.65,
      withGuides = false,
      outPath = '',
      agentName = 'External AI Agent',
    } = req.body || {};
    const targetPath = outPath ? localPath(outPath) : AGENT_PREVIEW_PATH;
    if (outPath && !isImagePath(outPath)) {
      return res.status(400).json({ ok: false, error: 'outPath must end with .png, .jpg, .jpeg or .webp' });
    }

    const result = await requestRender({ format, pixelRatio, withGuides: Boolean(withGuides) });
    const match = String(result.dataUrl || '').match(/^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return res.status(500).json({ ok: false, error: 'Invalid image data returned by browser renderer' });
    }
    const buf = Buffer.from(match[2], 'base64');
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, buf);

    if (result.visualBounds && typeof result.visualBounds === 'object') {
      latestVisualBounds = result.visualBounds;
    }

    recordActivity(
      agentName,
      'render_preview',
      `${result.width}×${result.height}${withGuides ? ' + guides' : ''} (${Math.round(buf.length / 1024)} KB)`
    );
    res.json({
      ok: true,
      path: targetPath,
      relativePath: path.relative(ROOT_DIR, targetPath),
      width: result.width,
      height: result.height,
      withGuides: Boolean(withGuides),
      bytes: buf.length,
      mimeType: `image/${match[1]}`,
      base64: match[2],
      visualBounds: result.visualBounds || latestVisualBounds,
    });
  } catch (err) {
    res.status(err.status || 503).json({ ok: false, error: err.message });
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

    const result = await requestRender({ format: ext, pixelRatio: 1 });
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
  const { requestId, dataUrl, width, height, visualBounds, error } = req.body || {};
  if (visualBounds && typeof visualBounds === 'object') {
    latestVisualBounds = visualBounds;
  }
  const pending = pendingRenders.get(requestId);
  if (!pending) {
    return res.json({ ok: true, ignored: true });
  }
  if (error) {
    pending.reject(new Error(error));
  } else {
    pending.resolve({ dataUrl, width, height, visualBounds });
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

// Path-based unique URLs so DOM-to-PNG exporters never collide on query-string cache keys
app.get('/api/roblox/avatar-img/:user/:type/:size.png', async (req, res) => {
  try {
    const { user, type = 'full', size = '720' } = req.params;
    const info = await getRobloxAvatarUrl(user, { type, size: Number(size) });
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

app.get('/api/roblox/game-img/:id/:size.png', async (req, res) => {
  try {
    const { id, size = '512' } = req.params;
    const info = await getRobloxGameIconUrl(id, Number(size));
    await proxyImageResponse(info.imageUrl, res);
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.get('/api/roblox/asset', async (req, res) => {
  try {
    const { id, size = '420', raw = '1' } = req.query;
    const info = await getRobloxAssetThumbnailUrl(id, Number(size));
    if (raw === '0' || req.query.meta === '1') {
      return res.json({ ok: true, ...info });
    }
    await proxyImageResponse(info.imageUrl, res);
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.get('/api/roblox/asset-img/:assetId/:size.png', async (req, res) => {
  try {
    const { assetId, size = '420' } = req.params;
    const info = await getRobloxAssetThumbnailUrl(assetId, Number(size));
    await proxyImageResponse(info.imageUrl, res);
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// ---- Unified AI Chat Endpoint (Supports BOTH Account CLI AND Direct API Keys!) ----
app.post('/api/ai/chat', safely(async (req, res) => {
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

  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ ok: false, error: 'Prompt message is required' });
  }
  if (currentScene && !Array.isArray(currentScene.layers)) {
    return res.status(400).json({ ok: false, error: 'currentScene must have layers[]' });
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
    onClientGone(res, () => controller.abort());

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

  let gone = false;
  let activeChild = null;
  onClientGone(res, () => {
    gone = true;
    activeChild?.kill();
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
  if (gone) activeChild?.kill();
}));

// Serve static production bundle
const distDir = path.join(ROOT_DIR, 'dist');
if (SERVE_DIST && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, HOST, async () => {
  const baseUrl = `http://127.0.0.1:${PORT}`;
  process.send?.({ type: 'ready', url: loginUrl(baseUrl, ACCESS_TOKEN && access.issueCode()) });
  // Before the slow provider check: without this link nobody can get in. A token the user chose is not logged
  if (ACCESS_TOKEN) {
    console.log(`  Open the studio: ${loginUrl(baseUrl, process.env.BLOXTHUMB_TOKEN ? 'YOUR_BLOXTHUMB_TOKEN' : ACCESS_TOKEN)}`);
  }
  const providers = await detectProviders();
  console.log(`\n  BloxThumb Studio v${VERSION} on http://127.0.0.1:${PORT}`);
  console.log(`  Live Scene Sync: thumbnails/active.scene.json`);
  console.log(`  MCP Server:      node server/mcp.js`);
  console.log(`  Agent CLI:       node cli.js status`);
  for (const p of Object.values(providers)) {
    const tag = p.status === 'ready' ? 'OK' : p.installed ? 'LOGIN' : '--';
    console.log(`    [${tag}] ${p.name.padEnd(12)} (${p.command}) -> ${p.version || 'not installed'}`);
  }
  console.log('');
});
