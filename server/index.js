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
  DEFAULT_RIG_JOINTS,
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
  createDefaultLayer,
  createEmptyScene,
  normalizeScene,
  reflowSceneToSize,
  resolveCharacterPoseJoints,
} from '../shared/sceneCore.js';
import {
  analyzeSceneLayout,
  autoFixSceneIssues,
  computeRelativeAlignment,
} from '../shared/sceneAnalysis.js';
import { insertLayer } from '../shared/layerOrder.js';
import { resolveLayerVisualBounds } from '../shared/visualBoundsEstimator.js';
import { autoPolishScene, composeRobloxScene, resolveSlotBox } from '../shared/sceneComposer.js';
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
  detectImageExtension,
  isImagePath,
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

app.use((req, res, next) => {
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
const boundsSettled = () => boundsSync.settled(watcherClients.size > 0);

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

function broadcastScene(scene, source = 'disk', meta = {}) {
  const payload = JSON.stringify({ scene, source, ...meta, revision: boundsSync.next(), updatedAt: Date.now() });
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

function writeCurrentScene(
  scene,
  { broadcast = true, source = 'agent', agentName = '', recordUndo = false } = {}
) {
  if (recordUndo) {
    try {
      const prev = readCurrentScene();
      if (prev) pushUndoSnapshot(prev);
    } catch {}
  }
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

function requestBrowserRender({
  format = 'png',
  pixelRatio = 0.65,
  withGuides = false,
  timeoutMs = 12000,
} = {}) {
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
    version: '7.1.0',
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
      revision: boundsSync.current(),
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
  const audit = analyzeSceneLayout(scene, latestVisualBounds);
  res.json({
    ok: true,
    version: '7.1.0',
    mission:
      'BloxThumb Studio v7.1 is an Agent-First Roblox Thumbnail & Game Icon Studio. Combine real screenshots/PNGs, AI-generated artwork, custom SVG/HTML layers, an articulated 3D Poseable Roblox Character Rig (rig3d with 12 poses, per-joint angles, expressions, outfits, hats, props & Roblox username color sync), official Roblox Avatars/UGC Assets/Game Icons, external .GLB/.OBJ models from Roblox Studio/Blender, and Pro 3D Extruded Roblox Typography with REAL tight pixel visualBounds.',
    liveState: {
      bridgeUrl: `http://127.0.0.1:${PORT}`,
      rendererConnected: watcherClients.size > 0,
      boundsMode: audit.boundsMode,
      canvas: `${scene.width}x${scene.height}`,
      layerCount: scene.layers.length,
      ctrScore: audit.score,
      ctrGrade: audit.grade,
      savedSnapshots: listProjectsDisk().length,
    },
    coordinateSystem: {
      origin: 'Top-left (0, 0). X increases right, Y increases down, in native canvas pixels.',
      visualBoundsRule:
        'IMPORTANT: Layers (especially text, cutouts & 3D rigs) have an outer resizable container box (x, y, width, height) that may include transparent padding. ALWAYS read visualBounds (real rendered pixels!) in audit_scene / get_scene, and use bloxthumb_align_layer (with relativeTo + gap) to position elements by their TRUE visible pixel edges!',
      zOrder: 'layers[0] is BOTTOM (backdrop image/SVG). layers[last] is TOP (3D headline text & badges).',
      recommendedStackOrder: [
        '0: image (full-bleed backdrop screenshot / AI render with objectFit: "cover") or code (bespoke SVG backdrop)',
        '1: background glow-orb / speedlines / sunburst VFX',
        '2: rig3d (Poseable 3D Roblox Character Rig) OR image (Roblox 3D Avatar / Catalog Asset / PNG cutout) OR model3d (external .GLB/.OBJ) OR code (bespoke SVG subject)',
        '3: frame (side-fade-left or bottom-fade readability backing — ALWAYS BEHIND text!)',
        '4: foreground embers / lightning / HUD callout shapes',
        '5-6: badge + main 3D extruded text headline (topmost)',
      ],
      robloxSafeZones:
        'Keep visible text/badge ink inside 4% horizontal / 5% vertical margin, and avoid bottom-left (0..20% W, 84..100% H) and bottom-right (78..100% W, 84..100% H) corners where Roblox Discover overlays icons/ratings.',
    },
    recommendedWorkflow: [
      '1. ORIENT: Call bloxthumb_get_guide or bloxthumb_get_scene to check canvas size, existing user screenshots/layers, and real visualBounds.',
      '2. STAGE VISUALS: Load local PNGs/AI renders via bloxthumb_add_image_file (or bloxthumb_generate_image), add & pose articulated 3D Roblox characters via bloxthumb_add_character / bloxthumb_pose_character, load external .GLB/.OBJ via bloxthumb_add_model_file, fetch official Roblox avatars/assets via bloxthumb_fetch_roblox_avatar / bloxthumb_fetch_roblox_asset, or author custom SVG/HTML via bloxthumb_add_layer(type="code").',
      '3. ADD TYPOGRAPHY & GFX: Add Pro 3D extruded text, badges, readability fade frames, HUD callouts, and 2D VFX via bloxthumb_batch_edit or bloxthumb_compose_scene.',
      '4. ALIGN BY REAL PIXELS: Call bloxthumb_audit_scene + bloxthumb_render_preview({ withGuides: true }) — guided overlays draw SOLID tight boxes around ACTUAL visible pixels! Use bloxthumb_align_layer with relativeTo/relation/gap to stack text & badges cleanly without container-box overlap.',
      '5. FINAL CHECK & EXPORT: Verify clean artwork with bloxthumb_render_preview({ withGuides: false }), save A/B variants via bloxthumb_snapshot, and export full-res PNG/JPG via bloxthumb_export_thumbnail.',
    ],
    layoutArchetypes: LAYOUT_ARCHETYPES,
    semanticSlots: SEMANTIC_SLOTS,
    layerSchemas: LAYER_FIELD_GUIDE,
    validEnums: {
      presets: PRESETS.map((p) => `${p.id} (${p.width}x${p.height})`),
      iconicRobloxAssets: ICONIC_ROBLOX_ASSETS.map((a) => `${a.slug}:${a.id} (${a.label})`),
      vfxTypes: VFX_TYPES.map((v) => v.id),
      shapeTypes: SHAPE_TYPES.map((s) => s.id),
      frameTypes: FRAME_TYPES.map((f) => f.id),
      characterPoses: CHARACTER_POSE_PRESETS.map((p) => p.id),
      characterExpressions: CHARACTER_EXPRESSIONS.map((e) => e.id),
      characterOutfits: CHARACTER_OUTFITS.map((o) => o.id),
      characterHats: CHARACTER_HATS.map((h) => h.id),
      characterProps: CHARACTER_PROPS.map((p) => p.id),
      fonts: FONTS,
      textStylePresets: TEXT_STYLE_PRESETS.map((t) => t.id),
      colorGradePresets: COLOR_GRADE_PRESETS.map((c) => c.id),
    },
    currentAudit: compactAudit(scene),
  });
});

app.post('/api/agent/visual-bounds', (req, res) => {
  const vb = req.body?.visualBounds;
  if (vb && typeof vb === 'object') {
    latestVisualBounds = vb;
    boundsSync.report(Number(req.body.revision));
  }
  res.json({ ok: true, count: Object.keys(latestVisualBounds).length });
});

app.get('/api/agent/audit', async (_req, res) => {
  await boundsSettled();
  const scene = readCurrentScene();
  res.json({ ok: true, audit: analyzeSceneLayout(scene, latestVisualBounds) });
});

app.post('/api/agent/autofix', async (req, res) => {
  try {
    await boundsSettled();
    const agentName = req.body?.agentName || 'External AI Agent';
    const cur = readCurrentScene();
    const { scene: fixed, fixes } = autoFixSceneIssues(cur, latestVisualBounds);
    const saved = fixes.length
      ? writeCurrentScene(fixed, { broadcast: true, source: 'agent', agentName, recordUndo: true })
      : cur;
    if (fixes.length) recordActivity(agentName, 'autofix_scene', `${fixes.length} fix applicati`);
    res.json({
      ok: true,
      fixes,
      summary: summarizeScene(saved),
      audit: analyzeSceneLayout(saved, latestVisualBounds),
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/compose', (req, res) => {
  try {
    const { agentName = 'External AI Agent', ...spec } = req.body || {};
    const composed = composeRobloxScene(spec);
    const saved = writeCurrentScene(composed, {
      broadcast: true,
      source: 'agent',
      agentName,
      recordUndo: true,
    });
    recordActivity(agentName, 'compose_scene', `${saved.name} (${spec.layout || 'auto'})`);
    res.json({
      ok: true,
      scene: saved,
      summary: summarizeScene(saved),
      audit: compactAudit(saved),
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/undo', (req, res) => {
  const agentName = req.body?.agentName || 'External AI Agent';
  if (undoStack.length === 0) {
    return res.status(400).json({ ok: false, error: 'Nothing to undo' });
  }
  const cur = readCurrentScene();
  redoStack.push(structuredClone(cur));
  const prev = undoStack.pop();
  const saved = writeCurrentScene(prev, { broadcast: true, source: 'agent', agentName, recordUndo: false });
  recordActivity(agentName, 'undo', `${saved.name} (${saved.layers.length} layers)`);
  res.json({ ok: true, summary: summarizeScene(saved), audit: compactAudit(saved) });
});

app.post('/api/agent/redo', (req, res) => {
  const agentName = req.body?.agentName || 'External AI Agent';
  if (redoStack.length === 0) {
    return res.status(400).json({ ok: false, error: 'Nothing to redo' });
  }
  const cur = readCurrentScene();
  undoStack.push(structuredClone(cur));
  const next = redoStack.pop();
  const saved = writeCurrentScene(next, { broadcast: true, source: 'agent', agentName, recordUndo: false });
  recordActivity(agentName, 'redo', `${saved.name} (${saved.layers.length} layers)`);
  res.json({ ok: true, summary: summarizeScene(saved), audit: compactAudit(saved) });
});

app.post('/api/agent/polish', (req, res) => {
  const agentName = req.body?.agentName || 'External AI Agent';
  const cur = readCurrentScene();
  const { scene: polished, changes } = autoPolishScene(cur);
  const saved = writeCurrentScene(polished, { broadcast: true, source: 'agent', agentName, recordUndo: true });
  recordActivity(agentName, 'auto_polish', `${changes.length} improvements`);
  res.json({ ok: true, changes, summary: summarizeScene(saved), audit: compactAudit(saved) });
});

app.get('/api/roblox/avatar-colors/:user', async (req, res) => {
  try {
    const info = await getRobloxAvatarColors(req.params.user);
    res.json({ ok: true, ...info });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/batch', async (req, res) => {
  try {
    const { ops = [], agentName = 'External AI Agent' } = req.body || {};
    if (!Array.isArray(ops) || ops.length === 0) {
      return res.status(400).json({ ok: false, error: 'ops[] array is required' });
    }
    if (ops.some((o) => o?.op === 'align')) await boundsSettled();
    const scene = structuredClone(readCurrentScene());
    const results = [];

    for (const item of ops) {
      const op = item?.op;
      if (op === 'add') {
        const layerType = item.type || item.layer?.type || 'text';
        const slotBox = item.slot ? resolveSlotBox(item.slot, scene.width, scene.height) : null;
        const fullDefaults =
          layerType === 'frame' || layerType === 'vfx'
            ? { x: 0, y: 0, width: scene.width, height: scene.height }
            : {};
        const created = createDefaultLayer(layerType, {
          ...fullDefaults,
          ...(slotBox || {}),
          ...(item.props || item.layer || {}),
        });
        if (typeof item.index === 'number') {
          scene.layers.splice(Math.max(0, Math.min(scene.layers.length, Math.round(item.index))), 0, created);
        } else if (item.slot === 'full-bleed' && created.type === 'image') {
          scene.layers.unshift(created);
        } else {
          scene.layers = insertLayer(scene.layers, created, scene.width, scene.height);
        }
        results.push({ op, ok: true, id: created.id });
      } else if (op === 'update') {
        const idx = scene.layers.findIndex((l) => l.id === item.id);
        if (idx === -1) {
          results.push({ op, ok: false, id: item.id, error: 'Layer not found' });
          continue;
        }
        const cur = scene.layers[idx];
        const patch = item.patch || {};
        scene.layers[idx] = {
          ...cur,
          ...patch,
          id: cur.id,
          shadow: patch.shadow ? { ...(cur.shadow || {}), ...patch.shadow } : cur.shadow,
        };
        results.push({ op, ok: true, id: cur.id });
      } else if (op === 'align') {
        const idx = scene.layers.findIndex((l) => l.id === item.id);
        if (idx === -1) {
          results.push({ op, ok: false, id: item.id, error: 'Layer not found' });
          continue;
        }
        const cur = scene.layers[idx];
        if (item.slot) {
          const box = resolveSlotBox(item.slot, scene.width, scene.height);
          if (box) Object.assign(cur, box);
        }
        if (item.relativeTo && item.relation) {
          const target = scene.layers.find((l) => l.id === item.relativeTo);
          if (target) {
            const pos = computeRelativeAlignment(cur, target, item.relation, item.gap ?? 16, latestVisualBounds);
            cur.x = pos.x;
            cur.y = pos.y;
          }
        }
        if (item.align) {
          const vb = resolveLayerVisualBounds(cur, latestVisualBounds);
          if (item.align === 'center-x' || item.align === 'center') {
            cur.x = Math.round(cur.x + (scene.width / 2 - vb.cx));
          }
          if (item.align === 'center-y' || item.align === 'center') {
            cur.y = Math.round(cur.y + (scene.height / 2 - vb.cy));
          }
          if (item.align === 'left') cur.x = Math.round(cur.x + (scene.width * 0.045 - vb.x));
          if (item.align === 'right') cur.x = Math.round(cur.x + (scene.width * 0.955 - vb.right));
          if (item.align === 'top') cur.y = Math.round(cur.y + (scene.height * 0.055 - vb.y));
          if (item.align === 'bottom') cur.y = Math.round(cur.y + (scene.height * 0.84 - vb.bottom));
          if (item.align === 'full-bleed') {
            cur.x = 0;
            cur.y = 0;
            cur.width = scene.width;
            cur.height = scene.height;
          }
        }
        results.push({ op, ok: true, id: cur.id });
      } else if (op === 'remove') {
        const before = scene.layers.length;
        scene.layers = scene.layers.filter((l) => l.id !== item.id);
        results.push({ op, ok: scene.layers.length < before, id: item.id });
      } else if (op === 'reorder') {
        const curIdx = scene.layers.findIndex((l) => l.id === item.id);
        if (curIdx === -1) {
          results.push({ op, ok: false, id: item.id, error: 'Layer not found' });
          continue;
        }
        const [moved] = scene.layers.splice(curIdx, 1);
        let nextIdx = curIdx;
        if (item.position === 'top') nextIdx = scene.layers.length;
        else if (item.position === 'bottom') nextIdx = 0;
        else if (item.position === 'up') nextIdx = Math.min(scene.layers.length, curIdx + 1);
        else if (item.position === 'down') nextIdx = Math.max(0, curIdx - 1);
        else if (typeof item.index === 'number') nextIdx = Math.max(0, Math.min(scene.layers.length, Math.round(item.index)));
        scene.layers.splice(nextIdx, 0, moved);
        results.push({ op, ok: true, id: moved.id, index: nextIdx });
      } else if (op === 'colorGrade') {
        const found = item.preset ? COLOR_GRADE_PRESETS.find((g) => g.id === item.preset) : null;
        scene.colorGrade = {
          ...(scene.colorGrade || {}),
          ...(found ? { preset: found.id, contrast: found.contrast, saturate: found.saturate, brightness: found.brightness, warmth: found.warmth, vignette: found.vignette } : {}),
          ...(item.patch || {}),
        };
        results.push({ op, ok: true, colorGrade: scene.colorGrade });
      }
    }

    const saved = writeCurrentScene(scene, {
      broadcast: true,
      source: 'agent',
      agentName,
      recordUndo: true,
    });
    recordActivity(agentName, 'batch_edit', `${ops.length} operazioni`);
    res.json({ ok: true, results, summary: summarizeScene(saved), audit: compactAudit(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.get('/api/agent/status', (_req, res) => {
  const scene = readCurrentScene();
  res.json({
    ok: true,
    version: '7.1.0',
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

app.get('/api/agent/scene', (_req, res) => {
  const scene = readCurrentScene();
  res.json({ ok: true, scene, summary: summarizeScene(scene), audit: compactAudit(scene) });
});

app.put('/api/agent/scene', (req, res) => {
  try {
    const { scene, agentName = 'External AI Agent' } = req.body || {};
    const target = scene || req.body;
    if (!target || !Array.isArray(target.layers)) {
      return res.status(400).json({ ok: false, error: 'Valid scene object with layers[] is required' });
    }
    const saved = writeCurrentScene(target, {
      broadcast: true,
      source: 'agent',
      agentName,
      recordUndo: true,
    });
    recordActivity(agentName, 'set_scene', `${saved.name} (${saved.width}×${saved.height}, ${saved.layers.length} layers)`);
    res.json({ ok: true, scene: saved, summary: summarizeScene(saved), audit: compactAudit(saved) });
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
    const saved = writeCurrentScene(updated, {
      broadcast: true,
      source: 'agent',
      agentName,
      recordUndo: true,
    });
    recordActivity(agentName, 'set_format', `${saved.width}×${saved.height}${reflow ? ' (smart reflow)' : ''}`);
    res.json({ ok: true, scene: saved, summary: summarizeScene(saved), audit: compactAudit(saved) });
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
    const saved = writeCurrentScene(blank, {
      broadcast: true,
      source: 'agent',
      agentName,
      recordUndo: true,
    });
    recordActivity(agentName, 'clear_scene', `Canvas vuoto (${saved.width}×${saved.height})`);
    res.json({ ok: true, scene: saved, summary: summarizeScene(saved), audit: compactAudit(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/layers', (req, res) => {
  try {
    const { layer, type, slot, props = {}, index, agentName = 'External AI Agent' } = req.body || {};
    const scene = readCurrentScene();
    const spec = layer || { type, ...props };
    const layerType = spec?.type || 'text';
    if (layerType === 'three3d' || layerType === 'avatar3d') {
      return res.status(400).json({
        ok: false,
        error: `Pre-made procedural "${layerType}" layers were removed in v7. Use an image (screenshot/AI render/Roblox avatar), a custom SVG/HTML "code" layer, or an external .GLB/.OBJ "model3d" layer.`,
      });
    }
    const slotBox = slot ? resolveSlotBox(slot, scene.width, scene.height) : null;
    const fullSizeDefaults =
      layerType === 'frame' || layerType === 'vfx'
        ? { x: 0, y: 0, width: scene.width, height: scene.height }
        : {};
    const created = createDefaultLayer(layerType, {
      ...fullSizeDefaults,
      ...(slotBox || {}),
      ...spec,
    });

    let layers = [...scene.layers];
    if (typeof index === 'number' && Number.isFinite(index)) {
      const clamped = Math.max(0, Math.min(layers.length, Math.round(index)));
      layers.splice(clamped, 0, created);
    } else if (slot === 'full-bleed' && created.type === 'image') {
      layers.unshift(created);
    } else {
      layers = insertLayer(layers, created, scene.width, scene.height);
    }

    const saved = writeCurrentScene(
      { ...scene, layers },
      { broadcast: true, source: 'agent', agentName, recordUndo: true }
    );
    recordActivity(agentName, 'add_layer', `${created.name} (${created.type}${slot ? `, ${slot}` : ''})`);
    res.json({ ok: true, layer: created, summary: summarizeScene(saved), audit: compactAudit(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/layers/:id/align', async (req, res) => {
  try {
    await boundsSettled();
    const { id } = req.params;
    const { slot, align, relativeTo, relation, gap = 16, agentName = 'External AI Agent' } = req.body || {};
    const scene = readCurrentScene();
    const idx = scene.layers.findIndex((l) => l.id === id);
    if (idx === -1) return res.status(404).json({ ok: false, error: `Layer "${id}" not found` });
    const layers = [...scene.layers];
    const cur = { ...layers[idx] };

    if (slot) {
      const box = resolveSlotBox(slot, scene.width, scene.height);
      if (!box) {
        return res.status(400).json({
          ok: false,
          error: `Unknown slot "${slot}". Valid: ${SEMANTIC_SLOTS.join(', ')}`,
        });
      }
      Object.assign(cur, box);
    }

    if (relativeTo && relation) {
      const target = scene.layers.find((l) => l.id === relativeTo);
      if (!target) {
        return res.status(404).json({ ok: false, error: `Target layer "${relativeTo}" not found` });
      }
      const nextPos = computeRelativeAlignment(cur, target, relation, gap, latestVisualBounds);
      cur.x = nextPos.x;
      cur.y = nextPos.y;
    }

    if (align) {
      const vb = resolveLayerVisualBounds(cur, latestVisualBounds);
      if (align === 'center-x' || align === 'center') {
        cur.x = Math.round(cur.x + (scene.width / 2 - vb.cx));
      }
      if (align === 'center-y' || align === 'center') {
        cur.y = Math.round(cur.y + (scene.height / 2 - vb.cy));
      }
      if (align === 'left') {
        cur.x = Math.round(cur.x + (scene.width * 0.045 - vb.x));
      }
      if (align === 'right') {
        cur.x = Math.round(cur.x + (scene.width * 0.955 - vb.right));
      }
      if (align === 'top') {
        cur.y = Math.round(cur.y + (scene.height * 0.055 - vb.y));
      }
      if (align === 'bottom') {
        cur.y = Math.round(cur.y + (scene.height * 0.84 - vb.bottom));
      }
      if (align === 'full-bleed') {
        cur.x = 0;
        cur.y = 0;
        cur.width = scene.width;
        cur.height = scene.height;
      }
    }

    layers[idx] = cur;
    const saved = writeCurrentScene(
      { ...scene, layers },
      { broadcast: true, source: 'agent', agentName, recordUndo: true }
    );
    const desc = relativeTo ? `${relation} ${relativeTo} (gap ${gap}px)` : slot || align;
    recordActivity(agentName, 'align_layer', `${cur.name} → ${desc}`);
    res.json({ ok: true, layer: cur, summary: summarizeScene(saved), audit: compactAudit(saved) });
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
    const nextPose = updates.pose || cur.pose;
    const isRig = cur.type === 'rig3d';
    const nextJoints = isRig
      ? updates.pose && !updates.joints
        ? resolveCharacterPoseJoints(updates.pose)
        : updates.joints
        ? { ...resolveCharacterPoseJoints(nextPose, cur.joints), ...updates.joints }
        : cur.joints
      : undefined;
    const merged = {
      ...cur,
      ...updates,
      id: cur.id,
      shadow: updates.shadow ? { ...(cur.shadow || {}), ...updates.shadow } : cur.shadow,
      ...(isRig ? { joints: nextJoints } : {}),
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

app.post('/api/agent/character', async (req, res) => {
  try {
    const {
      name,
      pose = 'hero-idle',
      joints,
      expression = 'happy',
      outfit = 'jacket',
      hat = 'none',
      eyewear = 'none',
      rightProp = 'none',
      leftProp = 'none',
      robloxUser = '',
      slot = 'hero-right',
      layerProps = {},
      agentName = 'External AI Agent',
    } = req.body || {};

    let syncedColors = {};
    let resolvedUserName = robloxUser;
    if (robloxUser) {
      try {
        const info = await getRobloxAvatarColors(robloxUser);
        resolvedUserName = info.user?.name || robloxUser;
        syncedColors = {
          skinColor: info.colors?.head,
          shirtColor: info.colors?.torso,
          pantsColor: info.colors?.leftLeg,
        };
      } catch {
        // Non-fatal: fall back to provided/default colors
      }
    }

    const scene = readCurrentScene();
    const slotBox = slot ? resolveSlotBox(slot, scene.width, scene.height) : null;
    const preset = CHARACTER_POSE_PRESETS.find((p) => p.id === pose) || CHARACTER_POSE_PRESETS[0];

    const created = createDefaultLayer('rig3d', {
      ...(slotBox || {}),
      name: name || (resolvedUserName ? `${resolvedUserName} (${preset.label})` : `Personaggio 3D (${preset.label})`),
      pose: preset.id,
      joints: resolveCharacterPoseJoints(preset.id, joints),
      expression,
      outfit,
      hat,
      eyewear,
      rightProp,
      leftProp,
      robloxUser: resolvedUserName || '',
      ...syncedColors,
      ...layerProps,
    });

    const layers = [...scene.layers, created];
    const saved = writeCurrentScene(
      { ...scene, layers },
      { broadcast: true, source: 'agent', agentName, recordUndo: true }
    );
    recordActivity(agentName, 'add_character', `${created.name} [${created.pose}]`);
    res.json({ ok: true, layer: created, summary: summarizeScene(saved), audit: compactAudit(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/character/:id/pose', (req, res) => {
  try {
    const { id } = req.params;
    const {
      pose,
      joints,
      mirror = false,
      reset = false,
      expression,
      outfit,
      hat,
      eyewear,
      rightProp,
      leftProp,
      yaw,
      pitch,
      roll,
      zoom,
      agentName = 'External AI Agent',
    } = req.body || {};

    const scene = readCurrentScene();
    const idx = scene.layers.findIndex((l) => l.id === id);
    if (idx === -1) return res.status(404).json({ ok: false, error: `Layer "${id}" not found` });
    const cur = scene.layers[idx];
    if (cur.type !== 'rig3d') {
      return res.status(400).json({ ok: false, error: `Layer "${id}" is type "${cur.type}", expected "rig3d"` });
    }

    let nextPose = pose || cur.pose || 'hero-idle';
    let nextJoints = reset
      ? { ...DEFAULT_RIG_JOINTS }
      : pose
      ? resolveCharacterPoseJoints(pose, joints)
      : { ...resolveCharacterPoseJoints(nextPose, cur.joints), ...(joints || {}) };

    let nextYaw = yaw !== undefined ? Number(yaw) : pose ? (CHARACTER_POSE_PRESETS.find((p) => p.id === pose)?.yaw ?? cur.yaw) : cur.yaw;
    let nextPitch = pitch !== undefined ? Number(pitch) : pose ? (CHARACTER_POSE_PRESETS.find((p) => p.id === pose)?.pitch ?? cur.pitch) : cur.pitch;

    if (mirror) {
      nextYaw = -(Number(nextYaw) || 0);
      nextJoints = {
        ...nextJoints,
        headYaw: -(nextJoints.headYaw || 0),
        headRoll: -(nextJoints.headRoll || 0),
        torsoYaw: -(nextJoints.torsoYaw || 0),
        torsoRoll: -(nextJoints.torsoRoll || 0),
        leftArmPitch: nextJoints.rightArmPitch || 0,
        leftArmRoll: -(nextJoints.rightArmRoll || 0),
        leftArmYaw: -(nextJoints.rightArmYaw || 0),
        leftElbowBend: nextJoints.rightElbowBend || 0,
        rightArmPitch: nextJoints.leftArmPitch || 0,
        rightArmRoll: -(nextJoints.leftArmRoll || 0),
        rightArmYaw: -(nextJoints.leftArmYaw || 0),
        rightElbowBend: nextJoints.leftElbowBend || 0,
        leftLegPitch: nextJoints.rightLegPitch || 0,
        leftLegRoll: -(nextJoints.rightLegRoll || 0),
        leftKneeBend: nextJoints.rightKneeBend || 0,
        rightLegPitch: nextJoints.leftLegPitch || 0,
        rightLegRoll: -(nextJoints.leftLegRoll || 0),
        rightKneeBend: nextJoints.leftKneeBend || 0,
      };
    }

    const updated = {
      ...cur,
      pose: nextPose,
      joints: nextJoints,
      yaw: nextYaw,
      pitch: nextPitch,
      ...(roll !== undefined ? { roll: Number(roll) } : {}),
      ...(zoom !== undefined ? { zoom: Number(zoom) } : {}),
      ...(expression !== undefined ? { expression } : {}),
      ...(outfit !== undefined ? { outfit } : {}),
      ...(hat !== undefined ? { hat } : {}),
      ...(eyewear !== undefined ? { eyewear } : {}),
      ...(rightProp !== undefined ? { rightProp } : {}),
      ...(leftProp !== undefined ? { leftProp } : {}),
    };

    const layers = [...scene.layers];
    layers[idx] = updated;
    const saved = writeCurrentScene(
      { ...scene, layers },
      { broadcast: true, source: 'agent', agentName, recordUndo: true }
    );
    recordActivity(agentName, 'pose_character', `${updated.name} → ${updated.pose}${mirror ? ' (mirrored)' : ''}`);
    res.json({ ok: true, layer: updated, summary: summarizeScene(saved), audit: compactAudit(saved) });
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
      slot = 'hero-right',
      addToScene = false,
      layerProps = {},
      agentName = 'External AI Agent',
    } = req.body || {};
    if (!user) return res.status(400).json({ ok: false, error: 'user (username or UserId) is required' });
    const info = await getRobloxAvatarUrl(user, { type, size: 720 });
    let addedLayer = null;
    let summary = null;
    let audit = null;

    if (addToScene) {
      const scene = readCurrentScene();
      const box = resolveSlotBox(slot, scene.width, scene.height) || {
        x: Math.round(scene.width * 0.54),
        y: Math.round(scene.height * 0.06),
        width: Math.round(scene.width * 0.44),
        height: Math.round(scene.height * 0.88),
      };
      const created = createDefaultLayer('image', {
        name: `Avatar (${info.name})`,
        robloxUser: info.name,
        robloxType: type,
        src: '',
        ...box,
        ...layerProps,
      });
      const saved = writeCurrentScene(
        { ...scene, layers: [...scene.layers, created] },
        { broadcast: true, source: 'agent', agentName, recordUndo: true }
      );
      addedLayer = created;
      summary = summarizeScene(saved);
      audit = compactAudit(saved);
      recordActivity(agentName, 'add_avatar', `${info.name} (${type})`);
    }
    res.json({ ok: true, avatar: info, addedLayer, summary, audit });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/game', async (req, res) => {
  try {
    const {
      id,
      slot = 'hero-right',
      addToScene = false,
      layerProps = {},
      agentName = 'External AI Agent',
    } = req.body || {};
    if (!id) return res.status(400).json({ ok: false, error: 'id (Universe ID or Place ID) is required' });
    const info = await getRobloxGameIconUrl(id, 512);
    let addedLayer = null;
    let summary = null;
    let audit = null;

    if (addToScene) {
      const scene = readCurrentScene();
      const side = Math.round(Math.min(scene.width, scene.height) * 0.54);
      const box = resolveSlotBox(slot, scene.width, scene.height);
      const created = createDefaultLayer('image', {
        name: `Game Icon (${info.universeId || id})`,
        robloxGameId: String(info.universeId || id),
        robloxUser: '',
        src: '',
        x: box ? box.x : Math.round(scene.width * 0.6),
        y: box ? box.y : Math.round((scene.height - side) / 2),
        width: side,
        height: side,
        borderRadius: 28,
        rimLightSize: 18,
        ...layerProps,
      });
      const saved = writeCurrentScene(
        { ...scene, layers: [...scene.layers, created] },
        { broadcast: true, source: 'agent', agentName, recordUndo: true }
      );
      addedLayer = created;
      summary = summarizeScene(saved);
      audit = compactAudit(saved);
      recordActivity(agentName, 'add_game_icon', `Universe ${info.universeId || id}`);
    }
    res.json({ ok: true, game: info, addedLayer, summary, audit });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/asset', async (req, res) => {
  try {
    const {
      idOrSlug,
      slot = 'prop-corner',
      addToScene = true,
      layerProps = {},
      agentName = 'External AI Agent',
    } = req.body || {};
    if (!idOrSlug) {
      return res.status(400).json({
        ok: false,
        error: `idOrSlug required (numeric Asset ID or curated slug: ${ICONIC_ROBLOX_ASSETS.map((a) => a.slug).join(', ')})`,
      });
    }
    const preset = ICONIC_ROBLOX_ASSETS.find(
      (a) => a.slug === String(idOrSlug).toLowerCase() || a.id === String(idOrSlug)
    );
    const assetId = preset ? preset.id : String(idOrSlug).replace(/\D/g, '');
    const info = await getRobloxAssetThumbnailUrl(assetId, 420);

    let addedLayer = null;
    let summary = null;
    let audit = null;

    if (addToScene) {
      const scene = readCurrentScene();
      const box = resolveSlotBox(slot, scene.width, scene.height) || resolveSlotBox('prop-corner', scene.width, scene.height);
      const created = createDefaultLayer('image', {
        name: preset?.label || info.name || `Roblox Item #${assetId}`,
        robloxAssetId: assetId,
        robloxUser: '',
        robloxGameId: '',
        src: '',
        ...box,
        rimLightColor: '#facc15',
        rimLightSize: 22,
        ...layerProps,
      });
      const saved = writeCurrentScene(
        { ...scene, layers: [...scene.layers, created] },
        { broadcast: true, source: 'agent', agentName, recordUndo: true }
      );
      addedLayer = created;
      summary = summarizeScene(saved);
      audit = compactAudit(saved);
      recordActivity(agentName, 'add_roblox_asset', `${created.name} (#${assetId})`);
    }
    res.json({ ok: true, asset: info, addedLayer, summary, audit });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/image-file', (req, res) => {
  try {
    const {
      filePath,
      slot = '',
      asBackdrop = false,
      name = '',
      layerProps = {},
      agentName = 'External AI Agent',
    } = req.body || {};
    if (!filePath) return res.status(400).json({ ok: false, error: 'filePath is required' });
    const resolved = path.resolve(ROOT_DIR, filePath);
    if (!fs.existsSync(resolved)) {
      return res.status(404).json({ ok: false, error: `Image file not found: ${resolved}` });
    }
    const imageExt = fs.statSync(resolved).isFile() ? detectImageExtension(resolved) : '';
    if (!imageExt) {
      return res.status(400).json({ ok: false, error: `Not an image (PNG, JPG, WebP, GIF, AVIF, BMP or SVG): ${resolved}` });
    }
    const baseName = path.basename(resolved, path.extname(resolved));
    const safeName = `${Date.now()}-${baseName.replace(/[^a-zA-Z0-9._-]+/g, '-')}${imageExt}`;
    const dest = path.join(ASSETS_DIR, safeName);
    fs.copyFileSync(resolved, dest);

    const scene = readCurrentScene();
    const isBg = Boolean(asBackdrop || slot === 'full-bleed');
    const box = isBg
      ? { x: 0, y: 0, width: scene.width, height: scene.height }
      : resolveSlotBox(slot || 'hero-right', scene.width, scene.height);

    const created = createDefaultLayer('image', {
      name: name || baseName,
      ...box,
      src: `/api/agent/files/${encodeURIComponent(safeName)}`,
      objectFit: isBg ? 'cover' : 'contain',
      locked: isBg,
      shadow: isBg
        ? { enabled: false, color: 'rgba(0,0,0,0.6)', blur: 0, offsetX: 0, offsetY: 0 }
        : { enabled: true, color: 'rgba(0,0,0,0.72)', blur: 32, offsetX: 0, offsetY: 18 },
      ...layerProps,
    });

    const layers = isBg ? [created, ...scene.layers] : [...scene.layers, created];
    const saved = writeCurrentScene(
      { ...scene, layers },
      { broadcast: true, source: 'agent', agentName, recordUndo: true }
    );
    recordActivity(agentName, 'add_image_file', `${created.name} (${isBg ? 'backdrop' : slot || 'hero-right'})`);
    res.json({ ok: true, layer: created, summary: summarizeScene(saved), audit: compactAudit(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/model-file', (req, res) => {
  try {
    const {
      filePath,
      modelUrl,
      slot = 'hero-right',
      yaw,
      pitch,
      roll,
      zoom,
      name = '',
      layerProps = {},
      agentName = 'External AI Agent',
    } = req.body || {};

    let finalUrl = modelUrl || '';
    let fmt = 'glb';
    let label = name || '3D Model';

    if (filePath) {
      const resolved = path.resolve(ROOT_DIR, filePath);
      if (!fs.existsSync(resolved)) {
        return res.status(404).json({ ok: false, error: `3D model file not found: ${resolved}` });
      }
      const ext = path.extname(resolved).toLowerCase();
      if (!['.glb', '.gltf', '.obj'].includes(ext)) {
        return res.status(400).json({ ok: false, error: `Unsupported 3D format "${ext}". Use .glb, .gltf, or .obj.` });
      }
      fmt = ext.slice(1);
      const safeName = `${Date.now()}-${path.basename(resolved).replace(/[^a-zA-Z0-9._-]+/g, '-')}`;
      fs.copyFileSync(resolved, path.join(ASSETS_DIR, safeName));
      finalUrl = `/api/agent/files/${encodeURIComponent(safeName)}`;
      if (!name) label = path.basename(resolved, ext);
    } else if (finalUrl) {
      fmt = finalUrl.toLowerCase().endsWith('.obj') ? 'obj' : 'glb';
    } else {
      return res.status(400).json({ ok: false, error: 'filePath or modelUrl (.glb/.gltf/.obj) is required' });
    }

    const scene = readCurrentScene();
    const box = resolveSlotBox(slot, scene.width, scene.height) || resolveSlotBox('hero-right', scene.width, scene.height);
    const created = createDefaultLayer('model3d', {
      name: label,
      ...box,
      modelUrl: finalUrl,
      modelFormat: fmt,
      ...(typeof yaw === 'number' ? { yaw } : {}),
      ...(typeof pitch === 'number' ? { pitch } : {}),
      ...(typeof roll === 'number' ? { roll } : {}),
      ...(typeof zoom === 'number' ? { zoom } : {}),
      ...layerProps,
    });

    const saved = writeCurrentScene(
      { ...scene, layers: [...scene.layers, created] },
      { broadcast: true, source: 'agent', agentName, recordUndo: true }
    );
    recordActivity(agentName, 'add_model_file', `${created.name} (.${fmt}, ${slot})`);
    res.json({ ok: true, layer: created, summary: summarizeScene(saved), audit: compactAudit(saved) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/agent/generate-image', async (req, res) => {
  try {
    const {
      prompt,
      provider = 'auto',
      apiKey = '',
      aspectRatio = '16:9',
      slot = 'full-bleed',
      asBackdrop = true,
      name = 'AI Generated Artwork',
      layerProps = {},
      agentName = 'External AI Agent',
    } = req.body || {};

    if (!prompt || !String(prompt).trim()) {
      return res.status(400).json({ ok: false, error: 'prompt is required' });
    }

    const geminiKey = provider === 'gemini' ? apiKey || process.env.GEMINI_API_KEY : provider === 'auto' ? apiKey || process.env.GEMINI_API_KEY : '';
    const openaiKey = provider === 'openai' ? apiKey || process.env.OPENAI_API_KEY : provider === 'auto' ? process.env.OPENAI_API_KEY : '';

    let imgBuf = null;
    let usedProvider = '';

    if (geminiKey) {
      usedProvider = 'gemini-imagen';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(geminiKey)}`;
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: { sampleCount: 1, aspectRatio },
        }),
      });
      const data = await r.json().catch(() => ({}));
      const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
      if (!r.ok || !b64) {
        throw new Error(data?.error?.message || `Gemini Imagen failed (HTTP ${r.status})`);
      }
      imgBuf = Buffer.from(b64, 'base64');
    } else if (openaiKey) {
      usedProvider = 'openai-image';
      const size = aspectRatio === '1:1' ? '1024x1024' : aspectRatio === '9:16' ? '1024x1536' : '1536x1024';
      const r = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({ model: 'gpt-image-1', prompt, size, n: 1 }),
      });
      const data = await r.json().catch(() => ({}));
      const b64 = data?.data?.[0]?.b64_json;
      if (!r.ok || !b64) {
        throw new Error(data?.error?.message || `OpenAI image generation failed (HTTP ${r.status})`);
      }
      imgBuf = Buffer.from(b64, 'base64');
    } else {
      return res.status(400).json({
        ok: false,
        error:
          'No image generation API key configured (set GEMINI_API_KEY or OPENAI_API_KEY, or generate an image with your external agent and load it via bloxthumb_add_image_file).',
      });
    }

    const fileName = `gen-${Date.now()}.png`;
    const fileOut = path.join(ASSETS_DIR, fileName);
    fs.writeFileSync(fileOut, imgBuf);

    const scene = readCurrentScene();
    const isBg = Boolean(asBackdrop || slot === 'full-bleed');
    const box = isBg
      ? { x: 0, y: 0, width: scene.width, height: scene.height }
      : resolveSlotBox(slot || 'hero-right', scene.width, scene.height);

    const created = createDefaultLayer('image', {
      name,
      ...box,
      src: `/api/agent/files/${encodeURIComponent(fileName)}`,
      objectFit: isBg ? 'cover' : 'contain',
      locked: isBg,
      shadow: isBg
        ? { enabled: false, color: 'rgba(0,0,0,0.6)', blur: 0, offsetX: 0, offsetY: 0 }
        : { enabled: true, color: 'rgba(0,0,0,0.72)', blur: 32, offsetX: 0, offsetY: 18 },
      ...layerProps,
    });

    const layers = isBg ? [created, ...scene.layers] : [...scene.layers, created];
    const saved = writeCurrentScene(
      { ...scene, layers },
      { broadcast: true, source: 'agent', agentName, recordUndo: true }
    );
    recordActivity(agentName, 'generate_image', `${usedProvider} · ${name}`);
    res.json({
      ok: true,
      provider: usedProvider,
      filePath: fileOut,
      layer: created,
      summary: summarizeScene(saved),
      audit: compactAudit(saved),
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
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
    if (outPath && !isImagePath(outPath)) {
      return res.status(400).json({ ok: false, error: 'outPath must end with .png, .jpg, .jpeg or .webp' });
    }

    // Images and models added a moment ago must be on the canvas before the picture is taken
    await boundsSettled();
    const result = await requestBrowserRender({ format, pixelRatio, withGuides: Boolean(withGuides) });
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

    await boundsSettled();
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

app.listen(PORT, HOST, async () => {
  const baseUrl = `http://127.0.0.1:${PORT}`;
  process.send?.({ type: 'ready', url: loginUrl(baseUrl, ACCESS_TOKEN && access.issueCode()) });
  // Before the slow provider check: without this link nobody can get in. A token the user chose is not logged
  if (ACCESS_TOKEN) {
    console.log(`  Open the studio: ${loginUrl(baseUrl, process.env.BLOXTHUMB_TOKEN ? 'YOUR_BLOXTHUMB_TOKEN' : ACCESS_TOKEN)}`);
  }
  const providers = await detectProviders();
  console.log(`\n  BloxThumb Studio v7.1 (Agent-First · Poseable 3D Rig · Real Pixel VisualBounds · Pro GFX) on http://127.0.0.1:${PORT}`);
  console.log(`  Live Scene Sync: thumbnails/active.scene.json`);
  console.log(`  MCP Server:      node server/mcp.js`);
  console.log(`  Agent CLI:       node cli.js status`);
  for (const p of Object.values(providers)) {
    const tag = p.status === 'ready' ? 'OK' : p.installed ? 'LOGIN' : '--';
    console.log(`    [${tag}] ${p.name.padEnd(12)} (${p.command}) -> ${p.version || 'not installed'}`);
  }
  console.log('');
});
