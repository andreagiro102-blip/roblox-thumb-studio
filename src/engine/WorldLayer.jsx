import React, { useEffect, useRef } from 'react';
import { renderWorldToLayerCanvas } from './worldCanvas.js';

/** Generated 3D scenery (`world3d`). Redrawn only when something visible changes, never while it is moved. */
export function WorldLayer({ layer }) {
  const canvasRef = useRef(null);
  const paletteKey = Array.isArray(layer.palette) ? layer.palette.join() : '';

  useEffect(() => {
    if (canvasRef.current) renderWorldToLayerCanvas(canvasRef.current, layer);
  }, [layer.width, layer.height, layer.world, layer.time, layer.seed, layer.focus, paletteKey, layer.blur]);

  return <canvas ref={canvasRef} data-layer-canvas="world3d" style={{ width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }} />;
}
