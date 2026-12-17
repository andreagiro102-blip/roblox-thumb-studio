// Direct API Key streaming handlers for Gemini, Anthropic Claude, OpenAI, and OpenAI-Compatible endpoints.
// Keys are supplied per-request from the user's client storage and never stored on disk.

function parseBase64DataUrl(dataUrl) {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

async function readSseLines(response, onLine) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, idx).replace(/\r$/, '');
      buffer = buffer.slice(idx + 1);
      onLine(line);
    }
  }
  if (buffer.trim()) onLine(buffer.trim());
}

export async function runDirectApiStream({
  provider, // 'gemini-api' | 'anthropic-api' | 'openai-api' | 'custom-api'
  apiKey,
  baseUrl,
  model,
  systemPrompt,
  userPrompt,
  previewDataUrl,
  signal,
  onDelta,
  onStatus,
  onDone,
  onError,
}) {
  if (!apiKey && provider !== 'custom-api') {
    onError('Inserisci la tua API Key nelle impostazioni AI prima di inviare.');
    return;
  }

  let fullText = '';
  const emit = (chunk) => {
    if (!chunk) return;
    fullText += chunk;
    onDelta?.(chunk);
  };

  try {
    const img = parseBase64DataUrl(previewDataUrl);

    if (provider === 'gemini-api') {
      const targetModel = model || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        targetModel
      )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;
      onStatus?.(`Connessione a Gemini API (${targetModel})...`);

      const parts = [{ text: userPrompt }];
      if (img) {
        parts.unshift({ inlineData: { mimeType: img.mimeType, data: img.data } });
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts }],
          generationConfig: { temperature: 0.7 },
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Gemini API ${res.status}: ${errBody.slice(0, 320)}`);
      }

      await readSseLines(res, (line) => {
        if (!line.startsWith('data:')) return;
        const raw = line.slice(5).trim();
        if (!raw || raw === '[DONE]') return;
        try {
          const json = JSON.parse(raw);
          const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('');
          if (text) emit(text);
        } catch {}
      });

      onDone?.({ fullText });
      return;
    }

    if (provider === 'anthropic-api') {
      const targetModel = model || 'claude-sonnet-4-20250514';
      const url = (baseUrl || 'https://api.anthropic.com').replace(/\/$/, '') + '/v1/messages';
      onStatus?.(`Connessione a Claude API (${targetModel})...`);

      const content = [];
      if (img) {
        content.push({
          type: 'image',
          source: { type: 'base64', media_type: img.mimeType, data: img.data },
        });
      }
      content.push({ type: 'text', text: userPrompt });

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        signal,
        body: JSON.stringify({
          model: targetModel,
          max_tokens: 4096,
          stream: true,
          system: systemPrompt,
          messages: [{ role: 'user', content }],
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Anthropic API ${res.status}: ${errBody.slice(0, 320)}`);
      }

      await readSseLines(res, (line) => {
        if (!line.startsWith('data:')) return;
        const raw = line.slice(5).trim();
        if (!raw || raw === '[DONE]') return;
        try {
          const json = JSON.parse(raw);
          if (json.type === 'content_block_delta' && json.delta?.text) {
            emit(json.delta.text);
          }
        } catch {}
      });

      onDone?.({ fullText });
      return;
    }

    // OpenAI API or OpenAI-compatible Custom Endpoint (OpenRouter, Groq, Ollama, LM Studio)
    const targetModel = model || (provider === 'custom-api' ? 'gpt-4o-mini' : 'gpt-4.1');
    const root = (baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
    const url = root.endsWith('/chat/completions') ? root : `${root}/chat/completions`;
    onStatus?.(`Connessione a ${provider === 'custom-api' ? 'Custom API' : 'OpenAI API'} (${targetModel})...`);

    const userContent = img
      ? [
          { type: 'text', text: userPrompt },
          { type: 'image_url', image_url: { url: previewDataUrl } },
        ]
      : userPrompt;

    const headers = { 'Content-Type': 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const res = await fetch(url, {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({
        model: targetModel,
        stream: true,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`API ${res.status}: ${errBody.slice(0, 320)}`);
    }

    await readSseLines(res, (line) => {
      if (!line.startsWith('data:')) return;
      const raw = line.slice(5).trim();
      if (!raw || raw === '[DONE]') return;
      try {
        const json = JSON.parse(raw);
        const delta = json?.choices?.[0]?.delta?.content;
        if (delta) emit(delta);
      } catch {}
    });

    onDone?.({ fullText });
  } catch (err) {
    if (err.name === 'AbortError') {
      onDone?.({ fullText });
      return;
    }
    onError?.(err.message || 'Errore chiamata API');
  }
}
