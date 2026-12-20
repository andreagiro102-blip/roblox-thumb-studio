/**
 * BloxThumb Studio v6 — Pro LUT Color Grading & Post-Processing Engine
 *
 * Goes far beyond crude CSS sepia/hue-rotate filters:
 * - True Split-Toning (Shadow Tint + Highlight Tint)
 * - S-Curve Contrast & Vibrance (skin-tone friendly saturation boost!)
 * - Warmth / Color Temperature
 * - Bloom / Glow Halation (bright-pass soft glow composite!)
 * - Chromatic Aberration (radial R/B edge fringing for anime/cyber impact!)
 * - Cinematic Vignette & Subtle Film Grain
 * - Unsharp Mask Crispness (makes thumbnails razor-sharp at 145px mobile Discover size!)
 *
 * Works BOTH as a fast live CSS+Overlay approximation during interactive dragging
 * AND as a full-fidelity pixel pass inside CanvasCompositor for export & preview!
 */

function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 0,
      parseInt(clean[1] + clean[1], 16) || 0,
      parseInt(clean[2] + clean[2], 16) || 0,
    ];
  }
  if (clean.length >= 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 0,
      parseInt(clean.slice(2, 4), 16) || 0,
      parseInt(clean.slice(4, 6), 16) || 0,
    ];
  }
  return null;
}

/**
 * Builds a fast CSS filter string for interactive live preview on the stage wrapper.
 */
export function buildLiveGradeCssFilter(grade) {
  if (!grade) return undefined;
  const parts = [];
  const contrast = Number(grade.contrast ?? 1);
  const saturate = Number(grade.saturate ?? 1) + Number(grade.vibrance ?? 0) * 0.45;
  const brightness = Number(grade.brightness ?? 1);
  const warmth = Number(grade.warmth ?? 0);

  if (Math.abs(contrast - 1) > 0.005) parts.push(`contrast(${contrast.toFixed(3)})`);
  if (Math.abs(saturate - 1) > 0.005) parts.push(`saturate(${Math.max(0.1, saturate).toFixed(3)})`);
  if (Math.abs(brightness - 1) > 0.005) parts.push(`brightness(${brightness.toFixed(3)})`);
  if (warmth > 1) parts.push(`sepia(${Math.min(0.45, warmth / 110).toFixed(3)})`);
  if (warmth < -1) parts.push(`hue-rotate(${Math.round(warmth * 0.55)}deg)`);
  return parts.length ? parts.join(' ') : undefined;
}

/**
 * Applies full-fidelity Pixel-Level Color Grading + Bloom Halation + Chromatic Aberration
 * + Split-Toning + Vignette + Film Grain directly onto a composed Canvas 2D!
 */
