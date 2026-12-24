import React from 'react';
import { FlipHorizontal, RotateCcw, Shuffle } from 'lucide-react';
import { CREATURE_TYPES, WORLD_TYPES } from '../../shared/worldCatalog.js';
import { MiniColor, MiniSlider } from './CharacterPosePanel';

const TIMES = [
  { id: 'auto', label: 'Tipica del mondo' },
  { id: 'day', label: 'Giorno' },
  { id: 'sunset', label: 'Tramonto' },
  { id: 'night', label: 'Notte' },
];
const FOCUS = [
  { id: 'left', label: 'Sinistra' },
  { id: 'center', label: 'Centro' },
  { id: 'right', label: 'Destra' },
];
const PALETTE_LABELS = ['Cielo in alto', 'Orizzonte', 'Terreno', 'Blocchi', 'Luce'];
const EXPRESSIONS = [
  { id: 'happy', label: 'Felice' },
  { id: 'angry', label: 'Arrabbiata' },
  { id: 'shocked', label: 'Sorpresa' },
];

function Select({ label, value, options, onChange }) {
  return (
    <div className="prop-field">
      <label>{label}</label>
      <select className="field-select" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.id} value={o.id}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

/** Any other arrangement: small numbers are easy to read, write down and give to an agent. */
export function shuffledSeed(current) {
  const next = 1 + Math.floor(Math.random() * 998);
  return next === Number(current) ? next + 1 : next;
}

export function WorldPanel({ layer, onUpdate }) {
  const world = WORLD_TYPES.find((w) => w.id === layer.world) || WORLD_TYPES[0];
  const palette = world.palette.map((c, i) => layer.palette?.[i] || c);
  return (
    <div className="prop-group">
      <div className="section-label">Mondo 3D</div>
      <Select label="Ambiente" value={world.id} options={WORLD_TYPES} onChange={(id) => onUpdate({ world: id, name: `Mondo · ${WORLD_TYPES.find((w) => w.id === id).label}`, palette: null })} />
      <div className="prop-grid-2">
        <Select label="Ora del giorno" value={layer.time || 'auto'} options={TIMES} onChange={(time) => onUpdate({ time })} />
        <Select label="Posto per il personaggio" value={layer.focus || 'right'} options={FOCUS} onChange={(focus) => onUpdate({ focus })} />
      </div>
      <div className="prop-field">
        <label>Disposizione (seed)</label>
        <div style={{ display: 'flex', gap: 4 }}>
          <input
            type="number"
            className="field-input"
            style={{ flex: 1, minWidth: 0 }}
            value={layer.seed ?? 7}
            onChange={(e) => onUpdate({ seed: Math.round(Number(e.target.value) || 0) })}
          />
          <button className="btn btn-outline" onClick={() => onUpdate({ seed: shuffledSeed(layer.seed) })} title="Stesso mondo, disposizione diversa">
            <Shuffle size={12} /> Rimescola
          </button>
        </div>
      </div>
      <MiniSlider label="Sfocatura dello sfondo" value={layer.blur ?? 0.35} min={0} max={1} step={0.05} suffix="" onChange={(blur) => onUpdate({ blur })} />
      <div className="prop-grid-2">
        {PALETTE_LABELS.map((label, i) => (
          <MiniColor key={label} label={label} value={palette[i]} onChange={(c) => onUpdate({ palette: palette.map((old, j) => (j === i ? c : old)) })} />
        ))}
      </div>
      {layer.palette && (
        <button className="btn btn-outline" style={{ width: '100%' }} onClick={() => onUpdate({ palette: null })}>
          <RotateCcw size={12} /> Colori originali
        </button>
      )}
    </div>
  );
}

export function CreaturePanel({ layer, onUpdate }) {
  const pick = (id) => {
    const kind = CREATURE_TYPES.find((c) => c.id === id);
    onUpdate({ creature: id, name: `Creatura · ${kind.label}`, bodyColor: kind.body, accentColor: kind.accent, expression: kind.scary ? 'angry' : 'happy' });
  };
  return (
    <div className="prop-group">
      <div className="section-label">Creatura 3D</div>
      <div className="prop-grid-2">
        <Select label="Creatura" value={layer.creature || 'cat'} options={CREATURE_TYPES} onChange={pick} />
        <Select label="Espressione" value={layer.expression || 'happy'} options={EXPRESSIONS} onChange={(expression) => onUpdate({ expression })} />
        <MiniColor label="Corpo" value={layer.bodyColor} onChange={(bodyColor) => onUpdate({ bodyColor })} />
        <MiniColor label="Dettagli" value={layer.accentColor} onChange={(accentColor) => onUpdate({ accentColor })} />
      </div>
      <MiniSlider label="Rotazione (Yaw)" value={layer.yaw ?? -0.4} min={-3.14} max={3.14} step={0.04} suffix="" onChange={(yaw) => onUpdate({ yaw })} />
      <MiniSlider label="Inclinazione (Pitch)" value={layer.pitch ?? 0.08} min={-0.8} max={0.8} step={0.04} suffix="" onChange={(pitch) => onUpdate({ pitch })} />
      <MiniSlider label="Zoom Creatura" value={layer.zoom ?? 1} min={0.55} max={2.2} step={0.04} suffix="x" onChange={(zoom) => onUpdate({ zoom })} />
      <MiniSlider label="Contorno Sticker" value={layer.strokeWidth ?? 6} min={0} max={18} step={1} suffix="px" onChange={(strokeWidth) => onUpdate({ strokeWidth })} />
      <div className="prop-grid-2">
        <MiniColor label="Colore Contorno" value={layer.strokeColor || '#ffffff'} onChange={(strokeColor) => onUpdate({ strokeColor })} />
        <MiniColor label="Rim-Light" value={layer.rimLightColor || '#38e8ff'} onChange={(rimLightColor) => onUpdate({ rimLightColor })} />
      </div>
      <MiniSlider label="Glow Rim" value={layer.rimLightSize ?? 16} min={0} max={56} step={1} suffix="px" onChange={(rimLightSize) => onUpdate({ rimLightSize })} />
      <button className={`btn btn-outline ${layer.flipX ? 'btn-active' : ''}`} style={{ width: '100%' }} onClick={() => onUpdate({ flipX: !layer.flipX })}>
        <FlipHorizontal size={12} /> Specchia
      </button>
    </div>
  );
}
