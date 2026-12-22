import { insertLayer } from '../shared/layerOrder.js';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ClipboardCopy,
  Code2,
  Command,
  Cpu,
  Download,
  Eye,
  FileJson,
  FilePlus2,
  Gauge,
  Grid,
  LayoutGrid,
  Magnet,
  Package,
  Redo2,
  Save,
  Settings,
  Sparkles,
  Undo2,
  Upload,
  Wand2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  analyzeSceneLayout,
  autoFixSceneIssues,
  autoPolishScene,
  composeRobloxScene,
  createDefaultLayer,
  createEmptyScene,
  normalizeScene,
  PRESETS,
  reflowSceneToSize,
  uid,
} from './engine/sceneSchema';
import { InteractiveCanvas } from './components/InteractiveCanvas';
import { LayersSidebar } from './components/LayersSidebar';
import { AiStudioPanel } from './components/AiStudioPanel';
import { AgentControlPanel } from './components/AgentControlPanel';
import { CtrAuditPopover } from './components/CtrAuditPopover';
import { CommandPalette } from './components/CommandPalette';
import { CompareDiscoverModal } from './components/CompareDiscoverModal';
import { VariationArenaModal } from './components/VariationArenaModal';
import { CodeDrawer } from './components/CodeDrawer';
import { SettingsModal } from './components/SettingsModal';
import {
  deleteProjectVariant,
  fetchActiveWorkspace,
  fetchBridgeHealth,
  fetchProjects,
  getInitialBridgeUrl,
  loadApiConfig,
  loadProjectVariant,
  postAgentRenderResult,
  postVisualBounds,
  saveActiveWorkspace,
  saveApiConfig,
  saveBridgeUrl,
  saveProjectVariant,
  subscribeWorkspaceWatch,
} from './services/bridgeApi';

