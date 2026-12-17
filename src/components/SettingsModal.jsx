import React, { useState } from 'react';
import { Check, KeyRound, RefreshCw, Terminal, X } from 'lucide-react';

export function SettingsModal({
  open,
  initialTab = 'keys',
  onClose,
  bridgeOnline,
  bridgeUrl,
  cliProviders,
  apiConfig,
  onSaveApiConfig,
  onSaveBridgeUrl,
  onRefreshBridge,
}) {
  const [tab, setTab] = useState(initialTab);
  const [urlInput, setUrlInput] = useState(bridgeUrl || 'http://127.0.0.1:3847');

  if (!open) return null;

  const updateKeyField = (providerId, patch) => {
    onSaveApiConfig({
      ...apiConfig,
      [providerId]: { ...apiConfig[providerId], ...patch },
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>Impostazioni AI (API Keys & Account CLI)</span>
          <button className="icon-btn" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="panel-tabs">
          <button
            className={`panel-tab ${tab === 'keys' ? 'active' : ''}`}
            onClick={() => setTab('keys')}
          >
            <KeyRound size={13} /> API Keys (Dirette)
          </button>
          <button
            className={`panel-tab ${tab === 'bridge' ? 'active' : ''}`}
            onClick={() => setTab('bridge')}
          >
            <Terminal size={13} /> Account CLI Bridge
          </button>
        </div>

        <div className="modal-body">
          {tab === 'keys' ? (
            <>
              <div style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Le chiavi vengono salvate <strong>solo nel localStorage del tuo browser</strong>.
                Funzionano sia in locale tramite proxy che direttamente da GitHub Pages senza bridge.
              </div>

              {Object.entries(apiConfig).map(([id, cfg]) => (
                <div
                  key={id}
                  style={{
                    padding: 10,
                    borderRadius: 6,
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                    <span>{cfg.label}</span>
                    <span style={{ fontSize: 10.5, color: cfg.apiKey ? '#4ade80' : 'var(--text-muted)' }}>
                      {cfg.apiKey ? 'Configurata' : 'Non impostata'}
                    </span>
                  </div>
                  <div className="prop-grid-2">
                    <div className="prop-field">
                      <label>API Key</label>
                      <input
                        type="password"
                        className="field-input"
                        value={cfg.apiKey || ''}
                        placeholder="sk-... / AIza..."
                        onChange={(e) => updateKeyField(id, { apiKey: e.target.value })}
                      />
                    </div>
                    <div className="prop-field">
                      <label>Modello</label>
                      <input
                        className="field-input"
                        value={cfg.model || ''}
                        onChange={(e) => updateKeyField(id, { model: e.target.value })}
                      />
                    </div>
                  </div>
                  {(id === 'custom-api' || id === 'openai-api') && (
                    <div className="prop-field">
                      <label>Base URL</label>
                      <input
                        className="field-input"
                        value={cfg.baseUrl || ''}
                        placeholder="https://api.openai.com/v1"
                        onChange={(e) => updateKeyField(id, { baseUrl: e.target.value })}
                      />
                    </div>
                  )}
                </div>
              ))}
            </>
          ) : (
            <>
              <div style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Collega il Local Bridge per usare gli abbonamenti dei tuoi account{' '}
                <strong>Antigravity</strong>, <strong>Claude Code</strong> e <strong>Codex</strong>,
                caricare avatar Roblox reali senza CORS e abilitare l’hot-reload di{' '}
                <code>thumbnails/active.scene.json</code>.
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  className="field-input"
                  style={{ flex: 1 }}
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="http://127.0.0.1:3847"
                />
                <button
                  className="btn btn-primary"
                  onClick={() => onSaveBridgeUrl(urlInput)}
                >
                  <Check size={12} /> Testa
                </button>
                <button className="btn btn-outline" onClick={onRefreshBridge}>
                  <RefreshCw size={12} />
                </button>
              </div>

              <div
                style={{
                  padding: 9,
                  borderRadius: 6,
                  background: '#111114',
                  border: '1px solid var(--border)',
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: 11,
                  color: '#d4d4d8',
                }}
              >
                npm run dev &nbsp;&nbsp;&nbsp;&nbsp;# Web App + Local Bridge
                <br />
                npm run bridge &nbsp;# Solo Bridge locale per GitHub Pages
              </div>

              {cliProviders ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {Object.values(cliProviders).map((p) => (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        borderRadius: 6,
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          className={`dot ${
                            p.status === 'ready'
                              ? 'dot-ok'
                              : p.installed
                              ? 'dot-warn'
                              : 'dot-off'
                          }`}
                        />
                        <div>
                          <strong>{p.name}</strong>{' '}
                          <code style={{ color: 'var(--text-muted)' }}>({p.command})</code>
                          <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                            {p.installed ? p.authDetail || p.version : p.installHint}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="notice-box">
                  Bridge non connesso ({bridgeOnline ? 'online' : 'offline'}).
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
