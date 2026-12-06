/* Memory: "Pair Up" — find the matching pairs of pictures. */
(function () {
  'use strict';
  const { h, shuffle, wait, Sound, progressBar } = BS;

  // Picture faces come from data/memory-faces.js: { id, theme, src, alt }.
  const FACES = (window.BS_MEMORY_FACES || []).filter(f => f && f.id && f.src);
  const THEMES = window.BS_MEMORY_THEMES || [{ id: 'mix', name: 'Mix it up', hint: '' }];
  const DECK_KEY = 'brainSparks.memoryDeck';
  const faceById = {}; FACES.forEach(f => { faceById[f.id] = f; });

  function lastDeck() {
    try { const d = localStorage.getItem(DECK_KEY); if (THEMES.some(t => t.id === d)) return d; } catch (e) { /* ignore */ }
    return 'mix';
  }
  function saveDeck(d) { try { localStorage.setItem(DECK_KEY, d); } catch (e) { /* ignore */ } }

  // Pick `n` different faces for a round. A themed deck uses its own faces first and is
  // topped up from the other themes only if it has fewer faces than the level needs.
  function pickFaces(deck, n) {
    const all = shuffle(FACES);
    if (deck === 'mix') return all.slice(0, n);
    const own = all.filter(f => f.theme === deck), rest = all.filter(f => f.theme !== deck);
    return own.concat(rest).slice(0, n);
  }
  function preload(faces) {
    return Promise.race([
      Promise.all(faces.map(f => new Promise(res => { const i = new Image(); i.onload = i.onerror = res; i.src = f.src; }))),
      wait(2500)
    ]);
  }
  function faceImg(f) {
    return h('img', { class: 'mem-img', src: f.src, alt: '', draggable: 'false', width: 256, height: 256 });
  }

  // Big-button deck picker shown before the first round. Resolves with the chosen deck id.
  function chooseDeck(ctx) {
    return new Promise(resolve => {
      const last = lastDeck();
      ctx.root.innerHTML = '';
      const buttons = THEMES.map(t => {
        const samples = t.id === 'mix'
          ? ['walnut', 'cardinal', 'book'].map(id => faceById[id]).filter(Boolean)
          : FACES.filter(f => f.theme === t.id).slice(0, 3);
        const b = h('button', {
          class: 'deck-btn' + (t.id === last ? ' last' : ''), type: 'button', 'data-deck': t.id,
          'aria-label': t.name + '. ' + t.hint + (t.id === last ? '. Your choice last time.' : ''),
          onclick: () => { saveDeck(t.id); resolve(t.id); }
        },
          h('span', { class: 'deck-faces', 'aria-hidden': 'true' }, samples.map(f => h('img', { src: f.src, alt: '', width: 64, height: 64 }))),
          h('span', { class: 'deck-text' },
            h('span', { class: 'deck-name' }, t.name, t.id === last ? h('span', { class: 'deck-last' }, 'Last time') : null),
            h('span', { class: 'deck-hint' }, t.hint)));
        return b;
      });
      ctx.root.appendChild(h('div', { class: 'card deck-card' },
        h('h2', null, 'Which pictures today?'),
        h('p', { class: 'muted' }, 'Tap a set to begin.'),
        h('div', { class: 'deck-list' }, buttons)));
      const fb = buttons.find(b => b.dataset.deck === last) || buttons[0];
      fb.focus({ preventScroll: true });
    });
  }
  // level -> number of pairs and columns
  const LEVELS = {
    1: { pairs: 4, cols: 4, peek: 3000 },
    2: { pairs: 6, cols: 4, peek: 3000 },
    3: { pairs: 8, cols: 4, peek: 3500 },
    4: { pairs: 10, cols: 4, peek: 4000 }
  };
  const ROUNDS = 3;

  async function play(ctx) {
    let level = ctx.level, score = 0, totalMisses = 0, totalPairs = 0;
    const deck = await chooseDeck(ctx);
    if (!ctx.alive()) return null;
    for (let r = 0; r < ROUNDS; r++) {
      if (!ctx.alive()) return null;
      const res = await round(ctx, level, r, deck);
      if (!res) return null;
      score += res.points; totalMisses += res.misses; totalPairs += res.pairs;
      const cfg = LEVELS[level];
      // Gentle adaptation between rounds.
      if (res.misses <= Math.ceil(cfg.pairs / 2) && level < 4) level++;
      else if (res.misses > cfg.pairs * 1.5 && level > 1) level--;
      if (r < ROUNDS - 1) {
        await interlude(ctx, r + 1, res);
        if (!ctx.alive()) return null;
      }
    }
    const ratio = Math.max(0, 1 - totalMisses / (totalPairs * 1.5));
    return {
      score, level, ratio,
      details: [
        'Pairs found: ' + totalPairs,
        'Extra peeks: ' + totalMisses + (totalMisses === 0 ? ' — perfect memory!' : '')
      ]
    };
  }

  function interlude(ctx, done, res) {
    return new Promise(resolve => {
      ctx.root.innerHTML = '';
      ctx.root.appendChild(progressBar(done / ROUNDS));
      ctx.root.appendChild(h('div', { class: 'card', style: { textAlign: 'center' } },
        h('h2', null, 'Round ' + done + ' complete!'),
        h('p', null, res.misses === 0 ? 'Not a single miss. Wonderful!' : 'You found every pair.'),
        h('p', { class: 'muted' }, (ROUNDS - done) + (ROUNDS - done === 1 ? ' round' : ' rounds') + ' to go.'),
        h('button', { class: 'btn block', type: 'button', onclick: resolve }, 'Next round ›')
      ));
      ctx.root.querySelector('.btn').focus({ preventScroll: true });
    });
  }

  function round(ctx, level, roundIdx, deck) {
    return new Promise(async resolve => {
      const cfg = LEVELS[level];
      const pics = pickFaces(deck, cfg.pairs);
      const cardsOrder = shuffle(pics.concat(pics));
      await preload(pics);
      if (!ctx.alive()) return resolve(null);
      let misses = 0, found = 0, first = null, lock = true;

      ctx.root.innerHTML = '';
      ctx.root.appendChild(progressBar(roundIdx / ROUNDS));
      const status = h('span', { class: 'pill' }, 'Pairs: 0 / ' + cfg.pairs);
      const hint = h('span', { class: 'pill' }, 'Round ' + (roundIdx + 1) + ' of ' + ROUNDS);
      ctx.root.appendChild(h('div', { class: 'game-bar' }, hint, status));
      const msg = h('p', { class: 'feedback', role: 'status' }, 'Take a good look…');
      const grid = h('div', { class: 'mem-grid', style: { gridTemplateColumns: 'repeat(' + cfg.cols + ', 1fr)' } });
      const cards = cardsOrder.map((pic, i) => {
        const b = h('button', { class: 'mem-card up', type: 'button', 'aria-label': pic.alt, disabled: true }, faceImg(pic));
        b.dataset.id = pic.id;
        b.addEventListener('click', () => flip(b));
        grid.appendChild(b);
        return b;
      });
      ctx.root.appendChild(msg);
      ctx.root.appendChild(grid);

      // A short peek at all the cards first, then they turn over.
      await wait(cfg.peek);
      if (!ctx.alive()) return resolve(null);
      cards.forEach(hide);
      msg.textContent = 'Now find the pairs. Tap two cards.';
      lock = false;

      function hide(b) {
        b.classList.remove('up', 'miss');
        b.disabled = false;
        b.innerHTML = '<span class="back-pattern" aria-hidden="true">✦</span>';
        b.setAttribute('aria-label', 'Hidden card');
      }
      function show(b) {
        b.classList.add('up');
        const f = faceById[b.dataset.id];
        b.innerHTML = '';
        b.appendChild(faceImg(f));
        b.setAttribute('aria-label', 'Card showing ' + f.alt);
      }
      async function flip(b) {
        if (lock || b.classList.contains('up') || b.classList.contains('matched')) return;
        Sound.play('tap');
        show(b);
        if (!first) { first = b; return; }
        const a = first; first = null;
        if (a.dataset.id === b.dataset.id) {
          a.classList.add('matched'); b.classList.add('matched');
          a.disabled = b.disabled = true;
          found++;
          status.textContent = 'Pairs: ' + found + ' / ' + cfg.pairs;
          msg.className = 'feedback good';
          msg.textContent = 'A match!';
          Sound.play('good');
          if (found === cfg.pairs) {
            await wait(700);
            const points = Math.max(cfg.pairs * 5, cfg.pairs * 20 * level - misses * 5);
            resolve({ points, misses, pairs: cfg.pairs });
          }
        } else {
          misses++;
          lock = true;
          a.classList.add('miss'); b.classList.add('miss');
          msg.className = 'feedback';
          msg.textContent = 'Not a pair — remember where they are.';
          await wait(1200);
          hide(a); hide(b);
          lock = false;
        }
      }
    });
  }

  BS.games.push({
    id: 'memory', name: 'Pair Up', category: 'Memory', icon: '🃏', color: 'var(--memory)',
    tagline: 'Find the matching pictures.',
    steps: [
      'You will see all the cards for a few seconds. Try to remember where the pictures are.',
      'Then the cards turn over. Tap two cards to turn them face up.',
      'If they match, they stay open. If not, they turn back over.',
      'Find every pair. There are 3 short rounds. Take your time — there is no clock.'
    ],
    levelName: l => ({ 1: '4 pairs', 2: '6 pairs', 3: '8 pairs', 4: '10 pairs' }[l]),
    play
  });
})();
