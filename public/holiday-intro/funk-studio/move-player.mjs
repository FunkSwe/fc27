export function createMovePlayer({
  clips,
  draw,
  update,
  progress,
  now = () => performance.now(),
  requestFrame = (tick) => requestAnimationFrame(tick),
  cancelFrame = (id) => cancelAnimationFrame(id),
}) {
  const queue = [];
  let active = null;
  let held = null;
  let request = null;

  function report() {
    update(active?.id ?? null, queue[0] ?? null, queue.length, held);
  }

  function display(index) {
    if (active.index !== index) {
      active.index = index;
      draw(active.id, index);
    }
  }

  function tick(timestamp) {
    request = null;
    if (!active) return;

    const elapsed = Math.max(0, timestamp - active.started);
    if (elapsed >= active.duration) {
      display(active.endings.length - 1);
      held = active.id;
      active = null;
      progress(1);
      startNext(timestamp);
      return;
    }

    display(active.endings.findIndex((end) => end > elapsed));
    progress(elapsed / active.duration);
    request = requestFrame(tick);
  }

  function startNext(timestamp) {
    const id = queue.shift();
    if (id === undefined) {
      report();
      return;
    }

    const { endings, duration } = clips.get(id);
    held = null;
    active = { id, started: timestamp, duration, endings, index: -1 };
    display(0);
    progress(0);
    report();
    request = requestFrame(tick);
  }

  return {
    enqueue(id) {
      if (!clips.has(id)) return;
      queue.push(id);
      if (active) report();
      else startNext(now());
    },
    stop() {
      queue.length = 0;
      if (request !== null) cancelFrame(request);
      request = null;
      active = null;
      held = null;
      draw(null, 0);
      progress(0);
      report();
    },
    get playing() {
      return active !== null;
    },
    get held() {
      return held;
    },
  };
}

export function clipTiming(frames, playbackRate = 1) {
  let duration = 0;
  const endings = frames.map(([, , milliseconds]) => {
    duration += milliseconds;
    return duration / playbackRate;
  });
  return { endings, duration: duration / playbackRate };
}
