// Hexxy Interactive Dealership Maquette Stage (Native Hardware-Accelerated Video Segments + Living Screen Cinema)
// Plays pre-rendered 24fps H.264 studio transition clips between stops (zero JPEG-scrubber stutter),
// settles cleanly onto razor-sharp 1600x900 studio stills at each role, and opens living Hexxy screen movies.

import { createScreenCinema } from '/journey/screen-movies.js?v=21';

const ASSET_VERSION = 'v=13';
const STOP_STILL_URL = (idx) => `/journey/maquette/stops/stop-${idx}.webp?${ASSET_VERSION}`;
const CLIP_URL = (from, to) => `/journey/maquette/clips/s${from}-${to}.mp4?${ASSET_VERSION}`;

const STOPS = [
  { id: 'start',     label: 'Start',           screen: null },
  { id: 'bdc',       label: 'BDC',             screen: 'bdc' },
  { id: 'sales',     label: 'Car Sales',       screen: 'sales' },
  { id: 'fi',        label: 'F&I',             screen: 'fi' },
  { id: 'service',   label: 'Service Lane',    screen: 'service' },
  { id: 'repairs',   label: 'Repair Bays',     screen: 'repairs' },
  { id: 'parts',     label: 'Parts Counter',   screen: 'parts' },
  { id: 'crm',       label: 'CRM & Campaigns', screen: 'crm' },
  { id: 'gm',        label: 'General Manager', screen: 'gm' },
  { id: 'connected', label: 'Connected Store', screen: null },
];

const root = document.documentElement;
const stageEl = document.getElementById('tour-stage');
const stillEl = document.getElementById('stage-still');
const videoEl = document.getElementById('stage-video');
const stopArticles = [...document.querySelectorAll('.j-stop-view')];
const stepperBtns = [...document.querySelectorAll('.j-stepper button[data-goto-stop]')];
const stepperFill = document.getElementById('stepper-fill');
const mobileStepLabel = document.getElementById('mobile-step-label');

let currentStop = 0;
let isGliding = false;
let navToken = 0;

// ---------- Fast In-Memory Blob Cache for Clips + Decoded WebP Stills ----------
const clipBlobUrls = new Map();
const clipInFlight = new Map();
const preloadedStills = new Map();

function preloadStill(idx) {
  if (idx < 0 || idx >= STOPS.length || preloadedStills.has(idx)) return;
  const img = new Image();
  img.decoding = 'async';
  img.src = STOP_STILL_URL(idx);
  if (typeof img.decode === 'function') img.decode().catch(() => {});
  preloadedStills.set(idx, img);
}

function warmClip(from, to) {
  if (from < 0 || to < 0 || from >= STOPS.length || to >= STOPS.length || Math.abs(from - to) !== 1) return Promise.resolve(null);
  const key = `${from}-${to}`;
  if (clipBlobUrls.has(key)) return Promise.resolve(clipBlobUrls.get(key));
  if (clipInFlight.has(key)) return clipInFlight.get(key);
  const p = fetch(CLIP_URL(from, to), { cache: 'force-cache' })
    .then((r) => (r.ok ? r.blob() : null))
    .then((blob) => {
      if (!blob) return null;
      const objUrl = URL.createObjectURL(blob);
      clipBlobUrls.set(key, objUrl);
      return objUrl;
    })
    .catch(() => null)
    .finally(() => clipInFlight.delete(key));
  clipInFlight.set(key, p);
  return p;
}

function warmNeighbors(idx) {
  preloadStill(idx);
  preloadStill(idx + 1);
  preloadStill(idx - 1);
  // Warm immediate next clip first, then previous + lookahead without saturating bandwidth
  const first = warmClip(idx, idx + 1);
  first.finally(() => {
    warmClip(idx, idx - 1);
    if (idx + 2 < STOPS.length) {
      preloadStill(idx + 2);
      warmClip(idx + 1, idx + 2);
    }
  });
}

// Prioritize Stop 0 -> 1 first, then gently warm remaining lightweight WebP stills in background
warmNeighbors(0);
setTimeout(() => {
  STOPS.forEach((_, i) => preloadStill(i));
}, 450);

// ---------- Living Screen Cinema Modal ----------
const screenModal = document.getElementById('screen-modal');
const cinema = screenModal
  ? createScreenCinema(screenModal, {
      onContinue: () => {
        if (currentStop < STOPS.length - 1) {
          goToStop(currentStop + 1);
        }
      },
    })
  : null;

// ---------- UI State Sync ----------
function updateStepperUI(idx) {
  stepperBtns.forEach((btn) => {
    const s = Number(btn.dataset.gotoStop);
    btn.classList.toggle('on', s === idx);
    btn.classList.toggle('done', s < idx);
    if (s === idx) btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
  });
  if (stepperFill) {
    const pct = (idx / (STOPS.length - 1)) * 100;
    stepperFill.style.width = `${pct.toFixed(2)}%`;
  }
  if (mobileStepLabel) {
    if (idx === 0) mobileStepLabel.textContent = 'Start · Click Start the tour';
    else if (idx === STOPS.length - 1) mobileStepLabel.textContent = 'Connected Store · Tour complete';
    else mobileStepLabel.textContent = `Stop ${idx} of 8 · ${STOPS[idx].label}`;
  }
}

