/* Background music: one persistent <audio> element for the whole app, so it keeps
   playing (without restarting) as screens change. Off by default; starts only after a tap
   (browser autoplay rules); gentle fades; pauses while the app is hidden. */
(function () {
  'use strict';
  const { Store } = BS;
  const SRC = 'audio/brain-sparks-theme.mp3';
  const FADE_IN = 1.6, FADE_OUT = 0.8; // seconds

  const el = new Audio();
  el.loop = true;          // the file is pre-made to loop smoothly (see tools/make_music_loop.py)
  el.preload = 'none';     // nothing is downloaded until music is turned on
  el.setAttribute('aria-hidden', 'true');

  let ctx = null, gain = null, webAudio = false;
  let fadeTimer = null, pauseTimer = null;
  let hidden = document.visibilityState === 'hidden';

  const target = () => Math.min(1, Math.max(0, Number(Store.settings().musicVolume ?? 0.25)));
  const wanted = () => !!Store.settings().music;

  // Web Audio gain gives smooth fades and also works on iPhones, where audio.volume is ignored.
  function setupGraph() {
    if (ctx || webAudio === null) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { webAudio = null; return; }
      ctx = new AC();
      gain = ctx.createGain(); gain.gain.value = 0;
      ctx.createMediaElementSource(el).connect(gain).connect(ctx.destination);
      webAudio = true;
    } catch (e) { webAudio = null; ctx = null; gain = null; }
  }
  function rampTo(v, secs) {
    clearInterval(fadeTimer);
    if (webAudio && gain) {
      const t = ctx.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(v, t + secs);
      el.volume = 1;
      return;
    }
    // Fallback: step the element volume.
    const from = el.volume, steps = Math.max(1, Math.round(secs * 20)); let i = 0;
    fadeTimer = setInterval(() => {
      i++; el.volume = Math.max(0, Math.min(1, from + (v - from) * (i / steps)));
      if (i >= steps) clearInterval(fadeTimer);
    }, 50);
  }

  function start() {
    if (!wanted() || hidden) return Promise.resolve(false);
    clearTimeout(pauseTimer);
    if (!el.src) el.src = SRC;
    setupGraph();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (!webAudio) el.volume = 0;
    const p = el.play();
    return Promise.resolve(p).then(() => { rampTo(target(), FADE_IN); updateUi(); return true; })
      .catch(() => { waitForTap(); updateUi(); return false; });
  }
  function stop(fast) {
    rampTo(0, fast ? 0.25 : FADE_OUT);
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(() => { el.pause(); updateUi(); }, (fast ? 0.25 : FADE_OUT) * 1000 + 60);
  }

  // Autoplay rules: if music is on from a previous visit, begin on the first tap or key press.
  let waiting = false;
  function waitForTap() {
    if (waiting) return; waiting = true;
    const go = () => { waiting = false; ['pointerdown', 'keydown'].forEach(t => document.removeEventListener(t, go, true)); start(); };
    ['pointerdown', 'keydown'].forEach(t => document.addEventListener(t, go, true));
  }

  function handleVisibility(isHidden) {
    hidden = isHidden;
    if (!wanted()) return;
    if (hidden) stop(true); else start();
  }
  document.addEventListener('visibilitychange', () => handleVisibility(document.visibilityState === 'hidden'));
  window.addEventListener('pagehide', () => { if (!el.paused) el.pause(); });

  /* ---------- UI hooks (top-bar button + settings) ---------- */
  const listeners = [];
  function updateUi() { listeners.forEach(fn => { try { fn(wanted(), !el.paused); } catch (e) { /* ignore */ } }); }

  const Music = {
    el,
    enabled: wanted,
    playing: () => !el.paused,
    volume: target,
    toggle() { this.set(!wanted()); },
    set(on) {
      Store.setSetting('music', !!on);
      if (on) start(); else stop();
      updateUi();
    },
    setVolume(v) {
      Store.setSetting('musicVolume', Math.max(0, Math.min(1, v)));
      if (!el.paused) rampTo(target(), 0.15);
    },
    gain: () => (webAudio && gain ? gain.gain.value : el.volume),
    onChange(fn) { listeners.push(fn); },
    handleVisibility // exposed for the automated test
  };
  BS.Music = Music;

  if (wanted()) waitForTap();
})();
