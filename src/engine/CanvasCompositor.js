/**
 * BloxThumb Studio v6 — Native Multi-Layer Offscreen Canvas Compositor & 4K Exporter
 *
 * Replaces fragile DOM-to-SVG html-to-image captures with a deterministic, hardware-accelerated
 * Canvas 2D compositor that reads every rendered WebGL/ProText/VFX/LitImage canvas directly,
 * renders vector badges/frames/shapes natively with crisp anti-aliasing, applies true
 * globalCompositeOperation blend modes, and finishes with pixel-accurate LUT Color Grading,
 * Bloom Halation, Chromatic Aberration, Vignette, and optional Guided Vision overlays.
 *
 * Supports native 1080p, 1:1 Icon, 9:16 Vertical, and 4K (3840x2160) PNG/JPG/WebP output!
 */

import { badgeTextPadding, fitLabelFontSize, labelStroke } from './labelFit.js';
import { applyProColorGradingToCanvas } from './ColorGradingEngine.js';
import { renderProTextToCanvas } from './ProTextEngine.js';
import { renderProVfxToCanvas } from './ProVfxEngine.js';
import { renderWorldToLayerCanvas } from './worldCanvas.js';
import { renderCharacterToCanvas } from './characterCanvas.js';
import { renderCreatureToCanvas } from './creatureCanvas.js';
import { sceneWorld, shadowCasters } from './three/stage.js';
import { ensureFonts } from './fonts.js';
import { finishDrafts } from './renderQueue.js';
import { measureStageVisualBounds } from './VisualBoundsEngine.js';
import { bleedDrawRect, getCanvasBleed } from '../../shared/layerBleed.js';

const BLEND_MAP = {
  normal: 'source-over',
  screen: 'screen',
  overlay: 'overlay',
  multiply: 'multiply',
  lighten: 'lighten',
  darken: 'darken',
  'color-dodge': 'color-dodge',
  'hard-light': 'hard-light',
  'soft-light': 'soft-light',
  lighter: 'lighter',
};

const GUIDE_COLORS = ['#38bdf8', '#facc15', '#f472b6', '#4ade80', '#fb923c', '#c084fc'];

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, Math.min(w, h) * 0.5));
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, rad);
  ctx.closePath();
}

