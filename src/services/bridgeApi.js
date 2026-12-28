import {
  CHARACTER_EXPRESSIONS,
  CHARACTER_EYEWEAR,
  CHARACTER_HAIR,
  CHARACTER_HATS,
  CHARACTER_OUTFITS,
  CHARACTER_POSE_PRESETS,
  CHARACTER_PROPS,
  CREATURE_TYPES,
  FRAME_TYPES,
  SHAPE_TYPES,
  VFX_TYPES,
  WORLD_TIMES,
  WORLD_TYPES,
} from '../../shared/sceneCore.js';

/** For the prompts: always the names the catalogs have today. */
const names = (list) => list.map((item) => item.id || item).join('|');

const BRIDGE_STORAGE_KEY = 'bloxthumb.bridgeUrl';
const API_CONFIG_STORAGE_KEY = 'bloxthumb.apiConfig';
const LOCAL_PROJECTS_KEY = 'bloxthumb.localProjects';
const DEFAULT_LOCAL_BRIDGE = 'http://127.0.0.1:3847';

export const DEFAULT_API_CONFIG = {
  'gemini-api': {
    label: 'Gemini API',
    apiKey: '',
    model: 'gemini-2.5-flash',
    baseUrl: '',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
  },
  'anthropic-api': {
    label: 'Claude API',
    apiKey: '',
    model: 'claude-sonnet-4-20250514',
    baseUrl: 'https://api.anthropic.com',
    models: ['claude-sonnet-4-20250514', 'claude-opus-4-20250514', 'claude-3-5-haiku-20241022'],
  },
  'openai-api': {
    label: 'OpenAI API',
    apiKey: '',
    model: 'gpt-4.1',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4.1', 'gpt-4.1-mini', 'o4-mini', 'gpt-4o'],
  },
  'custom-api': {
    label: 'Custom / OpenRouter',
    apiKey: '',
    model: 'openai/gpt-4.1',
    baseUrl: 'https://openrouter.ai/api/v1',
    models: [],
  },
};

export function loadApiConfig() {
  try {
    const raw = localStorage.getItem(API_CONFIG_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_API_CONFIG);
    const parsed = JSON.parse(raw);
    const merged = structuredClone(DEFAULT_API_CONFIG);
    for (const k of Object.keys(merged)) {
      if (parsed[k]) merged[k] = { ...merged[k], ...parsed[k] };
    }
    return merged;
  } catch {
    return structuredClone(DEFAULT_API_CONFIG);
  }
}

