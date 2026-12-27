import { renderSubjectLayer } from './characterCanvas.js';
import { buildCreature } from './three/creatureBuilder.js';

/** Draws a `creature3d` layer with the same light, outline, glow and bleed as the character. */
export function renderCreatureToCanvas(canvas, raw, layer, options) {
  return renderSubjectLayer(canvas, raw, layer, buildCreature, { width: 520, height: 520, zoom: 1, yaw: -0.4 }, options);
}
