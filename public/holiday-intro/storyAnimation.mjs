import { initJourneyMotion } from './journeyMotion.mjs';
import { initCelebrationMotion } from './celebrationMotion.mjs';

const clamp = value => Math.max(0, Math.min(1, value));
const ease = (start, end, progress) => {
  const x = clamp((progress - start) / (end - start));
  return x * x * (3 - 2 * x);
};

/** The scroll position is the only clock for the story. */
export function initHolidayStory(root) {
  const events = new AbortController();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const nodes = new Map();
  const node = selector => {
    if (!nodes.has(selector)) nodes.set(selector, root.querySelector(selector));
    return nodes.get(selector);
  };
  const all = selector => [...root.querySelectorAll(selector)];
  const listen = (target, type, listener, options = {}) =>
    target.addEventListener(type, listener, { ...options, signal: events.signal });
  const opacity = (selector, value) => { node(selector).style.opacity = String(clamp(value)); };
  const transform = (selector, value) => { node(selector).style.transform = value; };

  const scenes = all('[data-scene]').map(el => ({
    el, key: el.dataset.scene, top: 0, height: 1, runway: 1, progress: -1,
  }));
  const chapters = all('[data-chapter]');
  const days = all('[data-camp-day]');
  const journey = initJourneyMotion(root, events.signal);
  const celebration = initCelebrationMotion(root);
  let frame = 0;
  let previousTime;
  let easedY = scrollY;
  let dirty = true;
  let disposed = false;
  let lastChapter;
  let viewportHeight = innerHeight;
  let totalHeight = 1;
  root.dataset.enhanced = 'true';

  function measure() {
    viewportHeight = innerHeight;
    for (const scene of scenes) {
      scene.top = scene.el.getBoundingClientRect().top + scrollY;
      scene.height = scene.el.offsetHeight;
      scene.runway = Math.max(1, scene.height - scene.el.querySelector('.holiday-stage').offsetHeight);
      scene.progress = -1;
    }
    easedY = scrollY;
    totalHeight = Math.max(1, root.offsetHeight - viewportHeight);
    dirty = false;
  }

  function paint(scene, progress) {
    const p = reduced.matches ? .92 : progress;
    journey.render(scene.key, progress, reduced.matches);
    if (scene.key === 'newyear') {
      const midnight = ease(.33, .57, p);
      opacity('.old-year', 1 - midnight);
      opacity('.new-year', midnight);
      transform('.old-year', `translateY(${-midnight * 35}px)`);
      transform('.new-year', `translateY(${(1 - midnight) * 35}px)`);
      transform('.year-stroke', `rotate(-12deg) scaleX(${ease(.08, .30, p)})`);
      transform('.year-underline', `rotate(-4deg) scaleX(${ease(.58, .8, p)})`);
      const salutation = p >= .47 ? 'HELLO,' : 'GOODBYE,';
      if (node('.year-salutation').textContent !== salutation) node('.year-salutation').textContent = salutation;
      opacity('.fireworks', midnight);
      opacity('.confetti', midnight * .9);
      celebration.render('turn', p, { reduced: reduced.matches });
    }
    if (scene.key === 'finale') {
      const calendar = ease(.64, .79, p);
      opacity('.calendar-reveal', calendar);
      transform('.calendar-reveal', `translate3d(${(1 - calendar) * 65}px, 0, 0) scale(${.93 + calendar * .07})`);
      opacity('.finale-actor', 1 - ease(.68, .80, p));
      opacity('.finale-circle', 1 - calendar);
      celebration.render('split', p, { reduced: reduced.matches });
      for (let i = 0; i < days.length; i += 1) {
        const start = .80 + i * .043;
        const mark = reduced.matches ? 1 : ease(start, start + .037, p);
        days[i].classList.toggle('marked', mark > .15);
        days[i].querySelector('.day-ring').style.strokeDashoffset = String(1 - mark);
      }
    }
  }

  function render(time) {
    frame = 0;
    if (disposed) return;
    if (dirty) measure();
    const y = scrollY;
    const distance = y - easedY;
    const dt = Math.min(50, Math.max(16, time - (previousTime ?? time)));
    previousTime = time;
    const snap = reduced.matches || Math.abs(distance) < .6 || Math.abs(distance) > viewportHeight * .8;
    easedY = snap ? y : easedY + distance * (1 - Math.exp(-dt / 46));
    let active = scenes[0];
    for (const scene of scenes) {
      const progress = clamp((easedY - scene.top) / scene.runway);
      if (y + viewportHeight * .36 >= scene.top) active = scene;
      if (scene.progress !== progress) {
        scene.progress = progress;
        paint(scene, progress);
      }
      if (y + viewportHeight >= scene.top && y <= scene.top + scene.height) scene.el.dataset.active = 'true';
      else delete scene.el.dataset.active;
    }
    root.dataset.theme = active.key === 'studio' ? 'paper' : active.key === 'finale' ? 'red' : 'ink';
    const chapter = ['chat', 'journey'].includes(active.key) ? 'arrival' :
      active.key === 'ready' ? 'studio' : active.key === 'together' ? 'christmas' : active.key;
    if (chapter !== lastChapter) {
      for (const link of chapters) {
        if (link.dataset.chapter === chapter) link.setAttribute('aria-current', 'step');
        else link.removeAttribute('aria-current');
      }
      lastChapter = chapter;
    }
    transform('.holiday-progress i', `scaleX(${clamp(y / totalHeight)})`);
    if (easedY !== y) request();
  }

  const request = () => { if (!frame && !disposed) frame = requestAnimationFrame(render); };
  const resize = () => { dirty = true; request(); };
  listen(window, 'scroll', request, { passive: true });
  listen(window, 'resize', resize, { passive: true });
  listen(window, 'pageshow', resize);
  listen(reduced, 'change', resize);
  listen(root, 'click', event => {
    const anchor = event.target.closest('a[href^="#holiday-"]');
    if (!anchor || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const hash = anchor.getAttribute('href');
    const target = root.querySelector(hash);
    if (!target) return;
    event.preventDefault();
    // A chapter link jumps directly. Gestures and wheel scrolling control all the in-between animation.
    scrollTo({ top: target.getBoundingClientRect().top + scrollY, behavior: 'instant' });
    history.replaceState(null, '', hash);
    if (anchor.classList.contains('holiday-skip')) {
      const heading = target.querySelector('h2');
      heading?.setAttribute('tabindex', '-1');
      heading?.focus({ preventScroll: true });
    }
  });
  const observer = new ResizeObserver(resize);
  observer.observe(root);
  document.fonts?.ready.then(resize);
  request();
  return () => {
    disposed = true;
    events.abort();
    observer.disconnect();
    journey.dispose();
    celebration.dispose();
    cancelAnimationFrame(frame);
    delete root.dataset.enhanced;
  };
}
