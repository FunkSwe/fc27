import { sampleCelebrationFrame } from './celebrationMotion.mjs';

const clamp = value => Math.min(1, Math.max(0, value));
const ease = (start, end, value) => {
  const x = clamp((value - start) / (end - start));
  return x * x * (3 - 2 * x);
};

function frameTrack(container, selector = 'img') {
  const images = [...container.querySelectorAll(selector)];
  let visible = images.findIndex(image => image.hasAttribute('data-current'));
  return next => {
    if (next === visible) return;
    if (visible >= 0) images[visible].removeAttribute('data-current');
    if (next >= 0) images[next].setAttribute('data-current', '');
    visible = next;
  };
}

export function initJourneyMotion(root, signal) {
  const arrival = [...root.querySelectorAll('[data-arrival-plate]')];
  const title = root.querySelector('.arrival-copy');
  const phone = root.querySelector('.story-phone');
  const apartment = root.querySelector('.apartment-image');
  const insert = root.querySelector('[data-typing-insert]');
  const typed = insert.querySelector('[data-typing-preview]');
  const drawTyping = frameTrack(insert, '.typing-thumb');
  const messages = [...root.querySelectorAll('.chat-messages li')];
  const shots = [...root.querySelectorAll('.journey-shot')];
  const walks = new Map([...root.querySelectorAll('[data-walk-cycles]')].map(walk => [
    walk.closest('.journey-shot'),
    { walker: walk.querySelector('.walk-body'), cycles: Number(walk.dataset.walkCycles) },
  ]));
  const thought = root.querySelector('[data-split-thought]');
  const thoughtDancer = thought.querySelector('[data-thought-dancer]');
  const narrowScreen = window.matchMedia('(max-width: 760px)');
  const readyCopy = root.querySelector('.ready-copy');
  const gift = root.querySelector('[data-friend-gift]');
  const drawBreath = frameTrack(root.querySelector('[data-ready-frames]'));
  const drawChristmas = frameTrack(root.querySelector('[data-christmas-frames]'));
  const drawTogether = frameTrack(root.querySelector('[data-together-frames]'));
  const togetherCopy = root.querySelector('.together-copy');
  const studio = root.querySelector('[data-locking-studio]');
  const music = studio.querySelector('[data-music]');
  const rise = [.43, .52, .64, .72, .80, .89];
  let visibleShot;

  const visibility = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) music.pause();
  });
  visibility.observe(studio);

  return {
    render(scene, progress, reduced) {
      switch (scene) {
        case 'arrival': {
          // Each closer view carries its own detail. Easing connects the camera positions.
          const middle = reduced ? 0 : ease(.27, .45, progress);
          const near = reduced ? 0 : ease(.60, .75, progress);
          arrival[0].style.transform = `scale(${reduced ? 1 : 1 + ease(.02, .45, progress) * .63})`;
          arrival[1].style.opacity = String(middle);
          arrival[1].style.transform = `scale(${1 + ease(.29, .75, progress) * .44})`;
          arrival[2].style.opacity = String(near);
          arrival[2].style.transform = `scale(${1 + ease(.62, 1, progress) * .18})`;
          title.style.opacity = String(reduced ? 1 : 1 - ease(.18, .43, progress));
          break;
        }
        case 'chat': {
          const reveal = reduced ? 1 : ease(.36, .44, progress);
          const cut = reduced ? 0 : ease(.10, .16, progress) * (1 - ease(.35, .43, progress));
          const beat = Math.min(7, Math.floor(clamp((progress - .11) / .30) * 8));
          drawTyping([-1, 0, 1, 0, 2, 1, 2, -1][beat]);
          const draft = 'Nah, tired…';
          const text = draft.slice(0, Math.round(draft.length * clamp((progress - .14) / .22)));
          if (typed.textContent !== text) typed.textContent = text;
          insert.style.opacity = String(cut);
          phone.style.opacity = String(reveal);
          apartment.style.setProperty('--phone-reveal', String(reveal));
          messages.forEach((message, index) => {
            message.classList.toggle('is-shown', reduced || progress >= rise[index]);
          });
          break;
        }
        case 'journey': {
          const timing = [.13, .33, .57, .81];
          const next = reduced ? -1 : timing.filter(end => progress >= end).length;
          if (!reduced) {
            const start = next ? timing[next - 1] : 0;
            const end = timing[next] ?? 1;
            const local = clamp((progress - start) / (end - start));
            shots[next].style.setProperty('--shot-scale', String(1 + .04 * local));
            shots[next].style.setProperty('--shot-pan', `${-local * 1.5}%`);
            const step = walks.get(shots[next]);
            if (step) {
              const distance = ease(0, 1, local);
              shots[next].style.setProperty('--walk-progress', String(distance));
              const cycles = narrowScreen.matches ? 1 : step.cycles;
              const pose = Math.floor(distance * cycles * 8) % 8;
              step.walker.style.backgroundPosition = `${(pose % 4) * 100 / 3}% ${Math.floor(pose / 4) * 100}%`;
            }
            if (shots[next].contains(thought)) {
              const strength = ease(.08, .27, local);
              thought.style.opacity = String(strength);
              thought.style.transform = `scale(${.92 + strength * .08})`;
              const pose = sampleCelebrationFrame('split', clamp((local - .21) / .86));
              thoughtDancer.style.backgroundPosition = `${(pose % 4) * 100 / 3}% ${Math.floor(pose / 4) * 100}%`;
            }
          } else {
            for (const [shot, { walker }] of walks) {
              shot.style.setProperty('--walk-progress', '.54');
              walker.style.backgroundPosition = '66.6667% 0%';
            }
            thought.style.opacity = '1';
            thought.style.transform = 'none';
            thoughtDancer.style.backgroundPosition = '66.6667% 100%';
          }
          if (next === visibleShot) break;
          visibleShot = next;
          shots.forEach((shot, index) => {
            shot.toggleAttribute('data-current', reduced || index === next);
            shot.toggleAttribute('inert', !reduced && index !== next);
          });
          break;
        }
        case 'ready': {
          drawBreath(reduced ? 3 : progress < .20 ? 0 : progress < .40 ? 1 : progress < .71 ? 2 : 3);
          readyCopy.style.opacity = String(reduced ? 1 : ease(.25, .48, progress));
          break;
        }
        case 'christmas':
          drawChristmas(reduced ? 3 : progress < .19 ? 0 : progress < .44 ? 1 : progress < .63 ? 2 : 3);
          gift.style.opacity = String(reduced ? 1 : ease(.41, .53, progress));
          break;
        case 'together':
          drawTogether(reduced || progress >= .55 ? 1 : 0);
          togetherCopy.style.opacity = String(reduced ? 1 : ease(.13, .32, progress));
          break;
      }
    },
    dispose() {
      visibility.disconnect();
      music.pause();
    },
  };
}
