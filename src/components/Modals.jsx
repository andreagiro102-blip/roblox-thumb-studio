import React, { useState } from 'react';
import { Check, Code2, ExternalLink, Plug, RefreshCw, Search, Sparkles, User, X } from 'lucide-react';
import { TEMPLATES } from '../engine/templates';
import { PRESETS } from '../engine/presets';
import { lookupRobloxAvatar } from '../services/bridgeApi';

export function TemplatesModal({ open, onClose, onSelect }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Template Roblox Pronti all’Uso</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">
          <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>
            Scegli una base professionale e poi modificala con la chat AI (Antigravity, Claude Code
            o Codex) o direttamente nel codice.
          </p>
          <div className="template-grid">
            {TEMPLATES.map((tpl) => {
              const preset = PRESETS.find((p) => p.id === tpl.presetId) || PRESETS[0];
              return (
                <button
                  key={tpl.id}
                  className="template-item"
                  onClick={() => {
                    onSelect(tpl);
                    onClose();
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: 99,
                        background: `${tpl.accent}24`,
                        color: tpl.accent,
                        border: `1px solid ${tpl.accent}66`,
                      }}
                    >
                      {tpl.category}
                    </span>
                    <span style={{ fontSize: 11, color: '#64748b' }}>{preset.shortLabel}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{tpl.name}</div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
                    {preset.label} • Pronto per export PNG
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RobloxAvatarModal({
  open,
  onClose,
  bridgeOnline,
  bridgeUrl,
  onInsertSnippet,
  onUseInChat,
}) {
  const [username, setUsername] = useState('Roblox');
  const [avatarType, setAvatarType] = useState('full');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  if (!open) return null;

  const handleLookup = async (e) => {
    e?.preventDefault();
    if (!username.trim()) return;
    setLoading(true);
    setError('');
    try {
      const data = await lookupRobloxAvatar(bridgeUrl, username.trim(), avatarType);
      setResult(data);
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const snippet = result
    ? `\n<img src="${result.proxiedUrl}" alt="${result.name}" class="rbx-glow-cyan" style="position:absolute;right:120px;bottom:40px;height:780px;object-fit:contain;z-index:18;" />\n`
    : '';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <User size={16} color="#00d2ff" /> Importa Avatar Roblox Reale
          </h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {!bridgeOnline && (
            <div className="warn-banner">
              Serve il Local Bridge attivo per caricare gli avatar reali dall’API ufficiale Roblox
              senza errori CORS (e permettere l’export PNG lossless).
            </div>
          )}

          <form onSubmit={handleLookup} style={{ display: 'flex', gap: 8 }}>
            <input
              className="input-field"
              style={{ flex: 1 }}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username o User ID Roblox (es. Builderman, Roblox...)"
            />
            <select
              className="select-pill"
              style={{ height: 36 }}
              value={avatarType}
              onChange={(e) => setAvatarType(e.target.value)}
            >
              <option value="full">Corpo intero</option>
              <option value="bust">Busto</option>
              <option value="headshot">Headshot</option>
            </select>
            <button className="btn btn-primary" style={{ height: 36 }} disabled={loading || !bridgeOnline}>
              <Search size={14} /> {loading ? '...' : 'Cerca'}
            </button>
          </form>

          {error && <div className="warn-banner" style={{ color: '#fca5a5', borderColor: '#ef4444' }}>{error}</div>}

          {result && (
            <div
              style={{
                display: 'flex',
                gap: 16,
                alignItems: 'center',
                padding: 14,
                borderRadius: 12,
                background: '#0a0d14',
                border: '1px solid var(--border)',
              }}
            >
              <img
                src={result.proxiedUrl}
                alt={result.name}
                style={{
                  width: 140,
                  height: 140,
                  objectFit: 'contain',
                  borderRadius: 10,
                  background: 'radial-gradient(circle, rgba(0,210,255,0.2), transparent)',
                }}
              />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>
                  {result.displayName || result.name}{' '}
                  <span style={{ color: '#64748b', fontSize: 12 }}>#{result.id}</span>
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  Proxy locale CORS-safe pronto per render & export PNG ad alta risoluzione.
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      onInsertSnippet(snippet);
                      onClose();
                    }}
                  >
                    <Code2 size={13} /> Inserisci nel Codice
                  </button>
                  <button
                    className="btn"
                    onClick={() => {
                      onUseInChat(
                        `Inserisci l'avatar reale di Roblox "${result.name}" usando RbxThumb.avatar('${result.name}', { type: '${avatarType}', size: 720 }) in primo piano con rim-light ciano e integra bene lo sfondo!`
                      );
                      onClose();
                    }}
                  >
                    <Sparkles size={13} /> Usa in Chat AI
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function BridgeModal({
  open,
  onClose,
  bridgeOnline,
  bridgeUrl,
  providers,
  onSaveBridgeUrl,
  onRefresh,
}) {
  const [urlInput, setUrlInput] = useState(bridgeUrl || 'http://127.0.0.1:3847');

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Plug size={16} color={bridgeOnline ? '#22c55e' : '#ffb800'} />
            Connessione Local AI Bridge (Antigravity • Claude Code • Codex)
          </h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.55 }}>
            I browser web (incluso <strong>GitHub Pages</strong>) non possono lanciare programmi
            locali direttamente. Avviando il <strong>Local Bridge</strong> sul tuo PC, questa web
            app si collega automaticamente alle CLI autenticate di{' '}
            <strong>Antigravity, Claude Code e Codex</strong> usando il <strong>tuo abbonamento</strong>{' '}
            (zero API key da pagare a consumo).
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              className="input-field"
              style={{ flex: 1 }}
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="http://127.0.0.1:3847 (vuoto per stesso host)"
            />
            <button
              className="btn btn-primary"
              style={{ height: 36 }}
              onClick={() => onSaveBridgeUrl(urlInput)}
            >
              <Check size={14} /> Salva & Testa
            </button>
            <button className="btn btn-icon" style={{ height: 36, width: 36 }} onClick={onRefresh}>
              <RefreshCw size={14} />
            </button>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: '#94a3b8' }}>
              Avvio rapido del Bridge sul tuo PC:
            </div>
            <div className="code-block-mini">
              npm run dev &nbsp;&nbsp;&nbsp;&nbsp;# Avvia Web App + Local AI Bridge insieme
              <br />
              npm run bridge &nbsp;# Avvia solo il Local Bridge su http://127.0.0.1:3847 (per GitHub Pages)
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: '#94a3b8' }}>
              Stato CLI Rilevate:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {providers ? (
                Object.values(providers).map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '9px 12px',
                      borderRadius: 10,
                      background: '#0a0d14',
                      border: '1px solid var(--border)',
                      fontSize: 12.5,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                      <span
                        className={`status-dot ${
                          p.status === 'ready'
                            ? 'dot-ready'
                            : p.installed
                            ? 'dot-warn'
                            : 'dot-off'
                        }`}
                      />
                      <div>
                        <strong>{p.name}</strong>{' '}
                        <code style={{ color: '#7ee8ff', fontSize: 11.5 }}>{p.command}</code>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>
                          {p.installed ? p.authDetail || p.version : p.installHint}
                        </div>
                      </div>
                    </div>
                    {!p.installed && p.installUrl && (
                      <a
                        href={p.installUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn"
                        style={{ height: 27, fontSize: 11.5, textDecoration: 'none' }}
                      >
                        Docs <ExternalLink size={11} />
                      </a>
                    )}
                  </div>
                ))
              ) : (
                <div className="warn-banner">
                  Bridge non raggiungibile su <code>{bridgeUrl || 'same-origin'}</code>.
                </div>
              )}
            </div>
          </div>

          <div
            style={{
              padding: 12,
              borderRadius: 10,
              background: 'rgba(0, 210, 255, 0.08)',
              border: '1px solid rgba(0, 210, 255, 0.25)',
              fontSize: 12,
              lineHeight: 1.5,
            }}
          >
            <strong>Modalità Agente Esterno (Hot-Reload):</strong> Puoi anche aprire questa cartella
            direttamente in Antigravity, Claude Code o Codex da terminale e chiedere all’AI di
            modificare <code>thumbnails/active.html</code>. Il file <code>AGENTS.md</code> guida
            l’AI automaticamente e il canvas si aggiorna in diretta!
          </div>
        </div>
      </div>
    </div>
  );
}
