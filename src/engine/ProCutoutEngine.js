/**
 * BloxThumb Studio v6 — Pro Cutout, Spill Decontamination & Directional Rim-Light Engine
 *
 * Capabilities:
 * 1. Smart Auto-Background Cutout (multi-edge corner clustering + BFS flood-fill + anti-aliased feather)
 * 2. Chroma Key Mode (Green / Blue / Custom screen removal for Roblox Studio green-screen renders!)
 * 3. Color Spill Decontamination (removes green/sky color fringes on subject silhouette edges)
 * 4. Smart Auto-Crop to Subject Bounding Box (strips wasted transparent margins)
 * 5. True Directional Alpha-Edge Rim-Light & Smooth Circular Sticker Outline Renderer
 *    (paints real studio lighting directly onto the avatar/PNG silhouette edge — no muddy blobs!)
 */

import { bleedDrawRect, computeBleed, filterMargin, NO_BLEED, setCanvasBleed } from '../../shared/layerBleed.js';

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11);
}

function hexToRgb(hex) {
  const clean = String(hex || '#00ff00').replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 0,
      parseInt(clean[1] + clean[1], 16) || 0,
      parseInt(clean[2] + clean[2], 16) || 0,
    ];
  }
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Impossibile caricare immagine per elaborazione'));
    img.src = src;
  });
}

/**
 * Finds the tight opaque bounding box inside ImageData for Auto-Crop.
 */
function findOpaqueBounds(data, w, h, alphaThreshold = 18) {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] >= alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  const pad = 4;
  return {
    x: Math.max(0, minX - pad),
    y: Math.max(0, minY - pad),
    w: Math.min(w, maxX + pad + 1) - Math.max(0, minX - pad),
    h: Math.min(h, maxY + pad + 1) - Math.max(0, minY - pad),
  };
}

/**
 * Desaturates / neutralizes green or key-color spill on semi-transparent edge pixels.
 */
function decontaminateSpill(data, w, h, keyRgb, strength = 0.65) {
  const [kr, kg, kb] = keyRgb;
  const isGreen = kg > kr + 28 && kg > kb + 28;
  const isBlue = kb > kr + 28 && kb > kg + 28;

  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    const a = data[i + 3];
    if (a === 0) continue;

    // Only touch boundary / semi-translucent or high-spill pixels
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    if (isGreen) {
      const maxRB = Math.max(r, b);
      if (g > maxRB + 10) {
        const excess = (g - maxRB) * strength;
        data[i + 1] = Math.max(0, Math.round(g - excess));
      }
    } else if (isBlue) {
      const maxRG = Math.max(r, g);
      if (b > maxRG + 10) {
        const excess = (b - maxRG) * strength;
        data[i + 2] = Math.max(0, Math.round(b - excess));
      }
    } else if (a < 230) {
      // General edge color pull away from key color
      const d = colorDist(r, g, b, kr, kg, kb);
      if (d < 85) {
        const factor = (1 - d / 85) * strength * 0.55;
        const luma = r * 0.3 + g * 0.59 + b * 0.11;
        data[i] = Math.round(r + (luma - r) * factor);
        data[i + 1] = Math.round(g + (luma - g) * factor);
        data[i + 2] = Math.round(b + (luma - b) * factor);
      }
    }
  }
}

/**
 * Advanced Cutout API supporting Auto Flood-Fill, Chroma Key (Green/Blue/Custom),
 * Spill Removal, and Smart Auto-Crop.
 */
