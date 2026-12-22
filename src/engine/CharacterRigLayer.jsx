import React, { useEffect, useRef, useState } from 'react';
import { bleedCssStyle, NO_BLEED } from '../../shared/layerBleed.js';
import { renderCharacterToCanvas } from './characterCanvas.js';

/**
 * Renders an Articulated 3D Poseable Roblox Character Rig (`rig3d`)
 * using SharedWebGLStudio + 4-point HDR studio lighting + sticker outline.
 */
export function CharacterRigLayer({ layer }) {
  const canvasRef = useRef(null);
  const rawCanvasRef = useRef(null);
  const [bleed, setBleed] = useState(NO_BLEED);
  const jointsKey = JSON.stringify(layer.joints || {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !layer) return;

    if (!rawCanvasRef.current) rawCanvasRef.current = document.createElement('canvas');
    const nextBleed = renderCharacterToCanvas(canvas, rawCanvasRef.current, layer);
    setBleed((prev) => (['left', 'top', 'right', 'bottom'].every((k) => prev[k] === nextBleed[k]) ? prev : nextBleed));
  }, [
    layer.width,
    layer.height,
    layer.pose,
    jointsKey,
    layer.expression,
    layer.outfit,
    layer.hat,
    layer.eyewear,
    layer.rightProp,
    layer.leftProp,
    layer.skinColor,
    layer.shirtColor,
    layer.shirtAccent,
    layer.pantsColor,
    layer.shoeColor,
    layer.hatColor,
    layer.propColor,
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
      data-layer-canvas="rig3d"
      style={{
        ...bleedCssStyle(bleed, Math.max(64, Math.round(layer.width || 820)), Math.max(64, Math.round(layer.height || 980)), layer.flipX, layer.flipY),
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  );
}
