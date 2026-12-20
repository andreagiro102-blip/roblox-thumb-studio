import React from 'react';
import { Sparkles, Wand2 } from 'lucide-react';
import { COLOR_GRADE_PRESETS } from '../engine/sceneSchema';

function SliderRow({ label, value, min, max, step = 0.02, onChange }) {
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
        <span className="range-val">{Math.round(Number(value ?? 0) * 100) / 100}</span>
      </div>
    </div>
  );
}

export function LightingGradePanel({ scene, onUpdateScene, onAutoPolish }) {
  const grade = scene.colorGrade || {};

  const patchGrade = (patch) => {
    onUpdateScene({
      colorGrade: { ...grade, preset: 'custom', ...patch },
    });
  };

  return (
    <div className="prop-group">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <span className="section-label" style={{ margin: 0 }}>
          <Sparkles size={11} style={{ marginRight: 4 }} />
          LUT Color Grading & Post-FX Pro
        </span>
        {onAutoPolish && (
          <button
            className="btn btn-primary"
            style={{ height: 22, fontSize: 10.5, padding: '0 8px' }}
            onClick={onAutoPolish}
            title="Sincronizza luci, rim-light, bloom, bordi e LUT in 1 click!"
          >
            <Wand2 size={11} /> Auto-Polish
          </button>
        )}
      </div>

      <div className="quick-chips" style={{ marginBottom: 8 }}>
        {COLOR_GRADE_PRESETS.map((g) => {
          const active = (grade.preset || 'none') === g.id;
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
                    vibrance: g.vibrance ?? 0,
                    brightness: g.brightness,
                    warmth: g.warmth,
                    vignette: g.vignette,
                    bloom: g.bloom ?? 0,
                    chromatic: g.chromatic ?? 0,
                    grain: g.grain ?? 0,
                    shadowTint: g.shadowTint || '',
                    highlightTint: g.highlightTint || '',
                  },
                })
              }
            >
              {g.label}
            </button>
          );
        })}
      </div>

      <SliderRow label="Contrasto S-Curve" value={grade.contrast ?? 1} min={0.75} max={1.45} step={0.02} onChange={(contrast) => patchGrade({ contrast })} />
      <SliderRow label="Saturazione" value={grade.saturate ?? 1} min={0.4} max={1.65} step={0.02} onChange={(saturate) => patchGrade({ saturate })} />
      <SliderRow label="Vibrance (Pelle-Safe)" value={grade.vibrance ?? 0} min={-0.3} max={0.5} step={0.02} onChange={(vibrance) => patchGrade({ vibrance })} />
      <SliderRow label="Luminosità" value={grade.brightness ?? 1} min={0.75} max={1.3} step={0.02} onChange={(brightness) => patchGrade({ brightness })} />
      <SliderRow label="Temperatura Colore" value={grade.warmth ?? 0} min={-30} max={35} step={1} onChange={(warmth) => patchGrade({ warmth })} />
      <SliderRow label="HDR Bloom Halation" value={grade.bloom ?? 0} min={0} max={0.8} step={0.02} onChange={(bloom) => patchGrade({ bloom })} />
      <SliderRow label="Chromatic Aberration" value={grade.chromatic ?? 0} min={0} max={0.8} step={0.02} onChange={(chromatic) => patchGrade({ chromatic })} />
      <SliderRow label="Vignetta Finale" value={grade.vignette ?? 0} min={0} max={0.75} step={0.02} onChange={(vignette) => patchGrade({ vignette })} />
      <SliderRow label="Film Grain Cinema" value={grade.grain ?? 0} min={0} max={0.5} step={0.02} onChange={(grain) => patchGrade({ grain })} />

      <div className="prop-grid-2" style={{ marginTop: 4 }}>
        <div className="prop-field">
          <label>Split-Tone Ombre</label>
          <div className="color-row">
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(grade.shadowTint || '') ? grade.shadowTint : '#162044'}
              onChange={(e) => patchGrade({ shadowTint: e.target.value })}
            />
            <input
              type="text"
              className="field-input"
              value={grade.shadowTint || ''}
              placeholder="nessuno"
              onChange={(e) => patchGrade({ shadowTint: e.target.value })}
            />
          </div>
        </div>
        <div className="prop-field">
          <label>Split-Tone Luci</label>
          <div className="color-row">
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(grade.highlightTint || '') ? grade.highlightTint : '#fff5d6'}
              onChange={(e) => patchGrade({ highlightTint: e.target.value })}
            />
            <input
              type="text"
              className="field-input"
              value={grade.highlightTint || ''}
              placeholder="nessuno"
              onChange={(e) => patchGrade({ highlightTint: e.target.value })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
