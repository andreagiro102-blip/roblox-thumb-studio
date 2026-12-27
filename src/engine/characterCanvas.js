import * as THREE from 'three';
import { bleedDrawRect, computeBleed, finishMargin, setCanvasBleed, setCanvasFacts } from '../../shared/layerBleed.js';
import { createSkyLight, createSoftSun } from './three/AccumulationPass.js';
import { subjectCamera } from './three/subjectCamera.js';
import { worldMood } from './three/worlds/index.js';
import { rgb } from './three/worlds/kit.js';
import { worldEnvironment } from './worldCanvas.js';
import { buildRobloxCharacterRig } from './three/RobloxRigBuilder.js';
import { clearHeadFromProps, measureFaceVisibility, measureHandProps, measureProjectedRect } from './three/projectedRect.js';
import { disposeSceneGraph, webglStudio } from './three/WebGLStudioRenderer.js';

/**
 * Applies optional crisp sticker outline & studio drop-shadow around the rendered
 * transparent 3D character onto targetCanvas (matches ProCutoutEngine GFX finish!).
 */
function compositeStickerFinish(targetCanvas, rawCanvas, layer) {
  const w = targetCanvas.width;
  const h = targetCanvas.height;
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  const strokeW = Math.max(0, Math.min(20, Number(layer.strokeWidth ?? 0)));
  const strokeColor = layer.strokeColor || '#ffffff';
  const rimSize = Math.max(0, Math.min(60, Number(layer.rimLightSize ?? 0)));
  const rimColor = layer.rimLightColor || '';

  // Optional 16-angle smooth sticker outline silhouette
  if (strokeW > 0.5) {
    const mask = document.createElement('canvas');
    mask.width = w;
    mask.height = h;
    const mctx = mask.getContext('2d');
    mctx.drawImage(rawCanvas, 0, 0, w, h);
    mctx.globalCompositeOperation = 'source-in';
    mctx.fillStyle = strokeColor;
    mctx.fillRect(0, 0, w, h);

    ctx.save();
    if (rimColor && rimSize > 0) {
      ctx.shadowColor = rimColor;
      ctx.shadowBlur = rimSize;
    } else if (layer.shadow?.enabled) {
      ctx.shadowColor = layer.shadow.color || 'rgba(0,0,0,0.72)';
      ctx.shadowBlur = layer.shadow.blur || 32;
      ctx.shadowOffsetX = layer.shadow.offsetX || 0;
      ctx.shadowOffsetY = layer.shadow.offsetY || 18;
    }

    const steps = 16;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      ctx.drawImage(mask, Math.cos(a) * strokeW, Math.sin(a) * strokeW);
    }
    ctx.restore();
  }

  // Draw crisp 3D character render on top
  ctx.save();
  if (strokeW <= 0.5) {
    if (rimColor && rimSize > 0) {
      ctx.shadowColor = rimColor;
      ctx.shadowBlur = rimSize;
    } else if (layer.shadow?.enabled) {
      ctx.shadowColor = layer.shadow.color || 'rgba(0,0,0,0.72)';
      ctx.shadowBlur = layer.shadow.blur || 32;
      ctx.shadowOffsetX = layer.shadow.offsetX || 0;
      ctx.shadowOffsetY = layer.shadow.offsetY || 18;
    }
  }
  ctx.drawImage(rawCanvas, 0, 0, w, h);
  ctx.restore();
}

/** Draws a `rig3d` layer on `canvas`. */
export function renderCharacterToCanvas(canvas, raw, layer, options) {
  return renderSubjectLayer(canvas, raw, layer, buildRobloxCharacterRig, { width: 820, height: 980, zoom: 1.05, yaw: -0.34 }, options);
}

/** Light of a photo studio, for subjects without a world behind them. */
const STUDIO = { key: '#fff8ec', keyPower: 2.3, keyFrom: [0.62, 0.9, 0.8], sky: '#eaf2ff', ground: '#5a6478', ambient: 1.1, glow: '#ffffff', exposure: 1, sunSize: 0.12 };

/**
 * Lights the subject as the world behind it is lit, plus what a photographer would add: a soft light on the face and
 * two behind the back that draw a bright edge around the body. Returns what must move between the passes.
 */
