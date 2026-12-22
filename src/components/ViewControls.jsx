import React from 'react';
import { Grid, LayoutGrid, Magnet, ZoomIn, ZoomOut } from 'lucide-react';

/** Zoom and guides, right under the canvas they act on. */
export function ViewControls({ zoomFit, onFit, onZoomBy, snap, onSnap, safeZones, onSafeZones, thirds, onThirds }) {
  const toggle = (active, onClick, Icon, title) => (
    <button className={`icon-btn ${active ? 'active' : ''}`} onClick={onClick} title={title} aria-label={title} aria-pressed={active}>
      <Icon size={13} />
    </button>
  );
  return (
    <>
      <button className="icon-btn" onClick={() => onZoomBy(-0.1)} title="Riduci" aria-label="Riduci">
        <ZoomOut size={13} />
      </button>
      <button className={`btn view-fit ${zoomFit ? 'btn-active' : ''}`} onClick={onFit} title="Adatta la tela alla finestra">
        Adatta
      </button>
      <button className="icon-btn" onClick={() => onZoomBy(0.1)} title="Ingrandisci" aria-label="Ingrandisci">
        <ZoomIn size={13} />
      </button>
      <span className="sep">|</span>
      {toggle(snap, onSnap, Magnet, 'Aggancio automatico')}
      {toggle(safeZones, onSafeZones, Grid, 'Zone coperte dalla grafica di Roblox')}
      {toggle(thirds, onThirds, LayoutGrid, 'Griglia dei terzi')}
    </>
  );
}
