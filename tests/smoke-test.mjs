import { chromium, devices } from 'playwright';
const BASE = 'http://localhost:8765/';
const OUT = process.env.OUT || '/workspace/mom-brain-games-screens/v3/';
const errors = [];
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
const page = await context.newPage();
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', e => errors.push('[pageerror] ' + e.message));
page.on('requestfailed', r => errors.push('[requestfailed] ' + r.url()));
page.on('response', r => { if (r.status() >= 400) errors.push(`[http ${r.status()}] ${r.url()}`); });

const shot = (n, full = false) => page.screenshot({ path: OUT + n + '.png', fullPage: full });
await page.goto(BASE);
await page.evaluate(() => localStorage.clear());
await page.goto(BASE);
await page.waitForSelector('.tile');
await shot('01-home');
await page.waitForTimeout(1100); await shot('28-home-brain-logo');
{ const art = await page.evaluate(() => { const i = document.querySelector('.hero-art'); return i && i.complete && i.naturalWidth; }); if (!art) errors.push('[test] hero graphic did not load'); }

async function answerChoices(snapAt, name) {
  // generic loop: answer whatever is on screen until results appear
  let n = 0;
  while (!(await page.$('.result'))) {
    if (await page.$('.choice:not([disabled])')) {
      n++;
      if (snapAt && n === snapAt) await shot(name);
      if (name === '09-math-question' && n === 1) { const b = await page.$$('.choice'); await b[0].click(); await page.waitForTimeout(200); await shot('09b-math-feedback'); const nx = await page.$('button.btn:has-text("Next ›")'); if (nx) await nx.click(); else await page.waitForTimeout(1200); continue; }
      // alternate first/last choice to get a mix of right & wrong
      const btns = await page.$$('.choice:not([disabled])');
      await btns[n % 2 ? 0 : btns.length - 1].click();
      await page.waitForTimeout(150);
      const next = await page.$('button.btn:has-text("Next ›")');
      if (next) await next.click();
      else await page.waitForTimeout(1200);
    } else if (await page.$('button:has-text("ready for the questions")')) {
      if (name === 'reading' ) {}
      await page.click('button:has-text("ready for the questions")');
    } else await page.waitForTimeout(200);
  }
}

async function openGame(id) {
  await page.goto(BASE + '#/');
  await page.waitForSelector('.tile');
  await page.click(`.tile[aria-label^="${({memory:'Pair Up',words:'Word Wise',math:'Number Nimble',focus:'Odd One Out',reading:'Story Time',puzzle:'Picture Slide'})[id]}"]`);
  await page.waitForSelector('.intro-head');
}

// Memory
await openGame('memory');
await shot('02-memory-instructions');
await page.click('button:has-text("Start")');
await page.waitForSelector('.deck-btn');
{ const n = await page.$$eval('.deck-btn', els => els.map(e => e.dataset.deck).join(',')); if (n !== 'mix,dogs,birds,family') errors.push('[test] deck picker options wrong: ' + n); }
await shot('02b-memory-deck-picker');
await page.click('.deck-btn[data-deck="mix"]');
await page.waitForSelector('.mem-card.up');
{ const ok = await page.$$eval('.mem-card img', els => els.length > 0 && els.every(i => i.complete && i.naturalWidth > 0)); if (!ok) errors.push('[test] memory card images did not load'); }
await shot('03-memory-peek');
for (let round = 0; round < 3; round++) {
  await page.waitForSelector('.mem-card:not(.up):not([disabled])', { timeout: 10000 });
  const pics = await page.$$eval('.mem-card', els => els.map(e => e.dataset.id));
  const seen = {};
  pics.forEach((p, i) => (seen[p] = seen[p] || []).push(i));
  const pairs = Object.values(seen);
  for (let k = 0; k < pairs.length; k++) {
    const [a, b] = pairs[k];
    if (round === 0 && k === 0) { // one deliberate miss
      const other = pairs[1][0];
      await page.locator('.mem-card').nth(a).click(); await page.locator('.mem-card').nth(other).click();
      await page.waitForTimeout(1400);
    }
    await page.locator('.mem-card').nth(a).click();
    await page.locator('.mem-card').nth(b).click();
    if (round === 0 && k === 1) await shot('04-memory-playing');
    await page.waitForTimeout(120);
  }
  if (round < 2) { await page.waitForSelector('button:has-text("Next round")'); await page.click('button:has-text("Next round")'); }
}
await page.waitForSelector('.result');
await shot('05-memory-results', true);

