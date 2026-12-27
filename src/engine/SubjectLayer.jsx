import React, { useEffect, useRef, useState } from 'react';
import { bleedCssStyle, NO_BLEED } from '../../shared/layerBleed.js';
import { renderCharacterToCanvas } from './characterCanvas.js';
import { renderCreatureToCanvas } from './creatureCanvas.js';
import { drawSoon, forget } from './renderQueue.js';
import { useStageWorld } from './StageContext.js';

const KINDS = {
  rig3d: { draw: renderCharacterToCanvas, width: 820, height: 980 },
  creature3d: { draw: renderCreatureToCanvas, width: 520, height: 520 },
};

/** Props that move or label the layer without changing its picture. */
const PLACEMENT = new Set(['id', 'name', 'x', 'y', 'rotation', 'opacity', 'visible', 'locked', 'flipY', 'blendMode', 'grounded']);

/** Character (`rig3d`) or creature (`creature3d`), lit by the world behind it. */
export function SubjectLayer({ layer }) {
  const kind = KINDS[layer.type];
  const canvasRef = useRef(null);
  const rawRef = useRef(null);
  const [bleed, setBleed] = useState(NO_BLEED);
  const { world, key } = useStageWorld();
  const look = JSON.stringify(layer, (name, value) => (PLACEMENT.has(name) ? undefined : value));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    rawRef.current ||= document.createElement('canvas');
    drawSoon(canvas, (draft) => {
      const next = kind.draw(canvas, rawRef.current, layer, { world, draft });
      setBleed((prev) => (['left', 'top', 'right', 'bottom'].every((k) => prev[k] === next[k]) ? prev : next));
    });
  }, [look, key]);
  useEffect(() => {
    const canvas = canvasRef.current;
    return () => forget(canvas);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-layer-canvas={layer.type}
      style={{
        ...bleedCssStyle(bleed, Math.max(64, Math.round(layer.width || kind.width)), Math.max(64, Math.round(layer.height || kind.height)), layer.flipX, layer.flipY),
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  );
}
