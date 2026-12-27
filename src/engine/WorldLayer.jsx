import React, { useEffect, useRef } from 'react';
import { drawLater, drawSoon, forget } from './renderQueue.js';
import { useStageWorld } from './StageContext.js';
import { castKey, shadowCasters } from './three/stage.js';
import { renderWorldToLayerCanvas } from './worldCanvas.js';

/** Generated 3D scenery (`world3d`). Redrawn only when something visible changes, never while it is moved. */
export function WorldLayer({ layer }) {
  const canvasRef = useRef(null);
  const drawn = useRef('');
  const { scene } = useStageWorld();
  const cast = shadowCasters(scene, layer);
  const look = JSON.stringify([layer.width, layer.height, layer.world, layer.time, layer.seed, layer.focus, layer.palette, layer.blur]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const draw = (draft) => renderWorldToLayerCanvas(canvas, layer, { cast, draft });
    // Only the shadows moved: the scenery can wait for the end of the drag
    (drawn.current === look ? drawLater : drawSoon)(canvas, draw);
    drawn.current = look;
  }, [look, castKey(cast)]);
  useEffect(() => {
    const canvas = canvasRef.current;
    return () => {
      forget(canvas);
      drawn.current = '';
    };
  }, []);

  return <canvas ref={canvasRef} data-layer-canvas="world3d" style={{ width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }} />;
}
