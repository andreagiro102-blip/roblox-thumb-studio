import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, KeyRound, RefreshCw, Terminal, X } from 'lucide-react';

function CopyCmd({ label, hint, code }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div className="agent-snippet">
      <div className="agent-snippet-head">
        <span>
          <strong>{label}</strong>
          {hint ? <span style={{ color: 'var(--text-muted)', marginLeft: 6 }}>{hint}</span> : null}
        </span>
        <button className="btn" style={{ height: 22, padding: '0 6px', fontSize: 10.5 }} onClick={handleCopy}>
          {copied ? <Check size={11} /> : <Copy size={11} />} {copied ? 'Copiato' : 'Copia'}
        </button>
      </div>
      <pre className="agent-code">{code}</pre>
    </div>
  );
}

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
  const [installOs, setInstallOs] = useState('win'); // 'win' | 'unix' | 'global' | 'docker' | 'web'
  const [urlInput, setUrlInput] = useState(bridgeUrl || 'http://127.0.0.1:3847');

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    setUrlInput(bridgeUrl || 'http://127.0.0.1:3847');
  }, [bridgeUrl]);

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
          <span>Impostazioni & Opzioni di Installazione</span>
          <button className="icon-btn" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="panel-tabs">
          <button
            className={`panel-tab ${tab === 'keys' ? 'active' : ''}`}
            onClick={() => setTab('keys')}
          >
            <KeyRound size={13} /> API Keys
          </button>
          <button
            className={`panel-tab ${tab === 'bridge' ? 'active' : ''}`}
            onClick={() => setTab('bridge')}
          >
            <Terminal size={13} /> Account CLI
          </button>
          <button
            className={`panel-tab ${tab === 'install' ? 'active' : ''}`}
            onClick={() => setTab('install')}
          >
            <Download size={13} /> Installa / Avvio
          </button>
        </div>

        <div className="modal-body">
          {tab === 'keys' && (
            <>
              <div style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Le chiavi vengono salvate <strong>solo nel localStorage del tuo browser</strong>.
                Funzionano sia in locale tramite proxy che direttamente in modalità solo browser senza bridge.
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
          )}

          {tab === 'bridge' && (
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

              <CopyCmd
                label="Avvio rapido"
                code={`npm start             # Auto-build + avvia Studio + apre il browser\nnpm run setup -- --all # Auto-configura MCP per Claude/Codex/AGY/Cursor`}
              />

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

          {tab === 'install' && (
            <>
              <div style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Scegli il metodo più comodo per installare e avviare <strong>BloxThumb Studio</strong>:
                tutti partono di default da un <strong>canvas vuoto</strong> pronto per l’AI.
              </div>

              <div className="mode-switch cols-5-switch">
                <button className={installOs === 'win' ? 'active' : ''} onClick={() => setInstallOs('win')}>
                  Windows
                </button>
                <button className={installOs === 'unix' ? 'active' : ''} onClick={() => setInstallOs('unix')}>
                  macOS/Linux
                </button>
                <button className={installOs === 'global' ? 'active' : ''} onClick={() => setInstallOs('global')}>
                  CLI Globale
                </button>
                <button className={installOs === 'docker' ? 'active' : ''} onClick={() => setInstallOs('docker')}>
                  Docker
                </button>
                <button className={installOs === 'web' ? 'active' : ''} onClick={() => setInstallOs('web')}>
                  Solo Web
                </button>
              </div>

              {installOs === 'win' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <CopyCmd
                    label="1. Doppio click (Zero terminale)"
                    hint="dopo aver scaricato la cartella"
                    code={`Start-BloxThumb.bat`}
                  />
                  <CopyCmd
                    label="2. Installer PowerShell automatico"
                    hint="clona, installa, builda, linka + MCP"
                    code={`.\\install.ps1 -GlobalLink -SetupMcp`}
                  />
                </div>
              )}

              {installOs === 'unix' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <CopyCmd
                    label="1. Doppio click macOS / script shell"
                    code={`./start.sh\n# oppure su macOS doppio click su: Start-BloxThumb.command`}
                  />
                  <CopyCmd
                    label="2. Installer automatico bash"
                    hint="con comando globale + MCP"
                    code={`./install.sh --global --setup-mcp`}
                  />
                </div>
              )}

              {installOs === 'global' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <CopyCmd
                    label="Installa il comando globale 'bloxthumb'"
                    code={`npm install && npm link\n\n# Poi avvia da qualsiasi cartella:\nbloxthumb                  # Avvia + apre il browser\nbloxthumb --blank          # Avvia forzando canvas vuoto\nbloxthumb setup --all      # Auto-collega MCP a Claude/Codex/AGY/Cursor\nbloxthumb cli status       # Controllo diretto da terminale`}
                  />
                </div>
              )}

              {installOs === 'docker' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <CopyCmd
                    label="Docker Compose (senza installare Node.js)"
                    code={`docker compose up -d\n# Apri http://127.0.0.1:3847\n# I file restano sincronizzati in ./thumbnails e ./exports`}
                  />
                </div>
              )}

              {installOs === 'web' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="notice-box" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }}>
                    <strong>Modalità Zero-Install (Static Web / GitHub Pages):</strong> puoi usare lo Studio direttamente nel browser inserendo una API Key (Gemini, Claude, OpenAI o OpenRouter) nella scheda <strong>API Keys</strong>. Per usare gli abbonamenti CLI (Antigravity/Codex/Claude Code), gli avatar Roblox senza CORS e il server MCP, avvia il Bridge locale.
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
