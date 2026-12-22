/**
 * BloxThumb Studio v7 — Real Pixel-Alpha Visual Bounds Engine (Browser)
 *
 * Scans live rendered <canvas> elements (ProText, Lit/Cutout Images, External 3D GLB/OBJ)
 * to compute exact non-transparent ink bounding boxes in scene coordinates.
 *
 * This solves the core positioning problem: boxes remain manually resizable in the UI,
 * while snapping, alignment, spatial CTR audits, and Guided Agent Vision ALWAYS operate
 * on the true visible pixels rather than oversized empty transparent containers!
 */

import { estimateLayerVisualBounds } from '../../shared/visualBoundsEstimator.js';
import { canvasRectToBoxRect, getCanvasBleed, getCanvasFacts } from '../../shared/layerBleed.js';

/**
 * Fast 2-pass alpha scanner on a 2D/WebGL canvas.
 * Returns local tight bounding box { left, top, right, bottom, width, height }
 * in canvas pixel coordinates, or null if completely transparent / unreadable.
 */
// Letters and bodies are opaque, their shadow and glow are not. Counting the shadow as ink made "16px
// below the title" mean 16px below its shadow.
const INK_ALPHA = 110;
const FAINT_ALPHA = 16; // layers that are all glow (orbs, fades)

export function scanCanvasAlphaBounds(canvas) {
  if (!canvas || canvas.width <= 0 || canvas.height <= 0) return null;
  const w = canvas.width;
  const h = canvas.height;

  // Downsample large canvases into a lightweight scratch canvas (<= 640px max side)
  // so scanning stays cheap even for 1920x1080 layers and works on WebGL canvases too!
  const maxDim = 640;
  const scale = Math.min(1, maxDim / Math.max(w, h));
  const sw = Math.max(4, Math.round(w * scale));
  const sh = Math.max(4, Math.round(h * scale));

  let data;
  try {
    const tmp = document.createElement('canvas');
    tmp.width = sw;
    tmp.height = sh;
    const tctx = tmp.getContext('2d', { willReadFrequently: true });
    if (!tctx) return null;
    tctx.clearRect(0, 0, sw, sh);
    tctx.drawImage(canvas, 0, 0, sw, sh);
    data = tctx.getImageData(0, 0, sw, sh).data;
  } catch {
    // Tainted cross-origin canvas fallback
    return null;
  }

  let minX = sw;
  let minY = sh;
  let maxX = -1;
  let maxY = -1;

  for (const threshold of [INK_ALPHA, FAINT_ALPHA]) {
    for (let y = 0; y < sh; y++) {
      const rowOff = y * sw * 4;
      for (let x = 0; x < sw; x++) {
        if (data[rowOff + x * 4 + 3] >= threshold) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX >= minX) break;
  }

  if (maxX < minX || maxY < minY) return null;

  // Solid ink on the outermost row or column means the drawing continues past the canvas and is cut
  const SOLID = 150;
  const solidRun = (count, alphaAt) => {
    let n = 0;
    for (let i = 0; i < count; i++) if (alphaAt(i) >= SOLID) n++;
    return n >= Math.max(3, count * 0.012);
  };
  const alpha = (x, y) => data[(y * sw + x) * 4 + 3];
  const cutSides = [
    solidRun(sh, (i) => alpha(0, i)) && 'left',
    solidRun(sw, (i) => alpha(i, 0)) && 'top',
    solidRun(sh, (i) => alpha(sw - 1, i)) && 'right',
    solidRun(sw, (i) => alpha(i, sh - 1)) && 'bottom',
  ].filter(Boolean);

  // Map back to full canvas dimensions with +1px safety margin for sub-pixel anti-aliasing
  const inv = 1 / scale;
  const left = Math.max(0, Math.floor(minX * inv) - 1);
  const top = Math.max(0, Math.floor(minY * inv) - 1);
  const right = Math.min(w, Math.ceil((maxX + 1) * inv) + 1);
  const bottom = Math.min(h, Math.ceil((maxY + 1) * inv) + 1);

  return {
    left,
    top,
    right,
    bottom,
    width: Math.max(1, right - left),
    height: Math.max(1, bottom - top),
    canvasWidth: w,
    canvasHeight: h,
    cutSides,
  };
}

/**
 * Projects a local tight rect (inside layer's 0..width x 0..height box) into scene-space
 * axis-aligned bounding box (accounting for layer rotation around its center).
 */
export function localRectToSceneBounds(layer, localRect) {
  const boxX = Math.round(Number(layer.x) || 0);
  const boxY = Math.round(Number(layer.y) || 0);
  const boxW = Math.max(1, Math.round(Number(layer.width) || 100));
  const boxH = Math.max(1, Math.round(Number(layer.height) || 100));
  const rotDeg = Number(layer.rotation) || 0;

  // Scale local canvas coords to layer logical box coords
  const sx = boxW / Math.max(1, localRect.canvasWidth || boxW);
  const sy = boxH / Math.max(1, localRect.canvasHeight || boxH);

  let lx1 = localRect.left * sx;
  let ly1 = localRect.top * sy;
  let lx2 = localRect.right * sx;
  let ly2 = localRect.bottom * sy;

  // Account for flipX / flipY if applied via CSS on non-baked canvases (model3d / rig3d)
  if (layer.type === 'model3d' || layer.type === 'prop3d' || layer.type === 'rig3d') {
    if (layer.flipX) {
      const nl1 = boxW - lx2;
      const nl2 = boxW - lx1;
      lx1 = nl1;
      lx2 = nl2;
    }
    if (layer.flipY) {
      const nt1 = boxH - ly2;
      const nt2 = boxH - ly1;
      ly1 = nt1;
      ly2 = nt2;
    }
  }

  let minX;
  let minY;
  let maxX;
  let maxY;

  if (Math.abs(rotDeg) < 0.25) {
    minX = boxX + lx1;
    minY = boxY + ly1;
    maxX = boxX + lx2;
    maxY = boxY + ly2;
  } else {
    const rad = (rotDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const cx = boxX + boxW * 0.5;
    const cy = boxY + boxH * 0.5;
    const corners = [
      [lx1 - boxW * 0.5, ly1 - boxH * 0.5],
      [lx2 - boxW * 0.5, ly1 - boxH * 0.5],
      [lx2 - boxW * 0.5, ly2 - boxH * 0.5],
      [lx1 - boxW * 0.5, ly2 - boxH * 0.5],
    ];
    minX = Infinity;
    minY = Infinity;
    maxX = -Infinity;
    maxY = -Infinity;
    for (const [dx, dy] of corners) {
      const rx = cx + dx * cos - dy * sin;
      const ry = cy + dx * sin + dy * cos;
      if (rx < minX) minX = rx;
      if (rx > maxX) maxX = rx;
      if (ry < minY) minY = ry;
      if (ry > maxY) maxY = ry;
    }
  }

  const x = Math.round(minX);
  const y = Math.round(minY);
  const width = Math.max(4, Math.round(maxX - minX));
  const height = Math.max(4, Math.round(maxY - minY));
  const boxArea = Math.max(1, boxW * boxH);
  const localArea = Math.max(1, (lx2 - lx1) * (ly2 - ly1));

  return {
    x,
    y,
    width,
    height,
    right: x + width,
    bottom: y + height,
    cx: Math.round(x + width * 0.5),
    cy: Math.round(y + height * 0.5),
    local: {
      left: Math.round(lx1),
      top: Math.round(ly1),
      right: Math.round(lx2),
      bottom: Math.round(ly2),
      width: Math.max(4, Math.round(lx2 - lx1)),
      height: Math.max(4, Math.round(ly2 - ly1)),
    },
    padding: {
      left: Math.max(0, Math.round(lx1)),
      top: Math.max(0, Math.round(ly1)),
      right: Math.max(0, Math.round(boxW - lx2)),
      bottom: Math.max(0, Math.round(boxH - ly2)),
    },
    wastedPaddingPct: Math.max(0, Math.min(99, Math.round((1 - localArea / boxArea) * 100))),
    box: { x: boxX, y: boxY, width: boxW, height: boxH, rotation: rotDeg },
    source: 'pixel',
  };
}

/**
 * Measures tight pixel-accurate visual bounds for every visible content layer
 * currently mounted inside `stageEl`.
 */
export function measureStageVisualBounds(scene, stageEl) {
  const map = {};
  if (!scene?.layers) return map;

  for (const layer of scene.layers) {
    if (layer.visible === false || layer.type === 'frame' || layer.type === 'vfx') continue;

    const host = stageEl?.querySelector?.(`[data-layer-id="${CSS.escape(layer.id)}"]`);
    const canvas = host?.querySelector?.('canvas');

    if (canvas && canvas.width > 0 && canvas.height > 0) {
      const local = scanCanvasAlphaBounds(canvas);
      if (local) {
        const { faceVisible, faceRect, propLines } = getCanvasFacts(canvas);
        const toScene = ({ x, y }) => {
          const b = localRectToSceneBounds(layer, { left: x, right: x, top: y, bottom: y });
          return { x: b.x, y: b.y };
        };
        const face = faceRect && localRectToSceneBounds(layer, faceRect);
        map[layer.id] = {
          ...localRectToSceneBounds(layer, canvasRectToBoxRect(local, getCanvasBleed(canvas))),
          ...(Number.isFinite(faceVisible) ? { faceVisible } : {}),
          ...(face ? { face: { x: face.x, y: face.y, width: face.width, height: face.height } } : {}),
          ...(propLines?.length ? { props: propLines.map((ends) => ends.map(toScene)) } : {}),
          // Photos legitimately fill their box edge to edge
          cutSides: layer.type === 'image' ? [] : local.cutSides,
        };
        continue;
      }
    }

    // For inline SVG shapes or code layers, check SVG getBBox if available
    const svg = host?.querySelector?.('svg');
    if (svg && typeof svg.getBBox === 'function') {
      try {
        const vb = svg.viewBox?.baseVal;
        const bb = svg.getBBox();
        if (vb && vb.width > 0 && vb.height > 0 && bb.width > 0 && bb.height > 0) {
          const pad = Math.max(0, Number(layer.strokeWidth ?? 8)) * 0.5;
          map[layer.id] = localRectToSceneBounds(layer, {
            left: Math.max(0, bb.x - pad),
            top: Math.max(0, bb.y - pad),
            right: Math.min(vb.width, bb.x + bb.width + pad),
            bottom: Math.min(vb.height, bb.y + bb.height + pad),
            width: bb.width + pad * 2,
            height: bb.height + pad * 2,
            canvasWidth: vb.width,
            canvasHeight: vb.height,
          });
          continue;
        }
      } catch {
        // fallback below
      }
    }

    map[layer.id] = {
      ...estimateLayerVisualBounds(layer),
      box: {
        x: Math.round(Number(layer.x) || 0),
        y: Math.round(Number(layer.y) || 0),
        width: Math.max(1, Math.round(Number(layer.width) || 100)),
        height: Math.max(1, Math.round(Number(layer.height) || 100)),
        rotation: Number(layer.rotation) || 0,
      },
    };
  }

  return map;
}