// Words
await openGame('words');
await page.click('button:has-text("Start")');
await answerChoices(1, '06-words-question');
await shot('07-words-results', true);

// Math
await openGame('math');
await shot('08-math-instructions');
await page.click('button:has-text("Start")');
await answerChoices(2, '09-math-question');

// Focus
await openGame('focus');
await page.click('button:has-text("Start")');
for (let r = 0; r < 15; r++) {
  await page.waitForSelector('.odd-cell:not([disabled])');
  const texts = await page.$$eval('.odd-cell', els => els.map(e => e.textContent));
  const count = {}; texts.forEach(t => count[t] = (count[t] || 0) + 1);
  const odd = texts.findIndex(t => count[t] === 1);
  if (r === 3) await shot('10-focus-playing');
  if (r === 5) { await page.locator('.odd-cell').nth(odd === 0 ? 1 : 0).click(); await page.waitForTimeout(300); }
  await page.locator('.odd-cell').nth(odd).click();
  await page.waitForTimeout(800);
}
await page.waitForSelector('.result');
await shot('11-focus-results', true);

// Reading
await openGame('reading');
await page.click('button:has-text("Start")');
await page.waitForSelector('.passage');
await shot('12-reading-passage', true);
await answerChoices(1, '13-reading-question');

// Puzzle (Picture Slide): solve it for real by clicking tiles along a BFS solution.
function solve3(start, n, EMPTY) {
  const goal = Array.from({ length: n * n }, (_, i) => i).join(',');
  const key = b => b.join(',');
  const prev = new Map([[key(start), null]]); const q = [start];
  while (q.length) {
    const b = q.shift(); const k = key(b);
    if (k === goal) { const path = []; let cur = k; while (prev.get(cur)) { const [pk, tile] = prev.get(cur); path.push(tile); cur = pk; } return path.reverse(); }
    const e = b.indexOf(EMPTY), r = Math.floor(e / n), c = e % n;
    for (const p of [r > 0 && e - n, r < n - 1 && e + n, c > 0 && e - 1, c < n - 1 && e + 1]) {
      if (p === false) continue;
      const nb = b.slice(); nb[e] = nb[p]; nb[p] = EMPTY; const nk = key(nb);
      if (!prev.has(nk)) { prev.set(nk, [k, b[p]]); q.push(nb); }
    }
  }
  return null;
}
await openGame('puzzle');
await shot('20-puzzle-instructions');
await page.click('button:has-text("Start")');
await page.waitForSelector('.pz-board');
await page.waitForTimeout(400);
let dbg = await page.evaluate(() => ({ b: BS._puzzleDebug.board(), n: BS._puzzleDebug.n, E: BS._puzzleDebug.EMPTY }));
// 1) a tile that cannot move should give a gentle message, not move
{
  const e = dbg.b.indexOf(dbg.E), n = dbg.n;
  const bad = dbg.b.findIndex((v, i) => v !== dbg.E && Math.floor(i / n) !== Math.floor(e / n) && i % n !== e % n);
  await page.click(`.pz-tile[aria-label^="Tile ${dbg.b[bad] + 1},"]`);
  const after = await page.evaluate(() => BS._puzzleDebug.board());
  if (after.join() !== dbg.b.join()) errors.push('[test] unmovable tile moved');
  if (!(await page.textContent('.feedback')).includes('can’t move')) errors.push('[test] no hint for unmovable tile');
}
// 2) tap a tile two away in the gap's row/column -> both slide (counts 2 more moves)
{
  // if the gap is in the middle of a 3x3, nudge it to an edge first with a single slide
  if (dbg.n === 3 && dbg.b.indexOf(dbg.E) === 4) {
    await page.click(`.pz-tile[aria-label^="Tile ${dbg.b[1] + 1},"]`); await page.waitForTimeout(250);
    dbg.b = await page.evaluate(() => BS._puzzleDebug.board());
  }
  const before = parseInt((await page.textContent('.game-bar .pill:last-child')).replace(/\D/g, ''), 10);
  const e = dbg.b.indexOf(dbg.E), n = dbg.n, r = Math.floor(e / n), c = e % n;
  const far = [c >= 2 && e - 2, c <= n - 3 && e + 2, r >= 2 && e - 2 * n, r <= n - 3 && e + 2 * n].find(x => x !== false);
  await page.click(`.pz-tile[aria-label^="Tile ${dbg.b[far] + 1},"]`);
  await page.waitForTimeout(300);
  const mv = await page.textContent('.game-bar .pill:last-child');
  if (parseInt(mv.replace(/\D/g, ''), 10) !== before + 2) errors.push('[test] multi-slide did not count 2 moves: ' + mv);
  const after = await page.evaluate(() => BS._puzzleDebug.board());
  if (after[far] !== dbg.E) errors.push('[test] multi-slide did not move the gap');
}
// peek on/off
await page.click('button:has-text("Peek")'); await page.waitForTimeout(150);
await shot('22-puzzle-peek');
await page.click('button:has-text("Hide")');
await page.click('button:has-text("Numbers")');
await shot('21-puzzle-in-progress');
dbg = await page.evaluate(() => ({ b: BS._puzzleDebug.board(), n: BS._puzzleDebug.n, E: BS._puzzleDebug.EMPTY }));
const path = solve3(dbg.b, dbg.n, dbg.E);
if (!path) errors.push('[test] puzzle not solvable!');
console.log('puzzle solution length', path && path.length);
for (const tile of path || []) {
  await page.click(`.pz-tile[aria-label^="Tile ${tile + 1},"]`);
  await page.waitForTimeout(60);
}
await page.waitForSelector('button:has-text("See my score")', { timeout: 5000 });
await page.waitForTimeout(300);
await shot('23-puzzle-solved');
await page.click('button:has-text("See my score")');
await page.waitForSelector('.result');
await shot('24-puzzle-results', true);
// solvability check of many shuffles at every size (parity test)