function showStopPanel(idx) {
  stopArticles.forEach((art) => {
    const isTarget = Number(art.dataset.stop) === idx;
    if (isTarget) {
      art.hidden = false;
      requestAnimationFrame(() => art.classList.add('is-active'));
    } else {
      art.classList.remove('is-active');
      art.hidden = true;
    }
  });
}

function hideAllStopPanels() {
  stopArticles.forEach((art) => art.classList.remove('is-active'));
}

// ---------- Native Hardware-Accelerated Segment Playback ----------
function playClip(from, to, playbackRate, token) {
  return new Promise((resolve) => {
    if (!videoEl || token !== navToken) {
      resolve(false);
      return;
    }

    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      videoEl.removeEventListener('playing', onPlaying);
      videoEl.removeEventListener('ended', onEnded);
      videoEl.removeEventListener('error', onError);
      resolve(ok);
    };

    const onPlaying = () => {
      if (token !== navToken) return finish(false);
      videoEl.classList.add('is-playing');
      // Swap underlying still to destination while video covers it cleanly
      if (stillEl) {
        stillEl.src = STOP_STILL_URL(to);
      }
    };

    const onEnded = () => finish(true);
    const onError = () => finish(false);

    videoEl.addEventListener('playing', onPlaying, { once: true });
    videoEl.addEventListener('ended', onEnded, { once: true });
    videoEl.addEventListener('error', onError, { once: true });

    videoEl.pause();
    const key = `${from}-${to}`;
    const cached = clipBlobUrls.get(key);
    videoEl.src = cached || CLIP_URL(from, to);
    videoEl.playbackRate = playbackRate;
    videoEl.load();

    const p = videoEl.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => finish(false));
    }
  });
}

async function goToStop(targetIdx, { instant = false } = {}) {
  const idx = Math.max(0, Math.min(STOPS.length - 1, targetIdx));
  if (idx === currentStop && !isGliding && !instant) return;

  if (window.scrollY > 40) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const from = currentStop;
  const token = ++navToken;
  currentStop = idx;
  updateStepperUI(idx);
  warmNeighbors(idx);

  const reducedMotion = root.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (instant || reducedMotion || !videoEl) {
    isGliding = false;
    if (videoEl) {
      videoEl.pause();
      videoEl.classList.remove('is-playing');
    }
    if (stillEl) stillEl.src = STOP_STILL_URL(idx);
    if (stageEl) stageEl.classList.remove('is-gliding');
    showStopPanel(idx);
    return;
  }

  hideAllStopPanels();
  isGliding = true;
  if (stageEl) stageEl.classList.add('is-gliding');

  const dir = idx > from ? 1 : -1;
  const dist = Math.abs(idx - from);

  // Adjacent stop (Next / Back): full slow, intentional 2.50s 24fps dolly glide!
  // 2-stop jump: smooth chained 2-segment flight at gentle 1.45x tempo.
  // 3+ stop jump: smooth approach glide on the final segment (1.15x) so you arrive gracefully without waiting 15s.
  const chain = [];
  if (dist === 1) {
    chain.push({ a: from, b: idx, rate: 1.15 });
  } else if (dist === 2) {
    chain.push({ a: from, b: from + dir, rate: 1.55 });
    chain.push({ a: from + dir, b: idx, rate: 1.55 });
  } else {
    const approachFrom = idx - dir;
    if (stillEl) stillEl.src = STOP_STILL_URL(approachFrom);
    chain.push({ a: approachFrom, b: idx, rate: 1.25 });
  }

  for (const step of chain) {
    if (token !== navToken) return;
    await playClip(step.a, step.b, step.rate, token);
  }

  if (token !== navToken) return;

  // Destination still is already painted underneath -> fade video layer off cleanly with zero flash!
  if (stillEl) stillEl.src = STOP_STILL_URL(idx);
  requestAnimationFrame(() => {
    if (token !== navToken) return;
    videoEl.classList.remove('is-playing');
    isGliding = false;
    if (stageEl) stageEl.classList.remove('is-gliding');
    showStopPanel(idx);
  });
}

// ---------- Button & Keyboard Wiring ----------
document.querySelectorAll('[data-next-stop]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (currentStop < STOPS.length - 1) goToStop(currentStop + 1);
  });
});

document.querySelectorAll('[data-prev-stop]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (currentStop > 0) goToStop(currentStop - 1);
  });
});

document.querySelectorAll('[data-goto-stop]').forEach((el) => {
  el.addEventListener('click', (e) => {
    if (el.tagName === 'A') e.preventDefault();
    goToStop(Number(el.dataset.gotoStop));
  });
});

document.querySelectorAll('[data-show-screen]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.showScreen;
    const nextStop = STOPS[currentStop + 1];
    if (cinema) {
      cinema.open(key, { nextLabel: nextStop ? nextStop.label : null });
    }
  });
});

document.querySelectorAll('[data-scroll-below]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const below = document.getElementById('integrations');
    if (below) below.scrollIntoView({ behavior: 'smooth' });
  });
});

addEventListener('keydown', (e) => {
  if (cinema && cinema.isOpen()) return;
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (window.scrollY > window.innerHeight * 0.65) return;

  if (e.key === 'ArrowRight') {
    e.preventDefault();
    if (currentStop < STOPS.length - 1) goToStop(currentStop + 1);
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    if (currentStop > 0) goToStop(currentStop - 1);
  }
});

// Initialize Stop 0 cleanly
updateStepperUI(0);
showStopPanel(0);
