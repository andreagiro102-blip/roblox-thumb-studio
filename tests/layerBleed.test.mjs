import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bleedCssStyle,
  bleedDrawRect,
  bloomReach,
  canvasRectToBoxRect,
  computeBleed,
  filterMargin,
  finishMargin,
  getCanvasBleed,
  setCanvasBleed,
  shadowReach,
} from '../shared/layerBleed.js';

test('content that fits its box needs no bleed', () => {
  assert.deepEqual(computeBleed({ left: 60, top: 60, right: 740, bottom: 900 }, 820, 980, 40), { left: 0, top: 0, right: 0, bottom: 0 });
});

test('only the overflowing sides grow, by content plus finish margin', () => {
  assert.deepEqual(computeBleed({ left: -100, top: 10, right: 700, bottom: 940 }, 820, 980, 30), { left: 130, top: 20, right: 0, bottom: 0 });
});

test('bleed is capped so an extreme zoom cannot allocate a huge canvas', () => {
  const b = computeBleed({ left: -9000, top: -9000, right: 9000, bottom: 9000 }, 800, 900, 0);
  assert.deepEqual(b, { left: 800, top: 900, right: 800, bottom: 900 });
});

test('missing content is safe', () => {
  assert.deepEqual(computeBleed(null, 800, 900, 50), { left: 0, top: 0, right: 0, bottom: 0 });
});

test('finish margin covers outline and glow, or outline and offset shadow', () => {
  assert.equal(finishMargin({ strokeWidth: 7, rimLightColor: '#fff', rimLightSize: 30 }).left, 7 + shadowReach(30) + 4);
  const m = finishMargin({ strokeWidth: 0, shadow: { enabled: true, blur: 32, offsetX: 0, offsetY: 18 } });
  assert.ok(m.bottom > m.top);
});

test('canvas rect, draw rect and box rect describe the same place', () => {
  const bleed = { left: 130, top: 20, right: 0, bottom: 10 };
  assert.deepEqual(bleedDrawRect(bleed, 820, 980), { x: -130, y: -20, width: 950, height: 1010 });
  const box = canvasRectToBoxRect({ left: 30, top: 20, right: 830, bottom: 900, canvasWidth: 950, canvasHeight: 1010 }, bleed);
  assert.deepEqual([box.left, box.top, box.right, box.bottom, box.canvasWidth, box.canvasHeight], [-100, 0, 700, 880, 820, 980]);
});

test('a flipped layer mirrors around its box centre, not around the canvas centre', () => {
  const s = bleedCssStyle({ left: 200, top: 0, right: 0, bottom: 0 }, 800, 1000, true, false);
  assert.equal(s.transform, 'scaleX(-1)');
  assert.equal(s.transformOrigin, '60% 50%');
});

test('bleed is remembered per canvas', () => {
  const canvas = {};
  assert.deepEqual(getCanvasBleed(canvas), { left: 0, top: 0, right: 0, bottom: 0 });
  setCanvasBleed(canvas, { left: 12 });
  assert.equal(getCanvasBleed(canvas).left, 12);
});

test('the light halo shrinks with the layer', () => {
  assert.ok(bloomReach(0.45, 0.3) < bloomReach(0.45, 1) * 0.4);
  assert.equal(bloomReach(0), 0);
});

test('chained filter shadows add their offsets and blur each other', () => {
  assert.deepEqual(filterMargin([]), { left: 0, top: 0, right: 0, bottom: 0 });
  const one = filterMargin([{ x: 0, y: 0, blur: 30 }]);
  const two = filterMargin([{ x: 0, y: 0, blur: 30 }, { x: 10, y: -5, blur: 40 }]);
  assert.equal(one.left, 92);
  assert.deepEqual(two, { left: 152, right: 162, top: 157, bottom: 152 });
});
