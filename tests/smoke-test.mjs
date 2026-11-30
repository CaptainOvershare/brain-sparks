import { chromium, devices } from 'playwright';
const BASE = 'http://localhost:8765/';
const OUT = process.env.OUT || '/workspace/mom-brain-games-screens/v2/';
const errors = [];
const browser = await chromium.launch();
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
  await page.click(`.tile[aria-label^="${({memory:'Pair Up',words:'Word Wise',math:'Number Nimble',focus:'Odd One Out',reading:'Story Time'})[id]}"]`);
  await page.waitForSelector('.intro-head');
}

// Memory
await openGame('memory');
await shot('02-memory-instructions');
await page.click('button:has-text("Start")');
await page.waitForSelector('.mem-card.up');
await shot('03-memory-peek');
for (let round = 0; round < 3; round++) {
  await page.waitForSelector('.mem-card:not(.up):not([disabled])', { timeout: 10000 });
  const pics = await page.$$eval('.mem-card', els => els.map(e => e.dataset.pic));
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

const state = await page.evaluate(() => localStorage.getItem('brainSparks.v1'));
console.log('STATE', state);
// Desktop check
const dp = await browser.newPage({ viewport: { width: 1280, height: 900 } });
dp.on('pageerror', e => errors.push('[desktop pageerror] ' + e.message));
await dp.goto(BASE); await dp.waitForSelector('.tile');
await dp.screenshot({ path: OUT + '16-home-desktop.png' });
await dp.goto(BASE + 'icons/icon.svg'); await dp.screenshot({ path: OUT + '18-icon-svg.png' });
console.log('ERRORS', JSON.stringify(errors, null, 1));
if (errors.length) process.exitCode = 1;
await browser.close();