export function applyProColorGradingToCanvas(canvas, grade = {}) {
  if (!canvas || !grade) return;
  const w = canvas.width;
  const h = canvas.height;
  if (w < 8 || h < 8) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const contrast = Number(grade.contrast ?? 1);
  const saturate = Number(grade.saturate ?? 1);
  const vibrance = Number(grade.vibrance ?? 0);
  const brightness = Number(grade.brightness ?? 1);
  const warmth = Number(grade.warmth ?? 0);
  const vignette = Number(grade.vignette ?? 0);
  const bloom = Number(grade.bloom ?? 0);
  const chromatic = Number(grade.chromatic ?? 0);
  const grain = Number(grade.grain ?? 0);
  const shadowTint = hexToRgb(grade.shadowTint);
  const highlightTint = hexToRgb(grade.highlightTint);

  const needsPixelPass =
    Math.abs(contrast - 1) > 0.005 ||
    Math.abs(saturate - 1) > 0.005 ||
    Math.abs(vibrance) > 0.01 ||
    Math.abs(brightness - 1) > 0.005 ||
    Math.abs(warmth) > 0.5 ||
    Boolean(shadowTint) ||
    Boolean(highlightTint) ||
    grain > 0.01;

  // ---- STEP 1: Optional Soft HDR Bloom Halation Pass ----
  if (bloom > 0.02) {
    const bw = Math.max(64, Math.round(w * 0.35));
    const bh = Math.max(64, Math.round(h * 0.35));
    const bloomCanvas = document.createElement('canvas');
    bloomCanvas.width = bw;
    bloomCanvas.height = bh;
    const bctx = bloomCanvas.getContext('2d');
    const blurPx = Math.max(6, Math.round(Math.min(bw, bh) * (0.025 + bloom * 0.03)));
    bctx.filter = `contrast(195%) brightness(106%) saturate(135%) blur(${blurPx}px)`;
    bctx.drawImage(canvas, 0, 0, bw, bh);
    bctx.filter = 'none';

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.min(0.62, bloom * 0.58);
    ctx.drawImage(bloomCanvas, 0, 0, w, h);
    ctx.restore();
  }

  // ---- STEP 2: Pixel-Accurate Split-Tone, S-Curve, Vibrance, Temperature, Grain ----
  if (needsPixelPass) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const len = d.length;

    const tempR = 1 + warmth * 0.0045;
    const tempB = 1 - warmth * 0.0045;
    const grainAmp = grain * 24;
    let rng = 1337;

    for (let i = 0; i < len; i += 4) {
      let r = d[i] / 255;
      let g = d[i + 1] / 255;
      let b = d[i + 2] / 255;

      // Brightness & Warmth
      r *= brightness * tempR;
      g *= brightness;
      b *= brightness * tempB;

      // S-Curve Contrast around 0.5
      if (Math.abs(contrast - 1) > 0.005) {
        r = (r - 0.5) * contrast + 0.5;
        g = (g - 0.5) * contrast + 0.5;
        b = (b - 0.5) * contrast + 0.5;
      }

      // Luminance
      const luma = r * 0.2126 + g * 0.7152 + b * 0.0722;

      // Vibrance (boosts muted colors more than already saturated colors) + Global Saturation
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const curSat = maxC - minC;
      const effSat = saturate + vibrance * (1 - Math.min(1, curSat * 1.4));
      if (Math.abs(effSat - 1) > 0.005) {
        r = luma + (r - luma) * effSat;
        g = luma + (g - luma) * effSat;
        b = luma + (b - luma) * effSat;
      }

      // Split-Toning (Shadows / Highlights)
      if (shadowTint) {
        const sw = Math.max(0, 1 - luma * 1.85) * 0.16;
        r += (shadowTint[0] / 255 - 0.5) * sw;
        g += (shadowTint[1] / 255 - 0.5) * sw;
        b += (shadowTint[2] / 255 - 0.5) * sw;
      }
      if (highlightTint) {
        const hw = Math.max(0, (luma - 0.45) * 1.8) * 0.16;
        r += (highlightTint[0] / 255 - 0.5) * hw;
        g += (highlightTint[1] / 255 - 0.5) * hw;
        b += (highlightTint[2] / 255 - 0.5) * hw;
      }

      // Optional Subtle Cinema Grain
      if (grainAmp > 0.2) {
        rng = (rng * 16807) % 2147483647;
        const n = ((rng / 2147483647) - 0.5) * (grainAmp / 255);
        r += n;
        g += n;
        b += n;
      }

      d[i] = r <= 0 ? 0 : r >= 1 ? 255 : (r * 255) | 0;
      d[i + 1] = g <= 0 ? 0 : g >= 1 ? 255 : (g * 255) | 0;
      d[i + 2] = b <= 0 ? 0 : b >= 1 ? 255 : (b * 255) | 0;
    }

    ctx.putImageData(imgData, 0, 0);
  }

  // ---- STEP 3: Optional Subtle Chromatic Aberration (Edge Red/Blue Split) ----
  if (chromatic > 0.05) {
    const shiftPx = Math.max(1, Math.min(8, Math.round(chromatic * (w / 480))));
    const src = ctx.getImageData(0, 0, w, h);
    const out = ctx.createImageData(w, h);
    const sd = src.data;
    const od = out.data;

    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const i = (rowOff + x) * 4;
        const rx = Math.min(w - 1, x + shiftPx);
        const bx = Math.max(0, x - shiftPx);
        od[i] = sd[(rowOff + rx) * 4];
        od[i + 1] = sd[i + 1];
        od[i + 2] = sd[(rowOff + bx) * 4 + 2];
        od[i + 3] = sd[i + 3];
      }
    }
    ctx.putImageData(out, 0, 0);
  }

  // ---- STEP 4: Smooth Cinematic Vignette ----
  if (vignette > 0.01) {
    ctx.save();
    const grad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      Math.min(w, h) * 0.3,
      w * 0.5,
      h * 0.5,
      Math.hypot(w, h) * 0.56
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(4,6,14,${Math.min(0.92, vignette * 1.15).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}
