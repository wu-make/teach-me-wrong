// Each submission has its own clock. Finishing a run fast-forwards visuals
// only. Aborting a level discards the run, including pending pauses.
export function playback() {
  const pending = new Set();
  let skipped = false;
  const instant = () => skipped || matchMedia('(prefers-reduced-motion: reduce)').matches;
  function skip() {
    skipped = true;
    for (const finish of [...pending]) finish();
  }
  function wait(ms, signal) {
    if (instant() || signal.aborted) return Promise.resolve();
    return new Promise((done) => {
      const timer = setTimeout(finish, ms);
      function finish() {
        clearTimeout(timer);
        pending.delete(finish);
        signal.removeEventListener('abort', finish);
        done();
      }
      pending.add(finish);
      signal.addEventListener('abort', finish, { once: true });
    });
  }
  function move(node, frames, duration, signal) {
    const end = () => {
      node.style.transform = frames[frames.length - 1].transform;
    };
    if (signal.aborted) return Promise.reject(signal.reason);
    if (instant() || !node.animate) {
      end();
      return Promise.resolve();
    }
    let animation;
    try {
      animation = node.animate(frames, {
        duration,
        fill: 'forwards',
        easing: 'cubic-bezier(.42,0,.21,1)',
      });
    } catch {
      end();
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      function settle() {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        pending.delete(finish);
        signal.removeEventListener('abort', settle);
        // Persist only the final transform. A retained fill would mask the
        // next inline transform if a user skipped midway through a grab.
        if (!signal.aborted) end();
        animation.cancel();
        if (signal.aborted) reject(signal.reason);
        else resolve();
      }
      function finish() {
        if (settled) return;
        settle();
      }
      // Some embedded browsers suspend the animation timeline in background tabs.
      const timer = setTimeout(finish, duration + 300);
      pending.add(finish);
      signal.addEventListener('abort', settle, { once: true });
      if (animation.finished?.then) animation.finished.then(settle, settle);
      else animation.onfinish = settle;
    });
  }
  return {
    skip,
    wait,
    move,
    instant,
    begin: () => {
      skipped = false;
    },
  };
}
