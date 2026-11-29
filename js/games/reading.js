/* Reading & comprehension: "Story Time" — read a short passage, answer questions. */
(function () {
  'use strict';
  const { h, shuffle, askChoice, progressBar } = BS;
  const STORIES = 2;
  const SEEN_KEY = 'brainSparks.readSeen';

  function seen() { try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || []; } catch (e) { return []; } }
  function markSeen(title) {
    try {
      const s = seen().filter(t => t !== title); s.push(title);
      localStorage.setItem(SEEN_KEY, JSON.stringify(s.slice(-6)));
    } catch (e) { /* ignore */ }
  }
  function choosePassage(level, exclude) {
    const s = seen();
    let pool = BS_PASSAGES.filter(p => p.level === level && exclude.indexOf(p.title) === -1);
    const fresh = pool.filter(p => s.indexOf(p.title) === -1);
    if (fresh.length) pool = fresh;
    if (!pool.length) pool = BS_PASSAGES.filter(p => exclude.indexOf(p.title) === -1);
    return shuffle(pool)[0];
  }

  function passageEl(p) {
    return h('article', { class: 'passage' }, h('h2', null, p.title), p.text.map(t => h('p', null, t)));
  }

  function readScreen(ctx, p, idx, totalQs) {
    return new Promise(resolve => {
      ctx.root.innerHTML = '';
      ctx.root.appendChild(progressBar(idx / STORIES));
      ctx.root.appendChild(h('div', { class: 'game-bar' },
        h('span', { class: 'pill' }, 'Story ' + (idx + 1) + ' of ' + STORIES),
        h('span', { class: 'pill' }, totalQs + ' questions')));
      ctx.root.appendChild(h('p', { class: 'muted' }, 'Read the story below. Take as long as you like.'));
      ctx.root.appendChild(passageEl(p));
      ctx.root.appendChild(h('button', { class: 'btn block', type: 'button', onclick: resolve }, 'I\u2019m ready for the questions ›'));
      window.scrollTo(0, 0);
    });
  }

  async function play(ctx) {
    let level = Math.min(ctx.level, 3), score = 0, right = 0, total = 0;
    const done = [];
    for (let s = 0; s < STORIES; s++) {
      if (!ctx.alive()) return null;
      const p = choosePassage(level, done);
      done.push(p.title); markSeen(p.title);
      await readScreen(ctx, p, s, p.q.length);
      let storyRight = 0;
      for (let qi = 0; qi < p.q.length; qi++) {
        if (!ctx.alive()) return null;
        const [question, options, ans] = p.q[qi];
        const order = shuffle(options.map((o, i) => i));
        ctx.root.innerHTML = '';
        ctx.root.appendChild(progressBar((s + (qi + 1) / (p.q.length + 1)) / STORIES));
        ctx.root.appendChild(h('div', { class: 'game-bar' },
          h('span', { class: 'pill' }, p.title),
          h('span', { class: 'pill' }, 'Q ' + (qi + 1) + ' of ' + p.q.length)));
        ctx.root.appendChild(h('p', { class: 'question-text' }, question));
        const holder = h('div');
        ctx.root.appendChild(holder);
        const again = h('details', { class: 'card', style: { marginTop: '1rem' } },
          h('summary', { style: { fontWeight: 800, cursor: 'pointer', minHeight: '44px', display: 'flex', alignItems: 'center' } }, 'Show the story again'),
          passageEl(p));
        ctx.root.appendChild(again);
        window.scrollTo(0, 0);
        const res = await askChoice(holder, {
          options: order.map(i => options[i]), answer: order.indexOf(ans), goodDelay: 1100,
          explain: 'The answer is: \u201c' + options[ans] + '.\u201d'
        });
        total++;
        if (res.correct) { right++; storyRight++; score += 30 * level + 10; }
      }
      // Gentle adaptation between stories.
      if (storyRight === p.q.length && level < 3) level++;
      else if (storyRight <= 1 && level > 1) level--;
    }
    return {
      score, level, ratio: right / total,
      details: ['Correct answers: ' + right + ' of ' + total, 'Stories read: ' + done.join(' · ')]
    };
  }

  BS.games.push({
    id: 'reading', name: 'Story Time', category: 'Reading', icon: '📖', color: 'var(--reading)',
    tagline: 'Read a short story, then answer.',
    steps: [
      'Read a short story at your own pace.',
      'When you\u2019re ready, answer 3 questions about it.',
      'You can open the story again while answering — this is about understanding, not memorizing.',
      'There are 2 stories. Do well and the next story is a bit richer.'
    ],
    levelName: l => ['', 'Gentle stories', 'Medium stories', 'Richer stories'][l],
    play
  });
})();
