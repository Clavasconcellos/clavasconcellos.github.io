/* Screen recordings in the case studies ([data-clip], see macros/case.njk).
   Each clip sits on top of its still image, which is all that loads until the clip is needed.
   data-mode: "hover" plays once on hover, on a tap or from its button, then goes back to the still;
   "view" plays once when it scrolls into view and stays on its last frame; "loop" repeats while in view.
   With reduced motion nothing starts by itself, but the button still plays the clip. */
import { root, reducedMotion, on } from './utils.js';
import { setButton, playsAlphaVideo } from './motion.js';

const LOAD_AHEAD = '600px 0px';

const isDark = () => root.classList.contains('is-dark');

function setupClip(box) {
  const { clip, mode, version } = box.dataset;
  const video = box.querySelector('video');
  const button = box.querySelector('[data-clip-toggle]');
  const seeThrough = 'alpha' in box.dataset;
  const darkVersion = 'dark' in box.dataset;
  const useAlpha = seeThrough && playsAlphaVideo();
  let source = '';
  let stopped = false; /* paused on purpose: scrolling back must not restart it */
  let played = false;

  /* Safari can't show see-through WebM, so it gets an MP4 already blended for each theme */
  const wantedFile = () => {
    if (useAlpha) return `${clip}${darkVersion && isDark() ? '-dark' : ''}.webm`;
    return `${clip}${seeThrough && isDark() ? '-dark' : ''}.mp4`;
  };
  /* the published build adds the version (version-files.js) */
  const wantedSource = () => `/assets/${wantedFile()}${version ? `?v=${version}` : ''}`;
  const load = () => {
    if (source === wantedSource()) return;
    source = wantedSource();
    video.src = source;
    video.preload = 'auto';
    video.load();
  };
  box.classList.toggle('flat', seeThrough && !useAlpha);

  const play = () => {
    load();
    played = true;
    video.play().catch(() => {
      /* playback refused: the still stays */
    });
  };
  const toStill = () => {
    box.classList.remove('showing');
    if (video.readyState) video.currentTime = 0;
  };

  video.addEventListener('playing', () => {
    box.classList.add('showing');
    setButton(button, false);
  });
  video.addEventListener('pause', () => setButton(button, true));
  video.addEventListener('ended', () => {
    setButton(button, true);
    if (mode === 'hover') toStill();
  });

  button.addEventListener('click', (event) => {
    event.stopPropagation();
    if (video.paused) {
      stopped = false;
      play();
    } else {
      stopped = true;
      video.pause();
    }
  });
  setButton(button, true);
  on('cpv:langchange', () => setButton(button, video.paused));

  if (darkVersion || (seeThrough && !useAlpha))
    on('cpv:themechange', () => {
      if (!source) return;
      const wasPlaying = !video.paused;
      box.classList.remove('showing');
      load();
      if (wasPlaying) play();
    });

  if (mode === 'hover') {
    box.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse' && !reducedMotion.matches && video.paused && !stopped) play();
    });
    box.addEventListener('pointerleave', () => {
      stopped = false;
    });
    box.addEventListener('click', () => {
      if (video.paused) play();
    });
  }
  if (!('IntersectionObserver' in window)) return;

  /* download shortly before the clip is reached; hidden clips (the other screen size) never intersect */
  const ahead = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      ahead.disconnect();
      if (!reducedMotion.matches) load();
    },
    { rootMargin: LOAD_AHEAD },
  );
  ahead.observe(box);

  const visible = new IntersectionObserver(
    ([entry]) => {
      if (entry.intersectionRatio < 0.5) {
        if (!video.paused && entry.intersectionRatio === 0) video.pause();
        return;
      }
      if (mode === 'hover' || stopped || reducedMotion.matches || root.hasAttribute('data-motion-paused')) return;
      if (mode === 'view' && played) return;
      play();
    },
    { threshold: [0, 0.5] },
  );
  visible.observe(box);
}

/* Foca's hero: the app cards slide in when the picture is first seen (css/pages.css) */
function playHeroCards() {
  const band = document.querySelector('.hero-in');
  if (!band) return;
  if (!('IntersectionObserver' in window)) {
    band.classList.add('play');
    return;
  }
  const seen = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      seen.disconnect();
      band.classList.add('play');
    },
    { threshold: 0.3 },
  );
  seen.observe(band);
}

export function initClips() {
  playHeroCards();
  document.querySelectorAll('[data-clip]').forEach(setupClip);
}
