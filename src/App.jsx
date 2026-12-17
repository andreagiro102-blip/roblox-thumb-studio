import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Code2,
  Download,
  Eye,
  Grid,
  Magnet,
  Redo2,
  Settings,
  Sliders,
  Sparkles,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { createDefaultLayer, normalizeScene, PRESETS, uid } from './engine/sceneSchema';
import { TEMPLATES } from './engine/templates';
import { InteractiveCanvas } from './components/InteractiveCanvas';
import { LayersSidebar } from './components/LayersSidebar';
import { InspectorPanel } from './components/InspectorPanel';
import { AiStudioPanel } from './components/AiStudioPanel';
import { CodeDrawer } from './components/CodeDrawer';
import { SettingsModal } from './components/SettingsModal';
import {
  fetchActiveWorkspace,
  fetchBridgeHealth,
  getInitialBridgeUrl,
  loadApiConfig,
  saveActiveWorkspace,
  saveApiConfig,
  saveBridgeUrl,
  subscribeWorkspaceWatch,
} from './services/bridgeApi';

export default function App() {
  const [scene, setScene] = useState(() => structuredClone(TEMPLATES[0].scene));
  const [selectedId, setSelectedId] = useState(null);
  const [history, setHistory] = useState(() => [structuredClone(TEMPLATES[0].scene)]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [rightTab, setRightTab] = useState('ai'); // 'inspector' | 'ai'
  const [showCodeDrawer, setShowCodeDrawer] = useState(false);
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [showDiscoverPreview, setShowDiscoverPreview] = useState(false);
  const [zoomMode, setZoomMode] = useState('fit'); // 'fit' | 'custom'
  const [customZoom, setCustomZoom] = useState(0.5);
  const [exporting, setExporting] = useState(false);

  const [bridgeUrl, setBridgeUrl] = useState(getInitialBridgeUrl);
  const [bridgeOnline, setBridgeOnline] = useState(false);
  const [cliProviders, setCliProviders] = useState(null);
  const [apiConfig, setApiConfig] = useState(loadApiConfig);
  const [settingsModal, setSettingsModal] = useState({ open: false, tab: 'keys' });
  const [toast, setToast] = useState('');

  const canvasRef = useRef(null);
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const saveTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2400);
  }, []);

  const persistWorkspace = useCallback(
    (nextScene) => {
      if (!bridgeOnline) return;
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        saveActiveWorkspace(bridgeUrl, nextScene).catch(() => {});
      }, 500);
    },
    [bridgeOnline, bridgeUrl]
  );

  const commitScene = useCallback(
    (nextScene) => {
      const cloned = structuredClone(nextScene);
      setScene(cloned);
      setHistory((prev) => {
        const next = [...prev.slice(0, historyIndex + 1), cloned].slice(-40);
        setHistoryIndex(next.length - 1);
        return next;
      });
      persistWorkspace(cloned);
    },
    [historyIndex, persistWorkspace]
  );

  // Bridge detection
  const checkBridge = useCallback(
    async (targetUrl = bridgeUrl) => {
      try {
        const data = await fetchBridgeHealth(targetUrl);
        if (data?.ok) {
          setBridgeOnline(true);
          setCliProviders(data.providers || null);
          return true;
        }
      } catch {
        if (!targetUrl) {
          try {
            const fb = await fetchBridgeHealth('http://127.0.0.1:3847');
            if (fb?.ok) {
              setBridgeUrl('http://127.0.0.1:3847');
              setBridgeOnline(true);
              setCliProviders(fb.providers || null);
              return true;
            }
          } catch {}
        }
      }
      setBridgeOnline(false);
      setCliProviders(null);
      return false;
    },
    [bridgeUrl]
  );

  useEffect(() => {
    checkBridge();
  }, [checkBridge]);

  // Live workspace sync with thumbnails/active.scene.json
  useEffect(() => {
    if (!bridgeOnline) return;
    let cancelled = false;
    fetchActiveWorkspace(bridgeUrl)
      .then((res) => {
        if (!cancelled && res?.exists && res.scene?.layers) {
          const normalized = normalizeScene(res.scene);
          if (normalized) {
            setScene(normalized);
            setHistory([normalized]);
            setHistoryIndex(0);
          }
        } else if (!cancelled) {
          saveActiveWorkspace(bridgeUrl, sceneRef.current).catch(() => {});
        }
      })
      .catch(() => {});

    const unsub = subscribeWorkspaceWatch(bridgeUrl, (evt) => {
      const normalized = normalizeScene(evt?.scene);
      if (normalized) {
        commitScene(normalized);
        showToast('Aggiornato da thumbnails/active.scene.json');
      }
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [bridgeOnline, bridgeUrl]);

  // Layer operations
  const handleSelectLayer = useCallback((id) => {
    setSelectedId(id);
    if (id) setRightTab('inspector');
  }, []);

  const handleUpdateLayer = useCallback(
    (id, patch, commit = true) => {
      setScene((prev) => {
        const next = {
          ...prev,
          layers: prev.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        };
        if (commit) {
          const cloned = structuredClone(next);
          setHistory((h) => {
            const updated = [...h.slice(0, historyIndex + 1), cloned].slice(-40);
            setHistoryIndex(updated.length - 1);
            return updated;
          });
          persistWorkspace(cloned);
        }
        return next;
      });
    },
    [historyIndex, persistWorkspace]
  );

  const handleCommitCurrentHistory = useCallback(() => {
    const cloned = structuredClone(sceneRef.current);
    setHistory((h) => {
      const updated = [...h.slice(0, historyIndex + 1), cloned].slice(-40);
      setHistoryIndex(updated.length - 1);
      return updated;
    });
    persistWorkspace(cloned);
  }, [historyIndex, persistWorkspace]);

  const handleUpdateSceneProps = (patch) => {
    commitScene({ ...scene, ...patch });
  };

  const handleAddLayer = (type, overrides = {}) => {
    const layer = createDefaultLayer(type, {
      ...(type === 'three3d' || type === 'vfx'
        ? { x: 0, y: 0, width: scene.width, height: scene.height }
        : {}),
      ...overrides,
    });
    const nextLayers =
      type === 'three3d' ? [layer, ...scene.layers] : [...scene.layers, layer];
    commitScene({ ...scene, layers: nextLayers });
    setSelectedId(layer.id);
    setRightTab('inspector');
  };

  const handleDeleteLayer = useCallback(
    (id) => {
      commitScene({
        ...sceneRef.current,
        layers: sceneRef.current.layers.filter((l) => l.id !== id),
      });
      if (selectedId === id) setSelectedId(null);
    },
    [commitScene, selectedId]
  );

  const handleDuplicateLayer = useCallback(
    (id) => {
      const target = sceneRef.current.layers.find((l) => l.id === id);
      if (!target) return;
      const copy = {
        ...structuredClone(target),
        id: uid(target.type),
        name: `${target.name} copy`,
        x: target.x + 28,
        y: target.y + 28,
        locked: false,
      };
      commitScene({
        ...sceneRef.current,
        layers: [...sceneRef.current.layers, copy],
      });
      setSelectedId(copy.id);
    },
    [commitScene]
  );

  const handleMoveLayer = (id, delta) => {
    const idx = scene.layers.findIndex((l) => l.id === id);
    if (idx === -1) return;
    const nextIdx = Math.max(0, Math.min(scene.layers.length - 1, idx + delta));
    if (nextIdx === idx) return;
    const arr = [...scene.layers];
    const [item] = arr.splice(idx, 1);
    arr.splice(nextIdx, 0, item);
    commitScene({ ...scene, layers: arr });
  };

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleUploadImageFile = async (file) => {
    try {
      const dataUrl = await readFileAsDataUrl(file);
      handleAddLayer('image', {
        name: file.name.replace(/\.[^.]+$/, ''),
        src: dataUrl,
        robloxUser: '',
        x: Math.round(scene.width * 0.25),
        y: Math.round(scene.height * 0.12),
        width: Math.round(scene.width * 0.48),
        height: Math.round(scene.height * 0.76),
      });
      showToast(`Importata immagine: ${file.name}`);
    } catch {
      showToast('Errore lettura file immagine');
    }
  };

  const handleReplaceImageFile = async (layerId, file) => {
    try {
      const dataUrl = await readFileAsDataUrl(file);
      handleUpdateLayer(layerId, { src: dataUrl, robloxUser: '' }, true);
      showToast(`Immagine aggiornata: ${file.name}`);
    } catch {}
  };

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    setScene(structuredClone(history[nextIdx]));
  }, [history, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    setScene(structuredClone(history[nextIdx]));
  }, [history, historyIndex]);

  // Global Keyboard Shortcuts (Figma-style)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedId) {
        e.preventDefault();
        handleDuplicateLayer(selectedId);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        handleDeleteLayer(selectedId);
        return;
      }
      if (selectedId && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        const layer = sceneRef.current.layers.find((l) => l.id === selectedId);
        if (!layer || layer.locked) return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        handleUpdateLayer(selectedId, { x: layer.x + dx, y: layer.y + dy }, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, handleUndo, handleRedo, handleDuplicateLayer, handleDeleteLayer, handleUpdateLayer]);

  const handleExport = async (format = 'png') => {
    if (!canvasRef.current || exporting) return;
    setExporting(true);
    try {
      const dataUrl = await canvasRef.current.exportImage(format);
      const link = document.createElement('a');
      link.download = `${(scene.name || 'roblox-thumb').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${scene.width}x${scene.height}.${format}`;
      link.href = dataUrl;
      link.click();
      showToast(`Esportato ${scene.width}×${scene.height} ${format.toUpperCase()}`);
    } catch (err) {
      showToast(`Errore export: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  const handleApplyAiScene = (rawScene, sourceLabel) => {
    const normalized = normalizeScene(rawScene, scene.width, scene.height);
    if (!normalized) return;
    commitScene(normalized);
    setSelectedId(null);
    showToast(`Scena applicata (${sourceLabel})`);
  };

  const handleSaveApiConfig = (next) => {
    setApiConfig(next);
    saveApiConfig(next);
  };

  const handleSaveBridge = async (url) => {
    const saved = saveBridgeUrl(url);
    setBridgeUrl(saved);
    const ok = await checkBridge(saved);
    showToast(ok ? 'Local Bridge connesso' : 'Local Bridge offline');
  };

  const selectedLayer = scene.layers.find((l) => l.id === selectedId) || null;
  const activePresetId =
    PRESETS.find((p) => p.width === scene.width && p.height === scene.height)?.id || 'custom';
  const readyCliCount = cliProviders
    ? Object.values(cliProviders).filter((p) => p.status === 'ready').length
    : 0;
  const configuredKeysCount = Object.values(apiConfig).filter((c) => Boolean(c.apiKey)).length;

  return (
    <div className="app-shell">
      {/* Compact 44px Top Menu Bar */}
      <header className="topbar">
        <div className="topbar-section">
          <div className="app-brand">
            <div className="brand-mark">B</div>
            <span className="brand-name">BloxThumb</span>
          </div>

          <select
            className="field-select"
            value={activePresetId}
            onChange={(e) => {
              const p = PRESETS.find((x) => x.id === e.target.value);
              if (p) commitScene({ ...scene, width: p.width, height: p.height });
            }}
          >
            {PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.shortLabel} · {p.label}
              </option>
            ))}
            {activePresetId === 'custom' && (
              <option value="custom">
                {scene.width}×{scene.height} · Custom
              </option>
            )}
          </select>

          <div className="divider-v" />

          <button
            className="icon-btn"
            disabled={historyIndex <= 0}
            onClick={handleUndo}
            title="Annulla (Ctrl+Z)"
          >
            <Undo2 size={14} />
          </button>
          <button
            className="icon-btn"
            disabled={historyIndex >= history.length - 1}
            onClick={handleRedo}
            title="Ripristina (Ctrl+Shift+Z)"
          >
            <Redo2 size={14} />
          </button>
        </div>

        <div className="topbar-section">
          <button
            className="icon-btn"
            onClick={() => {
              setZoomMode('custom');
              setCustomZoom((z) => Math.max(0.2, Number((z - 0.1).toFixed(2))));
            }}
            title="Zoom Out"
          >
            <ZoomOut size={14} />
          </button>
          <button
            className={`btn ${zoomMode === 'fit' ? 'btn-active' : ''}`}
            style={{ height: 24, padding: '0 7px', fontSize: 11 }}
            onClick={() => setZoomMode('fit')}
          >
            Fit
          </button>
          <button
            className="icon-btn"
            onClick={() => {
              setZoomMode('custom');
              setCustomZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))));
            }}
            title="Zoom In"
          >
            <ZoomIn size={14} />
          </button>

          <div className="divider-v" />

          <button
            className={`icon-btn ${snapEnabled ? 'active' : ''}`}
            onClick={() => setSnapEnabled((v) => !v)}
            title="Smart Snap Guides"
          >
            <Magnet size={14} />
          </button>
          <button
            className={`icon-btn ${showSafeZones ? 'active' : ''}`}
            onClick={() => setShowSafeZones((v) => !v)}
            title="Safe Zones & Griglia"
          >
            <Grid size={14} />
          </button>
          <button
            className={`btn ${showDiscoverPreview ? 'btn-active' : ''}`}
            onClick={() => setShowDiscoverPreview((v) => !v)}
          >
            <Eye size={13} /> Feed Preview
          </button>
          <button
            className={`btn ${showCodeDrawer ? 'btn-active' : ''}`}
            onClick={() => setShowCodeDrawer((v) => !v)}
          >
            <Code2 size={13} /> Scene JSON
          </button>
        </div>

        <div className="topbar-section">
          <button
            className="btn btn-outline"
            onClick={() => setSettingsModal({ open: true, tab: bridgeOnline ? 'keys' : 'bridge' })}
          >
            <span
              className={`dot ${
                readyCliCount > 0 || configuredKeysCount > 0 ? 'dot-ok' : 'dot-warn'
              }`}
            />
            <Settings size={12} />
            AI ({readyCliCount} CLI · {configuredKeysCount} Key)
          </button>

          <button
            className="btn btn-primary"
            disabled={exporting}
            onClick={() => handleExport('png')}
          >
            <Download size={13} /> {exporting ? 'Export...' : 'Export PNG'}
          </button>
        </div>
      </header>

      {/* Main 3-Pane Creative Studio */}
      <div className="editor-main">
        {/* Left: Layers & Assets */}
        <LayersSidebar
          scene={scene}
          selectedId={selectedId}
          onSelect={handleSelectLayer}
          onAddLayer={handleAddLayer}
          onUpdateLayer={handleUpdateLayer}
          onDeleteLayer={handleDeleteLayer}
          onDuplicateLayer={handleDuplicateLayer}
          onMoveLayer={handleMoveLayer}
          onApplyTemplate={(tpl) => {
            commitScene(structuredClone(tpl.scene));
            setSelectedId(null);
            showToast(`Caricato template: ${tpl.name}`);
          }}
          onUploadImageFile={handleUploadImageFile}
          bridgeOnline={bridgeOnline}
          bridgeUrl={bridgeUrl}
        />

        {/* Center: Interactive Canvas + Collapsible Scene JSON Drawer */}
        <div className="center-column">
          <InteractiveCanvas
            ref={canvasRef}
            scene={scene}
            selectedId={selectedId}
            onSelect={handleSelectLayer}
            onUpdateLayer={handleUpdateLayer}
            onCommitHistory={handleCommitCurrentHistory}
            onDropImageFile={handleUploadImageFile}
            bridgeUrl={bridgeUrl}
            zoomMode={zoomMode}
            customZoom={customZoom}
            onZoomChange={(z) => {
              setZoomMode('custom');
              setCustomZoom(z);
            }}
            showSafeZones={showSafeZones}
            snapEnabled={snapEnabled}
            showDiscoverPreview={showDiscoverPreview}
            onCloseDiscoverPreview={() => setShowDiscoverPreview(false)}
          />

          {showCodeDrawer && (
            <CodeDrawer
              scene={scene}
              onApplySceneJson={(parsed) => handleApplyAiScene(parsed, 'JSON')}
              onSaveWorkspace={() => {
                if (!bridgeOnline) {
                  showToast('Avvia il Bridge locale per salvare su disco');
                  return;
                }
                saveActiveWorkspace(bridgeUrl, scene)
                  .then(() => showToast('Salvato in thumbnails/active.scene.json'))
                  .catch(() => showToast('Errore salvataggio'));
              }}
              onClose={() => setShowCodeDrawer(false)}
            />
          )}
        </div>

        {/* Right: Tabbed Inspector & AI Studio */}
        <aside className="right-sidebar">
          <div className="panel-tabs">
            <button
              className={`panel-tab ${rightTab === 'inspector' ? 'active' : ''}`}
              onClick={() => setRightTab('inspector')}
            >
              <Sliders size={13} /> Inspector
            </button>
            <button
              className={`panel-tab ${rightTab === 'ai' ? 'active' : ''}`}
              onClick={() => setRightTab('ai')}
            >
              <Sparkles size={13} /> AI Studio
            </button>
          </div>

          {rightTab === 'inspector' ? (
            <InspectorPanel
              scene={scene}
              layer={selectedLayer}
              onUpdateScene={handleUpdateSceneProps}
              onUpdateLayer={handleUpdateLayer}
              onDeleteLayer={handleDeleteLayer}
              onReplaceImageFile={handleReplaceImageFile}
            />
          ) : (
            <AiStudioPanel
              bridgeOnline={bridgeOnline}
              bridgeUrl={bridgeUrl}
              cliProviders={cliProviders}
              apiConfig={apiConfig}
              onUpdateApiConfig={handleSaveApiConfig}
              onRefreshBridge={() => checkBridge()}
              onOpenSettings={(tab) => setSettingsModal({ open: true, tab })}
              scene={scene}
              onApplyScene={handleApplyAiScene}
              capturePreview={() => canvasRef.current?.capturePreviewDataUrl()}
            />
          )}
        </aside>
      </div>

      {/* Settings Modal */}
      <SettingsModal
        open={settingsModal.open}
        initialTab={settingsModal.tab}
        onClose={() => setSettingsModal((s) => ({ ...s, open: false }))}
        bridgeOnline={bridgeOnline}
        bridgeUrl={bridgeUrl}
        cliProviders={cliProviders}
        apiConfig={apiConfig}
        onSaveApiConfig={handleSaveApiConfig}
        onSaveBridgeUrl={handleSaveBridge}
        onRefreshBridge={() => checkBridge()}
      />

      {toast && <div className="toast-pill">{toast}</div>}
    </div>
  );
}