function lightSubject(scene, layer, world) {
  const mood = world ? { sunSize: 0.09, ...worldMood(world).mood } : STUDIO;
  const mirror = layer.flipX ? -1 : 1;
  const color = (c) => new THREE.Color(...rgb(c));
  // The mood tints the subject without swallowing it: skin and clothes must stay recognisable
  const softened = (c, k) => color(c).lerp(new THREE.Color('#ffffff'), k);
  const lamp = (c, power, x, y, z) => {
    const light = new THREE.DirectionalLight(c, power);
    light.position.set(x * mirror, y, z);
    scene.add(light);
    return light;
  };

  const from = new THREE.Vector3(mood.keyFrom[0] * mirror, mood.keyFrom[1], mood.keyFrom[2]).normalize().multiplyScalar(14);
  // Night worlds have a faint sun: the subject still has to be the brightest thing in the picture
  const key = lamp(softened(mood.key, 0.4), Math.max(1.8, Math.min(2.05, mood.keyPower * 0.8)), 0, 0, 0);
  key.position.copy(from);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 1, far: 30 });
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.02;
  scene.add(key.target);

  const moveSky = createSkyLight(scene, { sky: softened(mood.sky, 0.35).toArray(), horizon: softened(mood.sky, 0.35).toArray(), power: 0.85, axis: [-0.25 * mirror, 1, 0.55], reach: 5.5, mapSize: 768, distance: 14 });
  scene.add(new THREE.HemisphereLight(color(mood.sky), color(mood.ground), 0.4));
  lamp('#fff6ea', 0.75, -3.2, 1.2, 8);

  const glow = color(layer.rimLightColor || mood.glow);
  lamp(glow, 1.9, -6, 4.2, -6);
  lamp(layer.rimLight2Color ? color(layer.rimLight2Color) : glow, 1.5, 6.5, 2.4, -6);
  return { movers: [moveSky, createSoftSun(key, mood.sunSize ?? 0.09)], exposure: mood.exposure };
}

/**
 * Draws any 3D subject (character, creature) on `canvas`: light of the world behind it, optional outline and glow.
 * `build(layer)` returns a group whose `userData.face` is the mesh of its face; `defaults` fill missing props.
 * `raw` is a scratch canvas, `world` the backdrop layer that lights the subject, `draft` a quick version.
 * Returns the bleed, i.e. how far the drawing exceeds the layer box.
 */
export function renderSubjectLayer(canvas, raw, layer, build, defaults, { world = null, draft = false } = {}) {
  const w = Math.max(64, Math.round(layer.width || defaults.width));
  const h = Math.max(64, Math.round(layer.height || defaults.height));

  const scene = new THREE.Scene();
  const camera = subjectCamera(layer, defaults.zoom);
  if (world) {
    scene.environment = worldEnvironment(world);
    scene.environmentIntensity = 0.35;
  }
  const { movers, exposure } = lightSubject(scene, layer, world);

  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  root.rotation.set(
    Number(layer.pitch ?? 0.06),
    Number(layer.yaw ?? defaults.yaw),
    Number(layer.roll ?? 0)
  );
  scene.add(root);

  const rig = build(layer);
  root.add(rig);
  clearHeadFromProps(root, camera);

  // Grow the canvas (never the character) when the pose, prop or outline exceeds the layer box
  const nextBleed = computeBleed(measureProjectedRect(root, camera, w, h), w, h, finishMargin(layer));
  const faceVisible = measureFaceVisibility(rig.userData.face, root, camera);
  const faceRect = rig.userData.face ? measureProjectedRect(rig.userData.face, camera, w, h) : null;
  const propLines = measureHandProps(root, camera, w, h);
  const full = bleedDrawRect(nextBleed, w, h);
  camera.setViewOffset(w, h, full.x, full.y, full.width, full.height);

  raw.width = full.width;
  raw.height = full.height;

  webglStudio.renderSubjectToCanvas(raw, scene, camera, {
    width: full.width,
    height: full.height,
    maxDim: 2048,
    draft,
    movers,
    exposure: (Number(layer.exposure ?? 1.06) / 1.06) * exposure,
    bloomStrength: Number(layer.bloomStrength ?? 0.16),
    bloomScale: Math.min(1, h / 1000),
    bloomInside: true,
    envMode: 'studio',
    envIntensity: 0.45,
  });
  disposeSceneGraph(scene);

  if (canvas.width !== full.width || canvas.height !== full.height) {
    canvas.width = full.width;
    canvas.height = full.height;
  }
  compositeStickerFinish(canvas, raw, layer);
  setCanvasBleed(canvas, nextBleed);
  setCanvasFacts(canvas, { faceVisible, faceRect, propLines });
  return nextBleed;
}
