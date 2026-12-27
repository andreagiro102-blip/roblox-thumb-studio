import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutLines } from '../shared/textLayout.js';

const box = { fontSize: 200, width: 1000, height: 2000, lineHeight: 1 };

test('without justify every line has the same size and the longest fits', () => {
  assert.deepEqual(layoutLines([200, 1000], [3, 10], box), [100, 100]);
});

test('with justify short lines grow, up to twice the smallest', () => {
  assert.deepEqual(layoutLines([800, 1000], [8, 10], { ...box, justify: true }), [125, 100]);
  assert.deepEqual(layoutLines([100, 1000], [1, 10], { ...box, justify: true }), [200, 100]);
});

test('the block never exceeds the height of the box', () => {
  const sizes = layoutLines([300, 400], [3, 4], { ...box, height: 200, justify: true });
  assert.ok(sizes[0] + sizes[1] <= 202);
});
