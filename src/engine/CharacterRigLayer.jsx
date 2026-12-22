import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { disposeSceneGraph, webglStudio } from './three/WebGLStudioRenderer.js';
import { buildRobloxCharacterRig } from './three/RobloxRigBuilder.js';
import { clearHeadFromProps, measureFaceVisibility, measureHandProps, measureProjectedRect } from './three/projectedRect.js';
import { bleedCssStyle, bleedDrawRect, computeBleed, finishMargin, NO_BLEED, setCanvasBleed, setCanvasFacts } from '../../shared/layerBleed.js';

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

    const w = Math.max(64, Math.round(layer.width || 820));
    const h = Math.max(64, Math.round(layer.height || 980));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 100);
    const zoom = Math.max(0.5, Math.min(2.4, Number(layer.zoom ?? 1.05)));
    camera.position.set(0, 0.65, 12.2 / zoom);
    camera.lookAt(0, 0.38, 0);

    // 4-Point Studio Softbox Lighting (balanced for rich sculptural Roblox GFX shading)
    scene.add(new THREE.HemisphereLight('#f8fafc', '#475569', 0.78));

    const key = new THREE.DirectionalLight('#fff8ec', 1.6);
    key.position.set(5.2, 7.6, 6.8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 28;
    const d = 5.2;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0012;
    key.shadow.normalBias = 0.025;
    scene.add(key);

    const fill = new THREE.DirectionalLight('#dbeafe', 0.95);
    fill.position.set(-5.0, 0.4, 6.4);
    scene.add(fill);

    const rim1 = new THREE.PointLight(layer.rimLightColor || '#38e8ff', 40, 26, 1.35);
    rim1.position.set(-4.8, 3.6, -3.4);
    scene.add(rim1);

    const rim2 = new THREE.PointLight(layer.rimLight2Color || '#facc15', 30, 26, 1.35);
    rim2.position.set(4.8, 1.4, -3.0);
    scene.add(rim2);

    const root = new THREE.Group();
    root.rotation.order = 'YXZ';
    root.rotation.set(
      Number(layer.pitch ?? 0.06),
      Number(layer.yaw ?? -0.34),
      Number(layer.roll ?? 0)
    );
    scene.add(root);

    const rig = buildRobloxCharacterRig(layer);
    root.add(rig);
    clearHeadFromProps(root, camera);

    // Grow the canvas (never the character) when the pose, prop or outline exceeds the layer box
    const nextBleed = computeBleed(measureProjectedRect(root, camera, w, h), w, h, finishMargin(layer));
    const faceVisible = measureFaceVisibility(rig.userData.face, root, camera);
    const faceRect = rig.userData.face ? measureProjectedRect(rig.userData.face, camera, w, h) : null;
    const propLines = measureHandProps(root, camera, w, h);
    const full = bleedDrawRect(nextBleed, w, h);
    camera.setViewOffset(w, h, full.x, full.y, full.width, full.height);

    if (!rawCanvasRef.current) rawCanvasRef.current = document.createElement('canvas');
    const raw = rawCanvasRef.current;
    raw.width = full.width;
    raw.height = full.height;

    webglStudio.renderSubjectToCanvas(raw, scene, camera, {
      width: full.width,
      height: full.height,
      maxDim: 2048,
      toneMapping: 'neutral',
      // Neutral has no built-in boost: this keeps saved "exposure" values at the same brightness
      exposure: Number(layer.exposure ?? 1.06) * 0.8,
      bloomStrength: Number(layer.bloomStrength ?? 0.16),
      envMode: 'studio',
      envIntensity: 0.65,
    });
    disposeSceneGraph(scene);

    if (canvas.width !== full.width || canvas.height !== full.height) {
      canvas.width = full.width;
      canvas.height = full.height;
    }
    compositeStickerFinish(canvas, raw, layer);
    setCanvasBleed(canvas, nextBleed);
    setCanvasFacts(canvas, { faceVisible, faceRect, propLines });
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
