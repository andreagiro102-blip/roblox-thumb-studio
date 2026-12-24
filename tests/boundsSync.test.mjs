import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoundsSync } from '../server/boundsSync.js';

test('waits for the measurement of the latest scene, not of an older one', async () => {
  const sync = createBoundsSync({ timeoutMs: 1000 });
  const older = sync.next();
  const latest = sync.next();
  let done = null;
  const wait = sync.settled(true).then((ok) => (done = ok));
  sync.report(older);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(done, null);
  sync.report(latest);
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

test('the scene found at startup still has to be measured', async () => {
  const sync = createBoundsSync({ timeoutMs: 20 });
  assert.equal(await sync.settled(true), false);
  sync.report(sync.current());
  assert.equal(await sync.settled(true), true);
});
