import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Camera, Check, Copy, Cpu, Download, Plug, Terminal, Wand2 } from 'lucide-react';
import {
  fetchMcpSetupStatus,
  runMcpAutoSetup,
  triggerAgentTestRender,
} from '../services/bridgeApi';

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
            <span>{bridgeOnline ? 'Agent API & Live Renderer Attivi' : 'Bridge Locale Offline'}</span>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className="btn btn-outline"
              style={{ height: 24, fontSize: 10.5, padding: '0 7px' }}
              disabled={!bridgeOnline || testingRender}
              onClick={() => runSelfTest(false)}
              title="Scatta screenshot pulito del canvas live"
            >
              <Camera size={11} /> {testingRender ? '...' : 'Vision'}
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
          Qualsiasi agente esterno (Antigravity, Claude Code, Codex, Cursor) può controllare
          questo canvas via <strong>MCP</strong>, <strong>CLI</strong> o <strong>REST API</strong>,
          vedere il risultato in tempo reale ed esportare PNG.
        </div>
      </div>

      {/* 1-Click Automatic MCP Installer */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <div className="section-label" style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: 5 }}>
            <Wand2 size={11} /> Auto-Configura MCP (1 click)
          </div>
          <button
            className="btn"
            style={{ height: 22, padding: '0 6px', fontSize: 10.5 }}
            onClick={() => onOpenInstall?.()}
          >
            <Download size={10} /> Opzioni Installa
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
                  {busy ? '...' : configured ? 'Attivo' : 'Collega'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Manual Config Snippets */}
      <div>
        <div className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <Plug size={11} /> Configurazione Manuale / CLI
        </div>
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
      </div>

      {/* Capabilities summary (v7.1 Agent-First — Poseable 3D Rig + Real Visual Bounds) */}
      <div className="agent-tools-grid">
        {[
          'get_guide',
          'add_character (rig3d)',
          'pose_character',
          'add_image_file',
          'add_model_file (.GLB/.OBJ)',
          'generate_image',
          'align_layer (real pixels)',
          'audit_scene (visualBounds)',
          'autofix_scene',
          'batch_edit',
          'fetch_roblox_avatar',
          'fetch_roblox_asset',
          'snapshot',
          'render_preview (+tight guides)',
          'export_thumbnail',
        ].map((t) => (
          <span key={t} className="tool-chip">
            <Cpu size={10} /> {t}
          </span>
        ))}
      </div>

      {/* Live External Agent Activity Feed */}
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 110 }}>
        <div className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <Activity size={11} /> Attività Agenti Live ({agentActivity.length})
        </div>
        <div className="agent-feed">
          {agentActivity.length === 0 ? (
            <div className="agent-feed-empty">
              <Terminal size={14} style={{ opacity: 0.5 }} />
              <span>Nessuna chiamata esterna ancora. Collega un agente MCP o esegui <code>node cli.js status</code>.</span>
            </div>
          ) : (
            agentActivity.map((ev) => (
              <div key={ev.id} className="agent-feed-row">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text)' }}>{ev.agent}</span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    {new Date(ev.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                  <code>{ev.action}</code> {ev.detail ? `· ${ev.detail}` : ''}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