export function saveApiConfig(config) {
  try {
    localStorage.setItem(API_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {}
}

export function getInitialBridgeUrl() {
  const saved = localStorage.getItem(BRIDGE_STORAGE_KEY);
  if (saved) return saved;
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    return '';
  }
  return DEFAULT_LOCAL_BRIDGE;
}

export function saveBridgeUrl(url) {
  const cleaned = (url || '').trim().replace(/\/$/, '');
  if (!cleaned) localStorage.removeItem(BRIDGE_STORAGE_KEY);
  else localStorage.setItem(BRIDGE_STORAGE_KEY, cleaned);
  return cleaned;
}

export function resolveApiUrl(bridgeUrl, endpoint) {
  const base = (bridgeUrl || '').replace(/\/$/, '');
  return `${base}${endpoint}`;
}

export async function fetchBridgeHealth(bridgeUrl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(resolveApiUrl(bridgeUrl, '/api/health'), {
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Which AI programs are installed and signed in. Slow: each one is started to ask. */
export async function fetchProviders(bridgeUrl) {
  const res = await fetch(resolveApiUrl(bridgeUrl, '/api/providers'));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()).providers;
}

export async function fetchAgentStatus(bridgeUrl) {
  const res = await fetch(resolveApiUrl(bridgeUrl, '/api/agent/status'));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

export async function fetchMcpSetupStatus(bridgeUrl) {
  const res = await fetch(resolveApiUrl(bridgeUrl, '/api/setup/mcp'));
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export async function runMcpAutoSetup(bridgeUrl, target) {
  const res = await fetch(resolveApiUrl(bridgeUrl, '/api/setup/mcp'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ target }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export async function triggerAgentTestRender(bridgeUrl, withGuides = false) {
  const res = await fetch(resolveApiUrl(bridgeUrl, '/api/agent/render'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      format: 'png',
      pixelRatio: 0.55,
      withGuides: Boolean(withGuides),
      agentName: withGuides ? 'Studio Guided Vision Test' : 'Studio Self-Test',
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

// ---- Projects & A/B Variants (Bridge disk storage + localStorage fallback for static web) ----
function readLocalProjects() {
  try {
    const raw = localStorage.getItem(LOCAL_PROJECTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeLocalProjects(list) {
  try {
    localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(list.slice(0, 24)));
  } catch {}
}

export async function fetchProjects(bridgeOnline, bridgeUrl) {
  if (bridgeOnline) {
    try {
      const res = await fetch(resolveApiUrl(bridgeUrl, '/api/projects'));
      const data = await res.json();
      if (res.ok && data.ok) return data.projects || [];
    } catch {}
  }
  return readLocalProjects().map((p) => ({
    id: p.id,
    name: p.name,
    width: p.scene?.width || 1920,
    height: p.scene?.height || 1080,
    layerCount: p.scene?.layers?.length || 0,
    updatedAt: p.updatedAt,
    previewDataUrl: p.previewDataUrl || '',
  }));
}

export async function saveProjectVariant(bridgeOnline, bridgeUrl, { id, name, scene, previewDataUrl = '' }) {
  if (bridgeOnline) {
    const res = await fetch(resolveApiUrl(bridgeUrl, '/api/projects'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, name, scene, previewDataUrl }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }
  const list = readLocalProjects();
  const projId = id || `proj_${Date.now().toString(36)}`;
  const record = {
    id: projId,
    name: name || scene?.name || 'Variant',
    updatedAt: Date.now(),
    previewDataUrl: previewDataUrl.length < 250000 ? previewDataUrl : '',
    scene: structuredClone(scene),
  };
  const next = [record, ...list.filter((p) => p.id !== projId)];
  writeLocalProjects(next);
  return {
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
    projects: next.map((p) => ({
      id: p.id,
      name: p.name,
      width: p.scene.width,
      height: p.scene.height,
      layerCount: p.scene.layers.length,
      updatedAt: p.updatedAt,
      previewDataUrl: p.previewDataUrl,
    })),
  };
}

export async function loadProjectVariant(bridgeOnline, bridgeUrl, id) {
  if (bridgeOnline) {
    const res = await fetch(resolveApiUrl(bridgeUrl, `/api/projects/${encodeURIComponent(id)}/load`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agentName: 'Studio UI' }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data.scene;
  }
  const found = readLocalProjects().find((p) => p.id === id);
  if (!found) throw new Error('Progetto non trovato');
  return found.scene;
}

export async function deleteProjectVariant(bridgeOnline, bridgeUrl, id) {
  if (bridgeOnline) {
    const res = await fetch(resolveApiUrl(bridgeUrl, `/api/projects/${encodeURIComponent(id)}`), {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data.projects || [];
  }
  const next = readLocalProjects().filter((p) => p.id !== id);
  writeLocalProjects(next);
  return next.map((p) => ({
    id: p.id,
    name: p.name,
    width: p.scene.width,
    height: p.scene.height,
    layerCount: p.scene.layers.length,
    updatedAt: p.updatedAt,
    previewDataUrl: p.previewDataUrl,
  }));
}

export async function postAgentRenderResult(bridgeUrl, payload) {
  await fetch(resolveApiUrl(bridgeUrl, '/api/agent/client-render-result'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function postVisualBounds(bridgeUrl, visualBounds, revision) {
  try {
    await fetch(resolveApiUrl(bridgeUrl, '/api/agent/visual-bounds'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visualBounds, revision }),
    });
  } catch {
    // non-fatal background sync
  }
}

export async function fetchActiveWorkspace(bridgeUrl) {
  const res = await fetch(resolveApiUrl(bridgeUrl, '/api/workspace/active'));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

export async function saveActiveWorkspace(bridgeUrl, scene) {
  const res = await fetch(resolveApiUrl(bridgeUrl, '/api/workspace/active'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scene }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

export async function lookupRobloxAvatar(bridgeUrl, username, type = 'full') {
  const url = resolveApiUrl(
    bridgeUrl,
    `/api/roblox/avatar?user=${encodeURIComponent(username)}&type=${encodeURIComponent(type)}&meta=1`
  );
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Utente Roblox non trovato');
  }
  return {
    ...data,
    proxiedUrl: resolveApiUrl(
      bridgeUrl,
      `/api/roblox/avatar?user=${encodeURIComponent(username)}&type=${encodeURIComponent(type)}&size=720`
    ),
  };
}

export async function lookupRobloxGameIcon(bridgeUrl, id) {
  const url = resolveApiUrl(
    bridgeUrl,
    `/api/roblox/game-icon?id=${encodeURIComponent(id)}&meta=1`
  );
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Game Icon non trovata (usa Universe ID o Place ID)');
  }
  return {
    ...data,
    proxiedUrl: resolveApiUrl(
      bridgeUrl,
      `/api/roblox/game-img/${encodeURIComponent(data.universeId || id)}/512.png`
    ),
  };
}

export async function lookupRobloxAsset(bridgeUrl, id) {
  const url = resolveApiUrl(
    bridgeUrl,
    `/api/roblox/asset?id=${encodeURIComponent(id)}&meta=1`
  );
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Roblox Asset ID non trovato');
  }
  return {
    ...data,
    proxiedUrl: resolveApiUrl(
      bridgeUrl,
      `/api/roblox/asset-img/${encodeURIComponent(data.id || id)}/420.png`
    ),
  };
}

export function subscribeWorkspaceWatch(
  bridgeUrl,
  { onSceneUpdate, onRenderRequest, onAgentActivity, onConnected } = {}
) {
  const url = resolveApiUrl(bridgeUrl, '/api/workspace/watch');
  const source = new EventSource(url);

  source.addEventListener('connected', (e) => {
    try {
      onConnected?.(JSON.parse(e.data));
    } catch {}
  });
  source.addEventListener('scene_updated', (e) => {
    try {
      onSceneUpdate?.(JSON.parse(e.data));
    } catch {}
  });
  source.addEventListener('render_request', (e) => {
    try {
      onRenderRequest?.(JSON.parse(e.data));
    } catch {}
  });
  source.addEventListener('agent_activity', (e) => {
    try {
      onAgentActivity?.(JSON.parse(e.data));
    } catch {}
  });

  return () => source.close();
}

function extractClientSceneJson(markdownText, previousScene) {
  if (!markdownText) return null;
  const candidates = [];
  for (const m of markdownText.matchAll(/```(?:json)?\s*\r?\n([\s\S]*?)```/gi)) {
    candidates.push(m[1].trim());
  }
  const fb = markdownText.indexOf('{');
  const lb = markdownText.lastIndexOf('}');
  if (fb !== -1 && lb > fb) candidates.push(markdownText.slice(fb, lb + 1));

  for (let i = candidates.length - 1; i >= 0; i--) {
    try {
      const parsed = JSON.parse(candidates[i]);
      if (parsed && Array.isArray(parsed.layers)) {
        if (previousScene?.layers) {
          const prevMap = new Map(previousScene.layers.map((l) => [l.id, l.src]));
          for (const layer of parsed.layers) {
            if (typeof layer.src === 'string' && layer.src.startsWith('__KEEP_UPLOADED_IMAGE_')) {
              const idMatch = layer.src.replace('__KEEP_UPLOADED_IMAGE_', '').replace(/__$/, '');
              layer.src = prevMap.get(idMatch) || prevMap.get(layer.id) || '';
            }
          }
        }
        return parsed;
      }
    } catch {}
  }
  return null;
}

// Direct-from-browser fallback when GitHub Pages user uses API Keys without running local bridge
async function streamBrowserDirectApi({
  provider,
  apiKey,
  baseUrl,
  model,
  message,
  currentScene,
  previewDataUrl,
  signal,
  onStatus,
  onDelta,
  onDone,
  onError,
}) {
  if (!apiKey && provider !== 'custom-api') {
    onError?.('Inserisci una API Key valida.');
    return;
  }

  const sanitized = currentScene
    ? {
        ...currentScene,
        layers: (currentScene.layers || []).map((l) =>
          l.src && l.src.startsWith('data:image/')
            ? { ...l, src: `__KEEP_UPLOADED_IMAGE_${l.id}__` }
            : l
        ),
      }
    : null;

  const sysPrompt =
    'You are BloxThumb Studio AI, an elite Roblox GFX Thumbnail Designer. Reply briefly and always return the COMPLETE updated Scene v2 JSON inside a single ```json code block. A cover is: scenery at the back, one large hero with the face visible, a title of 2-3 words on the other side. ' +
    `Supported layer types: world3d (generated 3D scenery, full canvas, first in layers[]: world ${names(WORLD_TYPES)}, time ${names(WORLD_TIMES)}, seed), creature3d (creature ${names(CREATURE_TYPES)}, bodyColor, yaw), ` +
    `rig3d (poseable 3D Roblox character: pose ${names(CHARACTER_POSE_PRESETS)}, expression ${names(CHARACTER_EXPRESSIONS)}, outfit ${names(CHARACTER_OUTFITS)}, hat ${names(CHARACTER_HATS)}, hair ${names(CHARACTER_HAIR)}, eyewear ${names(CHARACTER_EYEWEAR)}, rightProp/leftProp ${names(CHARACTER_PROPS)}, yaw/pitch in radians with 0 = facing the viewer, zoom), ` +
    'image (robloxUser|robloxAssetId|robloxGameId|src — preserve "__KEEP_UPLOADED_IMAGE_<id>__" tokens!), model3d (external .GLB/.OBJ), text (Pro 3D extruded + glossy + warps + fillPattern), badge, ' +
    `shape (${names(SHAPE_TYPES)}), frame (${names(FRAME_TYPES)} — always BEHIND text!), vfx (${names(VFX_TYPES)}), code (bespoke HTML/SVG, not for backgrounds or characters).`;
  const userPrompt = `Current Scene JSON:\n\`\`\`json\n${JSON.stringify(
    sanitized,
    null,
    2
  )}\n\`\`\`\n\nUser request: ${message}\nReturn complete valid Scene v2 JSON inside \`\`\`json.`;

  let fullText = '';
  const emit = (t) => {
    if (!t) return;
    fullText += t;
    onDelta?.(t);
  };

  try {
    const imgMatch = previewDataUrl?.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);

    if (provider === 'gemini-api') {
      const m = model || 'gemini-2.5-flash';
      onStatus?.(`Chiamata diretta Gemini (${m})...`);
      const parts = [{ text: userPrompt }];
      if (imgMatch) parts.unshift({ inlineData: { mimeType: imgMatch[1], data: imgMatch[2] } });
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          m
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sysPrompt }] },
            contents: [{ role: 'user', parts }],
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
      const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
      emit(text);
      onDone?.({ fullText, extractedScene: extractClientSceneJson(fullText, currentScene) });
      return;
    }

    if (provider === 'anthropic-api') {
      const m = model || 'claude-sonnet-4-20250514';
      onStatus?.(`Chiamata diretta Claude (${m})...`);
      const content = [];
      if (imgMatch) {
        content.push({
          type: 'image',
          source: { type: 'base64', media_type: imgMatch[1], data: imgMatch[2] },
        });
      }
      content.push({ type: 'text', text: userPrompt });
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        signal,
        body: JSON.stringify({
          model: m,
          max_tokens: 4096,
          system: sysPrompt,
          messages: [{ role: 'user', content }],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || `Anthropic HTTP ${res.status}`);
      const text = data?.content?.map((b) => b.text || '').join('') || '';
      emit(text);
      onDone?.({ fullText, extractedScene: extractClientSceneJson(fullText, currentScene) });
      return;
    }

    const root = (baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
    const url = root.endsWith('/chat/completions') ? root : `${root}/chat/completions`;
    const m = model || 'gpt-4.1';
    onStatus?.(`Chiamata diretta API (${m})...`);
    const headers = { 'Content-Type': 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    const userContent = previewDataUrl
      ? [
          { type: 'text', text: userPrompt },
          { type: 'image_url', image_url: { url: previewDataUrl } },
        ]
      : userPrompt;
    const res = await fetch(url, {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({
        model: m,
        messages: [
          { role: 'system', content: sysPrompt },
          { role: 'user', content: userContent },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || `API HTTP ${res.status}`);
    const text = data?.choices?.[0]?.message?.content || '';
    emit(text);
    onDone?.({ fullText, extractedScene: extractClientSceneJson(fullText, currentScene) });
  } catch (err) {
    if (err.name === 'AbortError') {
      onDone?.({ fullText, extractedScene: null });
      return;
    }
    onError?.(err.message || 'Errore chiamata API diretta');
  }
}

export async function streamAiChat({
  bridgeOnline,
  bridgeUrl,
  payload,
  signal,
  onStatus,
  onSession,
  onDelta,
  onDone,
  onError,
}) {
  if (payload.mode === 'api' && !bridgeOnline) {
    await streamBrowserDirectApi({
      ...payload,
      signal,
      onStatus,
      onDelta,
      onDone,
      onError,
    });
    return;
  }

  const res = await fetch(resolveApiUrl(bridgeUrl, '/api/ai/chat'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    let errMsg = `Bridge HTTP ${res.status}`;
    try {
      const json = await res.json();
      if (json.error) errMsg = json.error;
    } catch {}
    throw new Error(errMsg);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const processBlock = (block) => {
    const lines = block.split(/\r?\n/);
    let eventName = 'message';
    const dataLines = [];
    for (const line of lines) {
      if (line.startsWith('event:')) eventName = line.slice(6).trim();
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
    }
    if (!dataLines.length) return;
    let parsed;
    try {
      parsed = JSON.parse(dataLines.join('\n'));
    } catch {
      return;
    }

    if (eventName === 'status') onStatus?.(parsed.text);
    else if (eventName === 'session') onSession?.(parsed.sessionId);
    else if (eventName === 'delta') onDelta?.(parsed.text);
    else if (eventName === 'done') onDone?.(parsed);
    else if (eventName === 'error') onError?.(parsed.error);
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf('\n\n')) !== -1) {
      const block = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      if (block.trim()) processBlock(block);
    }
  }
  if (buffer.trim()) processBlock(buffer);
}
