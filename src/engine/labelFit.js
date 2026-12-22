let measureCtx = null;

/**
 * Largest font size (up to `desired`) whose text fits `maxWidth`. Used by the on-screen labels and by
 * the exporter, so badges and HUD bars never spill out of their frame on small formats.
 */
export function fitLabelFontSize(text, desired, maxWidth, fontStack, { letterSpacing = 0, min = 8 } = {}) {
  const content = String(text || '');
  if (!content || !(maxWidth > 0)) return desired;
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
  measureCtx.font = `900 ${desired}px ${fontStack}`;
  const width = measureCtx.measureText(content).width + content.length * letterSpacing * desired;
  if (width <= maxWidth) return desired;
  return Math.max(min, Math.floor((desired * maxWidth) / width));
}

/** Outline that stays proportional: a 7px stroke swallows a 14px letter. */
export function labelStroke(fontSize, full) {
  return Math.max(1.5, Math.min(full, fontSize * 0.2));
}