export default function App() {
  const [scene, setScene] = useState(() => createEmptyScene());
  const [selectedId, setSelectedId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [history, setHistory] = useState(() => [createEmptyScene()]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // Left Rail: Layers | Assets | Proprietà (human polish)
  // Right Rail: Agent-First (External MCP/CLI primary + optional Quick AI Chat)
  const [leftTab, setLeftTab] = useState('layers'); // 'layers' | 'assets' | 'inspector'
  const [rightTab, setRightTab] = useState('agents'); // 'agents' | 'ai'
  const [liveVisualBounds, setLiveVisualBounds] = useState({});
  const liveVisualBoundsRef = useRef({});
  liveVisualBoundsRef.current = liveVisualBounds;
  const vbSyncTimerRef = useRef(null);

  const [showCodeDrawer, setShowCodeDrawer] = useState(false);
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [showCompGrid, setShowCompGrid] = useState(false);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [showDiscoverPreview, setShowDiscoverPreview] = useState(false);
  const [showVariationArena, setShowVariationArena] = useState(false);
  const [showAuditPopover, setShowAuditPopover] = useState(false);
  const [showCmdPalette, setShowCmdPalette] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [zoomMode, setZoomMode] = useState('fit');
  const [customZoom, setCustomZoom] = useState(0.5);
  const [exporting, setExporting] = useState(false);
  const [projects, setProjects] = useState([]);
  const [externalAiPrompt, setExternalAiPrompt] = useState(null);

  const [bridgeUrl, setBridgeUrl] = useState(getInitialBridgeUrl);
  const [bridgeOnline, setBridgeOnline] = useState(false);
  const [bridgePaths, setBridgePaths] = useState(null);
  const [cliProviders, setCliProviders] = useState(null);
  const [agentActivity, setAgentActivity] = useState([]);
  const [apiConfig, setApiConfig] = useState(loadApiConfig);
  const [settingsModal, setSettingsModal] = useState({ open: false, tab: 'keys' });
  const [toast, setToast] = useState('');

  const canvasRef = useRef(null);
  const bundleImportRef = useRef(null);
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const historyIndexRef = useRef(historyIndex);
  historyIndexRef.current = historyIndex;
  const saveTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2600);
  }, []);

  const persistWorkspace = useCallback(
    (nextScene) => {
      if (!bridgeOnline) return;
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        saveActiveWorkspace(bridgeUrl, nextScene).catch(() => {});
      }, 380);
    },
    [bridgeOnline, bridgeUrl]
  );

  const commitScene = useCallback(
    (nextScene, { saveDisk = true } = {}) => {
      const cloned = structuredClone(nextScene);
      setScene(cloned);
      setHistory((prev) => {
        const next = [...prev.slice(0, historyIndexRef.current + 1), cloned].slice(-40);
        setHistoryIndex(next.length - 1);
        return next;
      });
      if (saveDisk) persistWorkspace(cloned);
    },
    [persistWorkspace]
  );

  // Bridge detection
  const checkBridge = useCallback(
    async (targetUrl = bridgeUrl) => {
      try {
        const data = await fetchBridgeHealth(targetUrl);
        if (data?.ok) {
          setBridgeOnline(true);
          setCliProviders(data.providers || null);
          setBridgePaths(data.paths || null);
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
              setBridgePaths(fb.paths || null);
              return true;
            }
          } catch {}
        }
      }
      setBridgeOnline(false);
      setCliProviders(null);
      setBridgePaths(null);
      return false;
    },
    [bridgeUrl]
  );

  useEffect(() => {
    checkBridge();
  }, [checkBridge]);

  // Live workspace sync + External AI Agent RPC (hot-reload + live WebGL screenshot capture)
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

    const unsub = subscribeWorkspaceWatch(bridgeUrl, {
      onConnected: (info) => {
        if (Array.isArray(info?.recentActivity)) {
          setAgentActivity(info.recentActivity);
        }
      },
      onSceneUpdate: (evt) => {
        const normalized = normalizeScene(evt?.scene);
        if (normalized) {
          commitScene(normalized, { saveDisk: false });
          const who = evt?.agentName || (evt?.source === 'external_file' ? 'active.scene.json' : 'AI Agent');
          showToast(`Canvas aggiornato live da ${who}`);
        }
      },
      onAgentActivity: (entry) => {
        if (entry) {
          setAgentActivity((prev) => [entry, ...prev].slice(0, 35));
        }
      },
      onRenderRequest: async ({ requestId, format, pixelRatio, withGuides }) => {
        if (!requestId) return;
        try {
          // Small frame yield so any recent scene update has rendered in WebGL
          await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 80)));
          const result = await canvasRef.current?.renderForAgent(format, pixelRatio, Boolean(withGuides));
          if (!result?.dataUrl) throw new Error('Renderer returned empty image');
          await postAgentRenderResult(bridgeUrl, {
            requestId,
            dataUrl: result.dataUrl,
            width: result.width,
            height: result.height,
            visualBounds: result.visualBounds || liveVisualBoundsRef.current,
          });
        } catch (err) {
          await postAgentRenderResult(bridgeUrl, {
            requestId,
            error: err?.message || 'Canvas render failed',
          }).catch(() => {});
        }
      },
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, [bridgeOnline, bridgeUrl, commitScene, showToast]);

  // Refresh saved projects / A-B variants whenever bridge status changes
  const refreshProjects = useCallback(() => {
    fetchProjects(bridgeOnline, bridgeUrl)
      .then((list) => setProjects(list))
      .catch(() => {});
  }, [bridgeOnline, bridgeUrl]);

  useEffect(() => {
    refreshProjects();
  }, [refreshProjects]);

  const handleSaveProject = useCallback(
    async (customName = '') => {
      try {
        const previewDataUrl = (await canvasRef.current?.captureMiniThumb()) || '';
        const name = customName || `${sceneRef.current.name || 'Thumbnail'} · V${projects.length + 1}`;
        const res = await saveProjectVariant(bridgeOnline, bridgeUrl, {
          name,
          scene: sceneRef.current,
          previewDataUrl,
        });
        setProjects(res.projects || []);
        showToast(`Variante salvata: ${name}`);
      } catch (err) {
        showToast(`Errore salvataggio: ${err.message}`);
      }
    },
    [bridgeOnline, bridgeUrl, projects.length, showToast]
  );

  const handleLoadProject = useCallback(
    async (id) => {
      try {
        const loaded = await loadProjectVariant(bridgeOnline, bridgeUrl, id);
        const normalized = normalizeScene(loaded);
        if (normalized) {
          commitScene(normalized);
          setSelectedId(null);
          setZoomMode('fit');
          showToast(`Caricato progetto: ${normalized.name}`);
        }
      } catch (err) {
        showToast(`Errore caricamento: ${err.message}`);
      }
    },
    [bridgeOnline, bridgeUrl, commitScene, showToast]
  );

  const handleDeleteProject = useCallback(
    async (id) => {
      try {
        const list = await deleteProjectVariant(bridgeOnline, bridgeUrl, id);
        setProjects(list);
        showToast('Variante eliminata');
      } catch {}
    },
    [bridgeOnline, bridgeUrl, showToast]
  );

  const handleQuickCompose = useCallback(
    (spec) => {
      const composed = composeRobloxScene(spec);
      commitScene(composed);
      setSelectedId(null);
      setZoomMode('fit');
      showToast(`Scena composta: ${composed.name}`);
    },
    [commitScene, showToast]
  );

  const handleReorderLayerIndex = useCallback(
    (fromIdx, toIdx) => {
      const cur = sceneRef.current;
      if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
      const arr = [...cur.layers];
      const [item] = arr.splice(fromIdx, 1);
      arr.splice(toIdx, 0, item);
      commitScene({ ...cur, layers: arr });
    },
    [commitScene]
  );

  const handleReorderLayerExtreme = useCallback(
    (id, pos) => {
      const cur = sceneRef.current;
      const idx = cur.layers.findIndex((l) => l.id === id);
      if (idx === -1) return;
      const arr = [...cur.layers];
      const [item] = arr.splice(idx, 1);
      if (pos === 'top') arr.push(item);
      else arr.unshift(item);
      commitScene({ ...cur, layers: arr });
    },
    [commitScene]
  );

  const handleVisualBoundsChange = useCallback(
    (bounds) => {
      setLiveVisualBounds(bounds || {});
      if (!bridgeOnline) return;
      clearTimeout(vbSyncTimerRef.current);
      vbSyncTimerRef.current = setTimeout(() => {
        postVisualBounds(bridgeUrl, bounds || {});
      }, 220);
    },
    [bridgeOnline, bridgeUrl]
  );

  const handleAutoFixLayout = useCallback(() => {
    const { scene: fixed, fixes } = autoFixSceneIssues(sceneRef.current, liveVisualBoundsRef.current);
    if (fixes.length === 0) {
      showToast('Nessun problema meccanico rilevato');
      return;
    }
    commitScene(fixed);
    showToast(`Auto-Fix applicato (${fixes.length} correzioni)`);
  }, [commitScene, showToast]);

  const handleAutoPolish = useCallback(() => {
    const { scene: polished, changes } = autoPolishScene(sceneRef.current);
    if (changes.length === 0) {
      showToast('Scena già lucidata al massimo!');
      return;
    }
    commitScene(polished);
    showToast(`Auto-Polish ✨ (${changes.length} miglioramenti applicati)`);
  }, [commitScene, showToast]);

  const handleAskAiForLayer = useCallback((layer) => {
    setRightTab('ai');
    setExternalAiPrompt({
      id: Date.now(),
      text: `Migliora il layer "${layer.name}" (id: ${layer.id}, tipo: ${layer.type}): `,
    });
  }, []);

  // Reset to a clean blank canvas (preserves current format by default)
  const handleNewBlankCanvas = useCallback(
    (width = null, height = null) => {
      const w = width || sceneRef.current.width || 1920;
      const h = height || sceneRef.current.height || 1080;
      commitScene(createEmptyScene(w, h));
      setSelectedId(null);
      setZoomMode('fit');
      showToast(`Nuovo canvas vuoto (${w}×${h})`);
    },
    [commitScene, showToast]
  );

  // Smart Aspect-Ratio Format Reflow — NEVER breaks layout when switching 16:9 <-> 1:1 <-> 9:16!
  const handleResizeScene = useCallback(
    (nextW, nextH, label = '') => {
      const reflowed = reflowSceneToSize(sceneRef.current, nextW, nextH);
      commitScene(reflowed);
      setZoomMode('fit');
      showToast(label ? `Adattato a ${label}` : `Canvas adattato a ${reflowed.width}×${reflowed.height}`);
    },
    [commitScene, showToast]
  );

  // Layer operations (selecting a layer NEVER steals focus from Right AI Chat!)
  const handleSelectLayer = useCallback((id, { toggle = false } = {}) => {
    if (!id) {
      setSelectedId(null);
      setSelectedIds([]);
      return;
    }
    if (toggle) {
      setSelectedIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
        setSelectedId(next[next.length - 1] || null);
        return next;
      });
    } else {
      setSelectedId(id);
      setSelectedIds([id]);
    }
  }, []);

  const handleSelectMany = useCallback((ids) => {
    const clean = Array.isArray(ids) ? ids.filter(Boolean) : [];
    setSelectedIds(clean);
    setSelectedId(clean[clean.length - 1] || null);
  }, []);

  const handleUpdateLayersBatch = useCallback(
    (patchesById, commit = true) => {
      if (!patchesById || Object.keys(patchesById).length === 0) return;
      setScene((prev) => {
        const next = {
          ...prev,
          layers: prev.layers.map((l) => (patchesById[l.id] ? { ...l, ...patchesById[l.id] } : l)),
        };
        if (commit) {
          const cloned = structuredClone(next);
          setHistory((h) => {
            const updated = [...h.slice(0, historyIndexRef.current + 1), cloned].slice(-40);
            setHistoryIndex(updated.length - 1);
            return updated;
          });
          persistWorkspace(cloned);
        }
        return next;
      });
    },
    [persistWorkspace]
  );

  const handleDeleteLayersMany = useCallback(
    (ids) => {
      const idSet = new Set(ids || []);
      if (idSet.size === 0) return;
      commitScene({
        ...sceneRef.current,
        layers: sceneRef.current.layers.filter((l) => !idSet.has(l.id)),
      });
      setSelectedId(null);
      setSelectedIds([]);
    },
    [commitScene]
  );

  const handleDuplicateLayersMany = useCallback(
    (ids) => {
      const idSet = new Set(ids || []);
      const targets = sceneRef.current.layers.filter((l) => idSet.has(l.id));
      if (targets.length === 0) return;
      const copies = targets.map((t) => ({
        ...structuredClone(t),
        id: uid(t.type),
        name: `${t.name} copy`,
        x: t.x + 28,
        y: t.y + 28,
        locked: false,
      }));
      commitScene({
        ...sceneRef.current,
        layers: [...sceneRef.current.layers, ...copies],
      });
      const newIds = copies.map((c) => c.id);
      setSelectedIds(newIds);
      setSelectedId(newIds[newIds.length - 1] || null);
    },
    [commitScene]
  );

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
            const updated = [...h.slice(0, historyIndexRef.current + 1), cloned].slice(-40);
            setHistoryIndex(updated.length - 1);
            return updated;
          });
          persistWorkspace(cloned);
        }
        return next;
      });
    },
    [persistWorkspace]
  );

  const handleCommitCurrentHistory = useCallback(() => {
    const cloned = structuredClone(sceneRef.current);
    setHistory((h) => {
      const updated = [...h.slice(0, historyIndexRef.current + 1), cloned].slice(-40);
      setHistoryIndex(updated.length - 1);
      return updated;
    });
    persistWorkspace(cloned);
  }, [persistWorkspace]);

  const handleUpdateSceneProps = (patch) => {
    commitScene({ ...scene, ...patch });
  };

  const handleAddLayer = (type, overrides = {}) => {
    const cur = sceneRef.current;
    const scaleFactor = Math.min(cur.width / 1920, cur.height / 1080);
    const fullCanvasDefaults =
      type === 'vfx' || type === 'frame'
        ? { x: 0, y: 0, width: cur.width, height: cur.height }
        : type === 'text'
        ? {
            x: Math.round(cur.width * 0.06),
            y: Math.round(cur.height * 0.2),
            width: Math.round(cur.width * 0.56),
            height: Math.round(cur.height * 0.24),
            fontSize: Math.max(48, Math.round(168 * scaleFactor)),
            strokeWidth: Math.max(8, Math.round(18 * scaleFactor)),
            extrudeDepth: Math.max(6, Math.round(12 * scaleFactor)),
          }
        : type === 'badge'
        ? {
            x: Math.round(cur.width * 0.06),
            y: Math.round(cur.height * 0.08),
            width: Math.round(cur.width * 0.26),
            height: Math.round(cur.height * 0.09),
            fontSize: Math.max(20, Math.round(44 * scaleFactor)),
          }
        : type === 'image'
        ? {
            x: Math.round(cur.width * 0.52),
            y: Math.round(cur.height * 0.08),
            width: Math.round(cur.width * 0.44),
            height: Math.round(cur.height * 0.85),
          }
        : type === 'model3d' || type === 'prop3d'
        ? {
            x: Math.round(cur.width * 0.44),
            y: Math.round(cur.height * 0.2),
            width: Math.round(Math.min(cur.width, cur.height) * 0.54),
            height: Math.round(Math.min(cur.width, cur.height) * 0.54),
          }
        : type === 'shape'
        ? {
            x: Math.round(cur.width * 0.36),
            y: Math.round(cur.height * 0.32),
            width: Math.round(cur.width * 0.2),
            height: Math.round(cur.height * 0.2),
          }
        : {};

    const layer = createDefaultLayer(type, { ...fullCanvasDefaults, ...overrides });
    commitScene({ ...cur, layers: insertLayer(cur.layers, layer, cur.width, cur.height) });
    setSelectedId(layer.id);
    setSelectedIds([layer.id]);
    setLeftTab('inspector');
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

  const handleMoveLayer = useCallback(
    (id, delta) => {
      const cur = sceneRef.current;
      const idx = cur.layers.findIndex((l) => l.id === id);
      if (idx === -1) return;
      const nextIdx = Math.max(0, Math.min(cur.layers.length - 1, idx + delta));
      if (nextIdx === idx) return;
      const arr = [...cur.layers];
      const [item] = arr.splice(idx, 1);
      arr.splice(nextIdx, 0, item);
      commitScene({ ...cur, layers: arr });
    },
    [commitScene]
  );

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
        robloxGameId: '',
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
      handleUpdateLayer(layerId, { src: dataUrl, robloxUser: '', robloxGameId: '', robloxAssetId: '' }, true);
      showToast(`Immagine aggiornata: ${file.name}`);
    } catch {}
  };

  const handleUpload3dModelFile = async (layerId, file) => {
    try {
      const objectUrl = URL.createObjectURL(file);
      const ext = file.name.toLowerCase().endsWith('.obj') ? 'obj' : 'glb';
      if (layerId) {
        handleUpdateLayer(
          layerId,
          { modelUrl: objectUrl, modelFormat: ext, name: file.name.replace(/\.[^.]+$/, '') },
          true
        );
      } else {
        handleAddLayer('model3d', {
          name: `3D ${file.name.replace(/\.[^.]+$/, '')}`,
          modelUrl: objectUrl,
          modelFormat: ext,
        });
      }
      showToast(`Modello 3D caricato: ${file.name}`);
    } catch {
      showToast('Errore caricamento modello 3D');
    }
  };

  const handleExportBundle = () => {
    const blob = new Blob([JSON.stringify(sceneRef.current, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${(sceneRef.current.name || 'bloxthumb-scene')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.bloxthumb.json`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Progetto .bloxthumb.json esportato');
  };

  const handleImportBundleFile = async (file) => {
    try {
      const text = await file.text();
      const parsed = normalizeScene(JSON.parse(text));
      if (!parsed) throw new Error('JSON non valido');
      commitScene(parsed);
      setSelectedId(null);
      setSelectedIds([]);
      setZoomMode('fit');
      showToast(`Importato progetto: ${parsed.name}`);
    } catch (err) {
      showToast(`Errore import JSON: ${err.message}`);
    }
  };

  const handleExportRobloxKit = async () => {
    if (!canvasRef.current || exporting) return;
    setExporting(true);
    const original = structuredClone(sceneRef.current);
    const baseName = (original.name || 'roblox-thumb').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const targets = [
      { suffix: '1920x1080-thumb', w: 1920, h: 1080 },
      { suffix: '512x512-icon', w: 512, h: 512 },
      { suffix: '1280x720-hd', w: 1280, h: 720 },
    ];
    try {
      for (const t of targets) {
        const adapted = reflowSceneToSize(original, t.w, t.h);
        setScene(adapted);
        await new Promise((r) => setTimeout(r, 380));
        const dataUrl = await canvasRef.current.exportImage('png', 1);
        const link = document.createElement('a');
        link.download = `${baseName}-${t.suffix}.png`;
        link.href = dataUrl;
        link.click();
        await new Promise((r) => setTimeout(r, 180));
      }
      setScene(original);
      showToast('Kit Roblox esportato (16:9 + Icon 1:1 + 720p)');
    } catch (err) {
      setScene(original);
      showToast(`Errore export kit: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    const prev = structuredClone(history[nextIdx]);
    setScene(prev);
    persistWorkspace(prev);
  }, [history, historyIndex, persistWorkspace]);

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    const next = structuredClone(history[nextIdx]);
    setScene(next);
    persistWorkspace(next);
  }, [history, historyIndex, persistWorkspace]);

  // Global Keyboard Shortcuts (Figma-style + Ctrl+K Command Palette)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCmdPalette((v) => !v);
        return;
      }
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
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && (selectedIds.length > 0 || selectedId)) {
        e.preventDefault();
        if (selectedIds.length > 1) handleDuplicateLayersMany(selectedIds);
        else handleDuplicateLayer(selectedId);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && (selectedIds.length > 0 || selectedId)) {
        e.preventDefault();
        if (selectedIds.length > 1) handleDeleteLayersMany(selectedIds);
        else handleDeleteLayer(selectedId);
        return;
      }
      if (e.key === 'Escape') {
        setShowExportMenu(false);
        setShowAuditPopover(false);
        if (selectedId || selectedIds.length > 0) {
          setSelectedId(null);
          setSelectedIds([]);
        }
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
  }, [
    selectedId,
    selectedIds,
    handleUndo,
    handleRedo,
    handleDuplicateLayer,
    handleDuplicateLayersMany,
    handleDeleteLayer,
    handleDeleteLayersMany,
    handleUpdateLayer,
  ]);

  // Global Ctrl+V Clipboard Image Paste (paste Roblox Studio / Blender screenshots right onto canvas!)
  useEffect(() => {
    const onPaste = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleUploadImageFile(file);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  const handleExport = async (format = 'png', pixelRatio = 1) => {
    if (!canvasRef.current || exporting) return;
    setExporting(true);
    try {
      const dataUrl = await canvasRef.current.exportImage(format, pixelRatio);
      const outW = Math.round(scene.width * pixelRatio);
      const outH = Math.round(scene.height * pixelRatio);
      const link = document.createElement('a');
      link.download = `${(scene.name || 'roblox-thumb')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}-${outW}x${outH}.${format}`;
      link.href = dataUrl;
      link.click();
      showToast(`Esportato ${outW}×${outH} ${format.toUpperCase()}`);
    } catch (err) {
      showToast(`Errore export: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  const handleCopyPng = async () => {
    if (!canvasRef.current || exporting) return;
    setExporting(true);
    try {
      const dataUrl = await canvasRef.current.exportImage('png', 1);
      const blob = await (await fetch(dataUrl)).blob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('PNG copiato negli appunti');
    } catch {
      showToast('Copia appunti non supportata: usa Export PNG');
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
  const audit = useMemo(() => analyzeSceneLayout(scene, liveVisualBounds), [scene, liveVisualBounds]);
  const auditColor =
    scene.layers.length === 0
      ? 'var(--text-muted)'
      : audit.score >= 85
      ? '#4ade80'
      : audit.score >= 65
      ? '#f59e0b'
      : '#f87171';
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

          <button
            className="btn btn-outline"
            onClick={() => handleNewBlankCanvas()}
            title="Inizia da un canvas vuoto (0 layer)"
          >
            <FilePlus2 size={13} /> Nuovo
          </button>

          <button
            className="icon-btn"
            onClick={() => handleSaveProject()}
            title="Salva snapshot / Variante A-B corrente"
          >
            <Save size={14} />
          </button>

          <select
            className="field-select"
            style={{ width: 156, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
            value={activePresetId}
            onChange={(e) => {
              const p = PRESETS.find((x) => x.id === e.target.value);
              if (p) handleResizeScene(p.width, p.height, `${p.shortLabel} · ${p.label}`);
            }}
            title="Cambia formato con adattamento automatico di tutti i layer"
          >
            {PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.shortLabel} ({p.id === 'icon-1-1' ? '1:1' : p.id === 'vertical-9-16' ? '9:16' : '16:9'})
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
            title="Roblox Discover Safe Zones"
          >
            <Grid size={14} />
          </button>
          <button
            className={`icon-btn ${showCompGrid ? 'active' : ''}`}
            onClick={() => setShowCompGrid((v) => !v)}
            title="Griglia Composizione (Regola dei Terzi)"
          >
            <LayoutGrid size={14} />
          </button>
          <button
            className="btn btn-outline"
            disabled={scene.layers.length === 0}
            onClick={handleAutoPolish}
            title="Auto-Polish 1-Click: sincronizza luci 3D, rim-light, bloom, bordi pop e LUT!"
            style={{ gap: 4, padding: '0 8px' }}
          >
            <Wand2 size={12} style={{ color: '#60a5fa' }} /> Polish
          </button>
          <button
            className={`btn btn-outline ${showVariationArena ? 'btn-active' : ''}`}
            disabled={scene.layers.length === 0}
            onClick={() => setShowVariationArena(true)}
            title="Genera 4 varianti A/B istantanee con stili, luci e inquadrature diverse"
            style={{ gap: 4, padding: '0 8px' }}
          >
            <Sparkles size={12} style={{ color: '#c084fc' }} /> 4x A/B
          </button>
          <button
            className={`btn ${showAuditPopover ? 'btn-active' : ''}`}
            onClick={() => setShowAuditPopover((v) => !v)}
            title="Audit Spaziale & Roblox CTR Score"
          >
            <Gauge size={13} color={auditColor} />
            <span style={{ color: auditColor, fontWeight: 600 }}>
              {scene.layers.length === 0 ? 'CTR --' : `CTR ${audit.score}`}
            </span>
          </button>
          <button
            className="btn btn-outline"
            onClick={() => setShowCmdPalette(true)}
            title="Apri Command Palette (Ctrl+K)"
            style={{ gap: 4, padding: '0 8px' }}
          >
            <Command size={12} /> <span style={{ fontSize: 10.5, opacity: 0.75 }}>Ctrl+K</span>
          </button>

          <button
            className={`btn ${showDiscoverPreview ? 'btn-active' : ''}`}
            onClick={() => setShowDiscoverPreview(true)}
            title="Simulatore Roblox Discover Feed + Confronto A/B"
          >
            <Eye size={13} /> Discover / A-B
          </button>
          <button
            className={`btn ${showCodeDrawer ? 'btn-active' : ''}`}
            onClick={() => setShowCodeDrawer((v) => !v)}
          >
            <Code2 size={13} /> JSON
          </button>
        </div>

        <div className="topbar-section">
          <button
            className={`btn btn-outline ${rightTab === 'agents' ? 'btn-active' : ''}`}
            onClick={() => setRightTab((t) => (t === 'agents' ? 'ai' : 'agents'))}
            title="Collega agenti AI esterni via MCP / CLI / REST API"
          >
            <span className={`dot ${bridgeOnline ? 'dot-ok' : 'dot-off'}`} />
            <Cpu size={12} /> MCP / Agenti
          </button>

          <button
            className="btn btn-outline"
            onClick={() => setSettingsModal({ open: true, tab: bridgeOnline ? 'keys' : 'bridge' })}
            title="Impostazioni CLI e API Keys"
          >
            <span
              className={`dot ${
                readyCliCount > 0 || configuredKeysCount > 0 ? 'dot-ok' : 'dot-warn'
              }`}
            />
            <Settings size={12} />
            {readyCliCount} CLI · {configuredKeysCount} Key
          </button>

          <input
            ref={bundleImportRef}
            type="file"
            accept=".json,.bloxthumb.json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportBundleFile(f);
              e.target.value = '';
            }}
          />

          <div className="export-dropdown-wrap">
            <button
              className="btn btn-primary"
              disabled={exporting}
              onClick={() => handleExport('png')}
              title="Esporta subito PNG a risoluzione nativa"
            >
              <Download size={13} /> {exporting ? '...' : 'Esporta PNG'}
            </button>
            <button
              className="btn btn-primary export-caret-btn"
              disabled={exporting}
              onClick={() => setShowExportMenu((v) => !v)}
              title="Altre opzioni export (JPG, Kit Roblox 3 formati, .bloxthumb.json)"
            >
              <ChevronDown size={13} />
            </button>

            {showExportMenu && (
              <div className="export-menu-popover" onMouseLeave={() => setShowExportMenu(false)}>
                <button
                  onClick={() => {
                    setShowExportMenu(false);
                    handleExport('png', 1);
                  }}
                >
                  <Download size={12} /> PNG Nativo ({scene.width}×{scene.height})
                </button>
                <button
                  onClick={() => {
                    setShowExportMenu(false);
                    handleExport('png', 2);
                  }}
                >
                  <Sparkles size={12} style={{ color: '#60a5fa' }} /> PNG 4K Ultra-HD ({scene.width * 2}×{scene.height * 2})
                </button>
                <button
                  onClick={() => {
                    setShowExportMenu(false);
                    handleExport('webp', 1);
                  }}
                >
                  <Download size={12} /> WebP Nitido (Leggero)
                </button>
                <button
                  onClick={() => {
                    setShowExportMenu(false);
                    handleExport('jpg', 1);
                  }}
                >
                  <Download size={12} /> JPG Leggero (94%)
                </button>
                <button
                  onClick={() => {
                    setShowExportMenu(false);
                    handleCopyPng();
                  }}
                >
                  <ClipboardCopy size={12} /> Copia PNG negli Appunti
                </button>
                <div className="context-sep" />
                <button
                  onClick={() => {
                    setShowExportMenu(false);
                    handleExportRobloxKit();
                  }}
                >
                  <Package size={12} /> Esporta Kit Roblox (16:9 + Icon 1:1 + 720p)
                </button>
                <div className="context-sep" />
                <button
                  onClick={() => {
                    setShowExportMenu(false);
                    handleExportBundle();
                  }}
                >
                  <FileJson size={12} /> Salva Progetto (.bloxthumb.json)
                </button>
                <button
                  onClick={() => {
                    setShowExportMenu(false);
                    bundleImportRef.current?.click();
                  }}
                >
                  <Upload size={12} /> Importa Progetto (.bloxthumb.json)
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main AI-First 3-Pane Creative Studio */}
      <div className="editor-main">
        {/* Left: Human Polish Rail (Layers | Assets | Proprietà) */}
        <LayersSidebar
          activeTab={leftTab}
          onChangeTab={setLeftTab}
          scene={scene}
          selectedId={selectedId}
          selectedIds={selectedIds}
          selectedLayer={selectedLayer}
          onSelect={handleSelectLayer}
          onAddLayer={handleAddLayer}
          onUpdateScene={handleUpdateSceneProps}
          onResizeScene={handleResizeScene}
          onUpdateLayer={handleUpdateLayer}
          onDeleteLayer={handleDeleteLayer}
          onDuplicateLayer={handleDuplicateLayer}
          onMoveLayer={handleMoveLayer}
          onReorderLayerIndex={handleReorderLayerIndex}
          onNewBlank={() => handleNewBlankCanvas()}
          onUploadImageFile={handleUploadImageFile}
          onReplaceImageFile={handleReplaceImageFile}
          onUpload3dModelFile={handleUpload3dModelFile}
          projects={projects}
          onSaveProject={handleSaveProject}
          onLoadProject={handleLoadProject}
          onDeleteProject={handleDeleteProject}
          onAutoPolish={handleAutoPolish}
          bridgeOnline={bridgeOnline}
          bridgeUrl={bridgeUrl}
        />

        {/* Center: Interactive Canvas + Floating Quick Bar + Collapsible JSON Drawer */}
        <div className="center-column">
          <InteractiveCanvas
            ref={canvasRef}
            scene={scene}
            selectedId={selectedId}
            selectedIds={selectedIds}
            onSelect={handleSelectLayer}
            onSelectMany={handleSelectMany}
            onUpdateLayer={handleUpdateLayer}
            onUpdateLayersBatch={handleUpdateLayersBatch}
            onCommitHistory={handleCommitCurrentHistory}
            onDuplicateLayer={handleDuplicateLayer}
            onDeleteLayer={handleDeleteLayer}
            onDeleteLayersMany={handleDeleteLayersMany}
            onDuplicateLayersMany={handleDuplicateLayersMany}
            onMoveLayer={handleMoveLayer}
            onReorderLayerExtreme={handleReorderLayerExtreme}
            onOpenInspector={() => setLeftTab('inspector')}
            onAddQuickLayer={(type) => handleAddLayer(type)}
            onAskAiForLayer={handleAskAiForLayer}
            onDropImageFile={handleUploadImageFile}
            onDrop3dModelFile={handleUpload3dModelFile}
            onVisualBoundsChange={handleVisualBoundsChange}
            bridgeUrl={bridgeUrl}
            bridgeOnline={bridgeOnline}
            zoomMode={zoomMode}
            customZoom={customZoom}
            onZoomChange={(z) => {
              setZoomMode('custom');
              setCustomZoom(z);
            }}
            showSafeZones={showSafeZones}
            showCompGrid={showCompGrid}
            snapEnabled={snapEnabled}
          />

          {showAuditPopover && (
            <CtrAuditPopover
              audit={audit}
              onAutoFix={handleAutoFixLayout}
              onAskAiFix={() => {
                setShowAuditPopover(false);
                setRightTab('ai');
                const issueSummary = audit.issues
                  .slice(0, 4)
                  .map((i) => `- ${i.message} (${i.suggestion})`)
                  .join('\n');
                setExternalAiPrompt({
                  id: Date.now(),
                  text:
                    issueSummary.length > 0
                      ? `Risolvi questi problemi di CTR/layout e rendi la thumbnail da prima pagina Roblox:\n${issueSummary}`
                      : 'Rifinisci luci, contrasto, rim-light e color grading per massimizzare il CTR su Roblox Discover.',
                });
              }}
              onSelectLayer={(id) => {
                setSelectedId(id);
                setLeftTab('inspector');
              }}
              onClose={() => setShowAuditPopover(false)}
            />
          )}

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

        {/* Right: External Agent-First Hub (MCP / CLI primary + optional Quick Chat) */}
        <aside className="right-sidebar">
          <div className="panel-tabs">
            <button
              className={`panel-tab ${rightTab === 'agents' ? 'active' : ''}`}
              onClick={() => setRightTab('agents')}
            >
              <Cpu size={13} /> Agenti (MCP / CLI)
            </button>
            <button
              className={`panel-tab ${rightTab === 'ai' ? 'active' : ''}`}
              onClick={() => setRightTab('ai')}
            >
              <Sparkles size={13} /> Chat Rapida
            </button>
          </div>

          {/* Keep AiStudioPanel permanently mounted so chat/mode/sessions NEVER reset! */}
          <div
            style={{
              display: rightTab === 'ai' ? 'flex' : 'none',
              flexDirection: 'column',
              flex: 1,
              minHeight: 0,
            }}
          >
            <AiStudioPanel
              bridgeOnline={bridgeOnline}
              bridgeUrl={bridgeUrl}
              cliProviders={cliProviders}
              apiConfig={apiConfig}
              onUpdateApiConfig={handleSaveApiConfig}
              onRefreshBridge={() => checkBridge()}
              onOpenSettings={(tab) => setSettingsModal({ open: true, tab })}
              scene={scene}
              selectedLayer={selectedLayer}
              onApplyScene={handleApplyAiScene}
              onSaveCurrentVariant={(label) => handleSaveProject(label)}
              onOpenCompareAb={() => setShowDiscoverPreview(true)}
              capturePreview={() => canvasRef.current?.capturePreviewDataUrl()}
              captureGuidedPreview={async () => {
                const r = await canvasRef.current?.renderForAgent('png', 0.55, true);
                return r?.dataUrl || null;
              }}
              externalPrompt={externalAiPrompt}
              onClearExternalPrompt={() => setExternalAiPrompt(null)}
            />
          </div>

          <div
            style={{
              display: rightTab === 'agents' ? 'flex' : 'none',
              flexDirection: 'column',
              flex: 1,
              minHeight: 0,
            }}
          >
            <AgentControlPanel
              bridgeOnline={bridgeOnline}
              bridgeUrl={bridgeUrl}
              bridgePaths={bridgePaths}
              agentActivity={agentActivity}
              onToast={showToast}
              onOpenInstall={() => setSettingsModal({ open: true, tab: 'install' })}
            />
          </div>
        </aside>
      </div>

      {/* Command Palette (Ctrl+K) */}
      <CommandPalette
        open={showCmdPalette}
        onClose={() => setShowCmdPalette(false)}
        onQuickCompose={handleQuickCompose}
        onAddLayer={handleAddLayer}
        onResizeScene={handleResizeScene}
        onUpdateScene={handleUpdateSceneProps}
        onAutoFix={handleAutoFixLayout}
        onNewBlank={() => handleNewBlankCanvas()}
        onSaveProject={() => handleSaveProject()}
        onOpenDiscoverCompare={() => setShowDiscoverPreview(true)}
        onToggleSafeZones={() => setShowSafeZones((v) => !v)}
        onToggleCode={() => setShowCodeDrawer((v) => !v)}
        onExportPng={() => handleExport('png')}
        onExportKit={handleExportRobloxKit}
        onExportBundle={handleExportBundle}
        onImportBundle={() => bundleImportRef.current?.click()}
      />

      {/* 4x A/B Variation Arena Modal */}
      <VariationArenaModal
        open={showVariationArena}
        onClose={() => setShowVariationArena(false)}
        scene={scene}
        bridgeUrl={bridgeUrl}
        onApplyVariation={(nextScene) => {
          commitScene(nextScene);
          setSelectedId(null);
          setSelectedIds([]);
          showToast(`Variante applicata: ${nextScene.name}`);
        }}
        onSaveVariation={async (varScene, label) => {
          try {
            const res = await saveProjectVariant(bridgeOnline, bridgeUrl, {
              name: label,
              scene: varScene,
              previewDataUrl: '',
            });
            setProjects(res.projects || []);
            showToast(`Salvata variante: ${label}`);
          } catch {}
        }}
      />

      {/* Roblox Discover Lab & A/B Split-Curtain Compare Modal */}
      <CompareDiscoverModal
        open={showDiscoverPreview}
        onClose={() => setShowDiscoverPreview(false)}
        scene={scene}
        audit={audit}
        projects={projects}
        captureCurrentPreview={() => canvasRef.current?.capturePreviewDataUrl()}
        onSaveVariant={() => handleSaveProject()}
        onLoadVariant={handleLoadProject}
      />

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
