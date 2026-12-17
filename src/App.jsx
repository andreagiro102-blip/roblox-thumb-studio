import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Code2,
  Columns2,
  Download,
  Eye,
  Grid,
  LayoutTemplate,
  Monitor,
  Plug,
  Redo2,
  Undo2,
  User,
} from 'lucide-react';
import { DEFAULT_PRESET, PRESETS } from './engine/presets';
import { TEMPLATES } from './engine/templates';
import { CanvasStage } from './components/CanvasStage';
import { CodeEditor } from './components/CodeEditor';
import { AiChatSidebar } from './components/AiChatSidebar';
import { BridgeModal, RobloxAvatarModal, TemplatesModal } from './components/Modals';
import {
  fetchActiveWorkspace,
  fetchBridgeHealth,
  getInitialBridgeUrl,
  saveActiveWorkspace,
  saveBridgeUrl,
  subscribeWorkspaceWatch,
} from './services/bridgeApi';

export default function App() {
  const [preset, setPreset] = useState(DEFAULT_PRESET);
  const [code, setCode] = useState(TEMPLATES[0].code);
  const [history, setHistory] = useState([{ code: TEMPLATES[0].code, label: 'Template iniziale' }]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [viewMode, setViewMode] = useState('canvas'); // 'canvas' | 'split' | 'code'
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [showDiscoverPreview, setShowDiscoverPreview] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [bridgeUrl, setBridgeUrl] = useState(getInitialBridgeUrl);
  const [bridgeOnline, setBridgeOnline] = useState(false);
  const [providers, setProviders] = useState(null);
  const [workspaceSynced, setWorkspaceSynced] = useState(false);

  const [showTemplates, setShowTemplates] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showBridgeModal, setShowBridgeModal] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState('');
  const [toast, setToast] = useState('');

  const stageRef = useRef(null);
  const saveTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2600);
  }, []);

  const pushHistory = useCallback(
    (nextCode, label = 'Modifica') => {
      setCode(nextCode);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const updated = [...sliced, { code: nextCode, label }].slice(-30);
        setHistoryIndex(updated.length - 1);
        return updated;
      });
    },
    [historyIndex]
  );

  const checkBridge = useCallback(
    async (targetUrl = bridgeUrl) => {
      try {
        const data = await fetchBridgeHealth(targetUrl);
        if (data?.ok) {
          setBridgeOnline(true);
          setProviders(data.providers || null);
          return true;
        }
      } catch {
        // Fallback: if same-origin failed (e.g. preview build), try 127.0.0.1:3847
        if (!targetUrl) {
          try {
            const fallback = await fetchBridgeHealth('http://127.0.0.1:3847');
            if (fallback?.ok) {
              setBridgeUrl('http://127.0.0.1:3847');
              setBridgeOnline(true);
              setProviders(fallback.providers || null);
              return true;
            }
          } catch {}
        }
      }
      setBridgeOnline(false);
      setProviders(null);
      return false;
    },
    [bridgeUrl]
  );

  useEffect(() => {
    checkBridge();
  }, [checkBridge]);

  // Subscribe to workspace live file changes (so external Antigravity/Claude/Codex terminal edits hot-reload!)
  useEffect(() => {
    if (!bridgeOnline) {
      setWorkspaceSynced(false);
      return;
    }

    let cancelled = false;
    fetchActiveWorkspace(bridgeUrl)
      .then((res) => {
        if (!cancelled && res?.exists && res.code && res.code.trim()) {
          setCode(res.code);
          setHistory([{ code: res.code, label: 'thumbnails/active.html' }]);
          setHistoryIndex(0);
        } else if (!cancelled) {
          saveActiveWorkspace(bridgeUrl, TEMPLATES[0].code).catch(() => {});
        }
      })
      .catch(() => {});

    const unsubscribe = subscribeWorkspaceWatch(bridgeUrl, (evt) => {
      if (evt?.code && typeof evt.code === 'string') {
        pushHistory(evt.code, 'Aggiornato da AI esterna');
        showToast('⚡ Aggiornato live da thumbnails/active.html');
      }
    });
    setWorkspaceSynced(true);

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [bridgeOnline, bridgeUrl]);

  // Debounced auto-save to thumbnails/active.html when editing manually
  const handleManualCodeChange = (nextCode) => {
    setCode(nextCode);
    if (bridgeOnline) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        saveActiveWorkspace(bridgeUrl, nextCode).catch(() => {});
      }, 650);
    }
  };

  const handleSaveWorkspaceNow = async () => {
    if (!bridgeOnline) {
      showToast('Avvia il Local Bridge per salvare su disco');
      return;
    }
    try {
      await saveActiveWorkspace(bridgeUrl, code);
      pushHistory(code, 'Salvato su file');
      showToast('Salvato in thumbnails/active.html');
    } catch {
      showToast('Errore salvataggio file');
    }
  };

  const handleApplyAiCode = (newCode, label = 'AI') => {
    pushHistory(newCode, label);
    if (bridgeOnline) {
      saveActiveWorkspace(bridgeUrl, newCode).catch(() => {});
    }
    showToast(`✓ Applicata versione (${label})`);
  };

  const handleUndo = () => {
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    setCode(history[nextIdx].code);
  };

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    setCode(history[nextIdx].code);
  };

  const handleExport = async (format = 'png') => {
    if (!stageRef.current || exporting) return;
    setExporting(true);
    try {
      const dataUrl = await stageRef.current.exportImage(format);
      const link = document.createElement('a');
      link.download = `roblox-thumbnail-${preset.width}x${preset.height}-${Date.now()}.${format}`;
      link.href = dataUrl;
      link.click();
      showToast(`Esportata ${preset.width}×${preset.height} ${format.toUpperCase()}!`);
    } catch (err) {
      showToast(`Errore export: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  const handleSelectTemplate = (tpl) => {
    const matchedPreset = PRESETS.find((p) => p.id === tpl.presetId);
    if (matchedPreset) setPreset(matchedPreset);
    pushHistory(tpl.code, `Template: ${tpl.name}`);
    if (bridgeOnline) {
      saveActiveWorkspace(bridgeUrl, tpl.code).catch(() => {});
    }
  };

  const handleSaveBridge = async (newUrl) => {
    const saved = saveBridgeUrl(newUrl);
    setBridgeUrl(saved);
    const ok = await checkBridge(saved);
    showToast(ok ? 'Local Bridge connesso!' : 'Local Bridge non raggiungibile');
  };

  const readyCount = providers
    ? Object.values(providers).filter((p) => p.status === 'ready').length
    : 0;

  return (
    <div className="studio-shell">
      {/* Top Toolbar */}
      <header className="topbar">
        <div className="topbar-group">
          <div className="brand">
            <div className="brand-icon">BX</div>
            <div className="brand-text">
              <span className="brand-title">BloxThumb Studio</span>
              <span className="brand-sub">Code + AI Roblox Thumbnails</span>
            </div>
          </div>

          <select
            className="select-pill"
            style={{ maxWidth: 168 }}
            value={preset.id}
            onChange={(e) => {
              const p = PRESETS.find((x) => x.id === e.target.value);
              if (p) setPreset(p);
            }}
            title="Risoluzione Thumbnail Roblox"
          >
            {PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.shortLabel} • {p.id === 'thumb-16-9' ? '16:9' : p.id === 'icon-1-1' ? 'Icon' : p.id === 'banner-hd' ? 'HD' : '9:16'}
              </option>
            ))}
          </select>

          <button className="btn" onClick={() => setShowTemplates(true)}>
            <LayoutTemplate size={14} /> Template
          </button>

          <button className="btn" onClick={() => setShowAvatarModal(true)}>
            <User size={14} /> Avatar Roblox
          </button>
        </div>

        {/* Center View & Preview Controls */}
        <div className="topbar-group">
          <div className="segmented">
            <button
              className={viewMode === 'canvas' ? 'active' : ''}
              onClick={() => setViewMode('canvas')}
            >
              <Monitor size={13} /> Canvas
            </button>
            <button
              className={viewMode === 'split' ? 'active' : ''}
              onClick={() => setViewMode('split')}
            >
              <Columns2 size={13} /> Split
            </button>
            <button
              className={viewMode === 'code' ? 'active' : ''}
              onClick={() => setViewMode('code')}
            >
              <Code2 size={13} /> Codice
            </button>
          </div>

          <button
            className={`btn btn-icon ${showSafeZones ? 'btn-active' : ''}`}
            onClick={() => setShowSafeZones((v) => !v)}
            title="Mostra Safe Zones e Griglia Regola dei Terzi"
          >
            <Grid size={14} />
          </button>

          <button
            className={`btn ${showDiscoverPreview ? 'btn-active' : ''}`}
            onClick={() => setShowDiscoverPreview((v) => !v)}
            title="Mostra anteprima card nel feed Roblox Discover"
          >
            <Eye size={14} /> Feed Preview
          </button>

          <button
            className="btn btn-icon"
            disabled={historyIndex <= 0}
            onClick={handleUndo}
            title="Annulla"
          >
            <Undo2 size={14} />
          </button>
          <button
            className="btn btn-icon"
            disabled={historyIndex >= history.length - 1}
            onClick={handleRedo}
            title="Ripristina"
          >
            <Redo2 size={14} />
          </button>
        </div>

        {/* Right Status & Export */}
        <div className="topbar-group">
          <button
            className="btn"
            onClick={() => setShowBridgeModal(true)}
            title="Stato connessione Antigravity, Claude Code e Codex"
          >
            <span className={`status-dot ${bridgeOnline ? 'dot-ready' : 'dot-warn'}`} />
            <Plug size={13} />
            {bridgeOnline ? `AI Bridge • ${readyCount}/3` : 'Connetti AI Bridge'}
          </button>

          <button
            className="btn btn-primary"
            disabled={exporting}
            onClick={() => handleExport('png')}
          >
            <Download size={14} /> {exporting ? 'Export...' : 'Esporta PNG'}
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 18,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 14px',
            borderRadius: 10,
            background: 'rgba(14, 18, 27, 0.95)',
            border: '1px solid rgba(0, 210, 255, 0.45)',
            color: '#e0f2fe',
            fontSize: 12.5,
            fontWeight: 500,
            zIndex: 80,
            boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
          }}
        >
          {toast}
        </div>
      )}

      {/* Main Split Workspace + Side AI Chat */}
      <div className="studio-body">
        <main className="workspace-area">
          <div className="workspace-split">
            {viewMode !== 'code' && (
              <CanvasStage
                ref={stageRef}
                code={code}
                preset={preset}
                bridgeUrl={bridgeUrl}
                showSafeZones={showSafeZones}
                showDiscoverPreview={showDiscoverPreview}
                onCloseDiscoverPreview={() => setShowDiscoverPreview(false)}
                onAskAiFix={(errMsg) =>
                  setPendingPrompt(
                    `Correggi questo errore nel codice della thumbnail Roblox: "${errMsg}". Restituisci il codice completo funzionante.`
                  )
                }
              />
            )}

            {viewMode !== 'canvas' && (
              <CodeEditor
                code={code}
                onChange={handleManualCodeChange}
                fullHeight={viewMode === 'code'}
                onSaveWorkspace={handleSaveWorkspaceNow}
                workspaceSynced={workspaceSynced}
              />
            )}
          </div>
        </main>

        <AiChatSidebar
          bridgeOnline={bridgeOnline}
          bridgeUrl={bridgeUrl}
          providers={providers}
          onRefreshBridge={() => checkBridge()}
          onOpenBridgeModal={() => setShowBridgeModal(true)}
          currentCode={code}
          preset={preset}
          onApplyCode={handleApplyAiCode}
          capturePreview={() => stageRef.current?.capturePreviewDataUrl()}
          pendingPrompt={pendingPrompt}
          onClearPendingPrompt={() => setPendingPrompt('')}
        />
      </div>

      {/* Modals */}
      <TemplatesModal
        open={showTemplates}
        onClose={() => setShowTemplates(false)}
        onSelect={handleSelectTemplate}
      />
      <RobloxAvatarModal
        open={showAvatarModal}
        onClose={() => setShowAvatarModal(false)}
        bridgeOnline={bridgeOnline}
        bridgeUrl={bridgeUrl}
        onInsertSnippet={(snippet) => {
          pushHistory(code + snippet, 'Avatar Roblox inserito');
          showToast('Avatar inserito nel codice!');
        }}
        onUseInChat={(promptText) => setPendingPrompt(promptText)}
      />
      <BridgeModal
        open={showBridgeModal}
        onClose={() => setShowBridgeModal(false)}
        bridgeOnline={bridgeOnline}
        bridgeUrl={bridgeUrl}
        providers={providers}
        onSaveBridgeUrl={handleSaveBridge}
        onRefresh={() => checkBridge()}
      />
    </div>
  );
}
