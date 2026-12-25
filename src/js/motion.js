/* Things that move and their pause/play buttons.
   The home hero button pauses the hero video and the page background, and the choice is remembered;
   each Foca strip button pauses only its own strip. Labels and tooltips follow the state and the language. */
import { root, reducedMotion, storage, emit, on } from './utils.js';
import { t } from './i18n.js';
import { currentPage } from './page.js';

let videos = [];
let paused = false;
let canPlayAlpha = false;

/* The hero video only plays on the home page, when it's visible and motion is allowed.
   All three videos start with preload="none" and their posters in data-poster, so the browser downloads
   nothing for the two versions this visitor will never see; the visible one gets its poster and video here. */
function syncVideo() {
  videos.forEach((video) => {
    const visible = getComputedStyle(video).display !== 'none';
    if (visible && video.dataset.poster && !video.poster) video.poster = video.dataset.poster;
    if (visible && currentPage() === 'home' && !reducedMotion.matches && !paused) {
      if (video.preload === 'none') {
        video.preload = 'auto';
        video.load();
      }
      video.play().catch(() => {
        /* autoplay blocked: the poster stays */
      });
    } else {
      video.pause();
    }
  });
}

export function setButton(button, isPaused) {
  const label = isPaused ? t('playAnim') : t('pauseAnim');
  button.dataset.paused = String(isPaused);
  button.setAttribute('aria-label', label);
  button.dataset.tip = label;
}

function syncButtons() {
  document.querySelectorAll('[data-motion-toggle]').forEach((button) => setButton(button, paused));
  document
    .querySelectorAll('[data-strip-toggle]')
    .forEach((button) => setButton(button, button.closest('.strip').classList.contains('paused')));
}

/* Transparent WebM (VP9 with alpha) everywhere except Safari, which plays the blended MP4s.
   With reduced motion the video never plays, so use the blended version there too: it has a poster
   frame to show, while the transparent one would leave the hero empty. */
function pickVideoFormat() {
  root.classList.toggle('alpha-ok', canPlayAlpha && !reducedMotion.matches);
}

/* WebKit (Safari, and every browser on iPhone/iPad, e.g. Chrome's CriOS) can say it plays VP9 WebM
   but drops the alpha channel, which shows a black box. Desktop Chromium UAs carry a "Chrome" token. */
export function playsAlphaVideo() {
  const ua = navigator.userAgent;
  const isWebKit = /AppleWebKit/i.test(ua) && !/Chrome|Chromium|Android/i.test(ua);
  return !isWebKit && Boolean(document.createElement('video').canPlayType('video/webm; codecs="vp9"'));
}

export function initMotion() {
  canPlayAlpha = playsAlphaVideo();
  pickVideoFormat();
  videos = [...document.querySelectorAll('.hero-video')];
  paused = storage.get('cpv-motion') === 'paused';
  root.toggleAttribute('data-motion-paused', paused);

  document.querySelectorAll('[data-motion-toggle]').forEach((button) =>
    button.addEventListener('click', () => {
      paused = !paused;
      storage.set('cpv-motion', paused ? 'paused' : 'play');
      root.toggleAttribute('data-motion-paused', paused);
      syncButtons();
      syncVideo();
      emit('cpv:motionchange', { paused });
    }),
  );
  document.querySelectorAll('[data-strip-toggle]').forEach((button) =>
    button.addEventListener('click', () => {
      button.closest('.strip').classList.toggle('paused');
      syncButtons();
    }),
  );

  /* tooltip: Esc hides it without moving focus; it comes back on the next hover or focus */
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape')
      document.querySelectorAll('.motion-btn').forEach((button) => button.classList.add('tip-off'));
  });
  document.querySelectorAll('.motion-btn').forEach((button) => {
    const restore = () => button.classList.remove('tip-off');
    button.addEventListener('mouseleave', restore);
    button.addEventListener('blur', restore);
  });

  on('cpv:langchange', syncButtons);
  on('cpv:themechange', syncVideo);
  reducedMotion.addEventListener('change', () => {
    pickVideoFormat();
    syncVideo();
  });
  syncButtons();
  syncVideo();
}
