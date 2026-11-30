/* Brain Sparks — app shell: home, instructions, results, settings, routing. */
(function () {
  'use strict';
  const { Store, Sound, h, pick } = BS;
  const app = document.getElementById('app');
  const ORDER = ['memory', 'words', 'math', 'focus', 'reading', 'puzzle'];
  const games = ORDER.map(id => BS.games.find(g => g.id === id)).filter(Boolean);
  const byId = id => games.find(g => g.id === id);
  let session = 0; // bumps on every screen change so an abandoned game stops quietly
  let heroShown = false;

  /* ---------- settings applied to the page ---------- */
  function applySettings() {
    const s = Store.settings();
    document.documentElement.classList.toggle('big-text', !!s.bigText);
    const btn = document.getElementById('soundBtn');
    btn.setAttribute('aria-pressed', s.sound ? 'true' : 'false');
    btn.querySelector('.bt-icon').textContent = s.sound ? '🔊' : '🔇';
    btn.querySelector('.bt-state').textContent = s.sound ? 'On' : 'Off';
    const mb = document.getElementById('musicBtn');
    mb.setAttribute('aria-pressed', s.music ? 'true' : 'false');
    mb.querySelector('.bt-state').textContent = s.music ? 'On' : 'Off';
  }
  document.getElementById('musicBtn').addEventListener('click', () => { BS.Music.toggle(); });
  BS.Music.onChange(() => {
    applySettings();
    const t = document.querySelector('.toggle[data-key="music"]');
    if (t) { const on = BS.Music.enabled(); t.setAttribute('aria-pressed', on ? 'true' : 'false'); t.textContent = on ? 'On' : 'Off'; }
  });
  document.getElementById('soundBtn').addEventListener('click', () => {
    Store.setSetting('sound', !Store.settings().sound);
    applySettings();
    Sound.unlock();
    Sound.play('good');
  });
  document.getElementById('homeBtn').addEventListener('click', () => go('#/'));

  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  function screen(gameId) {
    session++;
    app.innerHTML = '';
    document.body.dataset.game = gameId || 'home';
    document.body.classList.remove('playing');
    window.scrollTo(0, 0);
    return session;
  }
  function toast(msg) {
    const t = h('div', { class: 'toast', role: 'status' }, msg);
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  /* ---------- Home ---------- */
  function greeting() {
    const hr = new Date().getHours();
    const part = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    const name = (Store.settings().name || '').trim();
    return part + (name ? ', ' + name : '') + '!';
  }
  function renderHome() {
    screen();
    const streak = Store.streak();
    const todayCount = Store.playedTodayCount();
    const sub = todayCount === 0 ? 'Pick any game to start today\u2019s workout.'
      : todayCount < games.length ? 'Lovely work today. Try another game when you\u2019re ready.'
      : 'You played every game today. Wonderful!';

    const title = h('h1', { class: 'title', 'aria-label': 'Brain Sparks' });
    let n = 0;
    'BRAIN SPARKS'.split('').forEach(ch => title.appendChild(ch === ' ' ? h('i', { class: 'gap', 'aria-hidden': 'true' }) : h('span', { 'aria-hidden': 'true', class: 'l' + (n++ % 3) }, ch)));
    const art = h('img', { class: 'hero-art', src: 'images/brand/brain-hero.webp', width: 640, height: 640, alt: '', 'aria-hidden': 'true', decoding: 'async' });
    app.appendChild(h('section', { class: 'hero' + (heroShown ? '' : ' hero-intro') },
      art,
      h('div', { class: 'hero-words' }, title,
        h('p', { class: 'tagline' }, 'Quick wits. ', h('span', null, 'Daily sparks.')))));
    heroShown = true; // the gentle fade-in only happens the first time the app opens
    app.appendChild(h('section', { class: 'hello' }, h('h2', null, greeting()), h('p', { class: 'muted' }, sub)));
    app.appendChild(h('section', { class: 'stats', 'aria-label': 'Your progress' },
      h('div', { class: 'stat streak' }, h('div', { class: 'num' }, '🔥 ' + streak), h('div', { class: 'lbl' }, streak === 0 ? 'play today to start a streak' : streak === 1 ? 'day in a row' : 'days in a row')),
      h('div', { class: 'stat' }, h('div', { class: 'num' }, todayCount + ' / ' + games.length), h('div', { class: 'lbl' }, 'games played today'))
    ));
    const tiles = h('section', { class: 'tiles', 'aria-label': 'Games' });
    games.forEach(g => {
      const best = Store.best(g.id), done = Store.playedToday(g.id);
      tiles.appendChild(h('button', {
        class: 'tile', type: 'button', 'data-game': g.id,
        'aria-label': g.name + ', ' + g.category + ' game. ' + (best ? 'Best score ' + best + '.' : 'Not played yet.') + (done ? ' Played today.' : ''),
        onclick: () => go('#/play/' + g.id)
      },
        h('span', { class: 'ico', 'aria-hidden': 'true' }, g.icon),
        h('span', null,
          h('span', { class: 't-cat', style: { display: 'block' } }, g.category),
          h('span', { class: 't-name', style: { display: 'block' } }, g.name),
          h('span', { class: 't-best', style: { display: 'block' } }, best ? 'Best: ' + best : g.tagline)),
        h('span', { class: 't-done' + (done ? ' yes' : ''), 'aria-hidden': 'true' }, done ? '✓' : '›')
      ));
    });
    app.appendChild(tiles);
    app.appendChild(h('div', { class: 'home-footer' },
      h('button', { class: 'btn secondary block', type: 'button', onclick: () => go('#/settings') }, '⚙️  Settings & text size')));
  }

  /* ---------- Instructions ---------- */
  function renderIntro(g) {
    screen(g.id);
    const lvl = Store.level(g.id);
    app.appendChild(h('div', { class: 'intro-head' },
      h('div', { class: 'ico', 'aria-hidden': 'true' }, g.icon),
      h('div', null, h('p', null, g.category), h('h1', null, g.name))));
    app.appendChild(h('section', { class: 'card' },
      h('h2', null, 'How to play'),
      h('ol', { class: 'steps' }, g.steps.map(s => h('li', null, s))),
      h('p', { class: 'level-note' }, 'Starting at: ' + g.levelName(lvl) + '. It adjusts gently as you play.')));
    const best = Store.best(g.id);
    if (best) app.appendChild(h('p', { class: 'muted', style: { textAlign: 'center' } }, 'Your best score: ' + best));
    const start = h('button', { class: 'btn block', type: 'button', onclick: () => startGame(g) }, 'Start ›');
    app.appendChild(h('div', { class: 'intro-actions' }, start));
    app.appendChild(h('div', { class: 'btn-row' },
      h('button', { class: 'btn secondary block', type: 'button', onclick: () => go('#/') }, '‹ Back to games')));
    start.focus({ preventScroll: true });
  }

  /* ---------- Playing ---------- */
  async function startGame(g) {
    Sound.unlock();
    const my = screen(g.id);
    document.body.classList.add('playing');
    const root = h('section', { class: 'game', 'data-game': g.id });
    app.appendChild(root);
    const ctx = { root, level: Store.level(g.id), game: g, alive: () => session === my };
    let result;
    try { result = await g.play(ctx); }
    catch (e) { console.error(e); if (ctx.alive()) { toast('Sorry, something went wrong. Let\u2019s go back.'); go('#/'); } return; }
    if (!result || !ctx.alive()) return;
    // Carry difficulty over gently: next time starts at most one step away from today's start.
    const nextLevel = Math.max(ctx.level - 1, Math.min(ctx.level + 1, result.level));
    const rec = Store.record(g.id, result.score, nextLevel);
    Sound.play('done');
    renderResult(g, result, rec);
  }

  /* ---------- Results ---------- */
  const CHEERS = {
    3: ['Outstanding!', 'Brilliant work!', 'You were on fire!', 'Superb!'],
    2: ['Great job!', 'Really nice work!', 'Well played!', 'Lovely effort!'],
    1: ['Good workout!', 'Nice effort — every game helps!', 'Well done for playing!', 'Keep it up — practice pays off!']
  };
  const TIPS = {
    3: 'It will be a touch more challenging next time.',
    2: 'You\u2019re building a great habit.',
    1: 'The next round will be a little gentler. You\u2019ve got this.'
  };
  function renderResult(g, r, rec) {
    screen(g.id);
    const stars = r.ratio >= 0.85 ? 3 : r.ratio >= 0.55 ? 2 : 1;
    const box = h('section', { class: 'result', 'aria-label': 'Results' },
      h('h1', null, g.name),
      h('div', { class: 'stars', 'aria-label': stars + ' of 3 stars' },
        [1, 2, 3].map(i => h('span', { class: i <= stars ? '' : 'off', 'aria-hidden': 'true' }, '⭐'))),
      rec.isBest && rec.prevBest > 0 ? h('div', { class: 'new-best' }, '🏆 New best score!') : null,
      rec.isBest && rec.prevBest === 0 ? h('div', { class: 'new-best' }, '🎉 First score saved!') : null,
      r.image ? h('img', { class: 'result-pic', src: r.image, alt: r.imageAlt || '' }) : null,
      h('div', { class: 'score' }, String(r.score)),
      h('div', { class: 'score-lbl' }, 'points' + (!rec.isBest ? ' · best ' + Store.best(g.id) : '')),
      h('p', { class: 'cheer' }, pick(CHEERS[stars])),
      h('p', { class: 'muted' }, TIPS[stars]),
      h('ul', { class: 'result-details' }, r.details.map(d => h('li', null, d))),
      rec.streakGrew ? h('p', { style: { marginTop: '1rem', fontWeight: 800 } },
        rec.streak > 1 ? '🔥 ' + rec.streak + ' days in a row! Come back tomorrow to keep it going.' : '🔥 Day 1 of your streak. See you tomorrow!') : null
    );
    app.appendChild(box);
    const nextG = games.find(x => !Store.playedToday(x.id));
    app.appendChild(h('div', { class: 'btn-row' },
      nextG ? h('button', { class: 'btn block', type: 'button', 'data-accent': nextG.id, onclick: () => go('#/play/' + nextG.id) }, 'Next: ' + nextG.name + ' ›') : null,
      h('button', { class: 'btn ' + (nextG ? 'secondary ' : '') + 'block', type: 'button', onclick: () => startGame(g) }, '↻ Play again'),
      h('button', { class: 'btn secondary block', type: 'button', onclick: () => go('#/') }, '⌂ All games')));
  }

  /* ---------- Settings ---------- */
  function volumeRow() {
    const pct = () => Math.round(BS.Music.volume() * 100);
    const out = h('output', { class: 'vol-value', for: 'musicVol' }, pct() + '%');
    const range = h('input', { type: 'range', id: 'musicVol', min: 0, max: 60, step: 5, value: pct(), 'aria-describedby': 'musicVolHelp' });
    range.addEventListener('input', () => { BS.Music.setVolume(range.value / 100); out.textContent = range.value + '%'; });
    return h('div', { class: 'vol-row' },
      h('label', { for: 'musicVol', class: 'lbl' }, 'Music volume ', out),
      range,
      h('span', { class: 'sub', id: 'musicVolHelp' }, 'Slide right for louder. Sound effects are not affected.'));
  }

  function renderSettings() {
    screen();
    const s = Store.settings();
    app.appendChild(h('h1', null, 'Settings'));
    const name = h('input', { type: 'text', id: 'nameInput', value: s.name || '', autocomplete: 'given-name', placeholder: 'e.g. Mom', maxlength: 30 });
    name.addEventListener('change', () => { Store.setSetting('name', name.value.trim()); toast('Saved'); });
    const toggle = (key, label, sub) => {
      const b = h('button', { class: 'toggle', type: 'button', 'data-key': key, 'aria-pressed': s[key] ? 'true' : 'false' }, s[key] ? 'On' : 'Off');
      b.addEventListener('click', () => {
        if (key === 'music') { BS.Music.toggle(); return; }
        const v = !Store.settings()[key];
        Store.setSetting(key, v);
        b.setAttribute('aria-pressed', v ? 'true' : 'false');
        b.textContent = v ? 'On' : 'Off';
        applySettings();
        if (key === 'sound') { Sound.unlock(); Sound.play('good'); }
      });
      return h('div', { class: 'switch-row' }, h('span', { class: 'lbl' }, label, h('span', { class: 'sub' }, sub)), b);
    };
    app.appendChild(h('section', { class: 'card' },
      h('div', { class: 'field' }, h('label', { for: 'nameInput' }, 'Your name (for the greeting)'), name),
      toggle('bigText', 'Extra-large text', 'Makes all the words bigger.'),
      toggle('sound', 'Sounds', 'Soft chimes for right and wrong answers.'),
      toggle('music', 'Music', 'Gentle background music that plays while you use the app.'),
      volumeRow()));
    app.appendChild(h('section', { class: 'card' },
      h('h2', null, 'Your records'),
      h('ul', { class: 'result-details' },
        games.map(g => h('li', null, g.icon + '  ' + g.name + ': ' + (Store.best(g.id) || '—'))),
        h('li', null, '🔥 Longest streak: ' + Store.longest() + (Store.longest() === 1 ? ' day' : ' days'))),
      h('p', { class: 'muted', style: { marginTop: '.8rem', fontSize: '.95rem' } }, 'Scores are saved only on this device.')));
    if (BS.Puzzles && BS.Puzzles.list().length) {
      const pr = BS.Puzzles.progress();
      app.appendChild(h('section', { class: 'card' },
        h('h2', null, '🧩 Picture gallery'),
        h('p', null, pr.completed + ' of ' + pr.total + ' pictures completed'),
        h('div', { class: 'gallery' }, BS.Puzzles.list().map(p => {
          const d = pr.done[p.file];
          return h('figure', { class: 'gal-item' + (d ? ' done' : '') },
            d ? h('img', { src: BS.Puzzles.dir + encodeURI(p.file), alt: p.title, loading: 'lazy' })
              : h('div', { class: 'gal-locked', 'aria-hidden': 'true' }, '?'),
            h('figcaption', null, d ? p.title : 'Not yet solved'));
        }))));
    }
    app.appendChild(h('div', { class: 'btn-row' },
      h('button', { class: 'btn block', type: 'button', onclick: () => { Store.setSetting('name', name.value.trim()); go('#/'); } }, 'Done'),
      h('button', { class: 'linkish', type: 'button', onclick: () => {
        if (confirm('Clear all scores and the streak on this device? This cannot be undone.')) { Store.reset(); try { localStorage.removeItem('brainSparks.readSeen'); } catch (e) {} if (BS.Puzzles) BS.Puzzles.clear(); toast('Scores cleared'); renderSettings(); }
      } }, 'Clear my scores')));
  }

  /* ---------- Router ---------- */
  function route() {
    const hash = location.hash || '#/';
    const m = hash.match(/^#\/play\/(\w+)/);
    if (m && byId(m[1])) renderIntro(byId(m[1]));
    else if (hash === '#/settings') renderSettings();
    else renderHome();
  }
  window.addEventListener('hashchange', route);
  applySettings();
  route();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
