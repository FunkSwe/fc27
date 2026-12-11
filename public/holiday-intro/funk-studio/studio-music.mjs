export function mountStudioMusic(root, options) {
  const audio = root.querySelector('[data-music]');
  const button = root.querySelector('[data-music-toggle]');
  const speaker = root.querySelector('[data-speaker]');
  const error = root.querySelector('[data-music-error]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  let context;
  let analyser;
  let spectrum;
  let firstBassBin;
  let lastBassBin;
  let frame;

  function showError() {
    error.textContent = 'The track could not play.';
    error.hidden = false;
  }

  function drawPulse() {
    const reactive = context.state === 'running';
    speaker.classList.toggle('is-reactive', reactive);
    if (reactive) {
      analyser.getByteFrequencyData(spectrum);
      let total = 0;
      for (let bin = firstBassBin; bin <= lastBassBin; bin += 1) total += spectrum[bin];
      const bassLevel = total / ((lastBassBin - firstBassBin + 1) * 255);
      const pulse = Math.max(0, (bassLevel - 0.2) / 0.8);
      speaker.style.setProperty('--speaker-pulse', pulse.toFixed(3));
    }
    frame = requestAnimationFrame(drawPulse);
  }

  function stopPulse() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    speaker.classList.remove('is-playing', 'is-reactive');
    speaker.style.removeProperty('--speaker-pulse');
  }

  function startPulse() {
    stopPulse();
    if (audio.paused || audio.ended) return;
    speaker.classList.add('is-playing');
    if (analyser && !reducedMotion.matches) drawPulse();
  }

  function syncButton() {
    button.setAttribute('aria-pressed', String(!audio.paused && !audio.ended));
  }

  button.addEventListener('click', () => {
    if (!audio.paused && !audio.ended) {
      audio.pause();
      return;
    }

    error.hidden = true;
    if (!context && AudioContext) {
      try {
        context = new AudioContext();
        const filter = context.createAnalyser();
        filter.fftSize = 2048;
        filter.maxDecibels = -8;
        filter.smoothingTimeConstant = 0.35;
        filter.connect(context.destination);
        context.createMediaElementSource(audio).connect(filter);
        analyser = filter;
        spectrum = new Uint8Array(analyser.frequencyBinCount);
        firstBassBin = Math.ceil(35 * analyser.fftSize / context.sampleRate);
        lastBassBin = Math.floor(135 * analyser.fftSize / context.sampleRate);
      } catch {
        context?.close().catch(() => {});
        context = undefined;
      }
    }
    context?.resume().catch(() => {});
    audio.play().catch((failure) => {
      if (failure.name !== 'AbortError') showError();
    });
  }, options);

  audio.addEventListener('play', syncButton, options);
  audio.addEventListener('playing', startPulse, options);
  audio.addEventListener('waiting', stopPulse, options);
  for (const event of ['pause', 'ended', 'error']) {
    audio.addEventListener(event, () => {
      stopPulse();
      syncButton();
      if (event === 'error') showError();
    }, options);
  }
  reducedMotion.addEventListener('change', () => {
    if (speaker.classList.contains('is-playing')) startPulse();
  }, options);
  button.disabled = false;

  return () => {
    audio.pause();
    stopPulse();
    context?.close().catch(() => {});
  };
}
