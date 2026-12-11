import { clips } from './assets/clips.mjs';
import { clipTiming, createMovePlayer } from './move-player.mjs';
import { mountStudioMusic } from './studio-music.mjs';

const idleClip = 'scoo-b-doo';
const sequencePlaybackRate = 1.18;

function loadSheet(sheet) {
  const image = new Image();
  image.src = new URL('./assets/' + sheet, import.meta.url).href;
  return image.decode().then(() => image);
}

export function mountLockingStudio(root) {
  const dancer = root.querySelector('[data-dancer]');
  const reflection = root.querySelector('[data-reflection]');
  const currentLabel = root.querySelector('[data-current]');
  const queueLabel = root.querySelector('[data-queue]');
  const progressBar = root.querySelector('[data-progress]');
  const stop = root.querySelector('[data-stop]');
  const buttons = new Map(Array.from(root.querySelectorAll('[data-move]'), (button) => [button.dataset.move, button]));
  const keys = new Map(Array.from(buttons, ([id, button]) => [button.getAttribute('aria-keyshortcuts')?.toLowerCase(), id]));
  const contexts = [dancer, reflection].map((canvas) => canvas.getContext('2d'));
  const readyClips = new Map();
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const sheets = new Map();
  let currentId = null;
  let loading = true;
  let failures = 0;

  const labelFor = (id) => buttons.get(id)?.querySelector('span').textContent.trim() ?? id;

  function draw(id, frameIndex) {
    const clip = readyClips.get(id ?? idleClip);
    for (const context of contexts) {
      const { width, height } = context.canvas;
      context.clearRect(0, 0, width, height);
      if (!clip) continue;
      const [x, y] = clip.frames[frameIndex];
      context.drawImage(clip.image, x, y, width, height, 0, 0, width, height);
    }
  }

  function update(id, next, length, held) {
    if (id !== currentId) {
      buttons.get(currentId)?.classList.remove('is-playing');
      buttons.get(id)?.classList.add('is-playing');
      currentId = id;
    }
    const waiting = loading ? 'Loading moves…' : failures ? 'Some moves could not load' : 'Ready';
    currentLabel.textContent = id ? 'Playing ' + labelFor(id) : held ? 'Holding ' + labelFor(held) : waiting;
    queueLabel.hidden = !next;
    queueLabel.textContent = next ? 'Next: ' + labelFor(next) + (length > 1 ? ' +' + (length - 1) : '') : '';
    stop.textContent = held ? 'Reset' : 'Stop';
    stop.disabled = !id && !held;
  }

  if (contexts.some((context) => !context)) {
    currentLabel.textContent = 'The dancer could not be displayed in this browser.';
    return () => controller.abort();
  }

  const player = createMovePlayer({
    clips: readyClips,
    draw,
    update,
    progress: (fraction) => { progressBar.style.transform = 'scaleX(' + fraction + ')'; },
  });
  const stopMusic = mountStudioMusic(root, options);

  for (const [id, button] of buttons) {
    button.addEventListener('click', () => player.enqueue(id), options);
  }
  stop.addEventListener('click', () => player.stop(), options);

  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (event.target instanceof Element && event.target.closest('input, textarea, select, audio, [contenteditable]')) return;
    const id = keys.get(event.key.toLowerCase());
    if (!id && event.key !== 'Escape') return;
    if (root.hasAttribute('data-story-embed')) {
      const { top, bottom } = root.getBoundingClientRect();
      if (bottom <= 0 || top >= window.innerHeight) return;
    }
    if (id && readyClips.has(id)) {
      event.preventDefault();
      player.enqueue(id);
    } else if (event.key === 'Escape' && (player.playing || player.held)) {
      event.preventDefault();
      player.stop();
    }
  }, options);

  const preload = Object.entries(clips).map(async ([id, clip]) => {
    if (!sheets.has(clip.sheet)) sheets.set(clip.sheet, loadSheet(clip.sheet));
    try {
      const image = await sheets.get(clip.sheet);
      if (controller.signal.aborted) return;
      const button = buttons.get(id);
      const rate = button?.closest('[aria-labelledby="sequences-title"]') ? sequencePlaybackRate : 1;
      readyClips.set(id, { ...clip, ...clipTiming(clip.frames, rate), image });
      if (button) button.disabled = false;
      if (id === idleClip && !player.playing && !player.held) draw(null, 0);
    } catch {
      failures += 1;
    }
  });
  Promise.all(preload).then(() => {
    if (controller.signal.aborted) return;
    loading = false;
    if (!player.playing) update(null, null, 0, player.held);
  });

  return () => {
    controller.abort();
    player.stop();
    stopMusic();
  };
}

document.querySelectorAll('[data-locking-studio]').forEach(mountLockingStudio);
