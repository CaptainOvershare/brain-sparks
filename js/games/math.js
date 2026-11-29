/* Math & numbers: "Number Nimble" — quick mental arithmetic that adapts gently. */
(function () {
  'use strict';
  const { h, rand, pick, shuffle, askChoice, progressBar } = BS;
  const QUESTIONS = 12;

  // Each level returns { text, answer }.
  const GEN = {
    1: () => { const a = rand(1, 9), b = rand(1, 9); return { text: a + ' + ' + b, answer: a + b }; },
    2: () => pick([
      () => { const a = rand(4, 15), b = rand(2, 9); return { text: a + ' + ' + b, answer: a + b }; },
      () => { const a = rand(8, 20), b = rand(1, a - 2); return { text: a + ' − ' + b, answer: a - b }; }
    ])(),
    3: () => pick([
      () => { const a = rand(12, 60), b = rand(3, 9); return { text: a + ' + ' + b, answer: a + b }; },
      () => { const a = rand(20, 50), b = rand(3, 19); return { text: a + ' − ' + b, answer: a - b }; },
      () => { const a = pick([2, 5, 10]), b = rand(2, 10); return { text: a + ' × ' + b, answer: a * b }; }
    ])(),
    4: () => pick([
      () => { const a = rand(15, 60), b = rand(11, 39); return { text: a + ' + ' + b, answer: a + b }; },
      () => { const a = rand(40, 99), b = rand(11, a - 10); return { text: a + ' − ' + b, answer: a - b }; },
      () => { const a = rand(3, 9), b = rand(3, 9); return { text: a + ' × ' + b, answer: a * b }; }
    ])(),
    5: () => pick([
      () => { const a = rand(4, 12), b = rand(6, 12); return { text: a + ' × ' + b, answer: a * b }; },
      () => { const b = rand(3, 9), c = rand(3, 12); return { text: (b * c) + ' ÷ ' + b, answer: c }; },
      () => { const a = rand(120, 480), b = rand(25, 99); return { text: a + ' − ' + b, answer: a - b }; }
    ])(),
    6: () => pick([
      () => { const a = rand(12, 29), b = rand(3, 9); return { text: a + ' × ' + b, answer: a * b }; },
      () => { const p = pick([10, 25, 50]), n = pick(p === 10 ? [30, 70, 120, 250, 400, 650] : p === 25 ? [40, 80, 120, 200, 360] : [30, 64, 90, 150, 280]); return { text: p + '% of ' + n, answer: n * p / 100 }; },
      () => { const a = rand(2, 9), b = rand(2, 9), c = rand(2, 9); return { text: a + ' × ' + b + ' + ' + c, answer: a * b + c }; }
    ])()
  };

  function distractors(ans) {
    const set = new Set([ans]);
    const deltas = shuffle([1, -1, 2, -2, 10, -10, 3, -3, 5, -5]);
    for (const d of deltas) {
      if (set.size >= 4) break;
      const v = ans + d;
      if (v >= 0) set.add(v);
    }
    let k = 4;
    while (set.size < 4) set.add(ans + k++);
    return shuffle(Array.from(set));
  }

  async function play(ctx) {
    let level = ctx.level, streak = 0, right = 0, score = 0, best = level;
    for (let q = 0; q < QUESTIONS; q++) {
      if (!ctx.alive()) return null;
      const prob = GEN[level]();
      const opts = distractors(prob.answer);

      ctx.root.innerHTML = '';
      ctx.root.appendChild(progressBar(q / QUESTIONS));
      ctx.root.appendChild(h('div', { class: 'game-bar' },
        h('span', { class: 'pill' }, 'Question ' + (q + 1) + ' of ' + QUESTIONS),
        h('span', { class: 'pill' }, '★ ' + score)));
      ctx.root.appendChild(h('div', { class: 'prompt' },
        h('div', { class: 'ask' }, 'What is…'),
        h('div', { class: 'huge', 'aria-label': prob.text.replace('−', 'minus').replace('×', 'times').replace('÷', 'divided by') }, prob.text + ' = ?')));

      const res = await askChoice(ctx.root, {
        options: opts, answer: opts.indexOf(prob.answer), grid: true, goodDelay: 800,
        explain: prob.text + ' = ' + prob.answer + '.'
      });
      if (!ctx.alive()) return null;
      if (res.correct) {
        right++; streak++;
        score += 10 * level + (res.ms < 6000 ? 5 : 0);
        if (streak >= 3 && level < 6) { level++; streak = 0; }
      } else {
        streak = 0;
        if (level > 1) level--;
      }
      best = Math.max(best, level);
    }
    return {
      score, level, ratio: right / QUESTIONS,
      details: ['Correct answers: ' + right + ' of ' + QUESTIONS, 'Highest level reached: ' + best + ' of 6']
    };
  }

  BS.games.push({
    id: 'math', name: 'Number Nimble', category: 'Math', icon: '🔢', color: 'var(--math)',
    tagline: 'Quick sums in your head.',
    steps: [
      'You will see a short sum, like 7 + 5.',
      'Work it out in your head and tap the right answer.',
      'Get three in a row and the sums get a little harder. Miss one and they ease off.',
      'There are 12 questions. No clock is shown — answer at your own pace.'
    ],
    levelName: l => 'Level ' + l + ' of 6',
    play
  });
})();
