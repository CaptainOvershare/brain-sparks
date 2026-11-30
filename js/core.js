/* Brain Sparks — shared helpers: storage, sound, small UI utilities. */
(function () {
  'use strict';

  const KEY = 'brainSparks.v1';
  const MAX_LEVEL = { memory: 4, words: 3, math: 6, focus: 5, reading: 3, puzzle: 3 };

  function todayStr(d) {
    d = d || new Date();
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }
  function yesterdayStr() {
    const d = new Date(); d.setDate(d.getDate() - 1); return todayStr(d);
  }

  function blank() {
    return {
      bests: {}, levels: {}, plays: {},
      streak: { count: 0, last: null, longest: 0 },
      today: { date: null, played: [] },
      settings: { sound: false, music: false, musicVolume: 0.25, bigText: false, name: '' }
    };
  }

  let memoryFallback = null;
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      const data = JSON.parse(raw);
      const b = blank();
      return Object.assign(b, data, {
        settings: Object.assign(b.settings, data.settings || {}),
        streak: Object.assign(b.streak, data.streak || {}),
        today: Object.assign(b.today, data.today || {})
      });
    } catch (e) {
      return memoryFallback || blank();
    }
  }
  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); }
    catch (e) { memoryFallback = data; }
  }

  const Store = {
    get() { return load(); },
    settings() { return load().settings; },
    setSetting(k, v) { const d = load(); d.settings[k] = v; save(d); },
    best(id) { return load().bests[id] || 0; },
    level(id) { return Math.min(Math.max(load().levels[id] || 1, 1), MAX_LEVEL[id] || 3); },
    maxLevel(id) { return MAX_LEVEL[id] || 3; },
    playedToday(id) {
      const d = load();
      return d.today.date === todayStr() && d.today.played.indexOf(id) !== -1;
    },
    playedTodayCount() {
      const d = load();
      return d.today.date === todayStr() ? d.today.played.length : 0;
    },
    streak() {
      const s = load().streak;
      if (s.last === todayStr() || s.last === yesterdayStr()) return s.count;
      return 0;
    },
    longest() { return load().streak.longest || 0; },
    /** Record a finished game; returns { isBest, prevBest, streak, streakGrew } */
    record(id, score, endLevel) {
      const d = load();
      const prevBest = d.bests[id] || 0;
      const isBest = score > prevBest;
      if (isBest) d.bests[id] = score;
      d.plays[id] = (d.plays[id] || 0) + 1;
      // Next session starts at the level they finished on (gentle carry-over).
      d.levels[id] = Math.min(Math.max(endLevel || 1, 1), MAX_LEVEL[id] || 3);

      const t = todayStr();
      if (d.today.date !== t) d.today = { date: t, played: [] };
      if (d.today.played.indexOf(id) === -1) d.today.played.push(id);

      let streakGrew = false;
      if (d.streak.last !== t) {
        d.streak.count = d.streak.last === yesterdayStr() ? d.streak.count + 1 : 1;
        d.streak.last = t;
        streakGrew = true;
      }
      d.streak.longest = Math.max(d.streak.longest || 0, d.streak.count);
      save(d);
      return { isBest, prevBest, streak: d.streak.count, streakGrew };
    },
    reset() { const s = load().settings; const b = blank(); b.settings = s; save(b); }
  };

  /* ---------- Sound (off by default, Web Audio tones, no files) ---------- */
  let ctx = null;
  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, start, dur, type, vol) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    const t0 = c.currentTime + (start || 0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  const Sound = {
    enabled() { return !!Store.settings().sound; },
    play(name) {
      if (!this.enabled()) return;
      try {
        if (name === 'good') { tone(660, 0, .18); tone(880, .1, .25); }
        else if (name === 'oops') { tone(260, 0, .25, 'triangle', .12); }
        else if (name === 'tap') { tone(520, 0, .08, 'sine', .08); }
        else if (name === 'done') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .12, .3)); }
      } catch (e) { /* ignore audio errors */ }
    },
    unlock() { if (this.enabled()) ac(); }
  };

  /* ---------- DOM + random helpers ---------- */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') { for (const sk in v) { if (sk.startsWith('--')) el.style.setProperty(sk, v[sk]); else el.style[sk] = v[sk]; } }
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach(c => { if (c != null && c !== false) el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c); });
    return el;
  }
  const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  const PRAISE = ['Nice!', 'Well done!', 'Correct!', 'Lovely!', 'Great job!', 'Spot on!', 'Yes!'];
  const GENTLE = ['Not quite.', 'Close one.', 'Good try.', "That's okay."];

  /**
   * Shows a multiple-choice question and resolves with { correct, ms }.
   * Correct answers move on by themselves; a wrong answer shows the right one
   * and waits for a calm "Next" tap so there is time to learn from it.
   */
  function askChoice(container, opts) {
    return new Promise(resolve => {
      const started = performance.now();
      const fb = h('div', { class: 'feedback', role: 'status' });
      const list = h('div', { class: 'choices' + (opts.grid ? ' grid2' : '') });
      const buttons = opts.options.map((label, i) => h('button', {
        class: 'choice', type: 'button', 'data-i': i,
        onclick: () => choose(i)
      }, String(label)));
      buttons.forEach(b => list.appendChild(b));
      container.appendChild(list);
      container.appendChild(fb);

      function choose(i) {
        const ms = performance.now() - started;
        buttons.forEach(b => b.disabled = true);
        const right = i === opts.answer;
        buttons[opts.answer].classList.add('correct');
        buttons[opts.answer].appendChild(h('span', { class: 'mark', 'aria-hidden': 'true' }, '✓'));
        if (right) {
          Sound.play('good');
          fb.className = 'feedback good';
          fb.textContent = pick(PRAISE) + (opts.goodNote ? ' ' + opts.goodNote : '');
          buttons.forEach((b, j) => { if (j !== i) b.classList.add('dim'); });
          setTimeout(() => resolve({ correct: true, ms }), opts.goodDelay || 1000);
        } else {
          Sound.play('oops');
          buttons[i].classList.add('wrong');
          fb.className = 'feedback oops';
          fb.textContent = pick(GENTLE) + ' ' + (opts.explain || 'The right answer is highlighted in green.');
          const next = h('button', { class: 'btn block', type: 'button', style: { marginTop: '.8rem' }, onclick: () => resolve({ correct: false, ms }) }, 'Next ›');
          container.appendChild(next);
          next.focus({ preventScroll: true });
        }
      }
    });
  }

  function progressBar(fraction) {
    return h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(fraction * 100) },
      h('span', { style: { width: Math.round(fraction * 100) + '%' } }));
  }

  window.BS = { Store, Sound, h, rand, pick, shuffle, wait, askChoice, progressBar, todayStr, games: [] };
})();
