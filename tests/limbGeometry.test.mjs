import test from 'node:test';
import assert from 'node:assert/strict';
import { createBendableLimbGeometry, createLimbCurve } from '../src/engine/three/limbGeometry.js';

const DEG = Math.PI / 180;

function signedVolume(geo) {
  const p = geo.attributes.position;
  const ix = geo.index;
  let volume = 0;
  for (let i = 0; i < ix.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [p.getX(ix.getX(i + k)), p.getY(ix.getX(i + k)), p.getZ(ix.getX(i + k))]);
    volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  return volume;
}

function openEdges(geo) {
  const seen = new Map();
  const ix = geo.index;
  for (let i = 0; i < ix.count; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = ix.getX(i + k);
      const b = ix.getX(i + ((k + 1) % 3));
      const key = a < b ? a + '_' + b : b + '_' + a;
      seen.set(key, (seen.get(key) || 0) + 1);
    }
  }
  return [...seen.values()].filter((n) => n !== 2).length;
}

for (const bend of [0, -36, -112, -145, 68, 140]) {
  test('limb bent by ' + bend + ' degrees stays closed, solid and finite', () => {
    const curve = createLimbCurve({ length: 1.84, bendAt: 1, bend: bend * DEG, zone: 0.62 });
    const geo = createBendableLimbGeometry(curve, { width: 0.84, depth: 0.88, radius: 0.1 });
    assert.equal(openEdges(geo), 0);
    assert.ok([...geo.attributes.position.array].every(Number.isFinite));
    const volume = signedVolume(geo);
    assert.ok(volume > 1.2 && volume < 1.6, 'volume ' + volume);
  });
}

test('the end of a straight limb is exactly its length away', () => {
  const end = createLimbCurve({ length: 2, bendAt: 1, bend: 0, zone: 0.6 }).pointAt(2);
  assert.ok(Math.abs(end.y + 2) < 1e-6 && Math.abs(end.z) < 1e-6);
});

test('elbows bend forward and knees bend backward', () => {
  assert.ok(createLimbCurve({ length: 2, bendAt: 1, bend: -1.5, zone: 0.6 }).pointAt(2).z > 0.5);
  assert.ok(createLimbCurve({ length: 2, bendAt: 1, bend: 1.5, zone: 0.6 }).pointAt(2).z < -0.5);
});
