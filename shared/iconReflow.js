import { isLabelLayer, isSubjectLayer } from './layerOrder.js';

/** Side of the picture where the character holds its object; its right hand is on the viewer's left. */
function heldPropSide(hero) {
  const holds = (prop) => Boolean(prop) && prop !== 'none';
  if (hero.type !== 'rig3d' || holds(hero.rightProp) === holds(hero.leftProp)) return null;
  return holds(hero.rightProp) !== Boolean(hero.flipX) ? 'left' : 'right';
}

/**
 * Wide cover → square icon. Scaling the cover down leaves a tiny character and unreadable text, so an
 * icon gets its own composition: big subject, title across the bottom, anything above the title on top.
 *
 * Returns Map(layerId → { x, y, width, height, scale }) or null when the scene is not a
 * "one subject + title" cover; the caller then keeps the proportional reflow.
 */
export function planSquareIcon(layers, oldW, oldH, newW, newH) {
  const visible = layers.filter((l) => l.visible !== false);
  const subjects = visible.filter((l) => isSubjectLayer(l) && l.height >= oldH * 0.5);
  const texts = visible.filter((l) => l.type === 'text');
  if (subjects.length !== 1 || texts.length === 0) return null;

  const plan = new Map();
  const place = (layer, scale, cx, cy) => {
    const width = Math.round(layer.width * scale);
    const height = Math.round(layer.height * scale);
    plan.set(layer.id, { x: Math.round(cx - width / 2), y: Math.round(cy - height / 2), width, height, scale });
  };

  const hero = subjects[0];
  // "zoom" enlarges the character inside its box: count it, or the head leaves the icon
  const zoom = Math.max(1, (Number(hero.zoom) || 1) / 1.05);
  const heroScale = Math.min((newH * 0.94) / hero.height, (newW * 0.98) / hero.width) / zoom;
  const heroCx = (hero.x + hero.width / 2) / oldW;
  place(hero, heroScale, newW * (heroCx >= 0.5 ? 0.55 : 0.45), newH * 0.47);

  const title = texts.reduce((a, b) => (b.width * b.height > a.width * a.height ? b : a));
  const labels = visible.filter(isLabelLayer).sort((a, b) => a.y - b.y);
  const titleAt = labels.indexOf(title);

  // Bottom block, from the last label up to the title
  let bottom = newH * 0.975;
  for (const layer of labels.slice(titleAt).reverse()) {
    const maxW = newW * (layer === title ? 0.96 : 0.72);
    const maxH = newH * (layer === title ? 0.36 : 0.1);
    const scale = Math.min(maxW / layer.width, maxH / layer.height);
    const height = layer.height * scale;
    place(layer, scale, newW * 0.5, bottom - height / 2);
    bottom -= height * (layer === title ? 1 : 1.12);
  }

  // Top labels keep away from a sword or trophy; otherwise they go on the emptier side
  const propSide = heldPropSide(hero);
  const labelsLeft = propSide ? propSide === 'right' : heroCx >= 0.5;
  let top = newH * 0.035;
  for (const layer of labels.slice(0, titleAt)) {
    const scale = Math.min((newW * 0.42) / layer.width, (newH * 0.1) / layer.height);
    const width = layer.width * scale;
    const height = layer.height * scale;
    place(layer, scale, labelsLeft ? newW * 0.035 + width / 2 : newW * 0.965 - width / 2, top + height / 2);
    top += height * 1.08;
  }
  return plan;
}
