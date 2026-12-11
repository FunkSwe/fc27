const sequences = {
  // Cell 2 raises the hand before the turn completes; omit that backtrack.
  turn: { start: .18, end: .82, frames: [0, 1, 3, 4, 5, 6, 7], still: 6 },
  split: { start: .02, end: .50, frames: [0, 1, 2, 3, 4, 5, 6, 7], still: 6 },
};

/** Scroll selects an illustration; a stationary page never advances a pose. */
export function sampleCelebrationFrame(move, progress, { reduced = false } = {}) {
  const sequence = sequences[move];
  if (reduced) return sequence.still;
  const p = Number.isNaN(progress) ? 0 : progress;
  const local = Math.max(0, Math.min(1, (p - sequence.start) / (sequence.end - sequence.start)));
  return sequence.frames[Math.min(sequence.frames.length - 1, Math.floor(local * sequence.frames.length))];
}

export function initCelebrationMotion(root) {
  const actors = new Map(Object.keys(sequences).map(move =>
    [move, root.querySelector(`[data-celebration="${move}"]`)]));
  let disposed = false;
  return {
    render(move, progress, options) {
      if (disposed) return;
      const actor = actors.get(move);
      if (!actor) return;
      const frame = sampleCelebrationFrame(move, progress, options);
      if (actor.dataset.celebrationFrame === String(frame)) return;
      actor.dataset.celebrationFrame = String(frame);
      actor.querySelector('.actor-body').style.backgroundPosition =
        `${(frame % 4) * 100 / 3}% ${Math.floor(frame / 4) * 100}%`;
      // The half-split atlas uses a fixed floor for takeoff, flight and landing.
      actor.querySelector('.actor-body').style.transform =
        move === 'split' && frame <= 1 ? 'translateY(-2.3%)' : 'none';
    },
    dispose() { disposed = true; },
  };
}
