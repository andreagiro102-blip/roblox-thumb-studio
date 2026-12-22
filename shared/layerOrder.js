/**
 * Layer order rules shared by the audit, the auto-fix, the composer and "add layer".
 * Full-frame particles belong between the backdrop and the subject: on top they dirty faces and letters.
 */
export const PARTICLE_VFX = new Set([
  'embers',
  'money-rain',
  'confetti',
  'snow-mist',
  'star-sparkles',
  'speedlines',
  'bokeh',
  'halftone',
  'fire-flames',
]);

// HUD shapes carry a label, so they behave like text
export const LABEL_SHAPES = new Set([
  'boss-hp-bar',
  'level-bar',
  'rarity-pill',
  'tier-badge',
  'robux-tag',
  'countdown-timer',
  'stat-card',
]);

export function isLabelLayer(layer) {
  return layer.type === 'text' || layer.type === 'badge' || (layer.type === 'shape' && LABEL_SHAPES.has(layer.shapeType));
}

export function isSubjectLayer(layer) {
  return layer.type === 'rig3d' || layer.type === 'model3d' || (layer.type === 'image' && layer.objectFit !== 'cover');
}

export function isFullFrameParticles(layer, sceneW, sceneH) {
  return (
    layer.type === 'vfx' &&
    PARTICLE_VFX.has(layer.fxType) &&
    Number(layer.width) >= sceneW * 0.72 &&
    Number(layer.height) >= sceneH * 0.72
  );
}

/** Index where a new layer goes when the caller did not choose one. */
export function defaultInsertIndex(layers, layer, sceneW, sceneH) {
  if (!isFullFrameParticles(layer, sceneW, sceneH)) return layers.length;
  const first = layers.findIndex((l) => l.visible !== false && (isLabelLayer(l) || isSubjectLayer(l)));
  return first === -1 ? layers.length : first;
}

export function insertLayer(layers, layer, sceneW, sceneH) {
  const next = [...layers];
  next.splice(defaultInsertIndex(next, layer, sceneW, sceneH), 0, layer);
  return next;
}
