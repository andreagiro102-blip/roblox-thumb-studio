/**
 * Pixel bounds are measured by the browser some hundred milliseconds after a scene changes. An agent that
 * chains "add text" and "align below it" would otherwise align against the previous frame.
 *
 * Every broadcast scene gets a revision; the browser reports which one it has measured.
 */
export function createBoundsSync({ timeoutMs = 1500 } = {}) {
  // The scene found on disk is revision 1: nobody has measured it yet
  let revision = 1;
  let measured = 0;
  const waiters = new Set();

  return {
    /** Call when a new scene is sent to the browser. */
    next() {
      revision += 1;
      return revision;
    },
    current: () => revision,
    /** Call when the browser reports settled measurements of a revision. */
    report(rev) {
      // A number higher than ours comes from a page that was following another bridge
      if (!Number.isFinite(rev) || rev <= measured || rev > revision) return;
      measured = rev;
      for (const w of [...waiters]) if (measured >= w.revision) w.done(true);
    },
    /** Resolves true when the current scene has been measured, false without a browser or on timeout. */
    settled(hasBrowser, waitMs = timeoutMs) {
      if (measured >= revision) return Promise.resolve(true);
      if (!hasBrowser) return Promise.resolve(false);
      return new Promise((resolve) => {
        const waiter = {
          revision,
          done: (ok) => {
            clearTimeout(timer);
            waiters.delete(waiter);
            resolve(ok);
          },
        };
        const timer = setTimeout(() => waiter.done(false), waitMs);
        waiters.add(waiter);
      });
    },
  };
}
