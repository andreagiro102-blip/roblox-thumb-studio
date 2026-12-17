import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectProviders, runProviderStream } from './providers.js';
import { runDirectApiStream } from './apiProviders.js';
import { SCENE_SYSTEM_PROMPT, buildScenePrompt, extractSceneJson } from './prompts.js';
import { getRobloxAvatarUrl, getRobloxGameIconUrl, proxyImageResponse } from './roblox.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const THUMB_DIR = path.join(ROOT_DIR, 'thumbnails');
const ACTIVE_SCENE_FILE = path.join(THUMB_DIR, 'active.scene.json');
const CACHE_DIR = path.join(ROOT_DIR, '.bloxthumb');
const PREVIEW_IMAGE_PATH = path.join(CACHE_DIR, 'last-preview.png');

fs.mkdirSync(THUMB_DIR, { recursive: true });
fs.mkdirSync(CACHE_DIR, { recursive: true });

const PORT = Number(process.env.PORT || 3847);
const SERVE_DIST = process.argv.includes('--serve-dist') || process.env.SERVE_DIST === '1';

const app = express();

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  next();
});
app.use(cors({ origin: true, credentials: false }));
app.use(express.json({ limit: '25mb' }));

// ---- Workspace SSE Live File Watcher (thumbnails/active.scene.json) ----
const watcherClients = new Set();
let lastSavedText = '';

function notifyWatchers(scene, source = 'disk') {
  const payload = JSON.stringify({ scene, source, updatedAt: Date.now() });
  for (const res of watcherClients) {
    try {
      res.write(`event: scene_updated\ndata: ${payload}\n\n`);
    } catch {
      watcherClients.delete(res);
    }
  }
}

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
          const parsed = JSON.parse(content);
          lastSavedText = content;
          notifyWatchers(parsed, 'external_ai');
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
    version: '2.0.0',
    port: PORT,
    workspaceFile: 'thumbnails/active.scene.json',
    readyCount,
    providers,
  });
});

app.get('/api/providers', async (_req, res) => {
  const providers = await detectProviders();
  res.json({ ok: true, providers });
});

// ---- Active Scene Sync ----
app.get('/api/workspace/active', (_req, res) => {
  if (fs.existsSync(ACTIVE_SCENE_FILE)) {
    try {
      const raw = fs.readFileSync(ACTIVE_SCENE_FILE, 'utf8');
      const scene = JSON.parse(raw);
      return res.json({ ok: true, exists: true, path: 'thumbnails/active.scene.json', scene });
    } catch {
      return res.json({ ok: true, exists: false, path: 'thumbnails/active.scene.json', scene: null });
    }
  }
  res.json({ ok: true, exists: false, path: 'thumbnails/active.scene.json', scene: null });
});

app.post('/api/workspace/active', (req, res) => {
  const { scene } = req.body || {};
  if (!scene || typeof scene !== 'object') {
    return res.status(400).json({ ok: false, error: 'scene object required' });
  }
  const serialized = JSON.stringify(scene, null, 2);
  lastSavedText = serialized;
  fs.writeFileSync(ACTIVE_SCENE_FILE, serialized, 'utf8');
  res.json({ ok: true, path: 'thumbnails/active.scene.json', bytes: Buffer.byteLength(serialized, 'utf8') });
});

app.get('/api/workspace/watch', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ path: 'thumbnails/active.scene.json' })}\n\n`);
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
    mode = 'cli', // 'cli' | 'api'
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
      const serialized = JSON.stringify(currentScene, null, 2);
      lastSavedText = serialized;
      fs.writeFileSync(ACTIVE_SCENE_FILE, serialized, 'utf8');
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
      isFollowUp: true, // systemPrompt sent separately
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
            const serialized = JSON.stringify(extractedScene, null, 2);
            lastSavedText = serialized;
            fs.writeFileSync(ACTIVE_SCENE_FILE, serialized, 'utf8');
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

  // CLI Account Mode (Antigravity / Claude Code / Codex)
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
          const serialized = JSON.stringify(extractedScene, null, 2);
          lastSavedText = serialized;
          fs.writeFileSync(ACTIVE_SCENE_FILE, serialized, 'utf8');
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
  console.log(`\n  BloxThumb Studio v2 running on http://127.0.0.1:${PORT}`);
  console.log(`  Live Scene Sync: thumbnails/active.scene.json`);
  for (const p of Object.values(providers)) {
    const tag = p.status === 'ready' ? 'OK' : p.installed ? 'LOGIN' : '--';
    console.log(`    [${tag}] ${p.name.padEnd(12)} (${p.command}) -> ${p.version || 'not installed'}`);
  }
  console.log('');
});
