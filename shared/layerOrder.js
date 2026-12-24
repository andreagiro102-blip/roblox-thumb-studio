/**
 * Layer order rules shared by the audit, the auto-fix, the composer and "add layer".
 * Full-frame particles belong between the backdrop and the subject: on top they dirty faces and letters.
 * A big subject belongs under the lettering, or it hides the title.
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
  return ['rig3d', 'creature3d', 'model3d'].includes(layer.type) || (layer.type === 'image' && layer.objectFit !== 'cover');
}

/** Whatever paints the whole canvas behind everything: generated world, photo, or hand-written SVG. */
export function isBackdropLayer(layer, sceneW, sceneH) {
  if (layer.type === 'world3d') return true;
  if (Number(layer.width) < sceneW * 0.85 || Number(layer.height) < sceneH * 0.85) return false;
  return layer.type === 'code' || (layer.type === 'image' && (layer.objectFit === 'cover' || (!layer.robloxUser && !layer.robloxAssetId && !layer.robloxGameId)));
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
  const particles = isFullFrameParticles(layer, sceneW, sceneH);
  const bigSubject = isSubjectLayer(layer) && Number(layer.height) >= sceneH * 0.5;
  if (!particles && !bigSubject) return layers.length;
  // Anything below the backdrop would not be seen at all
  const backdrop = layers.findLastIndex((l) => l.visible !== false && isBackdropLayer(l, sceneW, sceneH));
  const first = layers.findIndex((l, i) => i > backdrop && l.visible !== false && (isLabelLayer(l) || (particles && isSubjectLayer(l))));
  return first === -1 ? layers.length : first;
}

/** Same layers with `id` moved right below the lowest of `aboveIds` when it covers them. */
export function moveBelow(layers, id, aboveIds) {
  const from = layers.findIndex((l) => l.id === id);
  const to = layers.findIndex((l) => aboveIds.includes(l.id));
  if (from === -1 || to === -1 || from < to) return layers;
  const next = [...layers];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function insertLayer(layers, layer, sceneW, sceneH) {
  const next = [...layers];
  next.splice(defaultInsertIndex(next, layer, sceneW, sceneH), 0, layer);
  return next;
}
