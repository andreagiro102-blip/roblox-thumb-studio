import * as THREE from 'three';
import { buildWorld } from './three/worlds/index.js';
import { addShadowCasters } from './three/stage.js';
import { disposeSceneGraph, webglStudio } from './three/WebGLStudioRenderer.js';

/** Longest side ever rendered: a 4K export is upscaled from here. */
const MAX_DIM = 2560;
/** Distance of the hero from the camera: the plane that stays sharp. */
const FOCUS = 11;

/**
 * Draws a `world3d` layer on `canvas`, opaque and edge to edge. `scale` renders more pixels than the layer box
 * (high resolution export). `cast` lists the subjects of the scene that leave a shadow on the ground, `draft` is a
 * quick version for the moments of a drag. Same input, same pixels out.
 */
export function renderWorldToLayerCanvas(canvas, layer, { scale = 1, cast = [], draft = false } = {}) {
  const w = Math.max(64, Math.round((layer.width || 1920) * scale));
  const h = Math.max(64, Math.round((layer.height || 1080) * scale));
  const { scene, camera, mood, movers } = buildWorld({
    world: layer.world,
    seed: layer.seed,
    focus: layer.focus,
    palette: layer.palette,
    time: layer.time,
    aspect: w / h,
  });
  addShadowCasters(scene, camera, layer, cast);
  const blur = Math.max(0, Math.min(1, Number(layer.blur ?? 0.35)));
  // Blur in fractions of the picture height for something at the horizon, turned into the width of the lens
  const radius = (blur * 0.022 * 2 * Math.tan((camera.fov * Math.PI) / 360)) * FOCUS;
  try {
    return webglStudio.renderWorldToCanvas(canvas, scene, camera, {
      width: w,
      height: h,
      maxDim: MAX_DIM,
      draft,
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
      movers,
      lens: { radius, focus: FOCUS },
    });
  } finally {
    disposeSceneGraph(scene);
  }
}

const captured = new Map();

/** Light that reaches a subject standing in this world. Kept for the last few worlds: every subject asks for it. */
export function worldEnvironment(layer) {
  const { world, seed, focus, palette, time } = layer;
  const key = JSON.stringify([world, seed, focus, palette, time]);
  const { renderer } = webglStudio.ensureInitialized(512, 512);
  const kept = captured.get(key);
  // A lost context takes its textures with it
  if (kept?.renderer === renderer) return kept.target.texture;
  const { scene, focusNdc } = buildWorld({ world, seed, focus, palette, time });
  const target = webglStudio.captureEnvironment(scene, new THREE.Vector3(focusNdc * 5, 2.6, 0));
  disposeSceneGraph(scene);
  captured.set(key, { renderer, target });
  if (captured.size > 4) {
    const [oldest, { target: old }] = captured.entries().next().value;
    old.dispose();
    captured.delete(oldest);
  }
  return target.texture;
}