// Home after all games + settings
await page.goto(BASE + '#/');
await page.waitForSelector('.tile');
await shot('14-home-after', true);
await page.click('button:has-text("Settings")');
await page.waitForSelector('h1:has-text("Settings")');
await shot('15-settings', true);
await page.click('.switch-row:has-text("Extra-large") .toggle');
await page.goto(BASE + '#/'); await page.waitForSelector('.tile');
await shot('17-home-extra-large-text');
await page.goto(BASE + '#/settings'); await page.waitForSelector('.toggle');

// A family-pup puzzle in progress: mark every picture done except Raven so the game picks her.
await page.evaluate(() => {
  const done = {}; BS_PUZZLES.forEach(p => { if (p.file !== 'raven.webp') done[p.file] = { count: 1, best: {} }; });
  localStorage.setItem('brainSparks.puzzles', JSON.stringify({ done, recent: [] }));
  localStorage.setItem('brainSparks.puzzleNumbers', '0');
});
await page.click('.switch-row:has-text("Extra-large") .toggle'); // back to normal text size
await openGame('puzzle');
await page.click('button:has-text("Start")');
await page.waitForSelector('.pz-board');
if (!(await page.textContent('.game-bar .pill:first-child')).includes('Raven')) errors.push('[test] expected the Raven puzzle');
{
  const d = await page.evaluate(() => ({ b: BS._puzzleDebug.board(), n: BS._puzzleDebug.n, E: BS._puzzleDebug.EMPTY }));
  const e = d.b.indexOf(d.E), nb = [e - d.n, e + d.n, e % d.n ? e - 1 : -1, (e + 1) % d.n ? e + 1 : -1].filter(p => p >= 0 && p < d.b.length);
  await page.click(`.pz-tile[aria-label^="Tile ${d.b[nb[0]] + 1},"]`);
  await page.waitForTimeout(400);
}
await shot('25-pup-puzzle');
const state = await page.evaluate(() => localStorage.getItem('brainSparks.v1'));
const sw = await page.evaluate(async () => {
  const reg = await navigator.serviceWorker.ready;
  await new Promise(r => setTimeout(r, 1500));
  const keys = await caches.keys(); const c = await caches.open(keys[0]);
  const reqs = await c.keys();
  return { keys, images: reqs.filter(r => r.url.includes('/images/puzzles/')).length, total: reqs.length };
});
console.log('SW', JSON.stringify(sw));
console.log('STATE', state);
// ---------- Background music ----------
{
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const mp = await mctx.newPage();
  mp.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[music ${m.type()}] ${m.text()}`); });
  mp.on('pageerror', e => errors.push('[music pageerror] ' + e.message));
  const check = (cond, msg) => { if (!cond) errors.push('[music test] ' + msg); };
  const st = () => mp.evaluate(() => ({ on: BS.Music.enabled(), playing: BS.Music.playing(), t: BS.Music.el.currentTime, gain: BS.Music.gain(), src: BS.Music.el.src, pressed: document.getElementById('musicBtn').getAttribute('aria-pressed') }));
  await mp.goto(BASE); await mp.waitForSelector('.tile');
  let s0 = await st();
  check(!s0.on && !s0.playing && !s0.src && s0.pressed === 'false', 'music should be off by default and not downloaded: ' + JSON.stringify(s0));
  await mp.click('#musicBtn');
  // wait for loading + the 1.6 s fade-in to finish (up to 8 s on a slow first load)
  await mp.waitForFunction(() => BS.Music.playing() && BS.Music.el.currentTime > 0.5 && Math.abs(BS.Music.gain() - 0.25) < 0.03, null, { timeout: 8000 }).catch(() => {});
  let s1 = await st();
  check(s1.on && s1.playing && s1.t > 0.5 && s1.pressed === 'true', 'music did not start: ' + JSON.stringify(s1));
  check(Math.abs(s1.gain - 0.25) < 0.03, 'default volume not ~0.25 after fade-in: ' + s1.gain);
  // keeps playing across screens without restarting
  await mp.click('.tile[data-game="math"]'); await mp.waitForSelector('.intro-head');
  await mp.click('button:has-text("Start")'); await mp.waitForSelector('.choice');
  await mp.click('#homeBtn'); await mp.waitForSelector('.tile');
  await mp.waitForTimeout(500);
  let s2 = await st();
  check(s2.playing && s2.t > s1.t, 'music restarted or stopped on screen change: ' + s1.t + ' -> ' + s2.t);
  // pauses when hidden, resumes when visible
  await mp.evaluate(() => BS.Music.handleVisibility(true)); await mp.waitForTimeout(600);
  check(!(await st()).playing, 'music did not pause when hidden');
  await mp.evaluate(() => BS.Music.handleVisibility(false)); await mp.waitForTimeout(600);
  check((await st()).playing, 'music did not resume when visible');
  // settings: toggle state + volume slider
  await mp.click('button:has-text("Settings")'); await mp.waitForSelector('#musicVol');
  check((await mp.getAttribute('.toggle[data-key="music"]', 'aria-pressed')) === 'true', 'settings music toggle not On');
  check((await mp.getAttribute('.toggle[data-key="sound"]', 'aria-pressed')) === 'false', 'sound effects should stay off');
  await mp.$eval('#musicVol', el => { el.value = 40; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await mp.waitForTimeout(400);
  const s3 = await st();
  check(Math.abs(s3.gain - 0.4) < 0.03, 'volume slider did not change gain: ' + s3.gain);
  check(JSON.parse(await mp.evaluate(() => localStorage.getItem('brainSparks.v1'))).settings.musicVolume === 0.4, 'volume not saved');
  await mp.$eval('.toggle[data-key="music"]', el => el.scrollIntoView({ block: 'center' }));
  await mp.waitForTimeout(200);
  await mp.screenshot({ path: OUT + '26-music-settings.png' });
  // remembered after reload; starts again only after a tap (served by the service worker now)
  await mp.evaluate(() => { location.hash = '#/'; }); await mp.reload(); await mp.waitForSelector('.tile');
  await mp.waitForTimeout(500);
  const s4 = await st();
  check(s4.on && !s4.playing && s4.pressed === 'true', 'after reload: should be on but waiting for a tap: ' + JSON.stringify(s4));
  check(await mp.evaluate(() => !!navigator.serviceWorker.controller), 'page not controlled by the service worker');
  await mp.click('.hero');
  await mp.waitForTimeout(1500);
  const s5 = await st();
  check(s5.playing && s5.t > 0.3, 'did not start on first tap after reload: ' + JSON.stringify(s5));
  // loop is set and the file is the full loop
  check(await mp.evaluate(() => BS.Music.el.loop && BS.Music.el.duration > 60), 'audio not looping / wrong duration');
  // turn off from the top bar: fades and pauses
  await mp.click('#musicBtn'); await mp.waitForTimeout(1200);
  const s6 = await st();
  check(!s6.on && !s6.playing && s6.pressed === 'false', 'music did not turn off: ' + JSON.stringify(s6));
  console.log('MUSIC', JSON.stringify({ s1, s2: s2.t, s3: s3.gain, s5: s5.t }));
  await mp.screenshot({ path: OUT + '27-topbar-music-off.png' });
  await mctx.close();
}

// Desktop check
const dp = await browser.newPage({ viewport: { width: 1280, height: 900 } });
dp.on('pageerror', e => errors.push('[desktop pageerror] ' + e.message));
await dp.goto(BASE); await dp.waitForSelector('.tile');
await dp.screenshot({ path: OUT + '16-home-desktop.png' });
await dp.waitForTimeout(1100); await dp.screenshot({ path: OUT + '29-home-brain-desktop.png' });
// icons: home-screen icon (512), maskable (with the 80% safe-zone circle) and small sizes
await dp.setViewportSize({ width: 1100, height: 600 });
await dp.setContent(`<body style="margin:0;background:#2a2a30;display:flex;gap:24px;align-items:center;padding:24px;font:16px sans-serif;color:#fff">
  <figure style="margin:0;text-align:center"><img src="${BASE}icons/icon-512.png" width="300" style="border-radius:66px"><figcaption>icon-512 (rounded like a phone)</figcaption></figure>
  <figure style="margin:0;text-align:center;position:relative"><img src="${BASE}icons/icon-maskable-512.png" width="300" style="border-radius:50%"><figcaption>maskable, circle crop</figcaption></figure>
  <figure style="margin:0;text-align:center"><img src="${BASE}icons/apple-touch-icon.png" width="120" style="border-radius:26px"><figcaption>apple-touch</figcaption></figure>
  <figure style="margin:0;text-align:center"><img src="${BASE}icons/favicon-48.png" width="48"> <img src="${BASE}icons/favicon-32.png" width="32"> <img src="${BASE}favicon.ico" width="32"><figcaption>favicons (png 48, png 32, .ico)</figcaption></figure></body>`);
await dp.waitForTimeout(500);
await dp.screenshot({ path: OUT + '30-icon.png' });
console.log('ERRORS', JSON.stringify(errors, null, 1));
if (errors.length) process.exitCode = 1;
await browser.close();
