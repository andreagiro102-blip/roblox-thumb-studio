import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Box,
  Code2,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Lock,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Type,
  Unlock,
  Upload,
} from 'lucide-react';
import { TEMPLATES } from '../engine/templates';
import { lookupRobloxAvatar } from '../services/bridgeApi';

const LAYER_ICONS = {
  three3d: Box,
  image: ImageIcon,
  text: Type,
  badge: Tag,
  vfx: Sparkles,
  code: Code2,
};

export function LayersSidebar({
  scene,
  selectedId,
  onSelect,
  onAddLayer,
  onUpdateLayer,
  onDeleteLayer,
  onDuplicateLayer,
  onMoveLayer,
  onApplyTemplate,
  onUploadImageFile,
  bridgeOnline,
  bridgeUrl,
}) {
  const [tab, setTab] = useState('layers'); // 'layers' | 'assets'
  const [robloxQuery, setRobloxQuery] = useState('TanqR');
  const [robloxType, setRobloxType] = useState('full');
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [avatarPreview, setAvatarPreview] = useState(null);
  const fileInputRef = useRef(null);

  // Display top-most layer first (standard Photoshop / Figma order)
  const layersTopDown = [...scene.layers].reverse();

  const handleAvatarLookup = async (e) => {
    e?.preventDefault();
    if (!robloxQuery.trim()) return;
    setAvatarLoading(true);
    setAvatarError('');
    try {
      const data = await lookupRobloxAvatar(bridgeUrl, robloxQuery.trim(), robloxType);
      setAvatarPreview(data);
    } catch (err) {
      setAvatarError(err.message);
      setAvatarPreview(null);
    } finally {
      setAvatarLoading(false);
    }
  };

  return (
    <aside className="left-sidebar">
      <div className="panel-tabs">
        <button
          className={`panel-tab ${tab === 'layers' ? 'active' : ''}`}
          onClick={() => setTab('layers')}
        >
          <Layers size={13} /> Layers ({scene.layers.length})
        </button>
        <button
          className={`panel-tab ${tab === 'assets' ? 'active' : ''}`}
          onClick={() => setTab('assets')}
        >
          <LayoutGrid size={13} /> Assets
        </button>
      </div>

      {tab === 'layers' ? (
        <>
          <div className="add-layer-strip">
            <button className="add-layer-btn" onClick={() => onAddLayer('text')}>
              <Type size={13} /> Testo 3D
            </button>
            <button className="add-layer-btn" onClick={() => onAddLayer('image')}>
              <ImageIcon size={13} /> Avatar
            </button>
            <button className="add-layer-btn" onClick={() => onAddLayer('badge')}>
              <Tag size={13} /> Badge
            </button>
            <button className="add-layer-btn" onClick={() => onAddLayer('vfx')}>
              <Sparkles size={13} /> VFX
            </button>
            <button className="add-layer-btn" onClick={() => onAddLayer('three3d')}>
              <Box size={13} /> Mondo 3D
            </button>
            <button className="add-layer-btn" onClick={() => onAddLayer('code')}>
              <Code2 size={13} /> Codice
            </button>
          </div>

          <div className="layers-list">
            {layersTopDown.map((layer) => {
              const Icon = LAYER_ICONS[layer.type] || Layers;
              const isSelected = layer.id === selectedId;
              const origIndex = scene.layers.findIndex((l) => l.id === layer.id);
              return (
                <div
                  key={layer.id}
                  className={`layer-row ${isSelected ? 'selected' : ''} ${
                    !layer.visible ? 'hidden-layer' : ''
                  }`}
                  onClick={() => onSelect(layer.id)}
                >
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
      ) : (
        <div className="assets-scroll">
          {/* Upload PNG / Render */}
          <div>
            <div className="section-label">Importa Render / PNG</div>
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
            <div className="dropzone-box" onClick={() => fileInputRef.current?.click()}>
              <Upload size={16} />
              <span>Carica PNG da Blender / Roblox Studio</span>
            </div>
          </div>

          {/* Real Roblox 3D Avatar Fetcher */}
          <div>
            <div className="section-label">Avatar 3D Roblox</div>
            <form onSubmit={handleAvatarLookup} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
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

            {avatarError && (
              <div className="notice-box" style={{ marginTop: 6 }}>
                {avatarError}
              </div>
            )}

            {avatarPreview && (
              <div
                style={{
                  marginTop: 8,
                  padding: 8,
                  borderRadius: 6,
                  background: '#111114',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <img
                  src={avatarPreview.proxiedUrl}
                  alt={avatarPreview.name}
                  style={{ width: 110, height: 110, objectFit: 'contain' }}
                />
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

          {/* Starter 3D Templates */}
          <div>
            <div className="section-label">Template 3D Studio</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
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
    </aside>
  );
}