export async function proRemoveBackground(
  imgSrc,
  {
    mode = 'auto', // 'auto' | 'chroma-green' | 'chroma-blue' | 'chroma-custom'
    keyColor = '#00ff00',
    tolerance = 36,
    feather = 18,
    despill = true,
    autoCrop = false,
  } = {}
) {
  const img = await loadImage(imgSrc);
  const w = Math.min(1800, img.naturalWidth || img.width);
  const h = Math.min(1800, img.naturalHeight || img.height);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  const tol = Math.max(8, Math.min(130, Number(tolerance) || 36));
  const softTol = tol + Math.max(4, Math.min(50, Number(feather) || 18));
  let removedPixels = 0;
  let primaryRef = [0, 255, 0];

  if (mode.startsWith('chroma')) {
    const targetHex = mode === 'chroma-green' ? '#00ff00' : mode === 'chroma-blue' ? '#0055ff' : keyColor;
    const [kr, kg, kb] = hexToRgb(targetHex);
    primaryRef = [kr, kg, kb];

    for (let p = 0; p < w * h; p++) {
      const i = p * 4;
      if (data[i + 3] < 8) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      let metric;
      if (mode === 'chroma-green') {
        const greenDom = g - Math.max(r, b);
        metric = greenDom > 15 ? Math.max(0, 120 - greenDom * 1.45) : colorDist(r, g, b, kr, kg, kb);
      } else if (mode === 'chroma-blue') {
        const blueDom = b - Math.max(r, g);
        metric = blueDom > 15 ? Math.max(0, 120 - blueDom * 1.45) : colorDist(r, g, b, kr, kg, kb);
      } else {
        metric = colorDist(r, g, b, kr, kg, kb);
      }

      if (metric <= tol) {
        data[i + 3] = 0;
        removedPixels++;
      } else if (metric <= softTol) {
        const ratio = (metric - tol) / Math.max(1, softTol - tol);
        data[i + 3] = Math.round(data[i + 3] * ratio);
      }
    }
  } else {
    // Smart Auto Border-Seeded BFS Flood-Fill
    const samplePoints = [
      [2, 2],
      [w - 3, 2],
      [2, h - 3],
      [w - 3, h - 3],
      [Math.floor(w / 2), 2],
      [2, Math.floor(h / 2)],
      [w - 3, Math.floor(h / 2)],
    ];
    const refs = samplePoints.map(([sx, sy]) => {
      const idx = (Math.max(0, sy) * w + Math.max(0, sx)) * 4;
      return [data[idx], data[idx + 1], data[idx + 2], data[idx + 3]];
    });
    primaryRef = [refs[0][0], refs[0][1], refs[0][2]];

    const minDistToRef = (idx4) => {
      if (data[idx4 + 3] < 16) return 0;
      const r = data[idx4];
      const g = data[idx4 + 1];
      const b = data[idx4 + 2];
      let best = 999;
      for (const [rr, rg, rb, ra] of refs) {
        if (ra < 16) continue;
        const d = colorDist(r, g, b, rr, rg, rb);
        if (d < best) best = d;
      }
      return best;
    };

    const visited = new Uint8Array(w * h);
    const bgMask = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let qHead = 0;
    let qTail = 0;

    const enqueue = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      const p = y * w + x;
      if (visited[p]) return;
      const d = minDistToRef(p * 4);
      if (d <= softTol) {
        visited[p] = 1;
        bgMask[p] = d <= tol ? 2 : 1;
        if (d <= tol) queue[qTail++] = p;
      }
    };

    for (let x = 0; x < w; x++) {
      enqueue(x, 0);
      enqueue(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      enqueue(0, y);
      enqueue(w - 1, y);
    }

    while (qHead < qTail) {
      const p = queue[qHead++];
      const x = p % w;
      const y = (p - x) / w;
      enqueue(x + 1, y);
      enqueue(x - 1, y);
      enqueue(x, y + 1);
      enqueue(x, y - 1);
    }

    for (let p = 0; p < w * h; p++) {
      if (bgMask[p] === 2) {
        data[p * 4 + 3] = 0;
        removedPixels++;
      } else if (bgMask[p] === 1) {
        const d = minDistToRef(p * 4);
        const alphaRatio = Math.max(0, Math.min(1, (d - tol) / Math.max(1, softTol - tol)));
        data[p * 4 + 3] = Math.round(data[p * 4 + 3] * alphaRatio);
      }
    }
  }

  if (despill) {
    decontaminateSpill(data, w, h, primaryRef, mode.startsWith('chroma') ? 0.8 : 0.45);
  }

  ctx.putImageData(imageData, 0, 0);

  let outCanvas = canvas;
  if (autoCrop) {
    const bounds = findOpaqueBounds(data, w, h);
    if (bounds && bounds.w > 16 && bounds.h > 16) {
      const cropped = document.createElement('canvas');
      cropped.width = bounds.w;
      cropped.height = bounds.h;
      cropped.getContext('2d').drawImage(canvas, bounds.x, bounds.y, bounds.w, bounds.h, 0, 0, bounds.w, bounds.h);
      outCanvas = cropped;
    }
  }

  return {
    dataUrl: outCanvas.toDataURL('image/png'),
    removedPct: Math.round((removedPixels / (w * h)) * 100),
    width: outCanvas.width,
    height: outCanvas.height,
  };
}

/**
 * Auto-crops any transparent PNG image to its tight non-transparent subject bounding box.
 */
export async function autoCropTransparentImage(imgSrc) {
  const img = await loadImage(imgSrc);
  const w = Math.min(1800, img.naturalWidth || img.width);
  const h = Math.min(1800, img.naturalHeight || img.height);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const b = findOpaqueBounds(imgData.data, w, h, 14);
  if (!b) return { dataUrl: imgSrc, width: w, height: h };
  const out = document.createElement('canvas');
  out.width = b.w;
  out.height = b.h;
  out.getContext('2d').drawImage(c, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h);
  return { dataUrl: out.toDataURL('image/png'), width: b.w, height: b.h };
}

