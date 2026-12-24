import React, { useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  Eraser,
  FlipHorizontal,
  FlipVertical,
  Lock,
  Maximize2,
  RotateCcw,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import {
  FRAME_TYPES,
  SHAPE_TYPES,
  VFX_TYPES,
} from '../engine/sceneSchema';
import { proRemoveBackground } from '../utils/backgroundCutout';
import { resolveApiUrl } from '../services/bridgeApi';
import { TypographyDesigner } from './TypographyDesigner';
import { LightingGradePanel } from './LightingGradePanel';
import { CharacterPosePanel } from './CharacterPosePanel';
import { CreaturePanel, WorldPanel } from './WorldCreaturePanels';

function NumInput({ label, value, onChange, step = 1, min, max }) {
  return (
    <div className="prop-field">
      <label>{label}</label>
      <input
        type="number"
        className="field-input"
        value={Math.round((Number(value) || 0) * 100) / 100}
        step={step}
        min={min}
        max={max}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

function ColorInput({ label, value, onChange }) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : '#ffffff';
  return (
    <div className="prop-field">
      <label>{label}</label>
      <div className="color-row">
        <input type="color" value={safeHex} onChange={(e) => onChange(e.target.value)} />
        <input
          type="text"
          className="field-input"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}

function SliderInput({ label, value, min, max, step = 0.05, suffix = '', onChange }) {
  return (
    <div className="prop-field">
      <label>{label}</label>
      <div className="range-row">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={Number(value ?? min)}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <span className="range-val">
          {Math.round(Number(value ?? 0) * 100) / 100}
          {suffix}
        </span>
      </div>
    </div>
  );
}

export function InspectorPanel({
  scene,
  layer,
  bridgeUrl,
  onUpdateScene,
  onResizeScene,
  onUpdateLayer,
  onDeleteLayer,
  onReplaceImageFile,
  onUpload3dModelFile,
  onAutoPolish,
}) {
  const fileRef = useRef(null);
  const modelFileRef = useRef(null);
  const [cutoutTol, setCutoutTol] = useState(36);
  const [cutoutMode, setCutoutMode] = useState('auto');
  const [cutoutBusy, setCutoutBusy] = useState(false);
  const [cutoutStatus, setCutoutStatus] = useState('');

  if (!layer) {
    return (
      <div className="inspector-scroll">
        <div className="prop-group">
          <div className="section-label">Documento / Canvas</div>
          <div className="prop-field">
            <label>Nome Thumbnail</label>
            <input
              className="field-input"
              value={scene.name || ''}
              onChange={(e) => onUpdateScene({ name: e.target.value })}
            />
          </div>
          <div className="prop-grid-2">
            <NumInput
              label="Larghezza (px)"
              value={scene.width}
              min={256}
              max={3840}
              onChange={(w) => onResizeScene?.(Math.max(256, w), scene.height)}
            />
            <NumInput
              label="Altezza (px)"
              value={scene.height}
              min={256}
              max={3840}
              onChange={(h) => onResizeScene?.(scene.width, Math.max(256, h))}
            />
          </div>
          <ColorInput
            label="Colore Sfondo Base"
            value={scene.background?.color || '#090b12'}
            onChange={(color) =>
              onUpdateScene({
                background: { ...scene.background, type: 'solid', color },
              })
            }
          />
        </div>

        {/* Global Pro LUT Post-Processing & Color Grading */}
        <LightingGradePanel
          scene={scene}
          onUpdateScene={onUpdateScene}
          onAutoPolish={onAutoPolish}
        />

        <div style={{ color: 'var(--text-muted)', lineHeight: 1.5, fontSize: 11.5 }}>
          Clicca un elemento sul canvas per spostarlo, ridimensionarlo o rifinirlo qui. La chat AI
          a destra rimane sempre attiva mentre modifichi.
        </div>
      </div>
    );
  }

  const upd = (patch, commit = true) => onUpdateLayer(layer.id, patch, commit);

  return (
    <div className="inspector-scroll">
      {/* Layer Header */}
      <div className="prop-group">
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <input
            className="field-input"
            style={{ flex: 1, fontWeight: 600 }}
            value={layer.name || ''}
            onChange={(e) => upd({ name: e.target.value })}
          />
          <button
            className="icon-btn"
            onClick={() => upd({ locked: !layer.locked })}
            title={layer.locked ? 'Sblocca' : 'Blocca'}
          >
            {layer.locked ? <Lock size={13} /> : <Unlock size={13} />}
          </button>
          <button
            className="icon-btn"
            onClick={() => onDeleteLayer(layer.id)}
            title="Elimina layer"
          >
            <Trash2 size={13} />
          </button>
        </div>

        {/* Quick Align Row */}
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            className="btn btn-outline"
            style={{ flex: 1, height: 24, fontSize: 10.5 }}
            onClick={() => upd({ x: Math.round((scene.width - layer.width) / 2) })}
            title="Centra X"
          >
            <AlignCenterHorizontal size={11} /> Centra X
          </button>
          <button
            className="btn btn-outline"
            style={{ flex: 1, height: 24, fontSize: 10.5 }}
            onClick={() => upd({ y: Math.round((scene.height - layer.height) / 2) })}
            title="Centra Y"
          >
            <AlignCenterVertical size={11} /> Centra Y
          </button>
          <button
            className="icon-btn"
            style={{ height: 24, width: 28, border: '1px solid var(--border)' }}
            onClick={() => upd({ x: 0, y: 0, width: scene.width, height: scene.height })}
            title="Adatta a tutto il canvas"
          >
            <Maximize2 size={11} />
          </button>
        </div>

        {/* Transform */}
        <div className="prop-grid-2">
          <NumInput label="X" value={layer.x} onChange={(x) => upd({ x })} />
          <NumInput label="Y" value={layer.y} onChange={(y) => upd({ y })} />
          <NumInput label="Larghezza" value={layer.width} min={20} onChange={(width) => upd({ width })} />
          <NumInput label="Altezza" value={layer.height} min={20} onChange={(height) => upd({ height })} />
        </div>

        <div className="prop-grid-2">
          <NumInput label="Rotazione (°)" value={layer.rotation} onChange={(rotation) => upd({ rotation })} />
          <div className="prop-field">
            <label>Blend Mode</label>
            <select
              className="field-select"
              value={layer.blendMode || 'normal'}
              onChange={(e) => upd({ blendMode: e.target.value })}
            >
              <option value="normal">Normal</option>
              <option value="screen">Screen</option>
              <option value="overlay">Overlay</option>
              <option value="lighten">Lighten</option>
              <option value="multiply">Multiply</option>
              <option value="color-dodge">Color Dodge</option>
            </select>
          </div>
        </div>

        <SliderInput
          label="Opacità"
          value={layer.opacity ?? 1}
          min={0}
          max={1}
          step={0.02}
          onChange={(opacity) => upd({ opacity })}
        />
      </div>

      {/* ---- POSEABLE 3D ROBLOX CHARACTER RIG INSPECTOR ---- */}
      {layer.type === 'rig3d' && (
        <CharacterPosePanel layer={layer} bridgeUrl={bridgeUrl} onUpdate={(patch) => upd(patch)} />
      )}

      {/* ---- GENERATED 3D WORLD AND CREATURES ---- */}
      {layer.type === 'world3d' && <WorldPanel layer={layer} onUpdate={(patch) => upd(patch)} />}
      {layer.type === 'creature3d' && <CreaturePanel layer={layer} onUpdate={(patch) => upd(patch)} />}

      {/* ---- EXTERNAL 3D MODEL (.GLB / .OBJ) INSPECTOR ---- */}
      {(layer.type === 'model3d' || layer.type === 'prop3d') && (
        <div className="prop-group">
          <div className="section-label">Modello 3D Esterno (.GLB / .OBJ)</div>

          <input
            ref={modelFileRef}
            type="file"
            accept=".glb,.gltf,.obj"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUpload3dModelFile?.(layer.id, f);
              e.target.value = '';
            }}
          />
          <button
            className="btn btn-outline"
            style={{ width: '100%' }}
            onClick={() => modelFileRef.current?.click()}
            title="Importa un modello 3D esportato da Roblox Studio (.obj) o Blender (.glb/.gltf)"
          >
            <Upload size={12} /> {layer.modelUrl ? 'Sostituisci .GLB / .OBJ' : 'Carica Modello .GLB / .OBJ'}
          </button>

          <div className="prop-field">
            <label>Orientamento Rapido 3D</label>
            <div className="quick-chips">
              {[
                { label: 'Hero 3/4', patch: { yaw: 0.52, pitch: 0.22, roll: 0, zoom: 1.08 } },
                { label: 'Sinistra 3/4', patch: { yaw: -0.52, pitch: 0.22, roll: 0, zoom: 1.08 } },
                { label: 'Frontale', patch: { yaw: 0, pitch: 0.1, roll: 0, zoom: 1.15 } },
                { label: 'Dinamico', patch: { yaw: 0.72, pitch: 0.34, roll: -0.18, zoom: 1.2 } },
              ].map((pose) => (
                <button key={pose.label} className="mini-chip" onClick={() => upd(pose.patch)}>
                  {pose.label}
                </button>
              ))}
            </div>
          </div>

          <SliderInput label="Rotazione Y (Yaw)" value={layer.yaw ?? 0.45} min={-3.14} max={3.14} step={0.05} onChange={(yaw) => upd({ yaw })} />
          <SliderInput label="Inclinazione X (Pitch)" value={layer.pitch ?? 0.2} min={-1.2} max={1.2} step={0.05} onChange={(pitch) => upd({ pitch })} />
          <SliderInput label="Rollio Z (Roll)" value={layer.roll ?? 0} min={-1.2} max={1.2} step={0.05} onChange={(roll) => upd({ roll })} />
          <SliderInput label="Zoom Modello" value={layer.zoom ?? 1.05} min={0.5} max={2.2} step={0.05} onChange={(zoom) => upd({ zoom })} />
          <SliderInput label="Esposizione Studio" value={layer.exposure ?? 1.3} min={0.6} max={2.2} step={0.05} onChange={(exposure) => upd({ exposure })} />
          <SliderInput label="HDR Bloom Glow" value={layer.bloomStrength ?? 0.45} min={0} max={1.5} step={0.05} onChange={(bloomStrength) => upd({ bloomStrength })} />
          <ColorInput label="Rim-Light Glow" value={layer.rimLightColor || '#38e8ff'} onChange={(rimLightColor) => upd({ rimLightColor })} />
          <SliderInput label="Intensità Rim-Light" value={layer.rimLightSize ?? 22} min={0} max={56} step={1} suffix="px" onChange={(rimLightSize) => upd({ rimLightSize })} />
          <ColorInput label="Colore Fallback (.OBJ)" value={layer.primaryColor || '#cbd5e1'} onChange={(primaryColor) => upd({ primaryColor })} />
        </div>
      )}

      {/* ---- IMAGE / ROBLOX AVATAR INSPECTOR ---- */}
      {layer.type === 'image' && (
        <div className="prop-group">
          <div className="section-label">Avatar Roblox / Catalog UGC / PNG</div>
          <div className="prop-grid-2">
            <div className="prop-field">
              <label>Username / UserId</label>
              <input
                className="field-input"
                value={layer.robloxUser || ''}
                placeholder="es. TanqR..."
                onChange={(e) => upd({ robloxUser: e.target.value, robloxGameId: '', robloxAssetId: '', src: '' })}
              />
            </div>
            <div className="prop-field">
              <label>Tipo Render</label>
              <select
                className="field-select"
                value={layer.robloxType || 'full'}
                onChange={(e) => upd({ robloxType: e.target.value, src: '' })}
              >
                <option value="full">Full Body</option>
                <option value="bust">Bust</option>
                <option value="headshot">Headshot</option>
              </select>
            </div>
          </div>

          <div className="prop-grid-2">
            <div className="prop-field">
              <label>Catalog / UGC Asset ID</label>
              <input
                className="field-input"
                value={layer.robloxAssetId || ''}
                placeholder="es. 21070012"
                onChange={(e) => upd({ robloxAssetId: e.target.value, robloxUser: '', robloxGameId: '', src: '' })}
              />
            </div>
            <div className="prop-field">
              <label>Game Universe / Place ID</label>
              <input
                className="field-input"
                value={layer.robloxGameId || ''}
                placeholder="es. 994732206"
                onChange={(e) => upd({ robloxGameId: e.target.value, robloxUser: '', robloxAssetId: '', src: '' })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 4 }}>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onReplaceImageFile?.(layer.id, f);
                e.target.value = '';
              }}
            />
            <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => fileRef.current?.click()}>
              <Upload size={12} /> PNG
            </button>
            <button
              className={`btn btn-outline ${layer.flipX ? 'btn-active' : ''}`}
              onClick={() => upd({ flipX: !layer.flipX })}
              title="Specchia orizzontalmente"
            >
              <FlipHorizontal size={12} />
            </button>
            <button
              className={`btn btn-outline ${layer.flipY ? 'btn-active' : ''}`}
              onClick={() => upd({ flipY: !layer.flipY })}
              title="Specchia verticalmente"
            >
              <FlipVertical size={12} />
            </button>
          </div>

          {/* 1-Click Magic Background Cutout for Roblox Studio Screenshots */}
          <div className="cutout-box">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                Magic Cutout (Rimuovi Sfondo)
              </span>
              {layer._originalSrc && (
                <button
                  className="icon-btn"
                  style={{ width: 20, height: 20 }}
                  title="Ripristina immagine originale"
                  onClick={() => {
                    upd({ src: layer._originalSrc, _originalSrc: '' });
                    setCutoutStatus('');
                  }}
                >
                  <RotateCcw size={11} />
                </button>
              )}
            </div>
            <div className="prop-field" style={{ marginBottom: 4 }}>
              <label>Modalità Scontorno</label>
              <select
                className="field-select"
                value={cutoutMode}
                onChange={(e) => setCutoutMode(e.target.value)}
              >
                <option value="auto">Auto Flood-Fill (Bordi)</option>
                <option value="chroma-green">Chroma Key Green Screen</option>
                <option value="chroma-blue">Chroma Key Blue Screen</option>
              </select>
            </div>
            <SliderInput
              label="Tolleranza Colore"
              value={cutoutTol}
              min={10}
              max={105}
              step={2}
              onChange={setCutoutTol}
            />
            <button
              className="btn btn-outline"
              style={{ width: '100%', marginTop: 4 }}
              disabled={cutoutBusy || (!layer.src && !layer.robloxUser && !layer.robloxAssetId && !layer.robloxGameId)}
              onClick={async () => {
                setCutoutBusy(true);
                setCutoutStatus('');
                try {
                  const sourceUrl =
                    layer._originalSrc ||
                    layer.src ||
                    (layer.robloxAssetId
                      ? resolveApiUrl(bridgeUrl, `/api/roblox/asset-img/${encodeURIComponent(layer.robloxAssetId)}/420.png`)
                      : layer.robloxGameId
                      ? resolveApiUrl(bridgeUrl, `/api/roblox/game-img/${encodeURIComponent(layer.robloxGameId)}/512.png`)
                      : resolveApiUrl(
                          bridgeUrl,
                          `/api/roblox/avatar-img/${encodeURIComponent(layer.robloxUser)}/${encodeURIComponent(
                            layer.robloxType || 'full'
                          )}/720.png`
                        ));
                  const res = await proRemoveBackground(sourceUrl, {
                    mode: cutoutMode,
                    tolerance: cutoutTol,
                    feather: 18,
                    despill: true,
                    autoCrop: true,
                  });
                  upd({
                    _originalSrc: layer._originalSrc || layer.src || sourceUrl,
                    src: res.dataUrl,
                    robloxUser: '',
                    robloxAssetId: '',
                    robloxGameId: '',
                  });
                  setCutoutStatus(`Sfondo rimosso + Auto-Crop (${res.removedPct}% area)`);
                } catch (err) {
                  setCutoutStatus(err.message || 'Errore cutout');
                } finally {
                  setCutoutBusy(false);
                }
              }}
            >
              <Eraser size={12} /> {cutoutBusy ? 'Elaborazione...' : 'Scontorna + Despill + Crop'}
            </button>
            {cutoutStatus && <div style={{ fontSize: 10, color: '#4ade80', marginTop: 4 }}>{cutoutStatus}</div>}
          </div>

          <ColorInput label="Rim-Light 1 (Direzionale)" value={layer.rimLightColor || '#00e5ff'} onChange={(rimLightColor) => upd({ rimLightColor })} />
          <SliderInput label="Intensità Rim-Light 1" value={layer.rimLightSize ?? 28} min={0} max={60} step={1} suffix="px" onChange={(rimLightSize) => upd({ rimLightSize })} />
          <SliderInput label="Angolo Luce Rim 1" value={layer.rimLightAngle ?? -28} min={-180} max={180} step={6} suffix="°" onChange={(rimLightAngle) => upd({ rimLightAngle })} />
          <ColorInput label="Rim-Light 2 (Opposita)" value={layer.rimLight2Color || '#ff2a85'} onChange={(rimLight2Color) => upd({ rimLight2Color })} />
          <SliderInput label="Intensità Rim-Light 2" value={layer.rimLight2Size ?? 0} min={0} max={60} step={1} suffix="px" onChange={(rimLight2Size) => upd({ rimLight2Size })} />
          <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, cursor: 'pointer', margin: '4px 0' }}>
            <input
              type="checkbox"
              checked={Boolean(layer.contactShadow)}
              onChange={(e) => upd({ contactShadow: e.target.checked })}
            />
            Ombra a Terra (Contact Shadow)
          </label>
          <SliderInput label="Sfumatura Base (Blend)" value={layer.bottomFade ?? 0} min={0} max={0.55} step={0.02} onChange={(bottomFade) => upd({ bottomFade })} />
          <SliderInput label="Contrasto" value={layer.contrast ?? 1.1} min={0.6} max={1.8} step={0.02} onChange={(contrast) => upd({ contrast })} />
          <SliderInput label="Saturazione" value={layer.saturate ?? 1.15} min={0} max={2.0} step={0.05} onChange={(saturate) => upd({ saturate })} />
          <SliderInput label="Tonalità (Hue)" value={layer.hueRotate ?? 0} min={-180} max={180} step={5} suffix="°" onChange={(hueRotate) => upd({ hueRotate })} />
          <SliderInput label="Contorno Sticker" value={layer.strokeWidth ?? 0} min={0} max={14} step={1} suffix="px" onChange={(strokeWidth) => upd({ strokeWidth })} />
          <SliderInput label="Bordi Arrotondati" value={layer.borderRadius ?? 0} min={0} max={200} step={2} suffix="px" onChange={(borderRadius) => upd({ borderRadius })} />
        </div>
      )}

      {/* ---- PRO 3D CANVAS TEXT DESIGNER ---- */}
      {layer.type === 'text' && (
        <TypographyDesigner layer={layer} onUpdate={upd} />
      )}

      {/* ---- BADGE INSPECTOR ---- */}
      {layer.type === 'badge' && (
        <div className="prop-group">
          <div className="section-label">Badge</div>
          <div className="prop-field">
            <label>Testo Badge</label>
            <input className="field-input" value={layer.text || ''} onChange={(e) => upd({ text: e.target.value })} />
          </div>
          <div className="prop-grid-2">
            <div className="prop-field">
              <label>Stile</label>
              <select
                className="field-select"
                value={layer.badgeStyle || 'slanted'}
                onChange={(e) => upd({ badgeStyle: e.target.value })}
              >
                <option value="slanted">Slanted</option>
                <option value="pill">Pill</option>
                <option value="ribbon">Ribbon</option>
                <option value="burst">Burst</option>
              </select>
            </div>
            <NumInput label="Font Size" value={layer.fontSize} min={14} max={140} onChange={(fontSize) => upd({ fontSize })} />
          </div>
          <ColorInput label="Sfondo Top" value={layer.bgStart} onChange={(bgStart) => upd({ bgStart })} />
          <ColorInput label="Sfondo Bottom" value={layer.bgEnd} onChange={(bgEnd) => upd({ bgEnd })} />
          <ColorInput label="Colore Testo" value={layer.textColor} onChange={(textColor) => upd({ textColor })} />
        </div>
      )}

      {/* ---- GFX SHAPE INSPECTOR ---- */}
      {layer.type === 'shape' && (
        <div className="prop-group">
          <div className="section-label">Forma / Callout GFX</div>
          <div className="prop-field">
            <label>Tipo Forma</label>
            <select
              className="field-select"
              value={layer.shapeType || 'arrow-curve'}
              onChange={(e) => upd({ shapeType: e.target.value })}
            >
              {SHAPE_TYPES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="prop-field">
            <label>Etichetta interna (opzionale)</label>
            <input
              className="field-input"
              value={layer.label || ''}
              placeholder="es. NEW!, VS, 0.01%..."
              onChange={(e) => upd({ label: e.target.value })}
            />
          </div>
          <ColorInput label="Colore Top" value={layer.fillColor} onChange={(fillColor) => upd({ fillColor })} />
          <ColorInput label="Colore Bottom" value={layer.fillEnd} onChange={(fillEnd) => upd({ fillEnd })} />
          <ColorInput label="Colore Bordo" value={layer.strokeColor} onChange={(strokeColor) => upd({ strokeColor })} />
          <SliderInput label="Spessore Bordo" value={layer.strokeWidth ?? 10} min={0} max={24} step={1} suffix="px" onChange={(strokeWidth) => upd({ strokeWidth })} />
        </div>
      )}

      {/* ---- FRAME OVERLAY INSPECTOR ---- */}
      {layer.type === 'frame' && (
        <div className="prop-group">
          <div className="section-label">Frame / Leggibilità</div>
          <div className="prop-field">
            <label>Tipo Overlay</label>
            <select
              className="field-select"
              value={layer.frameType || 'side-fade-left'}
              onChange={(e) => upd({ frameType: e.target.value })}
            >
              {FRAME_TYPES.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <ColorInput label="Colore Ombra" value={layer.color} onChange={(color) => upd({ color })} />
          <ColorInput label="Colore Accento" value={layer.accentColor} onChange={(accentColor) => upd({ accentColor })} />
          <SliderInput label="Intensità" value={layer.intensity ?? 0.72} min={0.1} max={1} step={0.05} onChange={(intensity) => upd({ intensity })} />
          <SliderInput label="Spessore" value={layer.thickness ?? 14} min={4} max={40} step={1} suffix="px" onChange={(thickness) => upd({ thickness })} />
        </div>
      )}

      {/* ---- VFX INSPECTOR ---- */}
      {layer.type === 'vfx' && (
        <div className="prop-group">
          <div className="section-label">Effetto VFX Studio (22 Tipi)</div>
          <div className="prop-field">
            <label>Tipo Effetto</label>
            <select
              className="field-select"
              value={layer.fxType || 'embers'}
              onChange={(e) => upd({ fxType: e.target.value })}
            >
              {VFX_TYPES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <ColorInput label="Colore Primario" value={layer.color} onChange={(color) => upd({ color })} />
          <ColorInput label="Colore Secondario" value={layer.secondaryColor || '#ff3b8d'} onChange={(secondaryColor) => upd({ secondaryColor })} />
          <SliderInput label="Intensità" value={layer.intensity ?? 0.78} min={0.05} max={1} step={0.05} onChange={(intensity) => upd({ intensity })} />
          <SliderInput label="Quantità Particelle" value={layer.count ?? 50} min={4} max={160} step={2} onChange={(count) => upd({ count })} />
          <NumInput label="Seed Casuale" value={layer.seed || 101} onChange={(seed) => upd({ seed })} />
        </div>
      )}

      {/* ---- CUSTOM CODE LAYER INSPECTOR ---- */}
      {layer.type === 'code' && (
        <div className="prop-group">
          <div className="section-label">Custom HTML / CSS Layer</div>
          <div className="prop-field">
            <label>HTML</label>
            <textarea
              className="field-input"
              style={{ height: 140, padding: 8, fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}
              value={layer.html || ''}
              onChange={(e) => upd({ html: e.target.value })}
            />
          </div>
          <div className="prop-field">
            <label>CSS</label>
            <textarea
              className="field-input"
              style={{ height: 90, padding: 8, fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}
              value={layer.css || ''}
              onChange={(e) => upd({ css: e.target.value })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
