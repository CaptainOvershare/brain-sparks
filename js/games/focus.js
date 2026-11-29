/* Focus & speed: "Odd One Out" — spot the one symbol that is different. */
(function () {
  'use strict';
  const { h, pick, rand, wait, Sound, progressBar } = BS;
  const ROUNDS = 15;

  // [common, odd] pairs, from very different to quite similar.
  const PAIRS = {
    1: [['O', 'X'], ['A', 'Z'], ['★', '●'], ['3', 'H'], ['♥', '■']],
    2: [['E', 'F'], ['O', 'Q'], ['C', 'G'], ['P', 'R'], ['8', '3'], ['U', 'V']],
    3: [['b', 'd'], ['p', 'q'], ['6', '9'], ['M', 'N'], ['W', 'V'], ['n', 'h']],
    4: [['b', 'd'], ['p', 'q'], ['M', 'W'], ['5', 'S'], ['E', 'B'], ['u', 'n']],
    5: [['O', 'Q'], ['8', 'B'], ['m', 'n'], ['6', 'b'], ['I', 'J'], ['C', 'O']]
  };
  // level -> [columns, rows]
  const GRID = { 1: [3, 2], 2: [3, 3], 3: [3, 4], 4: [4, 4], 5: [4, 5] };

  function playRound(ctx, level, r, scoreSoFar) {
    return new Promise(resolve => {
      const [cols, rows] = GRID[level];
      const [same, odd] = pick(PAIRS[level]);
      const n = cols * rows, oddAt = rand(0, n - 1);
      let misses = 0;
      const started = performance.now();

      ctx.root.innerHTML = '';
      ctx.root.appendChild(progressBar(r / ROUNDS));
      ctx.root.appendChild(h('div', { class: 'game-bar' },
        h('span', { class: 'pill' }, 'Round ' + (r + 1) + ' of ' + ROUNDS),
        h('span', { class: 'pill' }, '★ ' + scoreSoFar)));
      ctx.root.appendChild(h('p', { class: 'question-text', style: { textAlign: 'center' } }, 'Tap the one that is different'));
      const fb = h('p', { class: 'feedback', role: 'status' });
      const grid = h('div', { class: 'odd-grid', style: { gridTemplateColumns: 'repeat(' + cols + ', 1fr)' } });
      for (let i = 0; i < n; i++) {
        const ch = i === oddAt ? odd : same;
        const b = h('button', { class: 'odd-cell', type: 'button', 'aria-label': 'Symbol ' + ch }, ch);
        b.addEventListener('click', () => {
          if (i === oddAt) {
            const ms = performance.now() - started;
            b.classList.add('found');
            grid.querySelectorAll('button').forEach(x => x.disabled = true);
            Sound.play('good');
            fb.className = 'feedback good';
            fb.textContent = ms < 2500 ? 'Quick eyes!' : 'Found it!';
            setTimeout(() => resolve({ ms, misses }), 650);
          } else {
            misses++;
            Sound.play('oops');
            b.classList.add('nope', 'shake');
            setTimeout(() => b.classList.remove('nope', 'shake'), 500);
            fb.className = 'feedback oops';
            fb.textContent = 'Not that one — keep looking.';
          }
        });
        grid.appendChild(b);
      }
      ctx.root.appendChild(grid);
      ctx.root.appendChild(fb);
    });
  }

  async function play(ctx) {
    let level = ctx.level, score = 0, quick = 0, firstTry = 0, totalMs = 0;
    for (let r = 0; r < ROUNDS; r++) {
      if (!ctx.alive()) return null;
      const res = await playRound(ctx, level, r, score);
      if (!ctx.alive()) return null;
      totalMs += res.ms;
      // Points: up to 100 per round, gently less for slower finds, never below 30.
      const speedPts = Math.max(0, 70 - Math.floor(Math.max(0, res.ms - 1200) / 100));
      score += Math.max(30, 30 + speedPts - res.misses * 20) + (level - 1) * 10;
      if (res.misses === 0) firstTry++;
      if (res.misses === 0 && res.ms < 3000 + level * 600) quick++; else quick = 0;
      if (quick >= 2 && level < 5) { level++; quick = 0; }
      else if ((res.misses > 0 || res.ms > 9000) && level > 1) level--;
      await wait(100);
    }
    const avg = (totalMs / ROUNDS / 1000).toFixed(1);
    return {
      score, level, ratio: Math.min(1, (firstTry / ROUNDS) * 0.6 + Math.max(0, 1 - (totalMs / ROUNDS - 1500) / 6000) * 0.4),
      details: ['Found on first try: ' + firstTry + ' of ' + ROUNDS, 'Average time: ' + avg + ' seconds']
    };
  }

  BS.games.push({
    id: 'focus', name: 'Odd One Out', category: 'Focus', icon: '🔍', color: 'var(--focus)',
    tagline: 'Spot the one that is different.',
    steps: [
      'You will see a group of letters or shapes. They all look the same — except one.',
      'Find the different one and tap it.',
      'Quicker finds earn more points, but there is no countdown. Accuracy matters most.',
      'There are 15 quick rounds. As you get faster, the differences get smaller.'
    ],
    levelName: l => ({ 1: '6 symbols', 2: '9 symbols', 3: '12 symbols', 4: '16 symbols', 5: '20 symbols' }[l]),
    play
  });
})();
