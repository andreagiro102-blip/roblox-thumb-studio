import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoundsSync } from '../server/boundsSync.js';

test('waits for the measurement of the latest scene, not of an older one', async () => {
  const sync = createBoundsSync({ timeoutMs: 1000 });
  sync.next();
  sync.next();
  let done = null;
  const wait = sync.settled(true).then((ok) => (done = ok));
  sync.report(1);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(done, null);
  sync.report(2);
  await wait;
  assert.equal(done, true);
  assert.equal(await sync.settled(true), true, 'already measured: no wait');
});

test('never blocks without a browser and gives up after the timeout', async () => {
  const sync = createBoundsSync({ timeoutMs: 20 });
  sync.next();
  assert.equal(await sync.settled(false), false);
  assert.equal(await sync.settled(true), false);
});
