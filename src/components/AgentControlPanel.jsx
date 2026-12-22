import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Camera, Check, Copy, Download, Plug, Terminal, Wand2 } from 'lucide-react';
import {
  fetchMcpSetupStatus,
  runMcpAutoSetup,
  triggerAgentTestRender,
} from '../services/bridgeApi';

const ACTION_LABELS = {
  add_avatar: 'Avatar aggiunto',
  add_character: 'Personaggio aggiunto',
  add_game_icon: 'Icona di gioco aggiunta',
  add_image_file: 'Immagine aggiunta',
  add_layer: 'Livello aggiunto',
  add_model_file: 'Modello 3D aggiunto',
  add_roblox_asset: 'Oggetto Roblox aggiunto',
  align_layer: 'Livello allineato',
  auto_polish: 'Luci e colori migliorati',
  autofix_scene: 'Difetti corretti',
  batch_edit: 'Più modifiche insieme',
  clear_scene: 'Tela svuotata',
  compose_scene: 'Copertina composta',
  configure_mcp: 'Agente collegato',
  export_thumbnail: 'Copertina esportata',
  generate_image: 'Immagine generata',
  load_snapshot: 'Copia riaperta',
  pose_character: 'Posa cambiata',
  redo: 'Ripristinato',
  remove_layer: 'Livello tolto',
  render_preview: 'Risultato controllato',
  reorder_layer: 'Ordine cambiato',
  save_snapshot: 'Copia salvata',
  scene_updated: 'Scena aggiornata',
  set_format: 'Formato cambiato',
  set_scene: 'Scena sostituita',
  undo: 'Annullato',
  update_layer: 'Livello modificato',
};

function CopySnippet({ label, code }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div className="agent-snippet">
      <div className="agent-snippet-head">
        <span>{label}</span>
        <button className="btn" style={{ height: 22, padding: '0 6px', fontSize: 10.5 }} onClick={copy}>
          {copied ? <Check size={11} /> : <Copy size={11} />} {copied ? 'Copiato' : 'Copia'}
        </button>
      </div>
      <pre className="agent-code">{code}</pre>
    </div>
  );
}

