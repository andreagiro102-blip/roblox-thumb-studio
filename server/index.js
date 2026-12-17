import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectProviders, runProviderStream, extractHtmlCode } from './providers.js';
import { buildThumbnailPrompt } from './prompts.js';
import { getRobloxAvatarUrl, getRobloxGameIconUrl, proxyImageResponse } from './roblox.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const THUMB_DIR = path.join(ROOT_DIR, 'thumbnails');
const ACTIVE_THUMB_FILE = path.join(THUMB_DIR, 'active.html');
const CACHE_DIR = path.join(ROOT_DIR, '.bloxthumb');
const PREVIEW_IMAGE_PATH = path.join(CACHE_DIR, 'last-preview.png');

fs.mkdirSync(THUMB_DIR, { recursive: true });
fs.mkdirSync(CACHE_DIR, { recursive: true });

const PORT = Number(process.env.PORT || 3847);
const SERVE_DIST = process.argv.includes('--serve-dist') || process.env.SERVE_DIST === '1';

const app = express();

// Allow localhost AND GitHub Pages HTTPS origins to connect to the local AI bridge!
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  next();
});
app.use(
  cors({
    origin: true,
    credentials: false,
  })
);
app.use(express.json({ limit: '15mb' }));

// ---- Workspace SSE Live File Watcher (for external AI sessions!) ----
const watcherClients = new Set();
let lastSavedHash = '';

function notifyWatchers(code, source = 'disk') {
  const payload = JSON.stringify({ code, source, updatedAt: Date.now() });
  for (const res of watcherClients) {
    try {
      res.write(`event: file_updated\ndata: ${payload}\n\n`);
    } catch {
      watcherClients.delete(res);
    }
  }
}

let watchDebounce = null;
try {
  fs.watch(THUMB_DIR, (eventType, filename) => {
    if (filename !== 'active.html') return;
    clearTimeout(watchDebounce);
    watchDebounce = setTimeout(() => {
      try {
        if (!fs.existsSync(ACTIVE_THUMB_FILE)) return;
        const content = fs.readFileSync(ACTIVE_THUMB_FILE, 'utf8');
        if (content !== lastSavedHash) {
          lastSavedHash = content;
          notifyWatchers(content, 'external_ai');
        }
      } catch {
        // ignore transient read locks
      }
    }, 180);
  });
} catch {
  // fs.watch fallback ignored if unsupported
}

// ---- Health & Provider Discovery ----
app.get('/api/health', async (_req, res) => {
  const providers = await detectProviders();
  const readyCount = Object.values(providers).filter((p) => p.installed).length;
  res.json({
    ok: true,
    service: 'bloxthumb-bridge',
    version: '1.0.0',
    port: PORT,
    workspaceFile: 'thumbnails/active.html',
    readyCount,
    providers,
  });
});

app.get('/api/providers', async (_req, res) => {
  const providers = await detectProviders();
  res.json({ ok: true, providers });
});

// ---- Workspace Active Thumbnail Sync ----
app.get('/api/workspace/active', (_req, res) => {
  if (fs.existsSync(ACTIVE_THUMB_FILE)) {
    const code = fs.readFileSync(ACTIVE_THUMB_FILE, 'utf8');
    res.json({ ok: true, exists: true, path: 'thumbnails/active.html', code });
  } else {
    res.json({ ok: true, exists: false, path: 'thumbnails/active.html', code: '' });
  }
});

app.post('/api/workspace/active', (req, res) => {
  const { code } = req.body || {};
  if (typeof code !== 'string') {
    return res.status(400).json({ ok: false, error: 'code string required' });
  }
  lastSavedHash = code;
  fs.writeFileSync(ACTIVE_THUMB_FILE, code, 'utf8');
  res.json({ ok: true, path: 'thumbnails/active.html', bytes: Buffer.byteLength(code, 'utf8') });
});

app.get('/api/workspace/watch', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ path: 'thumbnails/active.html' })}\n\n`);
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

// ---- Roblox Public API & Image Proxy ----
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

// ---- AI Chat Streaming Endpoint (Antigravity / Claude Code / Codex) ----
app.post('/api/ai/chat', async (req, res) => {
  const {
    provider = 'claude',
    message = '',
    currentCode = '',
    preset = { width: 1920, height: 1080, label: 'Roblox Thumbnail 16:9' },
    model = '',
    sessionId = null,
    useAccountUsage = true,
    previewDataUrl = null,
    syncWorkspace = true,
  } = req.body || {};

  if (!message.trim()) {
    return res.status(400).json({ ok: false, error: 'Prompt message is required' });
  }

  // Save visual preview screenshot if provided (used by Codex -i or workspace inspection)
  let savedPreviewPath = null;
  if (typeof previewDataUrl === 'string' && previewDataUrl.startsWith('data:image/')) {
    try {
      const base64 = previewDataUrl.split(',')[1];
      if (base64) {
        fs.writeFileSync(PREVIEW_IMAGE_PATH, Buffer.from(base64, 'base64'));
        savedPreviewPath = PREVIEW_IMAGE_PATH;
      }
    } catch {
      // non-fatal
    }
  }

  // Keep thumbnails/active.html updated before invoking CLI
  if (syncWorkspace && currentCode) {
    try {
      lastSavedHash = currentCode;
      fs.writeFileSync(ACTIVE_THUMB_FILE, currentCode, 'utf8');
    } catch {
      // non-fatal
    }
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendEvent = (event, data) => {
    if (res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  const fullPrompt = buildThumbnailPrompt({
    userMessage: message.trim(),
    currentCode,
    preset,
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
      const extractedCode = extractHtmlCode(fullText);
      if (extractedCode && syncWorkspace) {
        try {
          lastSavedHash = extractedCode;
          fs.writeFileSync(ACTIVE_THUMB_FILE, extractedCode, 'utf8');
        } catch {}
      }
      sendEvent('done', {
        fullText,
        extractedCode,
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

// Optional static frontend serving (`npm start`)
const distDir = path.join(ROOT_DIR, 'dist');
if (SERVE_DIST && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '127.0.0.1', async () => {
  const providers = await detectProviders();
  console.log(`\n  BloxThumb Studio Local Bridge running on http://127.0.0.1:${PORT}`);
  if (SERVE_DIST && fs.existsSync(distDir)) {
    console.log(`  Web App UI available at              http://127.0.0.1:${PORT}`);
  }
  console.log(`  Workspace live sync file:            thumbnails/active.html`);
  console.log('  Detected AI CLIs (Account Usage):');
  for (const p of Object.values(providers)) {
    const icon = p.status === 'ready' ? 'OK' : p.installed ? 'LOGIN' : '--';
    console.log(`    [${icon}] ${p.name.padEnd(12)} (${p.command}) -> ${p.version || 'not installed'}`);
  }
  console.log('');
});
