import { buildWorld } from './three/worlds/index.js';
import { disposeSceneGraph, webglStudio } from './three/WebGLStudioRenderer.js';

/** Longest side ever rendered: a 4K export is upscaled from here. */
const MAX_DIM = 2560;

/**
 * Draws a `world3d` layer on `canvas`, opaque and edge to edge. `scale` renders more pixels than the layer box
 * (high resolution export). Same layer in, same pixels out.
 */
export function renderWorldToLayerCanvas(canvas, layer, { scale = 1 } = {}) {
  const w = Math.max(64, Math.round((layer.width || 1920) * scale));
  const h = Math.max(64, Math.round((layer.height || 1080) * scale));
  const { scene, camera, mood } = buildWorld({
    world: layer.world,
    seed: layer.seed,
    focus: layer.focus,
    palette: layer.palette,
    time: layer.time,
    aspect: w / h,
  });
  const blur = Math.max(0, Math.min(1, Number(layer.blur ?? 0.35)));
  const pixels = Math.min(MAX_DIM / Math.max(w, h), 1) * Math.min(w, h);
  try {
    return webglStudio.renderWorldToCanvas(canvas, scene, camera, {
      width: w,
      height: h,
      maxDim: MAX_DIM,
      toneMapping: 'neutral',
      exposure: mood.exposure,
      envIntensity: mood.env ?? 0.3,
      bloomStrength: mood.bloom,
      bloomRadius: 0.62,
      bloomThreshold: mood.bloomThreshold ?? 1.1,
      vignette: mood.vignette ?? 0.2,
      chromatic: 0,
      saturation: mood.saturation,
      contrast: mood.contrast ?? 1.02,
      blur: (blur * 14 * pixels) / 1080,
      blurRange: mood.blurRange ?? [17, 62],
      ao: mood.ao ?? 1,
    });
  } finally {
    disposeSceneGraph(scene);
  }
}
