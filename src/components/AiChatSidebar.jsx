import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Camera,
  Check,
  Code2,
  Plug,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Zap,
} from 'lucide-react';
import { streamAiChat } from '../services/bridgeApi';

const DEFAULT_PROVIDERS = {
  antigravity: {
    id: 'antigravity',
    name: 'Antigravity',
    command: 'agy',
    badge: 'Google Account',
    status: 'offline',
    installed: false,
    models: [
      { id: '', label: 'Default (Account)' },
      { id: 'pro', label: 'Pro' },
      { id: 'flash', label: 'Flash' },
    ],
  },
  claude: {
    id: 'claude',
    name: 'Claude Code',
    command: 'claude',
    badge: 'Claude Pro/Max',
    status: 'offline',
    installed: false,
    models: [
      { id: '', label: 'Default (Account)' },
      { id: 'sonnet', label: 'Sonnet' },
      { id: 'opus', label: 'Opus' },
      { id: 'haiku', label: 'Haiku' },
    ],
  },
  codex: {
    id: 'codex',
    name: 'Codex',
    command: 'codex',
    badge: 'ChatGPT / Codex',
    status: 'offline',
    installed: false,
    models: [
      { id: '', label: 'Default (Account)' },
      { id: 'gpt-5.4', label: 'GPT-5.4' },
      { id: 'gpt-5.3-codex', label: 'GPT-5.3 Codex' },
      { id: 'o4-mini', label: 'o4-mini' },
    ],
  },
};

const QUICK_PROMPTS = [
  {
    label: '✨ Più Glow & Contrasto',
    prompt:
      'Migliora il contrasto, aggiungi rim-light più forti dietro i personaggi e rendi il titolo ancora più d’impatto stile top Roblox Simulator.',
  },
  {
    label: '🐉 Tema Lava & Drago',
    prompt:
      'Trasforma la thumbnail in un tema vulcano/lava infuocato con un drago mitico gigante, scintille di fuoco e titolo "LAVA UPDATE!" in oro/fuoco.',
  },
  {
    label: '⚡ Fulmini Anime PvP',
    prompt:
      'Crea una thumbnail stile Roblox Anime Battlegrounds con energia viola e ciano, fulmini elettrici, speedlines e scritta gigante "AWAKENED!".',
  },
  {
    label: '📱 Ottimizza per Mobile',
    prompt:
      'Rendi gli elementi principali più grandi e centrati e aumenta la dimensione del titolo così resta leggibilissimo anche in piccolo sul feed mobile di Roblox.',
  },
];

function stripCodeBlocksForPreview(text) {
  if (!text) return '';
  return text.replace(/```[\s\S]*?```/g, '').trim();
}

