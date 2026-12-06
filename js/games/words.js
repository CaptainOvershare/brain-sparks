/* Word & vocabulary: "Word Wise" — choose the meaning, or the word for a meaning. */
(function () {

  'use strict';
  const { h, shuffle, pick, askChoice, progressBar } = BS;
  const QUESTIONS = 10;

  // Shrink a single big word so it never breaks mid-word on narrow screens (e.g. a Fold cover screen).
  function fitWords(root) {
    const fit = () => root.querySelectorAll('.big.fit').forEach(el => {
      el.style.fontSize = '';
      const max = parseFloat(getComputedStyle(el).fontSize);
      let size = max;
      while (el.scrollWidth > el.clientWidth && size > 14) { size -= 1; el.style.fontSize = size + 'px'; }
    });
    fit();
    if (!window.__bsFitBound) { window.__bsFitBound = true; window.addEventListener('resize', () => document.querySelectorAll('.big.fit').length && fit()); }
  }

  // Words close enough in meaning that they should never appear as each other's wrong answers.
  const LOOKALIKES = [
    ['garrulous', 'loquacious', 'verbose', 'laconic', 'taciturn'],
    ['placid', 'serene', 'calm', 'equanimity'],
    ['diligent', 'meticulous', 'fastidious'],
    ['tenacious', 'recalcitrant'],
    ['elated', 'jovial', 'effervescent', 'sanguine'],
    ['weary', 'feeble'],
    ['timid', 'humble', 'wary'],
    ['frugal', 'prudent', 'pragmatic'],
    ['sagacious', 'venerable', 'cogent']
  ];
  function clash(a, b) { return LOOKALIKES.some(g => g.indexOf(a) !== -1 && g.indexOf(b) !== -1); }

  async function play(ctx) {
    let tier = Math.min(ctx.level, 3), streak = 0, right = 0, score = 0;
    const used = new Set();
    for (let q = 0; q < QUESTIONS; q++) {
      if (!ctx.alive()) return null;
      const pool = BS_WORDS[tier].filter(w => !used.has(w[0]));
      const item = pick(pool.length ? pool : BS_WORDS[tier]);
      used.add(item[0]);
      const others = shuffle(BS_WORDS[tier].filter(w => w[0] !== item[0] && !clash(w[0], item[0]))).slice(0, 3);
      const reverse = q % 3 === 2; // every third question flips it around
      const opts = shuffle([item].concat(others));
      const answer = opts.indexOf(item);

      ctx.root.innerHTML = '';
      ctx.root.appendChild(progressBar(q / QUESTIONS));
      ctx.root.appendChild(h('div', { class: 'game-bar' },
        h('span', { class: 'pill' }, 'Word ' + (q + 1) + ' of ' + QUESTIONS),
        h('span', { class: 'pill' }, '★ ' + score)));
      ctx.root.appendChild(reverse
        ? h('div', { class: 'prompt' }, h('div', { class: 'ask' }, 'Which word means…'), h('div', { class: 'big', style: { fontSize: '1.6rem' } }, '“' + item[1] + '”'))
        : h('div', { class: 'prompt' }, h('div', { class: 'ask' }, 'What does this word mean?'), h('div', { class: 'big fit' }, item[0])));
      fitWords(ctx.root);

      const res = await askChoice(ctx.root, {
        options: opts.map(o => reverse ? o[0] : o[1]),
        answer,
        explain: '“' + item[0] + '” means ' + item[1] + '.'
      });
      if (!ctx.alive()) return null;
      if (res.correct) {
        right++; streak++;
        score += 10 * tier + (res.ms < 8000 ? 5 : 0);
        if (streak >= 2 && tier < 3) { tier++; streak = 0; }
      } else {
        streak = 0;
        if (tier > 1) tier--;
      }
    }
    return {
      score, level: tier, ratio: right / QUESTIONS,
      details: ['Correct answers: ' + right + ' of ' + QUESTIONS, 'Word level reached: ' + ['', 'Everyday', 'Rich', 'Challenging'][tier]]
    };
  }

  BS.games.push({
    id: 'words', name: 'Word Wise', category: 'Words', icon: '🔤', color: 'var(--words)',
    tagline: 'Match words with their meanings.',
    steps: [
      'You will see a word. Tap the meaning that fits it best.',
      'Sometimes it is the other way around: you see a meaning and pick the word.',
      'There are 10 words. When you get a couple right, the words get a little harder.',
      'No clock — think it over as long as you like.'
    ],
    levelName: l => ['', 'Everyday words', 'Rich words', 'Challenging words'][l],
    play
  });
})();
