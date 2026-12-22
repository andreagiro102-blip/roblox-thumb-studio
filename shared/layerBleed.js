/**
 * Layer bleed: extra canvas pixels drawn OUTSIDE a layer's logical box.
 *
 * A posed character (raised sword, wide arms) plus its outline and glow can be larger than the
 * layer box. Shrinking it would change saved scenes, so the canvas grows instead: the box, the
 * camera and the on-screen size stay identical and nothing is cut at the box edge anymore.
 *
 * Pure math only, shared by the browser renderer, the exporter and the Node tests.
 */

export const NO_BLEED = Object.freeze({ left: 0, top: 0, right: 0, bottom: 0 });

function side(value, limit) {
  const v = Math.ceil(Number(value) || 0);
  return Math.max(0, Math.min(Math.round(limit), v));
}

/**
 * How far content (in box pixels) plus a finish margin (outline, glow, shadow) exceeds the box.
 * Each side is capped at `maxFactor` times the box dimension to bound canvas memory.
 */
export function computeBleed(contentRect, width, height, margin = 0, maxFactor = 1) {
  if (!contentRect) return { ...NO_BLEED };
  const m = typeof margin === 'number' ? { left: margin, top: margin, right: margin, bottom: margin } : { ...NO_BLEED, ...margin };
  return {
    left: side(m.left - contentRect.left, width * maxFactor),
    top: side(m.top - contentRect.top, height * maxFactor),
    right: side(contentRect.right + m.right - width, width * maxFactor),
    bottom: side(contentRect.bottom + m.bottom - height, height * maxFactor),
  };
}

/**
 * A blur fades out at 3 sigma, not at its nominal size. Canvas `shadowBlur` has sigma = blur / 2, while the
 * `drop-shadow()` and `blur()` filters have sigma = blur. Anything shorter leaves a straight edge, which the
 * stacked outline copies then make plainly visible.
 */
export function shadowReach(shadowBlur) {
  return shadowBlur > 0 ? Math.ceil(shadowBlur * 1.5) + 2 : 0;
}

/** Margin of chained drop-shadow() filters [{ x, y, blur }]: each one also blurs the shadows before it. */
export function filterMargin(shadows = []) {
  if (shadows.length === 0) return { ...NO_BLEED };
  const reach = Math.ceil(3 * Math.hypot(...shadows.map((s) => s.blur))) + 2;
  const sum = (pick) => shadows.reduce((total, s) => total + Math.max(0, pick(s)), 0);
  return { left: reach + sum((s) => -s.x), right: reach + sum((s) => s.x), top: reach + sum((s) => -s.y), bottom: reach + sum((s) => s.y) };
}

/** Space needed around a 3D character for its sticker outline, rim glow and drop shadow. */
export function finishMargin(layer = {}) {
  const stroke = Math.max(0, Math.min(20, Number(layer.strokeWidth ?? 0)));
  const rim = layer.rimLightColor ? Math.max(0, Math.min(60, Number(layer.rimLightSize ?? 0))) : 0;
  const base = stroke + shadowReach(rim) + 4;
  // The glow replaces the drop shadow when both are set (see compositeStickerFinish)
  if (rim || !layer.shadow?.enabled) return { left: base, top: base, right: base, bottom: base };
  const reach = stroke + shadowReach(Number(layer.shadow.blur) || 32);
  const dx = Number(layer.shadow.offsetX) || 0;
  const dy = Number(layer.shadow.offsetY) || 18;
  const at = (offset) => Math.max(base, reach + offset);
  return { left: at(-dx), right: at(dx), top: at(-dy), bottom: at(dy) };
}

/** Radius of the light halo around bright 3D surfaces. It shrinks with the layer, like everything else. */
export function bloomBlur(strength, scale = 1) {
  return Math.max(1, Math.round((8 + Number(strength) * 14) * scale));
}

/** The halo is blurred on a half-size canvas, so on the layer it reaches twice as far. */
export function bloomReach(strength, scale = 1) {
  return strength > 0.04 ? bloomBlur(strength, scale) * 6 + 2 : 0;
}

/** Destination rectangle, in layer-local pixels, for a canvas that carries bleed. */
export function bleedDrawRect(bleed, width, height) {
  const b = bleed || NO_BLEED;
  return { x: -b.left, y: -b.top, width: width + b.left + b.right, height: height + b.top + b.bottom };
}

/** Inline CSS that places a bleeding canvas over its box, flipping around the BOX centre. */
export function bleedCssStyle(bleed, width, height, flipX = false, flipY = false) {
  const b = bleed || NO_BLEED;
  const r = bleedDrawRect(b, width, height);
  const pct = (v, total) => `${(v / Math.max(1, total)) * 100}%`;
  return {
    position: 'absolute',
    left: pct(r.x, width),
    top: pct(r.y, height),
    width: pct(r.width, width),
    height: pct(r.height, height),
    maxWidth: 'none',
    transform: `${flipX ? 'scaleX(-1)' : ''} ${flipY ? 'scaleY(-1)' : ''}`.trim() || undefined,
    transformOrigin: `${pct(b.left + width * 0.5, r.width)} ${pct(b.top + height * 0.5, r.height)}`,
  };
}

/** Converts a rect measured on a bleeding canvas into box coordinates (may be negative). */
export function canvasRectToBoxRect(rect, bleed) {
  const b = bleed || NO_BLEED;
  return {
    ...rect,
    left: rect.left - b.left,
    right: rect.right - b.left,
    top: rect.top - b.top,
    bottom: rect.bottom - b.top,
    canvasWidth: rect.canvasWidth - b.left - b.right,
    canvasHeight: rect.canvasHeight - b.top - b.bottom,
  };
}

const canvasBleed = new WeakMap();
export function setCanvasBleed(canvas, bleed) {
  if (canvas) canvasBleed.set(canvas, { ...NO_BLEED, ...bleed });
}
export function getCanvasBleed(canvas) {
  return (canvas && canvasBleed.get(canvas)) || NO_BLEED;
}

// Extra facts a renderer knows about its canvas and the audit cannot guess (e.g. how much face shows)
const canvasFacts = new WeakMap();
export function setCanvasFacts(canvas, facts) {
  if (canvas) canvasFacts.set(canvas, { ...facts });
}
export function getCanvasFacts(canvas) {
  return (canvas && canvasFacts.get(canvas)) || {};
}