export function AiChatSidebar({
  bridgeOnline,
  bridgeUrl,
  providers: liveProviders,
  onRefreshBridge,
  onOpenBridgeModal,
  currentCode,
  preset,
  onApplyCode,
  capturePreview,
  pendingPrompt,
  onClearPendingPrompt,
}) {
  const providers = liveProviders || DEFAULT_PROVIDERS;
  const [selectedProvider, setSelectedProvider] = useState('claude');
  const [modelsByProvider, setModelsByProvider] = useState({
    antigravity: '',
    claude: '',
    codex: '',
  });
  const [sessionsByProvider, setSessionsByProvider] = useState({
    antigravity: null,
    claude: null,
    codex: null,
  });
  const [useAccountUsage, setUseAccountUsage] = useState(true);
  const [autoApply, setAutoApply] = useState(true);
  const [attachPreview, setAttachPreview] = useState(false);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');

  const abortRef = useRef(null);
  const endRef = useRef(null);
  const didAutoPickRef = useRef(false);

  // Automatically pick the first installed/ready CLI when bridge connects
  useEffect(() => {
    if (didAutoPickRef.current || !liveProviders) return;
    const order = ['antigravity', 'claude', 'codex'];
    const ready = order.find((id) => liveProviders[id]?.status === 'ready');
    const installed = order.find((id) => liveProviders[id]?.installed);
    if (ready || installed) {
      setSelectedProvider(ready || installed);
      didAutoPickRef.current = true;
    }
  }, [liveProviders]);

  // Accept external injected prompts (e.g. "Fix Error with AI" or Roblox Avatar Picker)
  useEffect(() => {
    if (pendingPrompt) {
      setInput(pendingPrompt);
      onClearPendingPrompt?.();
    }
  }, [pendingPrompt, onClearPendingPrompt]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveStatus]);

  const activeProvider = providers[selectedProvider] || DEFAULT_PROVIDERS[selectedProvider];
  const activeModel = modelsByProvider[selectedProvider] || '';
  const activeSession = sessionsByProvider[selectedProvider] || null;

  const stopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setLiveStatus('');
  };

  const resetSession = () => {
    setSessionsByProvider((prev) => ({ ...prev, [selectedProvider]: null }));
    setMessages([]);
  };

  const sendMessage = async (overrideText) => {
    const text = (overrideText ?? input).trim();
    if (!text || isStreaming) return;

    if (!bridgeOnline) {
      onOpenBridgeModal?.();
      return;
    }

    setInput('');
    const userMsgId = `u-${Date.now()}`;
    const botMsgId = `a-${Date.now() + 1}`;

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: 'user', text, provider: selectedProvider },
      {
        id: botMsgId,
        role: 'assistant',
        text: '',
        extractedCode: null,
        applied: false,
        provider: selectedProvider,
        streaming: true,
      },
    ]);

    setIsStreaming(true);
    setLiveStatus(`Connessione a ${activeProvider.name}...`);

    let previewDataUrl = null;
    if (attachPreview && capturePreview) {
      setLiveStatus('Cattura anteprima canvas...');
      previewDataUrl = await capturePreview();
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamAiChat({
        bridgeUrl,
        signal: controller.signal,
        payload: {
          provider: selectedProvider,
          message: text,
          currentCode,
          preset,
          model: activeModel,
          sessionId: activeSession,
          useAccountUsage,
          previewDataUrl,
          syncWorkspace: true,
        },
        onStatus: (statusText) => setLiveStatus(statusText),
        onSession: (sid) => {
          setSessionsByProvider((prev) => ({ ...prev, [selectedProvider]: sid }));
        },
        onDelta: (delta) => {
          setLiveStatus('');
          setMessages((prev) =>
            prev.map((m) => (m.id === botMsgId ? { ...m, text: m.text + delta } : m))
          );
        },
        onDone: ({ fullText, extractedCode, sessionId }) => {
          if (sessionId) {
            setSessionsByProvider((prev) => ({ ...prev, [selectedProvider]: sessionId }));
          }
          let applied = false;
          if (extractedCode && autoApply) {
            onApplyCode?.(extractedCode, `${activeProvider.name} AI`);
            applied = true;
          }
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsgId
                ? {
                    ...m,
                    text: fullText || m.text,
                    extractedCode: extractedCode || null,
                    applied,
                    streaming: false,
                  }
                : m
            )
          );
        },
        onError: (errText) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsgId
                ? { ...m, error: errText, streaming: false }
                : m
            )
          );
        },
      });
    } catch (err) {
      if (err.name !== 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMsgId
              ? { ...m, error: err.message || 'Errore di connessione al Local Bridge', streaming: false }
              : m
          )
        );
      } else {
        setMessages((prev) =>
          prev.map((m) => (m.id === botMsgId ? { ...m, streaming: false } : m))
        );
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
      setLiveStatus('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const renderDotClass = (p) => {
    if (!bridgeOnline || !p?.installed) return 'dot-off';
    if (p.status === 'ready') return 'dot-ready';
    return 'dot-warn';
  };

  return (
    <aside className="chat-sidebar">
      <div className="chat-header">
        <div className="chat-title-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Sparkles size={16} color="#00d2ff" />
            <span style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: 14.5 }}>
              AI Thumbnail Copilot
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              className="btn btn-ghost btn-icon"
              style={{ width: 28, height: 28 }}
              onClick={onRefreshBridge}
              title="Rileva di nuovo Antigravity, Claude Code e Codex"
            >
              <RefreshCw size={13} />
            </button>
            <button
              className="btn btn-ghost btn-icon"
              style={{ width: 28, height: 28 }}
              onClick={resetSession}
              title="Nuova conversazione AI"
            >
              <RotateCcw size={13} />
            </button>
          </div>
        </div>

        {/* 3 CLI Provider Cards */}
        <div className="provider-grid">
          {['antigravity', 'claude', 'codex'].map((id) => {
            const p = providers[id] || DEFAULT_PROVIDERS[id];
            const isSelected = selectedProvider === id;
            const subLabel = !bridgeOnline
              ? 'Bridge offline'
              : !p.installed
              ? 'Non installata'
              : p.status === 'ready'
              ? p.badge
              : 'Login richiesto';
            return (
              <button
                key={id}
                className={`provider-card ${isSelected ? 'selected' : ''}`}
                onClick={() => setSelectedProvider(id)}
                title={p.authDetail || p.description}
              >
                <div className="provider-top">
                  <span>{p.name}</span>
                  <span className={`status-dot ${renderDotClass(p)}`} />
                </div>
                <span className="provider-sub">{subLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Account Usage + Model Selector */}
        <div className="chat-controls-row">
          <button
            className={`usage-badge ${useAccountUsage ? '' : 'off'}`}
            onClick={() => setUseAccountUsage((v) => !v)}
            title="Quando attivo, ignora le API key d'ambiente e usa l'abbonamento del tuo account CLI (Antigravity / Claude Pro / ChatGPT Plus)."
          >
            <ShieldCheck size={12} />
            {useAccountUsage ? 'Account Usage (No API Key)' : 'Usa Env / API Key'}
          </button>

          <select
            className="select-pill"
            style={{ height: 26, fontSize: 11.5, padding: '0 7px' }}
            value={activeModel}
            onChange={(e) =>
              setModelsByProvider((prev) => ({
                ...prev,
                [selectedProvider]: e.target.value,
              }))
            }
          >
            {(activeProvider.models || [{ id: '', label: 'Default' }]).map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        {/* Warning if Bridge Offline or CLI not installed */}
        {!bridgeOnline ? (
          <div className="warn-banner" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span>Local Bridge non connesso. Avvialo per usare il tuo account AI.</span>
            <button
              className="btn btn-gold"
              style={{ height: 26, fontSize: 11, padding: '0 8px', flexShrink: 0 }}
              onClick={onOpenBridgeModal}
            >
              <Plug size={12} /> Connetti
            </button>
          </div>
        ) : !activeProvider.installed ? (
          <div className="warn-banner">
            <strong>{activeProvider.name}</strong> (<code>{activeProvider.command}</code>) non è
            stata rilevata nel PATH. {activeProvider.installHint}. Puoi comunque usare subito un
            altro provider con pallino verde!
          </div>
        ) : activeProvider.status === 'login_required' ? (
          <div className="warn-banner">
            <strong>{activeProvider.name}</strong> trovata ma non autenticata:{' '}
            {activeProvider.authDetail}
          </div>
        ) : null}
      </div>

      {/* Chat Stream */}
      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="chat-empty">
            <Bot size={26} color="#00d2ff" />
            <h3>Crea Thumbnail Roblox con {activeProvider.name}</h3>
            <p>
              Scrivi l’idea del tuo gioco o chiedi modifiche al volo. La chat si collega alla tua
              CLI locale (<code>{activeProvider.command}</code>) usando il tuo abbonamento e
              aggiorna la thumbnail in tempo reale.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="msg-bubble msg-user">
                  {msg.text}
                </div>
              );
            }
            const summaryText = stripCodeBlocksForPreview(msg.text);
            return (
              <div
                key={msg.id}
                className={`msg-bubble msg-assistant ${msg.error ? 'msg-error' : ''}`}
              >
                <div className="msg-meta">
                  <span style={{ fontWeight: 600, color: '#cbd5e1' }}>
                    {providers[msg.provider]?.name || msg.provider}
                  </span>
                  {msg.streaming && <span style={{ color: '#00d2ff' }}>Generazione...</span>}
                </div>

                {msg.error ? (
                  <div>{msg.error}</div>
                ) : (
                  <>
                    <div>
                      {summaryText ||
                        (msg.streaming
                          ? liveStatus || 'Scrittura codice thumbnail...'
                          : 'Codice thumbnail generato.')}
                    </div>

                    {msg.extractedCode && (
                      <div className="msg-code-pill">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <Code2 size={14} color="#00d2ff" />
                          {msg.applied ? (
                            <span style={{ color: '#4ade80' }}>Applicato al canvas</span>
                          ) : (
                            <span>Codice pronto ({msg.extractedCode.length} char)</span>
                          )}
                        </span>
                        <button
                          className="btn btn-primary"
                          style={{ height: 25, fontSize: 11, padding: '0 9px' }}
                          onClick={() =>
                            onApplyCode?.(
                              msg.extractedCode,
                              `${providers[msg.provider]?.name || 'AI'} version`
                            )
                          }
                        >
                          {msg.applied ? <Check size={12} /> : <Zap size={12} />}
                          {msg.applied ? 'Riapplica' : 'Applica'}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })
        )}

        {isStreaming && liveStatus && (
          <div style={{ fontSize: 11.5, color: '#7ee8ff', padding: '0 4px' }}>
            ● {liveStatus}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Roblox Prompt Chips */}
      <div className="quick-chips">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q.label}
            className="quick-chip"
            disabled={isStreaming}
            onClick={() => sendMessage(q.prompt)}
          >
            {q.label}
          </button>
        ))}
      </div>

      {/* Composer */}
      <div className="chat-composer">
        <div className="composer-box">
          <textarea
            className="composer-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Chiedi a ${activeProvider.name} (es. "Crea una thumbnail per un Brainrot Tycoon con fulmini oro")...`}
            rows={2}
          />
          {isStreaming ? (
            <button
              className="btn"
              style={{
                background: 'rgba(239,68,68,0.2)',
                borderColor: 'rgba(239,68,68,0.5)',
                color: '#fca5a5',
              }}
              onClick={stopGeneration}
              title="Ferma generazione"
            >
              <Square size={13} /> Stop
            </button>
          ) : (
            <button
              className="btn btn-primary"
              disabled={!input.trim()}
              onClick={() => sendMessage()}
              title="Invia prompt (Invio)"
            >
              <Send size={13} />
            </button>
          )}
        </div>

        <div className="composer-footer">
          <label className="toggle-inline">
            <input
              type="checkbox"
              checked={autoApply}
              onChange={(e) => setAutoApply(e.target.checked)}
            />
            <span>Auto-applica codice</span>
          </label>

          <label
            className="toggle-inline"
            title="Salva lo screenshot corrente della thumbnail e lo allega al prompt (ideale per Codex vision e sessioni workspace)"
          >
            <input
              type="checkbox"
              checked={attachPreview}
              onChange={(e) => setAttachPreview(e.target.checked)}
            />
            <Camera size={12} />
            <span>Allega anteprima</span>
          </label>
        </div>
      </div>
    </aside>
  );
}
