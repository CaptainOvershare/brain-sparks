/* Picture puzzle: "Picture Slide" — a classic sliding-tile puzzle.
   Pictures come from data/puzzles.js (files in images/puzzles/). */
(function () {
  'use strict';
  const { h, shuffle, wait, Sound, progressBar } = BS;

  const DIR = 'images/puzzles/';
  const SIZE = { 1: 3, 2: 4, 3: 5 };                  // level -> grid size
  const PAR = { 1: 60, 2: 200, 3: 450 };              // a "nicely efficient" number of moves
  const SHUFFLE_MOVES = { 1: 80, 2: 200, 3: 360 };
  const KEY = 'brainSparks.puzzles';
  const NUM_KEY = 'brainSparks.puzzleNumbers';

  /* ---------- progress: which pictures are done / recent ---------- */
  function loadP() {
    try { const p = JSON.parse(localStorage.getItem(KEY)) || {}; return { done: p.done || {}, recent: p.recent || [] }; }
    catch (e) { return { done: {}, recent: [] }; }
  }
  function saveP(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* ignore */ } }
  function list() { return (window.BS_PUZZLES || []).filter(p => p && p.file); }
  function markRecent(file) {
    const p = loadP(); p.recent = p.recent.filter(f => f !== file); p.recent.push(file);
    p.recent = p.recent.slice(-12); saveP(p);
  }
  function markDone(file, n, moves) {
    const p = loadP(); const d = p.done[file] || { count: 0, best: {} };
    d.count++; d.last = BS.todayStr();
    if (!d.best[n] || moves < d.best[n]) d.best[n] = moves;
    p.done[file] = d; saveP(p);
  }
  function choosePicture(exclude) {
    const all = list().filter(x => exclude.indexOf(x.file) === -1);
    if (!all.length) return null;
    const p = loadP();
    const keepOut = p.recent.slice(-Math.min(5, all.length - 1));
    let pool = all.filter(x => keepOut.indexOf(x.file) === -1);
    if (!pool.length) pool = all;
    const fresh = pool.filter(x => !p.done[x.file]);
    return shuffle(fresh.length ? fresh : pool)[0];
  }
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(src);
      img.onerror = () => reject(new Error('Could not load ' + src));
      img.src = src;
    });
  }
  // Used only if no picture file can be loaded: a CMYK pattern drawn on the spot.
  function fallbackPicture() {
    const c = document.createElement('canvas'); c.width = c.height = 600;
    const g = c.getContext('2d');
    const cols = ['#14E8FF', '#FF5CC6', '#FFE014', '#FF6A3D', '#F4EFE4'];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.fillStyle = cols[(i * 2 + j) % cols.length]; g.fillRect(i * 100, j * 100, 100, 100); }
    g.fillStyle = '#050506'; g.beginPath(); g.arc(300, 300, 170, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#F4EFE4'; g.font = 'bold 120px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✦', 300, 305);
    return c.toDataURL('image/png');
  }

  /* ---------- board helpers ---------- */
  const solvedBoard = n => Array.from({ length: n * n }, (_, i) => i);
  const isSolved = b => b.every((v, i) => v === i);
  function neighbors(pos, n) {
    const r = Math.floor(pos / n), c = pos % n, out = [];
    if (r > 0) out.push(pos - n); if (r < n - 1) out.push(pos + n);
    if (c > 0) out.push(pos - 1); if (c < n - 1) out.push(pos + 1);
    return out;
  }
  /** Shuffle by making random legal moves from the solved picture, so it is always solvable. */
  function shuffledBoard(n, steps) {
    const empty0 = n * n - 1;
    for (let attempt = 0; attempt < 20; attempt++) {
      const b = solvedBoard(n);
      let e = empty0, prev = -1;
      for (let k = 0; k < steps; k++) {
        const opts = neighbors(e, n).filter(p => p !== prev);
        const p = opts[Math.floor(Math.random() * opts.length)];
        b[e] = b[p]; b[p] = empty0; prev = e; e = p;
      }
      const misplaced = b.filter((v, i) => v !== i && v !== empty0).length;
      if (misplaced >= Math.ceil((n * n - 1) * 0.6)) return b;
    }
    return shuffledBoard(n, steps + 20);
  }

  /* ---------- one puzzle ---------- */
  function puzzle(ctx, level, pic, src) {
    return new Promise(resolve => {
      const n = SIZE[level], EMPTY = n * n - 1;
      let board = shuffledBoard(n, SHUFFLE_MOVES[level]);
      let moves = 0, peeks = 0, reshuffles = 0, done = false, peeking = false;
      let showNums = localStorage.getItem(NUM_KEY) === '1' || src.startsWith('data:');

      ctx.root.innerHTML = '';
      const prog = progressBar(0);
      ctx.root.appendChild(prog);
      const movesPill = h('span', { class: 'pill', 'aria-live': 'polite' }, 'Moves: 0');
      ctx.root.appendChild(h('div', { class: 'game-bar' }, h('span', { class: 'pill' }, pic.title), movesPill));

      const preview = h('img', { class: 'pz-preview', src, alt: 'Small preview of the finished picture: ' + pic.title });
      const peekBtn = h('button', { class: 'btn secondary pz-tool', type: 'button', 'aria-pressed': 'false' }, '👁 Peek');
      const numBtn = h('button', { class: 'btn secondary pz-tool', type: 'button', 'aria-pressed': showNums ? 'true' : 'false' }, '🔢 Numbers');
      ctx.root.appendChild(h('div', { class: 'pz-top' },
        h('figure', { class: 'pz-fig' }, preview, h('figcaption', null, 'Goal')),
        h('div', { class: 'pz-tools' }, peekBtn, numBtn)));

      const boardEl = h('div', { class: 'pz-board', style: { '--n': n }, role: 'group', 'aria-label': n + ' by ' + n + ' sliding picture puzzle' });
      const peekImg = h('img', { class: 'pz-peek', src, alt: '', 'aria-hidden': 'true' });
      const tiles = [];
      for (let id = 0; id < n * n; id++) {
        const r = Math.floor(id / n), c = id % n;
        const t = h('button', { class: 'pz-tile' + (id === EMPTY ? ' pz-empty' : ''), type: 'button', tabindex: id === EMPTY ? '-1' : null },
          h('span', { class: 'pz-num', 'aria-hidden': 'true' }, String(id + 1)));
        t.style.backgroundImage = 'url("' + src + '")';
        t.style.backgroundPosition = (n === 1 ? 0 : c / (n - 1) * 100) + '% ' + (r / (n - 1) * 100) + '%';
        t.addEventListener('click', () => tap(id));
        tiles.push(t); boardEl.appendChild(t);
      }
      boardEl.appendChild(peekImg);
      ctx.root.appendChild(boardEl);
      const fb = h('p', { class: 'feedback', role: 'status' }, 'Tap a picture tile next to the empty space.');
      ctx.root.appendChild(fb);
      const reshuffleBtn = h('button', { class: 'btn secondary block', type: 'button' }, '↻ Shuffle again');
      const actions = h('div', { class: 'btn-row' }, reshuffleBtn);
      ctx.root.appendChild(actions);

      function place() {
        board.forEach((id, pos) => {
          const t = tiles[id], r = Math.floor(pos / n), c = pos % n;
          t.style.transform = 'translate(' + (c * 100) + '%, ' + (r * 100) + '%)';
          if (id !== EMPTY) t.setAttribute('aria-label', 'Tile ' + (id + 1) + ', row ' + (r + 1) + ', column ' + (c + 1));
        });
        const right = board.filter((v, i) => v === i && v !== EMPTY).length;
        prog.firstChild.style.width = Math.round(right / (n * n - 1) * 100) + '%';
        movesPill.textContent = 'Moves: ' + moves;
        boardEl.classList.toggle('show-nums', showNums);
      }
      function tap(id) {
        if (done || id === EMPTY) return;
        const pos = board.indexOf(id), e = board.indexOf(EMPTY);
        const pr = Math.floor(pos / n), pc = pos % n, er = Math.floor(e / n), ec = e % n;
        if (pr !== er && pc !== ec) {
          Sound.play('oops');
          tiles[id].classList.add('shake'); setTimeout(() => tiles[id].classList.remove('shake'), 400);
          fb.className = 'feedback oops';
          fb.textContent = 'That one can\u2019t move. Tap a tile in the same row or column as the empty space.';
          return;
        }
        // Slide every tile between this one and the gap, one step each.
        const step = pr === er ? (pc > ec ? 1 : -1) : (pr > er ? n : -n);
        let cur = e;
        while (cur !== pos) { const nx = cur + step; board[cur] = board[nx]; board[nx] = EMPTY; cur = nx; moves++; }
        Sound.play('tap');
        fb.className = 'feedback'; fb.textContent = '';
        place();
        if (isSolved(board)) finish();
      }
      async function finish() {
        done = true;
        boardEl.classList.add('solved', 'peeking'); // show the whole picture, seam-free
        reshuffleBtn.remove();
        peekBtn.disabled = true;
        markDone(pic.file, n, moves);
        Sound.play('good');
        fb.className = 'feedback good';
        fb.textContent = 'You did it! The picture is complete.';
        await wait(500);
        if (!ctx.alive()) return;
        const cont = h('button', { class: 'btn block', type: 'button', onclick: () => resolve({ moves, peeks, reshuffles, n }) }, 'See my score ›');
        actions.appendChild(cont);
        cont.focus({ preventScroll: true });
      }
      peekBtn.addEventListener('click', () => {
        peeking = !peeking;
        if (peeking) peeks++;
        boardEl.classList.toggle('peeking', peeking);
        peekBtn.setAttribute('aria-pressed', peeking ? 'true' : 'false');
        peekBtn.textContent = peeking ? '✕ Hide' : '👁 Peek';
      });
      numBtn.addEventListener('click', () => {
        showNums = !showNums;
        try { localStorage.setItem(NUM_KEY, showNums ? '1' : '0'); } catch (e) { /* ignore */ }
        numBtn.setAttribute('aria-pressed', showNums ? 'true' : 'false');
        place();
      });
      reshuffleBtn.addEventListener('click', () => {
        if (done) return;
        board = shuffledBoard(n, SHUFFLE_MOVES[level]);
        moves = 0; reshuffles++;
        fb.className = 'feedback'; fb.textContent = 'Fresh shuffle — moves start again from 0.';
        place();
      });
      place();
      BS._puzzleDebug = { board: () => board.slice(), n, EMPTY }; // read by the automated test
    });
  }

  async function play(ctx) {
    const level = Math.min(Math.max(ctx.level, 1), 3);
    let pic = null, src = null; const tried = [];
    while (!src) {
      pic = choosePicture(tried);
      if (!pic) { pic = { file: '_builtin', title: 'Color Pattern' }; src = fallbackPicture(); break; }
      tried.push(pic.file);
      try { src = await loadImage(DIR + encodeURI(pic.file)); } catch (e) { console.warn(e.message); }
      if (!ctx.alive()) return null;
    }
    markRecent(pic.file);
    const res = await puzzle(ctx, level, pic, src);
    if (!res || !ctx.alive()) return null;

    const par = PAR[level];
    const eff = Math.min(1, par / Math.max(res.moves, 1));
    let next = level;
    if (res.moves <= par * 1.25 && level < 3) next = level + 1;
    else if (res.moves > par * 3 && level > 1) next = level - 1;
    const prog = progress();
    return {
      score: level * 150 + Math.round(level * 350 * eff),
      level: next,
      ratio: Math.min(1, par * 1.4 / Math.max(res.moves, 1)),
      image: src, imageAlt: 'The finished picture: ' + pic.title,
      details: [
        'Picture: ' + pic.title + ' (' + res.n + ' × ' + res.n + ')',
        'Moves: ' + res.moves + ' · a great target is about ' + par,
        'Peeks: ' + res.peeks + (res.reshuffles ? ' · Fresh shuffles: ' + res.reshuffles : ''),
        'Pictures completed: ' + prog.completed + ' of ' + prog.total
      ]
    };
  }

  function progress() {
    const p = loadP(), all = list();
    return { completed: all.filter(x => p.done[x.file]).length, total: all.length, done: p.done };
  }

  BS.Puzzles = {
    dir: DIR, list, progress,
    clear() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
  };

  BS.games.push({
    id: 'puzzle', name: 'Picture Slide', category: 'Puzzle', icon: '🧩', color: 'var(--r)',
    tagline: 'Slide the tiles to fix the picture.',
    steps: [
      'A picture has been cut into squares and mixed up. One square is empty.',
      'Tap a tile next to the empty space to slide it in. You can also tap any tile in the same row or column to slide several at once.',
      'The small picture at the top shows the goal. Tap “Peek” any time to see the whole picture.',
      'Take your time — there is no clock, only a move counter. Tap “Shuffle again” for a fresh start.'
    ],
    levelName: l => ({ 1: '3 × 3 tiles', 2: '4 × 4 tiles', 3: '5 × 5 tiles' }[l]),
    play
  });
})();