/** Glows and drop shadow around a cutout, in drawing order. */
function cutoutShadows(layer) {
  const list = [];
  const rim1 = Number(layer.rimLightSize || 0);
  const rim2 = Number(layer.rimLight2Size || 0);
  if (layer.rimLightColor && rim1 > 0) list.push({ x: -4, y: 0, blur: Math.round(rim1 * 0.85), color: layer.rimLightColor });
  if (layer.rimLight2Color && rim2 > 0) list.push({ x: 6, y: -2, blur: Math.round(rim2 * 0.85), color: layer.rimLight2Color });
  if (layer.shadow?.enabled) {
    list.push({ x: Number(layer.shadow.offsetX) || 0, y: Number(layer.shadow.offsetY) || 18, blur: Number(layer.shadow.blur) || 30, color: layer.shadow.color || 'rgba(0,0,0,0.72)' });
  }
  return list;
}

/** Glows, shadow and outline all live outside the silhouette; the outline is drawn without shadows. */
function cutoutMargin(layer, shadows) {
  const stroke = layer.strokeColor ? Math.max(0, Number(layer.strokeWidth || 0)) + 2 : 0;
  const m = filterMargin(shadows);
  return { left: Math.max(stroke, m.left), top: Math.max(stroke, m.top), right: Math.max(stroke, m.right), bottom: Math.max(stroke, m.bottom) };
}

/**
 * Renders a 2D subject image with TRUE directional studio rim-lighting painted along
 * its alpha silhouette edge + optional smooth circular sticker outline + ground contact shadow!
 * Used by both LayerRenderer (live preview) and CanvasCompositor (export).
 */
