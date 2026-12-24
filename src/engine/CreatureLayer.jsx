import React, { useEffect, useRef, useState } from 'react';
import { bleedCssStyle, NO_BLEED } from '../../shared/layerBleed.js';
import { renderCreatureToCanvas } from './creatureCanvas.js';

/** Blocky 3D creature (`creature3d`): pet, monster or boss, finished like the character. */
export function CreatureLayer({ layer }) {
  const canvasRef = useRef(null);
  const rawCanvasRef = useRef(null);
  const [bleed, setBleed] = useState(NO_BLEED);

  useEffect(() => {
    if (!canvasRef.current) return;
    if (!rawCanvasRef.current) rawCanvasRef.current = document.createElement('canvas');
    const next = renderCreatureToCanvas(canvasRef.current, rawCanvasRef.current, layer);
    setBleed((prev) => (['left', 'top', 'right', 'bottom'].every((k) => prev[k] === next[k]) ? prev : next));
  }, [
    layer.width,
    layer.height,
    layer.creature,
    layer.bodyColor,
    layer.accentColor,
    layer.expression,
    layer.yaw,
    layer.pitch,
    layer.roll,
    layer.zoom,
    layer.exposure,
    layer.bloomStrength,
    layer.rimLightColor,
    layer.rimLight2Color,
    layer.rimLightSize,
    layer.strokeWidth,
    layer.strokeColor,
    layer.shadow?.enabled,
    layer.shadow?.blur,
    layer.shadow?.color,
    layer.shadow?.offsetX,
    layer.shadow?.offsetY,
  ]);

  return (
    <canvas
      ref={canvasRef}
      data-layer-canvas="creature3d"
      style={{
        ...bleedCssStyle(bleed, Math.max(64, Math.round(layer.width || 520)), Math.max(64, Math.round(layer.height || 520)), layer.flipX, layer.flipY),
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  );
}
