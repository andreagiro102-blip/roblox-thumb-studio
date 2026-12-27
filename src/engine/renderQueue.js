/**
 * Two-speed drawing for the 3D layers on the stage.
 *
 * A good picture averages dozens of passes: too slow to follow a slider or a drag. Changes that come close to each
 * other get a quick draft at once and the good version when the hand stops.
 */
const pending = new Map();
const lastDraw = new Map();
const BUSY_MS = 350;

/** `draw(draft)` paints the layer; `id` names the canvas. */
export function drawSoon(id, draw) {
  clearTimeout(pending.get(id)?.timer);
  pending.delete(id);
  const busy = performance.now() - (lastDraw.get(id) ?? -Infinity) < BUSY_MS;
  draw(busy);
  if (busy) {
    const job = { draw, timer: setTimeout(() => finish(id), BUSY_MS) };
    pending.set(id, job);
  }
  lastDraw.set(id, performance.now());
}

/** Skips the draft and waits for the hand to stop: for changes that are hard to notice, such as a shadow that follows a drag. */
export function drawLater(id, draw) {
  clearTimeout(pending.get(id)?.timer);
  pending.set(id, { draw, timer: setTimeout(() => finish(id), BUSY_MS) });
}

function finish(id) {
  const job = pending.get(id);
  if (!job) return;
  clearTimeout(job.timer);
  pending.delete(id);
  job.draw(false);
}

/** Before an export or a preview for an agent: no draft may end up in it. */
export function finishDrafts() {
  for (const id of [...pending.keys()]) finish(id);
}

export function forget(id) {
  clearTimeout(pending.get(id)?.timer);
  pending.delete(id);
  lastDraw.delete(id);
}