export function AgentControlPanel({
  bridgeOnline,
  bridgeUrl,
  bridgePaths,
  agentActivity,
  onToast,
  onOpenInstall,
}) {
  const [clientTab, setClientTab] = useState('claude'); // 'claude' | 'codex' | 'antigravity' | 'cli'
  const [testingRender, setTestingRender] = useState(false);
  const [mcpTargets, setMcpTargets] = useState(null);
  const [configuringId, setConfiguringId] = useState('');

  const effectiveBridge = bridgeUrl || 'http://127.0.0.1:3847';
  const mcpPath = (bridgePaths?.mcpScript || 'server/mcp.js').replace(/\\/g, '/');
  const cliPath = (bridgePaths?.cliScript || 'cli.js').replace(/\\/g, '/');

  const refreshMcpStatus = useCallback(async () => {
    if (!bridgeOnline) {
      setMcpTargets(null);
      return;
    }
    try {
      const data = await fetchMcpSetupStatus(bridgeUrl);
      setMcpTargets(data.targets || null);
    } catch {
      setMcpTargets(null);
    }
  }, [bridgeOnline, bridgeUrl]);

  useEffect(() => {
    refreshMcpStatus();
  }, [refreshMcpStatus]);

  const handleAutoConfigure = async (targetId) => {
    setConfiguringId(targetId);
    try {
      const data = await runMcpAutoSetup(bridgeUrl, targetId);
      setMcpTargets(data.targets || null);
      onToast?.(`MCP configurato automaticamente per ${data.result?.name || targetId}`);
    } catch (err) {
      onToast?.(`Errore setup MCP: ${err.message}`);
    } finally {
      setConfiguringId('');
    }
  };

  const claudeCmd = `claude mcp add bloxthumb-studio -- node "${mcpPath}"`;
  const codexToml = `[mcp_servers.bloxthumb-studio]
command = "node"
args = ["${mcpPath}"]

[mcp_servers.bloxthumb-studio.env]
BLOXTHUMB_BRIDGE_URL = "${effectiveBridge}"`;

  const agyJson = `{
  "mcpServers": {
    "bloxthumb-studio": {
      "command": "node",
      "args": ["${mcpPath}"],
      "env": {
        "BLOXTHUMB_BRIDGE_URL": "${effectiveBridge}"
      }
    }
  }
}`;

  const cliExamples = `# Orientamento + carica screenshot/render, personaggio 3D posabile o modello .GLB/.OBJ
node "${cliPath}" guide
node "${cliPath}" image ./backdrop.png --backdrop
node "${cliPath}" character --pose victory-jump --hat crown --prop sword --user TanqR
node "${cliPath}" model ./hero.glb --slot hero-right
node "${cliPath}" avatar TanqR --slot hero-right --add

# Allinea testi sui pixel reali (visualBounds!) + Vision guidata
node "${cliPath}" layer align subtitle-id --rel title-id --relation below --gap 14
node "${cliPath}" audit
node "${cliPath}" render --guides --out .bloxthumb/guided.png
node "${cliPath}" export --name final-thumb`;

  const runSelfTest = async (withGuides = false) => {
    setTestingRender(true);
    try {
      const res = await triggerAgentTestRender(bridgeUrl, withGuides);
      onToast?.(
        `Snapshot${withGuides ? ' + guide' : ''} salvato: ${res.relativePath} (${Math.round(res.bytes / 1024)} KB)`
      );
    } catch (err) {
      onToast?.(`Test fallito: ${err.message}`);
    } finally {
      setTestingRender(false);
    }
  };

  return (
    <div className="agent-panel">
      {/* Live Status Card */}
      <div className="agent-status-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
            <span className={`dot ${bridgeOnline ? 'dot-ok' : 'dot-off'}`} />
            <span>{bridgeOnline ? 'Pronto per gli agenti' : 'Server locale spento'}</span>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className="btn btn-outline"
              style={{ height: 24, fontSize: 10.5, padding: '0 7px' }}
              disabled={!bridgeOnline || testingRender}
              onClick={() => runSelfTest(false)}
              title="Scatta screenshot pulito del canvas live"
            >
              <Camera size={11} /> {testingRender ? '...' : 'Foto'}
            </button>
            <button
              className="btn btn-outline"
              style={{ height: 24, fontSize: 10.5, padding: '0 7px' }}
              disabled={!bridgeOnline || testingRender}
              onClick={() => runSelfTest(true)}
              title="Scatta screenshot con griglia, coordinate pixel e ID layer per gli agenti AI"
            >
              + Guide
            </button>
          </div>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
          {bridgeOnline
            ? 'Collega il tuo agente e chiedigli una copertina: la vedi nascere qui, sulla tela.'
            : 'Avvialo con «npm run dev» per usare agenti, salvataggi e avatar Roblox.'}
        </div>
      </div>

      {/* 1-Click Automatic MCP Installer */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <div className="section-label" style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: 5 }}>
            <Wand2 size={11} /> Collega con un clic
          </div>
          <button
            className="btn"
            style={{ height: 22, padding: '0 6px', fontSize: 10.5 }}
            onClick={() => onOpenInstall?.()}
          >
            <Download size={10} /> Altre opzioni
          </button>
        </div>
        <div className="mcp-auto-grid">
          {['antigravity', 'claude', 'codex', 'cursor'].map((id) => {
            const info = mcpTargets?.[id];
            const label = info?.name || id;
            const configured = Boolean(info?.configured);
            const busy = configuringId === id;
            return (
              <button
                key={id}
                className={`mcp-auto-btn ${configured ? 'configured' : ''}`}
                disabled={!bridgeOnline || busy}
                onClick={() => handleAutoConfigure(id)}
                title={info ? `Scrive la config MCP in ${info.configPath}` : 'Avvia il Bridge locale'}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                  <span className={`dot ${configured ? 'dot-ok' : info?.dirExists ? 'dot-warn' : 'dot-off'}`} />
                  {label}
                </span>
                <span style={{ fontSize: 10, color: configured ? '#4ade80' : 'var(--text-muted)' }}>
                  {busy ? '...' : configured ? 'Collegato' : 'Collega'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live External Agent Activity Feed */}
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 110 }}>
        <div className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <Activity size={11} /> Cosa stanno facendo
        </div>
        <div className="agent-feed">
          {agentActivity.length === 0 ? (
            <div className="agent-feed-empty">
              <Terminal size={14} style={{ opacity: 0.5 }} />
              <span>Ancora niente. Quando un agente lavora, i suoi passi compaiono qui.</span>
            </div>
          ) : (
            agentActivity.map((ev) => (
              <div key={ev.id} className="agent-feed-row">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{ fontWeight: 500, color: 'var(--text)' }} title={`${ev.agent} · ${ev.action}`}>
                    {ACTION_LABELS[ev.action] || ev.action}
                  </span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    {new Date(ev.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
                <div className="agent-feed-detail">
                  {ev.agent}
                  {ev.detail ? ` · ${ev.detail}` : ''}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Manual setup: only needed when the one-click buttons are not enough */}
      <details className="agent-details">
        <summary>
          <Plug size={11} /> Collegamento manuale e comandi
        </summary>
        <div className="mode-switch cols-4-switch" style={{ marginBottom: 8 }}>
          <button className={clientTab === 'claude' ? 'active' : ''} onClick={() => setClientTab('claude')}>
            Claude
          </button>
          <button className={clientTab === 'codex' ? 'active' : ''} onClick={() => setClientTab('codex')}>
            Codex
          </button>
          <button className={clientTab === 'antigravity' ? 'active' : ''} onClick={() => setClientTab('antigravity')}>
            AGY
          </button>
          <button className={clientTab === 'cli' ? 'active' : ''} onClick={() => setClientTab('cli')}>
            CLI
          </button>
        </div>

        {clientTab === 'claude' && (
          <CopySnippet label="Claude Code (terminale o .mcp.json già pronto)" code={claudeCmd} />
        )}
        {clientTab === 'codex' && (
          <CopySnippet label="Codex (~/.codex/config.toml)" code={codexToml} />
        )}
        {clientTab === 'antigravity' && (
          <CopySnippet label="Antigravity / Cursor (mcp_config.json)" code={agyJson} />
        )}
        {clientTab === 'cli' && (
          <CopySnippet label="Agent CLI (senza MCP, usa solo shell)" code={cliExamples} />
        )}
      </details>
    </div>
  );
}
