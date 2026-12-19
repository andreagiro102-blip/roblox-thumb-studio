import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Box,
  Code2,
  Copy,
  Cuboid,
  Eye,
  EyeOff,
  FilePlus2,
  FolderOpen,
  Frame,
  Gamepad2,
  Gem,
  GripVertical,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Lock,
  Save,
  Search,
  Shapes,
  Sliders,
  Sparkles,
  Tag,
  Trash2,
  Type,
  Unlock,
  Upload,
} from 'lucide-react';
import {
  ICONIC_ROBLOX_ASSETS,
  POPULAR_AVATARS,
  PROP_3D_PRESETS,
  SHAPE_TYPES,
  TEXT_STYLE_PRESETS,
} from '../engine/sceneSchema';
import { TEMPLATES } from '../engine/templates';
import { lookupRobloxAsset, lookupRobloxAvatar, lookupRobloxGameIcon } from '../services/bridgeApi';
import { InspectorPanel } from './InspectorPanel';

const LAYER_ICONS = {
  three3d: Box,
  prop3d: Cuboid,
  image: ImageIcon,
  text: Type,
  badge: Tag,
  shape: Shapes,
  frame: Frame,
  vfx: Sparkles,
  code: Code2,
};

export function LayersSidebar({
  activeTab,
  onChangeTab,
  scene,
  selectedId,
  selectedIds = [],
  selectedLayer,
  onSelect,
  onAddLayer,
  onUpdateScene,
  onResizeScene,
  onUpdateLayer,
  onDeleteLayer,
  onDuplicateLayer,
  onMoveLayer,
  onReorderLayerIndex,
  onNewBlank,
  onApplyTemplate,
  onUploadImageFile,
  onReplaceImageFile,
  onUpload3dModelFile,
  projects = [],
  onSaveProject,
  onLoadProject,
  onDeleteProject,
  bridgeOnline,
  bridgeUrl,
}) {
  const [robloxQuery, setRobloxQuery] = useState('TanqR');
  const [robloxType, setRobloxType] = useState('full');
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [dragLayerId, setDragLayerId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [variantName, setVariantName] = useState('');

  const [gameIdQuery, setGameIdQuery] = useState('');
  const [gameLoading, setGameLoading] = useState(false);
  const [gameError, setGameError] = useState('');

  const [assetIdQuery, setAssetIdQuery] = useState('');
  const [assetLoading, setAssetLoading] = useState(false);
  const [assetError, setAssetError] = useState('');

  const fileInputRef = useRef(null);
  const modelInputRef = useRef(null);
  const layersTopDown = [...scene.layers].reverse();

  const handleAvatarLookup = async (e, overrideUser = null) => {
    e?.preventDefault();
    const q = (overrideUser ?? robloxQuery).trim();
    if (!q) return;
    if (overrideUser) setRobloxQuery(overrideUser);
    setAvatarLoading(true);
    setAvatarError('');
    try {
      const data = await lookupRobloxAvatar(bridgeUrl, q, robloxType);
      setAvatarPreview(data);
    } catch (err) {
      setAvatarError(err.message);
      setAvatarPreview(null);
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleGameIconAdd = async (e) => {
    e?.preventDefault();
    const id = gameIdQuery.trim();
    if (!id) return;
    setGameLoading(true);
    setGameError('');
    try {
      const data = await lookupRobloxGameIcon(bridgeUrl, id);
      onAddLayer('image', {
        name: `Game Icon (${data.universeId || id})`,
        robloxGameId: String(data.universeId || id),
        robloxUser: '',
        src: '',
        x: Math.round(scene.width * 0.62),
        y: Math.round(scene.height * 0.16),
        width: Math.round(Math.min(scene.width, scene.height) * 0.56),
        height: Math.round(Math.min(scene.width, scene.height) * 0.56),
        borderRadius: 28,
        rimLightSize: 18,
      });
      setGameIdQuery('');
    } catch (err) {
      setGameError(err.message);
    } finally {
      setGameLoading(false);
    }
  };

  const handleCatalogAssetAdd = async (e, overrideId = null, overrideLabel = null) => {
    e?.preventDefault();
    const id = String(overrideId ?? assetIdQuery).trim();
    if (!id) return;
    setAssetLoading(true);
    setAssetError('');
    try {
      const data = await lookupRobloxAsset(bridgeUrl, id);
      const side = Math.round(Math.min(scene.width, scene.height) * 0.44);
      onAddLayer('image', {
        name: overrideLabel || data.name || `Roblox Item #${id}`,
        robloxAssetId: String(data.id || id),
        robloxUser: '',
        robloxGameId: '',
        src: '',
        x: Math.round(scene.width * 0.44),
        y: Math.round(scene.height * 0.36),
        width: side,
        height: side,
        rimLightColor: '#facc15',
        rimLightSize: 22,
      });
      if (!overrideId) setAssetIdQuery('');
    } catch (err) {
      setAssetError(err.message);
    } finally {
      setAssetLoading(false);
    }
  };

  const applyOrCreateTextStyle = (st) => {
    if (selectedLayer?.type === 'text') {
      onUpdateLayer(
        selectedLayer.id,
        {
          fillStart: st.fillStart,
          fillMid: st.fillMid,
          fillEnd: st.fillEnd,
          strokeColor: st.strokeColor,
          extrudeColor: st.extrudeColor,
          glowColor: st.glowColor,
        },
        true
      );
    } else {
      onAddLayer('text', {
        name: `Titolo (${st.name})`,
        text: 'NEW UPDATE!',
        fillStart: st.fillStart,
        fillMid: st.fillMid,
        fillEnd: st.fillEnd,
        strokeColor: st.strokeColor,
        extrudeColor: st.extrudeColor,
        glowColor: st.glowColor,
      });
    }
  };

  return (
    <aside className="left-sidebar">
      <div className="panel-tabs">
        <button
          className={`panel-tab ${activeTab === 'layers' ? 'active' : ''}`}
          onClick={() => onChangeTab('layers')}
        >
          <Layers size={12} /> Layers
        </button>
        <button
          className={`panel-tab ${activeTab === 'assets' ? 'active' : ''}`}
          onClick={() => onChangeTab('assets')}
        >
          <LayoutGrid size={12} /> Assets
        </button>
        <button
          className={`panel-tab ${activeTab === 'inspector' ? 'active' : ''}`}
          onClick={() => onChangeTab('inspector')}
        >
          <Sliders size={12} /> Proprietà
        </button>
      </div>

      {activeTab === 'layers' && (
        <>
          <div className="add-layer-strip cols-4">
            <button className="add-layer-btn" onClick={() => onAddLayer('text')}>
              <Type size={13} /> Testo
            </button>
            <button className="add-layer-btn" onClick={() => onAddLayer('image')}>
              <ImageIcon size={13} /> Avatar
            </button>
            <button className="add-layer-btn" onClick={() => onAddLayer('prop3d')}>
              <Cuboid size={13} /> 3D Prop
            </button>
            <button className="add-layer-btn" onClick={() => onAddLayer('badge')}>
              <Tag size={13} /> Badge
            </button>
            <button className="add-layer-btn" onClick={() => onAddLayer('shape')}>
              <Shapes size={13} /> Forma
            </button>
            <button className="add-layer-btn" onClick={() => onAddLayer('vfx')}>
              <Sparkles size={13} /> VFX
            </button>
            <button className="add-layer-btn" onClick={() => onAddLayer('frame')}>
              <Frame size={13} /> Frame
            </button>
            <button className="add-layer-btn" onClick={() => onAddLayer('three3d')}>
              <Box size={13} /> 3D World
            </button>
          </div>

          <div className="layers-list">
            {layersTopDown.length === 0 && (
              <div className="layers-empty-state">
                Nessun layer sul canvas. Usa la <strong>Chat AI</strong> a destra o aggiungi un blocco qui sopra.
              </div>
            )}
            {layersTopDown.map((layer) => {
              const Icon = LAYER_ICONS[layer.type] || Layers;
              const isSelected = layer.id === selectedId || selectedIds.includes(layer.id);
              const origIndex = scene.layers.findIndex((l) => l.id === layer.id);
              return (
                <div
                  key={layer.id}
                  draggable
                  onDragStart={(e) => {
                    setDragLayerId(layer.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragLayerId && dragLayerId !== layer.id) setDragOverId(layer.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverId === layer.id) setDragOverId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragLayerId && dragLayerId !== layer.id) {
                      const fromIdx = scene.layers.findIndex((l) => l.id === dragLayerId);
                      const toIdx = scene.layers.findIndex((l) => l.id === layer.id);
                      if (fromIdx !== -1 && toIdx !== -1) {
                        onReorderLayerIndex?.(fromIdx, toIdx);
                      }
                    }
                    setDragLayerId(null);
                    setDragOverId(null);
                  }}
                  onDragEnd={() => {
                    setDragLayerId(null);
                    setDragOverId(null);
                  }}
                  className={`layer-row ${isSelected ? 'selected' : ''} ${
                    !layer.visible ? 'hidden-layer' : ''
                  } ${dragOverId === layer.id ? 'drag-target' : ''}`}
                  onClick={(e) => onSelect(layer.id, { toggle: e.shiftKey || e.ctrlKey || e.metaKey })}
                  onDoubleClick={() => {
                    onSelect(layer.id);
                    onChangeTab('inspector');
                  }}
                >
                  <GripVertical size={11} style={{ flexShrink: 0, opacity: 0.35, cursor: 'grab' }} />
                  <Icon size={13} style={{ flexShrink: 0, opacity: 0.75 }} />
                  <span className="layer-name">{layer.name}</span>

                  <div className="layer-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      className="icon-btn"
                      style={{ width: 20, height: 20 }}
                      disabled={origIndex === scene.layers.length - 1}
                      onClick={() => onMoveLayer(layer.id, 1)}
                      title="Porta avanti"
                    >
                      <ArrowUp size={11} />
                    </button>
                    <button
                      className="icon-btn"
                      style={{ width: 20, height: 20 }}
                      disabled={origIndex === 0}
                      onClick={() => onMoveLayer(layer.id, -1)}
                      title="Porta indietro"
                    >
                      <ArrowDown size={11} />
                    </button>
                    <button
                      className="icon-btn"
                      style={{ width: 20, height: 20 }}
                      onClick={() => onUpdateLayer(layer.id, { visible: !layer.visible }, true)}
                      title={layer.visible ? 'Nascondi' : 'Mostra'}
                    >
                      {layer.visible ? <Eye size={11} /> : <EyeOff size={11} />}
                    </button>
                    <button
                      className="icon-btn"
                      style={{ width: 20, height: 20 }}
                      onClick={() => onUpdateLayer(layer.id, { locked: !layer.locked }, true)}
                      title={layer.locked ? 'Sblocca' : 'Blocca'}
                    >
                      {layer.locked ? <Lock size={11} /> : <Unlock size={11} />}
                    </button>
                    <button
                      className="icon-btn"
                      style={{ width: 20, height: 20 }}
                      onClick={() => onDuplicateLayer(layer.id)}
                      title="Duplica (Ctrl+D)"
                    >
                      <Copy size={11} />
                    </button>
                    <button
                      className="icon-btn"
                      style={{ width: 20, height: 20 }}
                      onClick={() => onDeleteLayer(layer.id)}
                      title="Elimina"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {activeTab === 'assets' && (
        <div className="assets-scroll">
          {/* Saved Projects & A/B Variants */}
          <div>
            <div className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <FolderOpen size={11} /> Progetti & Varianti A/B ({projects.length})
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveProject?.(variantName.trim() || `${scene.name || 'Variant'} ${projects.length + 1}`);
                setVariantName('');
              }}
              style={{ display: 'flex', gap: 4, marginBottom: 6 }}
            >
              <input
                className="field-input"
                style={{ flex: 1, minWidth: 0 }}
                value={variantName}
                onChange={(e) => setVariantName(e.target.value)}
                placeholder="Nome variante (es. Variante A)..."
              />
              <button className="btn btn-outline" style={{ padding: '0 8px' }} title="Salva variante corrente">
                <Save size={12} />
              </button>
            </form>
            {projects.length > 0 && (
              <div className="projects-list">
                {projects.slice(0, 8).map((p) => (
                  <div key={p.id} className="project-row" onClick={() => onLoadProject?.(p.id)}>
                    {p.previewDataUrl ? (
                      <img src={p.previewDataUrl} alt={p.name} className="project-thumb" />
                    ) : (
                      <div className="project-thumb placeholder">{p.layerCount}L</div>
                    )}
                    <div className="project-meta">
                      <span className="project-name">{p.name}</span>
                      <span className="project-sub">
                        {p.width}×{p.height} · {p.layerCount} layers
                      </span>
                    </div>
                    <button
                      className="icon-btn"
                      style={{ width: 20, height: 20 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteProject?.(p.id);
                      }}
                      title="Elimina variante"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Upload PNG / 3D Model (.GLB/.OBJ) */}
          <div>
            <div className="section-label">Importa PNG o Modello 3D (.GLB / .OBJ)</div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadImageFile?.(file);
                e.target.value = '';
              }}
            />
            <input
              ref={modelInputRef}
              type="file"
              accept=".glb,.gltf,.obj"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUpload3dModelFile?.(null, file);
                e.target.value = '';
              }}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
              <div className="dropzone-box" onClick={() => fileInputRef.current?.click()}>
                <Upload size={14} />
                <span>Carica PNG</span>
              </div>
              <div className="dropzone-box" onClick={() => modelInputRef.current?.click()}>
                <Cuboid size={14} />
                <span>.GLB / .OBJ</span>
              </div>
            </div>
          </div>

          {/* 3D PBR Roblox Hero Props */}
          <div>
            <div className="section-label">Oggetti 3D PBR (Roblox Studio)</div>
            <div className="quick-chips">
              {PROP_3D_PRESETS.filter((p) => p.id !== 'custom-model').map((prop) => (
                <button
                  key={prop.id}
                  className="mini-chip"
                  onClick={() =>
                    onAddLayer('prop3d', {
                      name: `3D ${prop.label.split(' ')[0]}`,
                      propType: prop.id,
                    })
                  }
                  title={`Aggiungi ${prop.label} (${prop.genre})`}
                >
                  + {prop.label.replace(/^(Simulator |Blocky |Legendary |Royal |Radiant |Neon |Gold )/, '')}
                </button>
              ))}
            </div>
          </div>

          {/* Official Roblox Catalog / UGC Items */}
          <div>
            <div className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Gem size={11} /> Catalogo / UGC Roblox (Asset ID)
            </div>
            <form onSubmit={handleCatalogAssetAdd} style={{ display: 'flex', gap: 4 }}>
              <input
                className="field-input"
                style={{ flex: 1, minWidth: 0 }}
                value={assetIdQuery}
                onChange={(e) => setAssetIdQuery(e.target.value)}
                placeholder="Asset ID (es. 21070012)"
              />
              <button
                className="btn btn-outline"
                style={{ padding: '0 8px' }}
                disabled={assetLoading || !bridgeOnline || !assetIdQuery.trim()}
                title="Importa item ufficiale Roblox"
              >
                <Gem size={12} />
              </button>
            </form>
            <div className="quick-chips" style={{ marginTop: 6 }}>
              {ICONIC_ROBLOX_ASSETS.map((item) => (
                <button
                  key={item.id}
                  className="mini-chip"
                  disabled={!bridgeOnline || assetLoading}
                  onClick={() => handleCatalogAssetAdd(null, item.id, item.label)}
                  title={`Importa ${item.label} (#${item.id})`}
                >
                  + {item.label.replace('Dominus ', 'Dom. ')}
                </button>
              ))}
            </div>
            {assetError && <div className="notice-box" style={{ marginTop: 6 }}>{assetError}</div>}
          </div>

          {/* Roblox 3D Avatar Fetcher */}
          <div>
            <div className="section-label">Avatar 3D Roblox</div>
            <form onSubmit={handleAvatarLookup} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ display: 'flex', gap: 4 }}>
                <input
                  className="field-input"
                  style={{ flex: 1, minWidth: 0 }}
                  value={robloxQuery}
                  onChange={(e) => setRobloxQuery(e.target.value)}
                  placeholder="Username o ID..."
                />
                <button
                  className="btn btn-outline"
                  style={{ padding: '0 8px' }}
                  disabled={avatarLoading || !bridgeOnline}
                >
                  <Search size={12} />
                </button>
              </div>
              <select
                className="field-select"
                value={robloxType}
                onChange={(e) => setRobloxType(e.target.value)}
              >
                <option value="full">Full Body 3D</option>
                <option value="bust">Bust 3D</option>
                <option value="headshot">Headshot 3D</option>
              </select>
            </form>

            {/* 1-Click Quick Avatars */}
            <div className="quick-chips" style={{ marginTop: 6 }}>
              {POPULAR_AVATARS.map((av) => (
                <button
                  key={av.user}
                  className="mini-chip"
                  disabled={!bridgeOnline}
                  onClick={() =>
                    onAddLayer('image', {
                      name: `Avatar (${av.label})`,
                      robloxUser: av.user,
                      robloxType,
                      src: '',
                    })
                  }
                  title={`Aggiungi avatar ${av.label}`}
                >
                  + {av.label}
                </button>
              ))}
            </div>

            {avatarError && <div className="notice-box" style={{ marginTop: 6 }}>{avatarError}</div>}

            {avatarPreview && (
              <div className="avatar-preview-card">
                <img src={avatarPreview.proxiedUrl} alt={avatarPreview.name} />
                <div style={{ fontWeight: 600 }}>{avatarPreview.name}</div>
                <button
                  className="btn btn-blue"
                  style={{ width: '100%' }}
                  onClick={() =>
                    onAddLayer('image', {
                      name: `Avatar (${avatarPreview.name})`,
                      robloxUser: avatarPreview.name,
                      robloxType,
                      src: '',
                    })
                  }
                >
                  Aggiungi al Canvas
                </button>
              </div>
            )}
          </div>

          {/* Roblox Game Icon Fetcher */}
          <div>
            <div className="section-label">Roblox Game Icon (Universe / Place ID)</div>
            <form onSubmit={handleGameIconAdd} style={{ display: 'flex', gap: 4 }}>
              <input
                className="field-input"
                style={{ flex: 1, minWidth: 0 }}
                value={gameIdQuery}
                onChange={(e) => setGameIdQuery(e.target.value)}
                placeholder="es. 994732206"
              />
              <button
                className="btn btn-outline"
                style={{ padding: '0 8px' }}
                disabled={gameLoading || !bridgeOnline || !gameIdQuery.trim()}
                title="Importa icona gioco ufficiale"
              >
                <Gamepad2 size={12} />
              </button>
            </form>
            {gameError && <div className="notice-box" style={{ marginTop: 6 }}>{gameError}</div>}
          </div>

          {/* 1-Click 3D Text Styles */}
          <div>
            <div className="section-label">
              Stili Testo 3D {selectedLayer?.type === 'text' ? '(applica)' : '(aggiungi)'}
            </div>
            <div className="quick-chips">
              {TEXT_STYLE_PRESETS.map((st) => (
                <button
                  key={st.id}
                  className="mini-chip style-pill"
                  onClick={() => applyOrCreateTextStyle(st)}
                >
                  <span
                    className="swatch-dot"
                    style={{ background: `linear-gradient(180deg, ${st.fillStart}, ${st.fillEnd})` }}
                  />
                  {st.name}
                </button>
              ))}
            </div>
          </div>

          {/* 1-Click GFX Callout Shapes */}
          <div>
            <div className="section-label">Callout & Forme GFX</div>
            <div className="quick-chips">
              {SHAPE_TYPES.map((sh) => (
                <button
                  key={sh.id}
                  className="mini-chip"
                  onClick={() =>
                    onAddLayer('shape', {
                      name: sh.label.split(' ')[0],
                      shapeType: sh.id,
                      fillColor: sh.id === 'vs-divider' ? '#facc15' : '#ef4444',
                      fillEnd: sh.id === 'vs-divider' ? '#ea580c' : '#991b1b',
                      label: sh.id === 'starburst' ? 'NEW!' : sh.id === 'stat-card' ? '0.01%' : '',
                    })
                  }
                >
                  + {sh.label.split(' (')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Starter 3D Templates */}
          <div>
            <div className="section-label">Canvas & Template 3D ({TEMPLATES.length})</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button
                className="template-card template-card-blank"
                onClick={() => onNewBlank?.()}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                  <span style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <FilePlus2 size={12} /> Canvas Vuoto (Predefinito)
                  </span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    {scene.width}×{scene.height}
                  </span>
                </div>
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                  0 layers · Inizia da zero con AI o blocchi manuali
                </span>
              </button>
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  className="template-card"
                  onClick={() => onApplyTemplate(tpl)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                    <span style={{ fontWeight: 600 }}>{tpl.name}</span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      {tpl.scene.width}×{tpl.scene.height}
                    </span>
                  </div>
                  <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                    {tpl.category} · {tpl.scene.layers.length} layers
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'inspector' && (
        <InspectorPanel
          scene={scene}
          layer={selectedLayer}
          bridgeUrl={bridgeUrl}
          onUpdateScene={onUpdateScene}
          onResizeScene={onResizeScene}
          onUpdateLayer={onUpdateLayer}
          onDeleteLayer={onDeleteLayer}
          onReplaceImageFile={onReplaceImageFile}
          onUpload3dModelFile={onUpload3dModelFile}
        />
      )}
    </aside>
  );
}
