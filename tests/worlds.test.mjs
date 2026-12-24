import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_TYPES } from '../shared/worldCatalog.js';
import { runPage, skipWithoutChrome } from './helpers/chromePage.mjs';

test('every 3D world fills its box, repeats with the same seed and changes with another', { skip: skipWithoutChrome, timeout: 120_000 }, async () => {
  const { results } = await runPage('tests/browser/worlds.html');
  assert.deepEqual(Object.keys(results), WORLD_TYPES.map((w) => w.id));
  for (const [id, r] of Object.entries(results)) {
    assert.deepEqual(r.size, [320, 180], `${id}: wrong size`);
    assert.equal(r.minAlpha, 255, `${id}: transparent pixels`);
    assert.ok(r.spread > 12, `${id}: almost a flat colour (${r.spread})`);
    assert.equal(r.sameSeed, 0, `${id}: the same seed gave another picture`);
    assert.ok(r.otherSeed > 1.5, `${id}: seeds 7 and 8 look the same (${r.otherSeed})`);
  }
  // Each id has its own scenery, not a fallback
  const looks = Object.values(results).map((r) => r.average.join());
  assert.equal(new Set(looks).size, looks.length);
});
