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
  COLOR_GRADE_PRESETS,
  FONTS,
  FRAME_TYPES,
  PROP_3D_PRESETS,
  SHAPE_TYPES,
  TEXT_STYLE_PRESETS,
  THREE_SCENE_PRESETS,
  VFX_TYPES,
} from '../engine/sceneSchema';
import { removeBackgroundFromImage } from '../utils/backgroundCutout';
import { resolveApiUrl } from '../services/bridgeApi';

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
}) {
  const fileRef = useRef(null);
  const modelFileRef = useRef(null);
  const [cutoutTol, setCutoutTol] = useState(36);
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

        {/* Global Post-Processing / Color Grading */}
        <div className="prop-group">
          <div className="section-label">Look & Color Grading Finale</div>
          <div className="quick-chips">
            {COLOR_GRADE_PRESETS.map((g) => {
              const active = (scene.colorGrade?.preset || 'none') === g.id;
              return (
                <button
                  key={g.id}
                  className={`mini-chip ${active ? 'active-chip' : ''}`}
                  onClick={() =>
                    onUpdateScene({
                      colorGrade: {
                        preset: g.id,
                        contrast: g.contrast,
                        saturate: g.saturate,
                        brightness: g.brightness,
                        warmth: g.warmth,
                        vignette: g.vignette,
                      },
                    })
                  }
                >
                  {g.label}
                </button>
              );
            })}
          </div>
          <SliderInput
            label="Contrasto Globale"
            value={scene.colorGrade?.contrast ?? 1}
            min={0.75}
            max={1.45}
            step={0.02}
            onChange={(contrast) =>
              onUpdateScene({ colorGrade: { ...(scene.colorGrade || {}), preset: 'custom', contrast } })
            }
          />
          <SliderInput
            label="Saturazione Globale"
            value={scene.colorGrade?.saturate ?? 1}
            min={0.5}
            max={1.65}
            step={0.02}
            onChange={(saturate) =>
              onUpdateScene({ colorGrade: { ...(scene.colorGrade || {}), preset: 'custom', saturate } })
            }
          />
          <SliderInput
            label="Luminosità"
            value={scene.colorGrade?.brightness ?? 1}
            min={0.75}
            max={1.3}
            step={0.02}
            onChange={(brightness) =>
              onUpdateScene({ colorGrade: { ...(scene.colorGrade || {}), preset: 'custom', brightness } })
            }
          />
          <SliderInput
            label="Calore / Temperatura"
            value={scene.colorGrade?.warmth ?? 0}
            min={-30}
            max={35}
            step={1}
            onChange={(warmth) =>
              onUpdateScene({ colorGrade: { ...(scene.colorGrade || {}), preset: 'custom', warmth } })
            }
          />
          <SliderInput
            label="Vignetta Finale"
            value={scene.colorGrade?.vignette ?? 0}
            min={0}
            max={0.75}
            step={0.02}
            onChange={(vignette) =>
              onUpdateScene({ colorGrade: { ...(scene.colorGrade || {}), preset: 'custom', vignette } })
            }
          />
        </div>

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

      {/* ---- THREE.JS 3D WORLD INSPECTOR ---- */}
      {layer.type === 'three3d' && (
        <div className="prop-group">
          <div className="section-label">Scena WebGL 3D (12 Ambienti)</div>
          <div className="prop-field">
            <label>Ambiente 3D</label>
            <select
              className="field-select"
              value={layer.scenePreset || 'cyber-arena'}
              onChange={(e) => upd({ scenePreset: e.target.value })}
            >
              {THREE_SCENE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div className="prop-field">
            <label>Inquadrature Rapide Camera</label>
            <div className="quick-chips">
              {[
                { label: 'Hero Destra', patch: { cameraAngle: 0.34, cameraHeight: 4.2, cameraDistance: 13, cameraTargetX: 0.8, cameraTargetY: 2.2 } },
                { label: 'Hero Sinistra', patch: { cameraAngle: -0.34, cameraHeight: 4.2, cameraDistance: 13, cameraTargetX: -0.8, cameraTargetY: 2.2 } },
                { label: 'Centrale', patch: { cameraAngle: 0, cameraHeight: 3.8, cameraDistance: 11.5, cameraTargetX: 0, cameraTargetY: 2.4 } },
                { label: 'Epica Bassa', patch: { cameraAngle: 0.22, cameraHeight: 1.8, cameraDistance: 10.5, cameraTargetX: 0.6, cameraTargetY: 3.4 } },
              ].map((cam) => (
                <button key={cam.label} className="mini-chip" onClick={() => upd(cam.patch)}>
                  {cam.label}
                </button>
              ))}
            </div>
          </div>
          <ColorInput label="Luce Primaria / Neon" value={layer.accentColor} onChange={(accentColor) => upd({ accentColor })} />
          <ColorInput label="Luce Secondaria" value={layer.secondaryColor} onChange={(secondaryColor) => upd({ secondaryColor })} />
          <ColorInput label="Cielo / Atmosfera" value={layer.skyColor} onChange={(skyColor) => upd({ skyColor })} />
          <SliderInput label="Orbita Camera" value={layer.cameraAngle ?? 0.35} min={-1.4} max={1.4} step={0.04} onChange={(cameraAngle) => upd({ cameraAngle })} />
          <SliderInput label="Altezza Camera" value={layer.cameraHeight ?? 4.2} min={1.2} max={9} step={0.2} onChange={(cameraHeight) => upd({ cameraHeight })} />
          <SliderInput label="Distanza Camera" value={layer.cameraDistance ?? 13} min={7} max={22} step={0.3} onChange={(cameraDistance) => upd({ cameraDistance })} />
          <SliderInput label="Target X" value={layer.cameraTargetX ?? 0.8} min={-4} max={4} step={0.2} onChange={(cameraTargetX) => upd({ cameraTargetX })} />
          <SliderInput label="Target Y" value={layer.cameraTargetY ?? 2.2} min={0} max={6} step={0.2} onChange={(cameraTargetY) => upd({ cameraTargetY })} />
          <SliderInput label="FOV Camera" value={layer.fov ?? 46} min={30} max={75} step={1} suffix="°" onChange={(fov) => upd({ fov })} />
          <SliderInput label="Esposizione (ACES)" value={layer.exposure ?? 1.25} min={0.6} max={2.0} step={0.05} onChange={(exposure) => upd({ exposure })} />
        </div>
      )}

      {/* ---- THREE.JS 3D PROP / MODEL INSPECTOR ---- */}
      {layer.type === 'prop3d' && (
        <div className="prop-group">
          <div className="section-label">Prop 3D PBR / Modello Custom</div>
          <div className="prop-field">
            <label>Oggetto 3D</label>
            <select
              className="field-select"
              value={layer.propType || 'pet-dragon'}
              onChange={(e) => upd({ propType: e.target.value })}
            >
              {PROP_3D_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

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
            <Upload size={12} /> Importa Modello .GLB / .OBJ
          </button>

          <div className="prop-field">
            <label>Pose Rapide 3D</label>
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

          <ColorInput label="Colore Primario" value={layer.primaryColor || '#38bdf8'} onChange={(primaryColor) => upd({ primaryColor })} />
          <ColorInput label="Accento / Oro / Glow" value={layer.accentColor || '#facc15'} onChange={(accentColor) => upd({ accentColor })} />
          <ColorInput label="Secondario / Gemme" value={layer.secondaryColor || '#a855f7'} onChange={(secondaryColor) => upd({ secondaryColor })} />
          <SliderInput label="Rotazione Y (Yaw)" value={layer.yaw ?? 0.48} min={-3.14} max={3.14} step={0.05} onChange={(yaw) => upd({ yaw })} />
          <SliderInput label="Inclinazione X (Pitch)" value={layer.pitch ?? 0.22} min={-1.2} max={1.2} step={0.05} onChange={(pitch) => upd({ pitch })} />
          <SliderInput label="Rollio Z (Roll)" value={layer.roll ?? 0} min={-1.2} max={1.2} step={0.05} onChange={(roll) => upd({ roll })} />
          <SliderInput label="Zoom Modello" value={layer.zoom ?? 1.05} min={0.5} max={2.2} step={0.05} onChange={(zoom) => upd({ zoom })} />
          <SliderInput label="Metallicità" value={layer.metalness ?? 0.35} min={0} max={1} step={0.05} onChange={(metalness) => upd({ metalness })} />
          <SliderInput label="Esposizione Studio" value={layer.exposure ?? 1.32} min={0.6} max={2.2} step={0.05} onChange={(exposure) => upd({ exposure })} />
          <ColorInput label="Rim-Light Glow" value={layer.rimLightColor || '#38e8ff'} onChange={(rimLightColor) => upd({ rimLightColor })} />
          <SliderInput label="Intensità Rim-Light" value={layer.rimLightSize ?? 22} min={0} max={56} step={1} suffix="px" onChange={(rimLightSize) => upd({ rimLightSize })} />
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
            <SliderInput
              label="Tolleranza Colore"
              value={cutoutTol}
              min={10}
              max={95}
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
                  const res = await removeBackgroundFromImage(sourceUrl, { tolerance: cutoutTol, feather: 18 });
                  upd({
                    _originalSrc: layer._originalSrc || layer.src || sourceUrl,
                    src: res.dataUrl,
                    robloxUser: '',
                    robloxAssetId: '',
                    robloxGameId: '',
                  });
                  setCutoutStatus(`Sfondo rimosso (${res.removedPct}% area)`);
                } catch (err) {
                  setCutoutStatus(err.message || 'Errore cutout');
                } finally {
                  setCutoutBusy(false);
                }
              }}
            >
              <Eraser size={12} /> {cutoutBusy ? 'Elaborazione...' : 'Rimuovi Sfondo (Auto)'}
            </button>
            {cutoutStatus && <div style={{ fontSize: 10, color: '#4ade80', marginTop: 4 }}>{cutoutStatus}</div>}
          </div>

          <ColorInput label="Rim-Light 1 (Sinistra)" value={layer.rimLightColor || '#00e5ff'} onChange={(rimLightColor) => upd({ rimLightColor })} />
          <SliderInput label="Intensità Rim-Light 1" value={layer.rimLightSize ?? 28} min={0} max={60} step={1} suffix="px" onChange={(rimLightSize) => upd({ rimLightSize })} />
          <ColorInput label="Rim-Light 2 (Destra)" value={layer.rimLight2Color || '#ff2a85'} onChange={(rimLight2Color) => upd({ rimLight2Color })} />
          <SliderInput label="Intensità Rim-Light 2" value={layer.rimLight2Size ?? 0} min={0} max={60} step={1} suffix="px" onChange={(rimLight2Size) => upd({ rimLight2Size })} />
          <SliderInput label="Sfumatura Base (Blend)" value={layer.bottomFade ?? 0} min={0} max={0.55} step={0.02} onChange={(bottomFade) => upd({ bottomFade })} />
          <SliderInput label="Contrasto" value={layer.contrast ?? 1.1} min={0.6} max={1.8} step={0.02} onChange={(contrast) => upd({ contrast })} />
          <SliderInput label="Saturazione" value={layer.saturate ?? 1.15} min={0} max={2.0} step={0.05} onChange={(saturate) => upd({ saturate })} />
          <SliderInput label="Tonalità (Hue)" value={layer.hueRotate ?? 0} min={-180} max={180} step={5} suffix="°" onChange={(hueRotate) => upd({ hueRotate })} />
          <SliderInput label="Contorno Sticker" value={layer.strokeWidth ?? 0} min={0} max={14} step={1} suffix="px" onChange={(strokeWidth) => upd({ strokeWidth })} />
          <SliderInput label="Bordi Arrotondati" value={layer.borderRadius ?? 0} min={0} max={200} step={2} suffix="px" onChange={(borderRadius) => upd({ borderRadius })} />
        </div>
      )}

      {/* ---- 3D TEXT INSPECTOR ---- */}
      {layer.type === 'text' && (
        <div className="prop-group">
          <div className="section-label">Tipografia 3D GFX</div>
          <div className="prop-field">
            <label>Testo (doppio click sul canvas)</label>
            <textarea
              className="field-input"
              style={{ height: 52, padding: 6, resize: 'vertical' }}
              value={layer.text || ''}
              onChange={(e) => upd({ text: e.target.value })}
            />
          </div>

          {/* 1-Click Style Presets */}
          <div className="prop-field">
            <label>Stili Rapidi GFX</label>
            <div className="swatch-row">
              {TEXT_STYLE_PRESETS.map((st) => (
                <button
                  key={st.id}
                  className="style-swatch-btn"
                  title={st.name}
                  style={{
                    background: `linear-gradient(180deg, ${st.fillStart}, ${st.fillMid}, ${st.fillEnd})`,
                  }}
                  onClick={() =>
                    upd({
                      fillStart: st.fillStart,
                      fillMid: st.fillMid,
                      fillEnd: st.fillEnd,
                      strokeColor: st.strokeColor,
                      extrudeColor: st.extrudeColor,
                      glowColor: st.glowColor,
                    })
                  }
                />
              ))}
            </div>
          </div>

          <div className="prop-grid-2">
            <div className="prop-field">
              <label>Font</label>
              <select
                className="field-select"
                value={layer.fontFamily || 'Lilita One'}
                onChange={(e) => upd({ fontFamily: e.target.value })}
              >
                {FONTS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <NumInput label="Dimensione (px)" value={layer.fontSize} min={16} max={420} onChange={(fontSize) => upd({ fontSize })} />
          </div>

          <div className="prop-field">
            <label>Allineamento</label>
            <div className="mode-switch" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
              {['left', 'center', 'right'].map((al) => (
                <button
                  key={al}
                  className={(layer.align || 'left') === al ? 'active' : ''}
                  onClick={() => upd({ align: al })}
                >
                  {al === 'left' ? 'Sinistra' : al === 'center' ? 'Centro' : 'Destra'}
                </button>
              ))}
            </div>
          </div>

          <ColorInput label="Gradiente Top" value={layer.fillStart} onChange={(fillStart) => upd({ fillStart })} />
          <ColorInput label="Gradiente Mid" value={layer.fillMid} onChange={(fillMid) => upd({ fillMid })} />
          <ColorInput label="Gradiente Bottom" value={layer.fillEnd} onChange={(fillEnd) => upd({ fillEnd })} />
          <ColorInput label="Colore Bordo" value={layer.strokeColor} onChange={(strokeColor) => upd({ strokeColor })} />
          <SliderInput label="Spessore Bordo" value={layer.strokeWidth ?? 20} min={0} max={40} step={1} suffix="px" onChange={(strokeWidth) => upd({ strokeWidth })} />
          <SliderInput label="Doppio Bordo Esterno" value={layer.outerStrokeWidth ?? 0} min={0} max={10} step={1} suffix="px" onChange={(outerStrokeWidth) => upd({ outerStrokeWidth })} />
          <SliderInput label="Estrusione 3D" value={layer.extrudeDepth ?? 14} min={0} max={28} step={1} suffix="px" onChange={(extrudeDepth) => upd({ extrudeDepth })} />
          <SliderInput label="Inclinazione (Skew)" value={layer.skewX ?? -6} min={-20} max={20} step={1} suffix="°" onChange={(skewX) => upd({ skewX })} />
          <SliderInput label="Prospettiva 3D" value={layer.perspectiveTilt ?? 0} min={-18} max={18} step={1} suffix="°" onChange={(perspectiveTilt) => upd({ perspectiveTilt })} />
          <label className="check-inline" style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
            <input
              type="checkbox"
              checked={Boolean(layer.glossy)}
              onChange={(e) => upd({ glossy: e.target.checked })}
            />
            <span>Riflesso Glossy Studio (Top Sheen)</span>
          </label>
        </div>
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
          <div className="section-label">Effetto VFX (12 Tipi)</div>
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
