const STORAGE_KEY = 'bloxthumb.bridgeUrl';
const DEFAULT_LOCAL_BRIDGE = 'http://127.0.0.1:3847';

export function getInitialBridgeUrl() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return saved;
  // When running on localhost via Vite dev or Express serve-dist, use same-origin proxy ('')
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    return '';
  }
  // When hosted on GitHub Pages or another domain, auto-connect to local companion bridge!
  return DEFAULT_LOCAL_BRIDGE;
}

export function saveBridgeUrl(url) {
  const cleaned = (url || '').trim().replace(/\/$/, '');
  if (!cleaned) {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY, cleaned);
  }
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

export async function fetchActiveWorkspace(bridgeUrl) {
  const res = await fetch(resolveApiUrl(bridgeUrl, '/api/workspace/active'));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

export async function saveActiveWorkspace(bridgeUrl, code) {
  const res = await fetch(resolveApiUrl(bridgeUrl, '/api/workspace/active'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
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
    throw new Error(data.error || 'Impossibile trovare utente Roblox');
  }
  return {
    ...data,
    proxiedUrl: resolveApiUrl(
      bridgeUrl,
      `/api/roblox/avatar?user=${encodeURIComponent(username)}&type=${encodeURIComponent(type)}&size=720`
    ),
  };
}

export function subscribeWorkspaceWatch(bridgeUrl, onUpdate) {
  const url = resolveApiUrl(bridgeUrl, '/api/workspace/watch');
  const source = new EventSource(url);
  source.addEventListener('file_updated', (e) => {
    try {
      const payload = JSON.parse(e.data);
      onUpdate?.(payload);
    } catch {
      // ignore parse errors
    }
  });
  return () => source.close();
}

export async function streamAiChat({
  bridgeUrl,
  payload,
  signal,
  onStatus,
  onSession,
  onDelta,
  onDone,
  onError,
}) {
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
  let currentEvent = 'message';

  const processBlock = (block) => {
    const lines = block.split(/\r?\n/);
    let eventName = 'message';
    const dataLines = [];
    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (!dataLines.length) return;
    currentEvent = eventName;
    let parsed;
    try {
      parsed = JSON.parse(dataLines.join('\n'));
    } catch {
      return;
    }

    if (currentEvent === 'status') onStatus?.(parsed.text);
    else if (currentEvent === 'session') onSession?.(parsed.sessionId);
    else if (currentEvent === 'delta') onDelta?.(parsed.text);
    else if (currentEvent === 'done') onDone?.(parsed);
    else if (currentEvent === 'error') onError?.(parsed.error);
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
  if (buffer.trim()) {
    processBlock(buffer);
  }
}
