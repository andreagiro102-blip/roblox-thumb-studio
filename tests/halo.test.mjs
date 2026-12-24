import test from 'node:test';
import assert from 'node:assert/strict';
import { finishMargin } from '../shared/layerBleed.js';
import { CREATURE_TYPES } from '../shared/worldCatalog.js';
import { runPage, skipWithoutChrome } from './helpers/chromePage.mjs';

/** 8-bit alpha left at `distance` from a straight silhouette edge after `copies` stacked canvas shadows. */
function shadowAlpha(distance, shadowBlur, copies) {
  const z = distance / (shadowBlur / 2);
  // Upper tail of the normal distribution, integrated numerically
  let tail = 0;
  for (let x = z; x < z + 8; x += 0.001) tail += (Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI)) * 0.001;
  const once = Math.round(tail * 255) / 255;
  return Math.round((1 - (1 - once) ** copies) * 255);
}

test('the margin of a 3D character lets glow and shadow fade out completely', () => {
  for (const blur of [6, 18, 40, 60]) {
    const glow = finishMargin({ strokeWidth: 7, rimLightColor: '#fff', rimLightSize: blur });
    for (const side of ['left', 'top', 'right', 'bottom']) assert.equal(shadowAlpha(glow[side] - 7, blur, 16), 0, `glow ${blur} ${side}`);

    const shadow = finishMargin({ strokeWidth: 7, shadow: { enabled: true, blur, offsetX: 10, offsetY: 18 } });
    const offset = { left: -10, right: 10, top: -18, bottom: 18 };
    for (const side of Object.keys(offset)) assert.equal(shadowAlpha(shadow[side] - 7 - offset[side], blur, 16), 0, `shadow ${blur} ${side}`);
  }
});

test('no layer is cut at the edge of its canvas (real pixels)', { skip: skipWithoutChrome, timeout: 120_000 }, async () => {
  const { results } = await runPage('tests/browser/edges.html');
  // 8 finishes of a character, 4 characters with the big accessories, 3 cutouts, 3 texts, every creature with 2 finishes
  assert.equal(Object.keys(results).length, 8 + 4 + 3 + 3 + CREATURE_TYPES.length * 2);
  for (const [name, { drawn, ...sides }] of Object.entries(results)) {
    assert.equal(drawn, 255, `${name}: nothing was drawn`);
    for (const [side, alpha] of Object.entries(sides)) assert.ok(alpha <= 1, `${name}: cut on the ${side} side (alpha ${alpha})`);
  }
});