function drawFrameNative(ctx, layer) {
  const w = layer.width;
  const h = layer.height;
  const ft = layer.frameType || 'side-fade-left';
  const color = layer.color || '#050814';
  const accent = layer.accentColor || '#00d8ff';
  const intensity = Number(layer.intensity ?? 0.72);
  const thick = Number(layer.thickness ?? 14);

  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, intensity));

  if (ft === 'bottom-fade') {
    const g = ctx.createLinearGradient(0, h * 0.42, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, color);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (ft === 'side-fade-left') {
    const g = ctx.createLinearGradient(0, 0, w * 0.68, 0);
    g.addColorStop(0, color);
    g.addColorStop(0.5, `${color}bb`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (ft === 'side-fade-right') {
    const g = ctx.createLinearGradient(w, 0, w * 0.32, 0);
    g.addColorStop(0, color);
    g.addColorStop(0.5, `${color}bb`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (ft === 'cinema-bars') {
    const barH = Math.round(h * (Math.max(4, Math.min(20, Math.round(thick * 0.8))) / 100));
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);
  } else if (ft === 'neon-border') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = thick * 2;
    ctx.shadowColor = accent;
    ctx.shadowBlur = thick * 3;
    ctx.strokeRect(0, 0, w, h);
  } else {
    // spotlight
    const g = ctx.createRadialGradient(w * 0.65, h * 0.48, Math.min(w, h) * 0.2, w * 0.65, h * 0.48, Math.max(w, h) * 0.72);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, color);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

const HUD_FONT = "'Lilita One', Impact, sans-serif";

function drawBadgeNative(ctx, layer) {
  const w = layer.width;
  const h = layer.height;
  const isSlanted = layer.badgeStyle === 'slanted';
  const isRibbon = layer.badgeStyle === 'ribbon';
  const isBurst = layer.badgeStyle === 'burst';
  const borderW = layer.borderWidth ?? 6;
  const radius = isRibbon ? 8 : isSlanted ? 16 : isBurst ? 22 : Math.round(h * 0.5);
  const bgStart = layer.bgStart || '#ff4b5c';
  const bgEnd = layer.bgEnd || '#b91c1c';
  const borderColor = layer.borderColor || '#070912';
  const txt = (layer.text || 'BADGE').toUpperCase();

  ctx.save();
  if (isSlanted) {
    ctx.translate(w * 0.5, h * 0.5);
    ctx.transform(1, 0, Math.tan((-10 * Math.PI) / 180), 1, 0, 0);
    ctx.translate(-w * 0.5, -h * 0.5);
  } else if (isBurst) {
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate((-2 * Math.PI) / 180);
    ctx.translate(-w * 0.5, -h * 0.5);
  }

  // Hard 3D bottom lip + drop shadow
  ctx.save();
  if (layer.shadow?.enabled) {
    ctx.shadowColor = layer.shadow.color || 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = layer.shadow.blur || 22;
    ctx.shadowOffsetX = layer.shadow.offsetX || 0;
    ctx.shadowOffsetY = layer.shadow.offsetY || 10;
  }
  ctx.fillStyle = borderColor;
  drawRoundedRectPath(ctx, 0, borderW + 3, w, h, radius);
  ctx.fill();
  ctx.restore();

  // Main body gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, bgStart);
  grad.addColorStop(1, bgEnd);
  ctx.fillStyle = grad;
  drawRoundedRectPath(ctx, 0, 0, w, h, radius);
  ctx.fill();

  // Top glossy sheen highlight
  ctx.save();
  drawRoundedRectPath(ctx, borderW * 0.5, borderW * 0.5, w - borderW, h - borderW, Math.max(2, radius - 3));
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(0, 0, w, Math.max(8, h * 0.24));
  ctx.restore();

  // Crisp border
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = borderW;
  drawRoundedRectPath(ctx, borderW * 0.5, borderW * 0.5, w - borderW, h - borderW, radius);
  ctx.stroke();

  // Un-skew text for clean readability
  if (isSlanted) {
    ctx.translate(w * 0.5, h * 0.5);
    ctx.transform(1, 0, Math.tan((10 * Math.PI) / 180), 1, 0, 0);
    ctx.translate(-w * 0.5, -h * 0.5);
  }

  const maxByH = Math.round((h - borderW * 2 - 14) * 0.62);
  const badgeStack = `'${layer.fontFamily || 'Lilita One'}', Impact, sans-serif`;
  const fontSize = fitLabelFontSize(txt, Math.max(8, Math.min(layer.fontSize || 42, maxByH)), w - borderW * 2 - badgeTextPadding(layer), badgeStack);
  ctx.font = `900 ${fontSize}px '${layer.fontFamily || 'Lilita One'}', Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.58)';
  ctx.shadowOffsetY = 4;
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(0,0,0,0.78)';
  ctx.lineWidth = labelStroke(fontSize, 6);
  ctx.strokeText(txt, w * 0.5, h * 0.52);
  ctx.fillStyle = layer.textColor || '#ffffff';
  ctx.fillText(txt, w * 0.5, h * 0.52);
  ctx.restore();

  ctx.restore();
}

function drawShapeNative(ctx, layer) {
  const w = layer.width;
  const h = layer.height;
  const type = layer.shapeType || 'arrow-curve';
  const fill1 = layer.fillColor || '#ef4444';
  const fill2 = layer.fillEnd || '#991b1b';
  const stroke = layer.strokeColor || '#090b14';
  const sw = Math.max(0, Number(layer.strokeWidth ?? 10));

  ctx.save();
  if (layer.glowColor && layer.glowBlur > 0) {
    ctx.shadowColor = layer.glowColor;
    ctx.shadowBlur = layer.glowBlur;
  } else if (layer.shadow?.enabled) {
    ctx.shadowColor = layer.shadow.color || 'rgba(0,0,0,0.68)';
    ctx.shadowBlur = layer.shadow.blur || 22;
    ctx.shadowOffsetX = layer.shadow.offsetX || 0;
    ctx.shadowOffsetY = layer.shadow.offsetY || 12;
  }

  if (type === 'boss-hp-bar' || type === 'level-bar') {
    const bw = Math.max(4, Math.round(sw * 0.65));
    const r = h * 0.5;
    ctx.fillStyle = '#0a0d16';
    drawRoundedRectPath(ctx, 0, 0, w, h, r);
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = bw;
    ctx.stroke();

    const pct = type === 'level-bar' ? 0.86 : 0.78;
    const pad = bw + 4;
    const fillW = Math.max(h * 0.5, (w - pad * 2) * pct);
    const g = ctx.createLinearGradient(0, pad, 0, h - pad);
    g.addColorStop(0, fill1);
    g.addColorStop(1, fill2);
    ctx.fillStyle = g;
    drawRoundedRectPath(ctx, pad, pad, fillW, h - pad * 2, (h - pad * 2) * 0.5);
    ctx.fill();

    // Gloss highlight
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    drawRoundedRectPath(ctx, pad + 6, pad + 3, fillW - 12, (h - pad * 2) * 0.32, 999);
    ctx.fill();

    const txt = (layer.label || (type === 'level-bar' ? 'LVL 999 · MAX' : 'BOSS HP · 999M')).toUpperCase();
    const labelSize = fitLabelFontSize(txt, Math.max(10, Math.round(h * 0.44)), w - bw * 2 - Math.min(40, w * 0.1), HUD_FONT);
    ctx.font = `900 ${labelSize}px ${HUD_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#090b14';
    ctx.lineWidth = labelStroke(labelSize, 8);
    ctx.strokeText(txt, w * 0.5, h * 0.52);
    ctx.fillStyle = layer.textColor || '#ffffff';
    ctx.fillText(txt, w * 0.5, h * 0.52);
    ctx.restore();
    return;
  }

  if (type === 'rarity-pill' || type === 'tier-badge' || type === 'stat-card' || type === 'robux-tag' || type === 'countdown-timer') {
    const bw = Math.max(4, Math.round(sw * 0.6));
    const rad = type === 'tier-badge' ? 16 : 22;
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, fill1);
    g.addColorStop(1, fill2);
    ctx.fillStyle = g;
    drawRoundedRectPath(ctx, 0, 0, w, h, rad);
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = bw;
    ctx.stroke();

    // Glossy top bar
    ctx.save();
    drawRoundedRectPath(ctx, bw * 0.5, bw * 0.5, w - bw, h - bw, rad - 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, 0, w, h * 0.25);
    ctx.restore();

    const defLabels = {
      'rarity-pill': 'MYTHIC · 0.001%',
      'tier-badge': 'S+ TIER',
      'stat-card': 'SECRET 0.01%',
      'robux-tag': 'R$ FREE REWARD',
      'countdown-timer': '⏱ LIVE EVENT · 24H',
    };
    const txt = (layer.label || defLabels[type] || '').toUpperCase();
    const labelSize = fitLabelFontSize(txt, Math.max(10, Math.round(h * 0.44)), w - bw * 2 - Math.min(40, w * 0.1), HUD_FONT);
    ctx.font = `900 ${labelSize}px ${HUD_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#090b14';
    ctx.lineWidth = labelStroke(labelSize, 7);
    ctx.strokeText(txt, w * 0.5, h * 0.52);
    ctx.fillStyle = layer.textColor || '#ffffff';
    ctx.fillText(txt, w * 0.5, h * 0.52);
    ctx.restore();
    return;
  }

  if (type === 'vs-badge') {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const rx = w * 0.46;
    const ry = h * 0.46;
    const g = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.25, 4, cx, cy, Math.max(rx, ry));
    g.addColorStop(0, fill1 || '#fde047');
    g.addColorStop(1, fill2 || '#dc2626');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(6, sw * 0.8);
    ctx.stroke();

    const txt = (layer.label || 'VS').toUpperCase();
    ctx.font = `900 ${Math.max(36, Math.round(Math.min(w, h) * 0.54))}px 'Bangers', 'Lilita One', Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#090b14';
    ctx.lineWidth = 10;
    ctx.strokeText(txt, cx, cy + 4);
    ctx.fillStyle = layer.textColor || '#ffffff';
    ctx.fillText(txt, cx, cy + 4);
    ctx.restore();
    return;
  }

  // Vector SVG-equivalent paths scaled from 320x220 viewBox
  ctx.save();
  if (layer.flipX || layer.flipY) {
    ctx.translate(layer.flipX ? w : 0, layer.flipY ? h : 0);
    ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
  }
  ctx.scale(w / 320, h / 220);

  const g = ctx.createLinearGradient(0, 0, 0, 220);
  g.addColorStop(0, fill1);
  g.addColorStop(1, fill2);
  ctx.fillStyle = g;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = sw;
  ctx.lineJoin = 'round';

  if (type === 'arrow-curve') {
    const p = new Path2D('M 22 182 Q 95 45 218 72 L 210 26 L 304 94 L 214 166 L 222 118 Q 124 106 58 196 Z');
    ctx.fill(p);
    if (sw > 0) ctx.stroke(p);
  } else if (type === 'arrow-straight') {
    const p = new Path2D('M 18 76 L 196 76 L 196 28 L 304 110 L 196 192 L 196 144 L 18 144 Z');
    ctx.fill(p);
    if (sw > 0) ctx.stroke(p);
  } else if (type === 'starburst') {
    const pts = [
      [160, 8], [190, 56], [248, 26], [238, 82], [308, 88], [260, 126], [304, 174], [240, 174],
      [236, 216], [184, 186], [160, 218], [136, 186], [84, 216], [80, 174], [16, 174], [60, 126],
      [12, 88], [82, 82], [72, 26], [130, 56],
    ];
    ctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.fill();
    if (sw > 0) ctx.stroke();
  } else if (type === 'vs-divider') {
    const pts = [[188, 0], [132, 102], [182, 102], [126, 220], [202, 116], [154, 116], [218, 0]];
    ctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.fill();
    if (sw > 0) ctx.stroke();
  } else if (type === 'circle-ring') {
    ctx.beginPath();
    ctx.ellipse(160, 110, 132, 88, 0, 0, Math.PI * 2);
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(12, sw * 1.8);
    ctx.stroke();
  } else if (type === 'speech-bubble') {
    const p = new Path2D('M 44 20 L 276 20 Q 304 20 304 48 L 304 142 Q 304 170 276 170 L 128 170 L 72 208 L 84 170 L 44 170 Q 16 170 16 142 L 16 48 Q 16 20 44 20 Z');
    ctx.fill(p);
    if (sw > 0) ctx.stroke(p);
  }
  ctx.restore();

  if (layer.label) {
    ctx.font = `900 ${Math.max(26, Math.round(Math.min(w, h) * 0.34))}px 'Lilita One', Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(5, Math.round(sw * 0.8));
    ctx.strokeText(layer.label, w * 0.5, h * 0.52);
    ctx.fillStyle = layer.textColor || '#ffffff';
    ctx.fillText(layer.label, w * 0.5, h * 0.52);
  }
  ctx.restore();
}

/**
 * Draws Guided Agent Vision overlays (pixel rulers, Roblox safe-zone corners,
 * and TIGHT REAL-PIXEL visualBounds boxes + IDs) directly on the composited canvas!
 */
function drawAgentGuidesNative(ctx, scene, visualBoundsMap = {}) {
  const W = scene.width;
  const H = scene.height;

  ctx.save();
  // Safe margin border (4% X / 5% Y)
  ctx.setLineDash([12, 8]);
  ctx.strokeStyle = 'rgba(34, 197, 94, 0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(W * 0.04, H * 0.05, W * 0.92, H * 0.9);

  // Roblox Discover bottom danger corners
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
  ctx.strokeStyle = 'rgba(248, 113, 113, 0.9)';
  ctx.lineWidth = 3;
  ctx.fillRect(0, H * 0.84, W * 0.2, H * 0.16);
  ctx.strokeRect(0, H * 0.84, W * 0.2, H * 0.16);
  ctx.fillRect(W * 0.78, H * 0.84, W * 0.22, H * 0.16);
  ctx.strokeRect(W * 0.78, H * 0.84, W * 0.22, H * 0.16);

  // Quarter ruler ticks
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.font = '700 22px "JetBrains Mono", monospace';
  for (const f of [0.25, 0.5, 0.75]) {
    const x = Math.round(W * f);
    const y = Math.round(H * f);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.fillRect(x - 44, 6, 88, 28);
    ctx.fillRect(6, y - 14, 88, 28);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`x=${x}`, x, 20);
    ctx.fillText(`y=${y}`, 50, y);
  }

  // Layer TIGHT visualBounds boxes (solid bright) + faint outer box if padded
  scene.layers.forEach((l, idx) => {
    if (l.visible === false || ['frame', 'vfx', 'world3d'].includes(l.type)) return;
    if (l.type === 'image' && l.objectFit === 'cover' && l.width >= W * 0.85 && l.height >= H * 0.85) return;

    const col = GUIDE_COLORS[idx % GUIDE_COLORS.length];
    const vb = visualBoundsMap[l.id] || {
      x: Math.round(l.x),
      y: Math.round(l.y),
      width: Math.round(l.width),
      height: Math.round(l.height),
      wastedPaddingPct: 0,
    };

    // Faint dashed outer resizable container if it has significant transparent padding
    if ((vb.wastedPaddingPct || 0) >= 12) {
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 2;
      ctx.strokeRect(l.x, l.y, l.width, l.height);
      ctx.restore();
    }

    // Solid bright tight box around ACTUAL visible pixels!
    ctx.setLineDash([]);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(vb.x, vb.y, vb.width, vb.height);

    const tag = `[z:${idx}] ${l.id} (${vb.x},${vb.y} ${vb.width}×${vb.height})`;
    ctx.font = '700 21px "JetBrains Mono", monospace';
    const tw = ctx.measureText(tag).width + 18;
    const tx = Math.max(6, Math.min(W - tw - 6, vb.x));
    const ty = Math.max(40, Math.min(H - 36, vb.y - 34 >= 40 ? vb.y - 34 : vb.y + 4));
    ctx.fillStyle = 'rgba(9,11,18,0.9)';
    ctx.fillRect(tx, ty, tw, 30);
    ctx.fillStyle = col;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, tx + 9, ty + 15);
  });
  ctx.restore();
}

/**
 * Composites the full scene natively to a crisp HTML5 Canvas and returns a data URL.
 * Reads live rendered WebGL/ProText/VFX/LitImage canvases from stageEl when available!
 */
export async function compositeSceneToDataUrl(
  scene,
  stageEl,
  {
    format = 'png', // 'png' | 'jpg' | 'jpeg' | 'webp'
    pixelRatio = 1, // 1 = native (e.g. 1920x1080), 2 = 4K (3840x2160), 0.5 = fast preview
    quality = 0.94,
    withGuides = false,
  } = {}
) {
  if (!scene) throw new Error('Scene missing');
  // Whatever is on the stage in its quick version gets its good one before the picture is taken
  await ensureFonts();
  finishDrafts();
  const world = sceneWorld(scene);
  const W = Math.max(64, Math.round(scene.width || 1920));
  const H = Math.max(64, Math.round(scene.height || 1080));
  const ratio = Math.max(0.2, Math.min(2.5, Number(pixelRatio) || 1));

  const outW = Math.round(W * ratio);
  const outH = Math.round(H * ratio);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize 2D compositor context');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(ratio, ratio);

  // 1. Base Canvas Background
  ctx.fillStyle = scene.background?.color || '#090b12';
  ctx.fillRect(0, 0, W, H);

  // 2. Composite every visible layer in strict bottom-to-top Z-order
  for (const layer of scene.layers || []) {
    if (layer.visible === false) continue;

    ctx.save();
    const cx = (Number(layer.x) || 0) + (Number(layer.width) || 0) * 0.5;
    const cy = (Number(layer.y) || 0) + (Number(layer.height) || 0) * 0.5;
    ctx.translate(cx, cy);
    if (layer.rotation) {
      ctx.rotate((Number(layer.rotation) * Math.PI) / 180);
    }
    ctx.translate(-(Number(layer.width) || 0) * 0.5, -(Number(layer.height) || 0) * 0.5);

    ctx.globalAlpha = Math.max(0, Math.min(1, Number(layer.opacity ?? 1)));
    ctx.globalCompositeOperation = BLEND_MAP[layer.blendMode] || 'source-over';

    if (layer.type === 'frame') {
      drawFrameNative(ctx, layer);
    } else if (layer.type === 'badge') {
      drawBadgeNative(ctx, layer);
    } else if (layer.type === 'shape') {
      drawShapeNative(ctx, layer);
    } else {
      // Grab live rendered <canvas> from DOM stage for three3d / avatar3d / prop3d / image / text / vfx
      const host = stageEl?.querySelector?.(`[data-layer-id="${CSS.escape(layer.id)}"]`);
      let liveCanvas = host?.querySelector?.('canvas');
      const drawSubject = layer.type === 'rig3d' ? renderCharacterToCanvas : layer.type === 'creature3d' ? renderCreatureToCanvas : null;
      if (drawSubject && !liveCanvas?.width) {
        liveCanvas = document.createElement('canvas');
        drawSubject(liveCanvas, document.createElement('canvas'), layer, { world });
      }

      if (layer.type === 'world3d' && (ratio > 1.05 || !liveCanvas?.width)) {
        // 4K export: draw the scenery again with more pixels instead of enlarging the one on the stage
        const tmp = document.createElement('canvas');
        renderWorldToLayerCanvas(tmp, layer, { scale: Math.max(1, ratio), cast: shadowCasters(scene, layer) });
        ctx.drawImage(tmp, 0, 0, layer.width, layer.height);
      } else if (liveCanvas && liveCanvas.width > 0 && liveCanvas.height > 0) {
        if (layer.type === 'rig3d' || layer.type === 'creature3d') {
          if (layer.flipX || layer.flipY) {
            ctx.translate(layer.flipX ? layer.width : 0, layer.flipY ? layer.height : 0);
            ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
          }
        } else if (layer.type === 'model3d' || layer.type === 'prop3d') {
          const filters = [];
          if (layer.rimLightColor && layer.rimLightSize > 0) {
            filters.push(`drop-shadow(0 0 ${layer.rimLightSize}px ${layer.rimLightColor})`);
          }
          if (layer.shadow?.enabled) {
            filters.push(
              `drop-shadow(${layer.shadow.offsetX || 0}px ${layer.shadow.offsetY || 18}px ${
                layer.shadow.blur || 28
              }px ${layer.shadow.color || 'rgba(0,0,0,0.68)'})`
            );
          }
          if (filters.length) ctx.filter = filters.join(' ');
          if (layer.flipX || layer.flipY) {
            ctx.translate(layer.flipX ? layer.width : 0, layer.flipY ? layer.height : 0);
            ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
          }
        }
        const dest = bleedDrawRect(getCanvasBleed(liveCanvas), Number(layer.width) || 0, Number(layer.height) || 0);
        ctx.drawImage(liveCanvas, dest.x, dest.y, dest.width, dest.height);
        ctx.filter = 'none';
      } else if (layer.type === 'text') {
        const tmp = document.createElement('canvas');
        renderProTextToCanvas(tmp, layer);
        const dest = bleedDrawRect(getCanvasBleed(tmp), Number(layer.width) || 0, Number(layer.height) || 0);
        ctx.drawImage(tmp, dest.x, dest.y, dest.width, dest.height);
      } else if (layer.type === 'vfx') {
        const tmp = document.createElement('canvas');
        renderProVfxToCanvas(tmp, layer);
        ctx.drawImage(tmp, 0, 0, layer.width, layer.height);
      }
    }

    ctx.restore();
  }

  // 3. Apply Full-Fidelity Pixel Color Grading LUT + Bloom Halation + Chromatic Aberration + Vignette!
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (scene.colorGrade) {
    applyProColorGradingToCanvas(canvas, scene.colorGrade);
  }

  // Measure real pixel visualBounds from the live stage
  const visualBounds = measureStageVisualBounds(scene, stageEl);

  // 4. Optional Guided Agent Vision Overlays (drawn crisp after color grading!)
  if (withGuides) {
    ctx.save();
    ctx.scale(ratio, ratio);
    drawAgentGuidesNative(ctx, scene, visualBounds);
    ctx.restore();
  }

  const fmt = String(format || 'png').toLowerCase();
  if (fmt === 'jpg' || fmt === 'jpeg') {
    return { dataUrl: canvas.toDataURL('image/jpeg', quality), width: outW, height: outH, visualBounds };
  }
  if (fmt === 'webp') {
    return { dataUrl: canvas.toDataURL('image/webp', quality), width: outW, height: outH, visualBounds };
  }
  return { dataUrl: canvas.toDataURL('image/png'), width: outW, height: outH, visualBounds };
}
