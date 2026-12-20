import React from 'react';
import { Sparkles } from 'lucide-react';
import {
  FONTS,
  TEXT_PATTERN_PRESETS,
  TEXT_STYLE_PRESETS,
  TEXT_WARP_PRESETS,
} from '../engine/sceneSchema';

function SliderRow({ label, value, min, max, step = 1, suffix = '', onChange }) {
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

function ColorField({ label, value, fallback = '#ffffff', onChange }) {
  const safe = /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : fallback;
  return (
    <div className="prop-field">
      <label>{label}</label>
      <div className="color-row">
        <input type="color" value={safe} onChange={(e) => onChange(e.target.value)} />
        <input type="text" className="field-input" value={value || ''} onChange={(e) => onChange(e.target.value)} />
      </div>
    </div>
  );
}

export function TypographyDesigner({ layer, onUpdate }) {
  const applyPreset = (st) => {
    onUpdate({
      fillStart: st.fillStart,
      fillMid: st.fillMid,
      fillEnd: st.fillEnd,
      fillPattern: st.fillPattern || 'gradient',
      strokeColor: st.strokeColor,
      outerStrokeColor: st.outerStrokeColor || '#ffffff',
      outerStrokeWidth: Math.max(4, layer.outerStrokeWidth || 5),
      extrudeColor: st.extrudeColor,
      glowColor: st.glowColor,
      accentColor: st.accentColor || '#38e8ff',
    });
  };

  return (
    <>
      <div className="prop-group">
        <div className="section-label">Testo Headline 3D (usa [PAROLA] per accento!)</div>
        <textarea
          className="field-textarea"
          rows={2}
          value={layer.text || ''}
          placeholder="Es. NEW [MYTHIC] BOSS"
          onChange={(e) => onUpdate({ text: e.target.value })}
        />
        <div className="prop-grid-2" style={{ marginTop: 6 }}>
          <div className="prop-field">
            <label>Font Impact</label>
            <select
              className="field-select"
              value={layer.fontFamily || 'Lilita One'}
              onChange={(e) => onUpdate({ fontFamily: e.target.value })}
            >
              {FONTS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div className="prop-field">
            <label>Allineamento</label>
            <select
              className="field-select"
              value={layer.align || 'left'}
              onChange={(e) => onUpdate({ align: e.target.value })}
            >
              <option value="left">Sinistra</option>
              <option value="center">Centro</option>
              <option value="right">Destra</option>
            </select>
          </div>
        </div>

        <SliderRow label="Dimensione Font" value={layer.fontSize ?? 160} min={28} max={340} step={2} suffix="px" onChange={(fontSize) => onUpdate({ fontSize }, false)} />
        <SliderRow label="Spaziatura Lettere" value={layer.letterSpacing ?? 2} min={-4} max={24} step={1} suffix="px" onChange={(letterSpacing) => onUpdate({ letterSpacing }, false)} />
      </div>

      {/* Pro Visual Style Swatch Gallery (16 Presets) */}
      <div className="prop-group">
        <div className="section-label">
          <Sparkles size={11} style={{ marginRight: 4 }} />
          Stili GFX Pro (16 Preset)
        </div>
        <div className="typo-swatch-grid">
          {TEXT_STYLE_PRESETS.map((st) => (
            <button
              key={st.id}
              className="typo-swatch-btn"
              title={st.name}
              onClick={() => applyPreset(st)}
              style={{
                background: `linear-gradient(180deg, ${st.fillStart} 0%, ${st.fillMid} 52%, ${st.fillEnd} 100%)`,
                borderColor: st.outerStrokeColor || '#3f3f46',
              }}
            >
              <span style={{ textShadow: `0 2px 0 ${st.strokeColor}, 0 0 8px rgba(0,0,0,0.85)` }}>
                {st.name.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Curve Warp & Surface Pattern */}
      <div className="prop-group">
        <div className="section-label">Curvatura Warp & Texture Superficie</div>
        <div className="prop-grid-2">
          <div className="prop-field">
            <label>Curva Warp</label>
            <select
              className="field-select"
              value={layer.warpType || 'none'}
              onChange={(e) =>
                onUpdate({
                  warpType: e.target.value,
                  warpAmount: e.target.value === 'none' ? 0 : Math.max(0.16, layer.warpAmount || 0.2),
                })
              }
            >
              {TEXT_WARP_PRESETS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.label}
                </option>
              ))}
            </select>
          </div>
          <div className="prop-field">
            <label>Materiale / Texture</label>
            <select
              className="field-select"
              value={layer.fillPattern || 'gradient'}
              onChange={(e) => onUpdate({ fillPattern: e.target.value })}
            >
              {TEXT_PATTERN_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {(layer.warpType || 'none') !== 'none' && (
          <SliderRow
            label="Intensità Curva Warp"
            value={layer.warpAmount ?? 0.18}
            min={0.04}
            max={0.55}
            step={0.02}
            onChange={(warpAmount) => onUpdate({ warpAmount }, false)}
          />
        )}

        <SliderRow label="Inclinazione Skew" value={layer.skewX ?? -6} min={-22} max={22} step={1} suffix="°" onChange={(skewX) => onUpdate({ skewX }, false)} />
      </div>

      {/* 3D Extrusion, Multi-Stroke & Finishes */}
      <div className="prop-group">
        <div className="section-label">Estrusione 3D, Doppio Bordo & Finiture</div>
        <SliderRow label="Profondità 3D" value={layer.extrudeDepth ?? 14} min={0} max={32} step={1} suffix="px" onChange={(extrudeDepth) => onUpdate({ extrudeDepth }, false)} />
        <SliderRow label="Angolo 3D" value={layer.extrudeAngle ?? 78} min={15} max={165} step={3} suffix="°" onChange={(extrudeAngle) => onUpdate({ extrudeAngle }, false)} />
        <SliderRow label="Bordo Primario" value={layer.strokeWidth ?? 18} min={0} max={36} step={1} suffix="px" onChange={(strokeWidth) => onUpdate({ strokeWidth }, false)} />
        <SliderRow label="Bordo Esterno Pop" value={layer.outerStrokeWidth ?? 5} min={0} max={14} step={1} suffix="px" onChange={(outerStrokeWidth) => onUpdate({ outerStrokeWidth }, false)} />
        <SliderRow label="Glow Blur" value={layer.glowBlur ?? 26} min={0} max={64} step={2} suffix="px" onChange={(glowBlur) => onUpdate({ glowBlur }, false)} />

        <div className="prop-grid-2">
          <ColorField label="Fill Top" value={layer.fillStart} fallback="#fff8c5" onChange={(fillStart) => onUpdate({ fillStart })} />
          <ColorField label="Fill Mid" value={layer.fillMid} fallback="#ffcb2b" onChange={(fillMid) => onUpdate({ fillMid })} />
          <ColorField label="Fill Bottom" value={layer.fillEnd} fallback="#ff6b00" onChange={(fillEnd) => onUpdate({ fillEnd })} />
          <ColorField label="Parola [Accento]" value={layer.accentColor} fallback="#38e8ff" onChange={(accentColor) => onUpdate({ accentColor })} />
          <ColorField label="Colore 3D" value={layer.extrudeColor} fallback="#2d1202" onChange={(extrudeColor) => onUpdate({ extrudeColor })} />
          <ColorField label="Bordo Esterno" value={layer.outerStrokeColor} fallback="#ffffff" onChange={(outerStrokeColor) => onUpdate({ outerStrokeColor })} />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 6 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }}>
            <input type="checkbox" checked={layer.glossy !== false} onChange={(e) => onUpdate({ glossy: e.target.checked })} />
            Glossy Sheen
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }}>
            <input type="checkbox" checked={layer.innerBevel !== false} onChange={(e) => onUpdate({ innerBevel: e.target.checked })} />
            Inner Bevel
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }}>
            <input type="checkbox" checked={Boolean(layer.sparkles)} onChange={(e) => onUpdate({ sparkles: e.target.checked })} />
            Star Sparkles
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }}>
            <input type="checkbox" checked={layer.uppercase !== false} onChange={(e) => onUpdate({ uppercase: e.target.checked })} />
            MAIUSCOLO
          </label>
        </div>
      </div>
    </>
  );
}
