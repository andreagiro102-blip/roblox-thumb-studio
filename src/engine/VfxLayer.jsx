import React, { useEffect, useRef } from 'react';
import { renderProVfxToCanvas } from './ProVfxEngine.js';

export function VfxLayer({ layer }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderProVfxToCanvas(canvas, layer);
  }, [
    layer.fxType,
    layer.width,
    layer.height,
    layer.color,
    layer.secondaryColor,
    layer.intensity,
    layer.count,
    layer.seed,
  ]);

  return (
    <canvas
      ref={canvasRef}
      data-layer-canvas="vfx"
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  );
}
