const keyPose = pose => ({ atlas: 'key', pose });
const inbetweenPose = pose => ({ atlas: 'inbetween', pose });

/** Preserve every reference pose and insert only visually approved in-betweens. */
export const PRACTICE_MOVES = {
  lock: {
    label: 'Lock',
    keyAtlas: '/holiday-intro/images/funkcamp-holiday/lock-scroll-poses.png',
    inbetweenAtlas: '/holiday-intro/images/funkcamp-holiday/lock-inbetweens.png',
    phases: ['GROOVE', 'GROOVE', 'PREPARE', 'ACCENT', 'RELEASE', 'RELEASE', 'GROOVE', 'ACCENT', 'GROOVE', 'LOCK'],
    sequence: [
      keyPose(0), inbetweenPose(0), keyPose(1), inbetweenPose(1),
      keyPose(2), inbetweenPose(2), keyPose(3), inbetweenPose(3),
      keyPose(4), inbetweenPose(4), keyPose(5), inbetweenPose(5),
      keyPose(6), inbetweenPose(6), keyPose(7),
      keyPose(8), inbetweenPose(8), keyPose(9),
    ],
    still: 3,
  },
  skeeter: {
    label: 'Skeeter Rabbit',
    keyAtlas: '/holiday-intro/images/funkcamp-holiday/skeeter-scroll-poses.png',
    inbetweenAtlas: '/holiday-intro/images/funkcamp-holiday/skeeter-inbetweens.png',
    phases: ['PICKUP', 'STEP', 'PICKUP', 'REBOUND', 'PICKUP', 'STEP', 'PICKUP', 'REBOUND', 'PICKUP', 'STEP'],
    sequence: [
      keyPose(0), inbetweenPose(0), keyPose(1),
      keyPose(2), inbetweenPose(2), keyPose(3),
      keyPose(4), inbetweenPose(4), keyPose(5),
      keyPose(6), inbetweenPose(6), keyPose(7),
      keyPose(8), inbetweenPose(8), keyPose(9),
    ],
    still: 1,
  },
};

/** Direct, non-looping progress through the move's approved visual sequence. */
export function samplePracticeFrame(move, progress) {
  const count = PRACTICE_MOVES[move].sequence.length;
  const p = Number.isNaN(progress) ? 0 : Math.min(1, Math.max(0, progress));
  return Math.min(count - 1, Math.floor(p * count));
}

/** Reference pose used for the caption/tick of the current visual frame. */
export function samplePracticePose(move, progress) {
  return PRACTICE_MOVES[move].sequence[samplePracticeFrame(move, progress)].pose;
}

/** Draw the same registered atlas cell on the dancer and reflection. */
export function initPracticeMotion(root) {
  const states = new Map(Object.entries(PRACTICE_MOVES).map(([key, config]) => [key, {
    config,
    actors: [...root.querySelectorAll(`[data-dance="${key}"]`)],
    caption: root.querySelector(`[data-practice-caption="${key}"]`),
    stillFrame: config.sequence.findIndex(frame => frame.atlas === 'key' && frame.pose === config.still),
    currentFrame: -1,
  }]));
  let disposed = false;

  function render(move, progress, { reduced = false } = {}) {
    if (disposed) return;
    const state = states.get(move);
    if (!state) return;
    const frame = reduced ? state.stillFrame : samplePracticeFrame(move, progress);
    if (frame === state.currentFrame) return;
    state.currentFrame = frame;
    const { pose, atlas } = state.config.sequence[frame];
    const asset = atlas === 'key' ? state.config.keyAtlas : state.config.inbetweenAtlas;
    // Both atlases use 5 × 2 cells; rejected tweens and padding are never sampled.
    const position = `${(pose % 5) * 25}% ${Math.floor(pose / 5) * 100}%`;
    for (const actor of state.actors) {
      actor.dataset.frame = String(frame);
      actor.dataset.pose = String(pose);
      actor.dataset.atlas = atlas;
      const body = actor.querySelector('.actor-body');
      body.style.backgroundImage = `url("${asset}")`;
      body.style.backgroundPosition = position;
    }
    const phase = state.caption?.querySelector('.practice-phase');
    if (phase) phase.textContent = state.config.phases[pose];
    state.caption?.querySelectorAll('[data-pose-tick]').forEach((tick, index) => {
      tick.classList.toggle('is-current', pose === index);
    });
    if (state.caption) {
      state.caption.dataset.frame = String(frame);
      state.caption.dataset.pose = String(pose);
    }
  }

  for (const key of states.keys()) render(key, 0);
  return { render, dispose() { disposed = true; } };
}