export function renderLitSubjectToCanvas(targetCanvas, img, layer) {
  if (!targetCanvas || !img) return;
  const w = Math.max(32, Math.round(layer.width || 600));
  const h = Math.max(32, Math.round(layer.height || 600));
  // Outline and glow of a cutout live outside its silhouette: give them canvas beyond the layer box.
  // Full-frame photos ("cover") keep their exact crop.
  const shadows = cutoutShadows(layer);
  const bleed =
    layer.objectFit === 'cover'
      ? NO_BLEED
      : computeBleed({ left: 0, top: 0, right: w, bottom: h }, w, h, cutoutMargin(layer, shadows));
  const full = bleedDrawRect(bleed, w, h);
  if (targetCanvas.width !== full.width || targetCanvas.height !== full.height) {
    targetCanvas.width = full.width;
    targetCanvas.height = full.height;
  }
  setCanvasBleed(targetCanvas, bleed);
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, full.width, full.height);
  ctx.translate(bleed.left, bleed.top);

  // Compute object-fit rectangle
  const iw = img.naturalWidth || img.width || w;
  const ih = img.naturalHeight || img.height || h;
  const fit = layer.objectFit || 'contain';
  let drawW = w;
  let drawH = h;
  let drawX = 0;
  let drawY = 0;

  if (fit === 'contain') {
    const sc = Math.min(w / iw, h / ih);
    drawW = iw * sc;
    drawH = ih * sc;
    drawX = (w - drawW) * 0.5;
    drawY = (h - drawH) * 0.5;
  } else if (fit === 'cover') {
    const sc = Math.max(w / iw, h / ih);
    drawW = iw * sc;
    drawH = ih * sc;
    drawX = (w - drawW) * 0.5;
    drawY = (h - drawH) * 0.5;
  }

  // Optional soft ground contact shadow underneath avatar
  if (layer.contactShadow) {
    ctx.save();
    const sy = Math.min(h - 12, drawY + drawH * 0.94);
    const sx = w * 0.5;
    const rx = drawW * 0.36;
    const ry = Math.max(12, drawH * 0.055);
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, rx);
    sg.addColorStop(0, 'rgba(0,0,0,0.78)');
    sg.addColorStop(0.55, 'rgba(0,0,0,0.32)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Build offscreen silhouette canvas for crisp circular sticker outline & inner directional rim-light
  const sub = document.createElement('canvas');
  sub.width = w;
  sub.height = h;
  const sctx = sub.getContext('2d');

  // Apply flipX/flipY & borderRadius
  sctx.save();
  if (layer.borderRadius > 0) {
    sctx.beginPath();
    sctx.roundRect(drawX, drawY, drawW, drawH, layer.borderRadius);
    sctx.clip();
  }
  sctx.translate(layer.flipX ? w : 0, layer.flipY ? h : 0);
  sctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);

  const imgFilters = [];
  if (layer.brightness !== undefined && layer.brightness !== 1) imgFilters.push(`brightness(${layer.brightness})`);
  if (layer.contrast !== undefined && layer.contrast !== 1) imgFilters.push(`contrast(${layer.contrast})`);
  if (layer.saturate !== undefined && layer.saturate !== 1) imgFilters.push(`saturate(${layer.saturate})`);
  if (layer.hueRotate && Number(layer.hueRotate) !== 0) imgFilters.push(`hue-rotate(${layer.hueRotate}deg)`);
  if (imgFilters.length) sctx.filter = imgFilters.join(' ');
  sctx.drawImage(img, drawX, drawY, drawW, drawH);
  sctx.filter = 'none';
  sctx.restore();

  // Optional TRUE Directional Inner-Edge Studio Rim Light (paints glowing light onto silhouette!)
  const rim1Size = Number(layer.rimLightSize || 0);
  if (layer.rimLightColor && rim1Size > 0) {
    const rimC = document.createElement('canvas');
    rimC.width = w;
    rimC.height = h;
    const rctx = rimC.getContext('2d');
    const angleRad = ((Number(layer.rimLightAngle ?? -25)) * Math.PI) / 180;
    const ox = Math.cos(angleRad) * Math.max(4, rim1Size * 0.24);
    const oy = Math.sin(angleRad) * Math.max(4, rim1Size * 0.24);

    // Paint solid rim color in subject silhouette, then carve out shifted interior
    rctx.drawImage(sub, 0, 0);
    rctx.globalCompositeOperation = 'source-in';
    rctx.fillStyle = layer.rimLightColor;
    rctx.fillRect(0, 0, w, h);
    rctx.globalCompositeOperation = 'destination-out';
    rctx.filter = `blur(${Math.max(2, Math.round(rim1Size * 0.14))}px)`;
    rctx.drawImage(sub, ox, oy);
    rctx.filter = 'none';

    // Composite glowing directional rim edge onto subject using 'screen'
    sctx.save();
    sctx.globalCompositeOperation = 'screen';
    sctx.globalAlpha = Math.min(0.95, 0.45 + rim1Size / 65);
    sctx.drawImage(rimC, 0, 0);
    sctx.restore();
  }

  // Optional Secondary Rim Light (opposite side for dramatic dual-tone studio lighting!)
  const rim2Size = Number(layer.rimLight2Size || 0);
  if (layer.rimLight2Color && rim2Size > 0) {
    const rim2C = document.createElement('canvas');
    rim2C.width = w;
    rim2C.height = h;
    const r2ctx = rim2C.getContext('2d');
    const ox = -Math.max(4, rim2Size * 0.24);
    const oy = Math.max(2, rim2Size * 0.1);
    r2ctx.drawImage(sub, 0, 0);
    r2ctx.globalCompositeOperation = 'source-in';
    r2ctx.fillStyle = layer.rimLight2Color;
    r2ctx.fillRect(0, 0, w, h);
    r2ctx.globalCompositeOperation = 'destination-out';
    r2ctx.filter = `blur(${Math.max(2, Math.round(rim2Size * 0.14))}px)`;
    r2ctx.drawImage(sub, ox, oy);
    r2ctx.filter = 'none';

    sctx.save();
    sctx.globalCompositeOperation = 'screen';
    sctx.globalAlpha = Math.min(0.9, 0.42 + rim2Size / 65);
    sctx.drawImage(rim2C, 0, 0);
    sctx.restore();
  }

  // Smooth 12-direction circular sticker outline (zero ugly 4-corner gaps!)
  const strokeW = Math.max(0, Number(layer.strokeWidth || 0));
  if (strokeW > 0 && layer.strokeColor) {
    const sil = document.createElement('canvas');
    sil.width = w;
    sil.height = h;
    const silCtx = sil.getContext('2d');
    silCtx.drawImage(sub, 0, 0);
    silCtx.globalCompositeOperation = 'source-in';
    silCtx.fillStyle = layer.strokeColor;
    silCtx.fillRect(0, 0, w, h);

    ctx.save();
    const steps = 12;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      ctx.drawImage(sil, Math.cos(a) * strokeW, Math.sin(a) * strokeW);
    }
    ctx.restore();
  }

  // Draw outer soft ambient glow & drop shadow behind subject
  ctx.save();
  if (shadows.length) ctx.filter = shadows.map((s) => `drop-shadow(${s.x}px ${s.y}px ${s.blur}px ${s.color})`).join(' ');
  ctx.drawImage(sub, 0, 0);
  ctx.filter = 'none';
  ctx.restore();

  // Optional Bottom Fade Mask (smoothly melts waist/legs into foreground mist or title bar)
  const bottomFade = Math.max(0, Math.min(0.6, Number(layer.bottomFade || 0)));
  if (bottomFade > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    const fg = ctx.createLinearGradient(0, 0, 0, h);
    fg.addColorStop(0, 'rgba(0,0,0,1)');
    fg.addColorStop(Math.max(0.1, 1 - bottomFade), 'rgba(0,0,0,1)');
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(-bleed.left, -bleed.top, full.width, full.height);
    ctx.restore();
  }
}
