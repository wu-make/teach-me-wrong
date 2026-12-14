import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';
import { serve } from './serve.mjs';
import { resolve, solve, worlds, campaign } from '../src/rules.js';
import { investigator, plan, predict } from '../src/challenges.js';

const engine = process.env.ENGINE || 'chromium';
const browser = await { chromium, firefox, webkit }[engine].launch({
  executablePath: process.env.BROWSER_PATH || undefined,
});
const server = process.env.SITE ? null : await serve();
const base = process.env.SITE || 'http://127.0.0.1:' + server.address().port + '/teach-me-wrong/';
const trouble = [];
async function open(width, lang, code = 'l1', reducedMotion = 'reduce') {
  const page = await browser.newPage({
    viewport: { width, height: width < 760 ? 820 : 850 },
    reducedMotion,
  });
  page.setDefaultTimeout(7000);
  page.on('pageerror', (e) => trouble.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) trouble.push(r.status() + ' ' + r.url());
  });
  await page.goto(base + '?p=' + code + '&lang=' + lang, { waitUntil: 'load', timeout: 30000 });
  await page.waitForSelector('body[data-phase="edit"]');
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const phase = (page, state) => page.waitForSelector('body[data-phase="' + state + '"]');
const tap = (p, s) => p.locator(s).click();
const op = (i) => '[data-op="' + i + '"]';
const view = (i) => '[data-review="' + i + '"]';
async function fits(p) {
  const bad = await p.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        'button,.chip,.suspect,.signal,#ops,#chapters,h1,.special,.layout,.wrap,.intro,footer,.note,#content',
      ),
    )
      .filter(
        (el) =>
          el.clientWidth > 0 &&
          // The completion check is positioned across the top corner of its button.
          ((!el.matches('#steps button.done') && el.scrollWidth > el.clientWidth + 3) ||
            el.getBoundingClientRect().right > innerWidth + 1 ||
            el.getBoundingClientRect().left < -1),
      )
      .map((el) => [el.id || el.className, el.clientWidth, el.scrollWidth]),
  );
  assert.deepEqual(bad, [], 'Overflow at ' + p.viewportSize().width + ': ' + JSON.stringify(bad));
}
async function win(p, code) {
  if (resolve(code).mode) return winChapter(p, resolve(code));
  const moves = solve(resolve(code));
  let n = 0;
  for (const i of moves) {
    if (i !== -1) {
      await tap(p, op(i));
      continue;
    }
    await tap(p, '#submit');
    n++;
    await phase(p, n === resolve(code).demos ? 'won' : 'more');
    await fits(p);
    if (n < resolve(code).demos) {
      await tap(p, '#submit');
      await phase(p, 'edit');
    }
  }
  await tap(p, view(0));
  await tap(p, view(-1));
  assert.equal(await p.locator('#rules .good').count(), 1);
}

async function winChapter(p, l) {
  if (l.mode === 'case') {
    const agent = investigator(l);
    let candidates = l.suspects;
    while (candidates.length > 1) {
      const { probe } = agent.search(candidates);
      await tap(p, op(probe));
      await tap(p, '#submit');
      await phase(p, 'evidence');
      candidates = agent.observe(candidates, probe).rules;
      assert.equal(await p.locator('.suspect:not(.gone)').count(), candidates.length);
      await tap(p, '#submit');
    }
    await phase(p, 'predict');
    assert.equal(await p.isDisabled('#submit'), true);
    assert.equal(await p.locator('.suspect.unique b').textContent(), '?');
    const slot = predict(worlds[l.final], candidates[0]);
    if (l === resolve('l13')) {
      await tap(p, op((slot + 1) % 3));
      await tap(p, '#submit');
      await phase(p, 'lost');
      await tap(p, '#submit');
      await phase(p, 'predict');
    }
    await tap(p, op(slot));
  } else {
    if (l.mode === 'tape') {
      await tap(p, '[data-belt="1"]');
      assert.equal(await p.getAttribute('[data-belt="1"]', 'aria-pressed'), 'true');
    }
    const path = plan(l, l.heads ?? worlds[l.board], l.limit);
    for (const i of path) await tap(p, op(i));
    if (l.mode === 'tape') assert.equal(await p.locator('.rail.aligned').count(), l.heads.length);
  }
  await tap(p, '#submit');
  await phase(p, 'won');
  await fits(p);
}
try {
  const p = await open(1366, 'en');
  await fits(p);
  const original = await p.locator('#studio').getAttribute('aria-label');
  await tap(p, '#hint');
  assert.equal(await p.locator('.suggest').count(), 1);
  await tap(p, op(0));
  await tap(p, '#undo');
  assert.equal(await p.locator('#studio').getAttribute('aria-label'), original);
  await tap(p, '#help');
  await tap(p, '#ok');
  await tap(p, '#explain');
  await p.keyboard.press('Escape');
  await tap(p, '#sound');
  await tap(p, '#lang');
  assert.equal(await p.locator('html').getAttribute('lang'), 'zh-CN');
  await tap(p, op(0));
  await tap(p, '#submit');
  await phase(p, 'lost');
  await fits(p);
  assert.equal(await p.locator('.chip.bad').count(), 1);
  await tap(p, '#share');
  assert.match(await p.textContent('#scorecard'), /🟩/);
  await tap(p, '#close');
  await tap(p, view(0));
  await tap(p, view(1));
  await tap(p, view(-1));
  await tap(p, '#submit');
  await tap(p, '#lang');
  for (let i = 1; i <= campaign.length; i++) {
    assert.equal(await p.locator('[aria-current="true"]').getAttribute('data-level'), 'l' + i);
    await win(p, 'l' + i);
    if ([11, 18, 24].includes(i)) {
      await tap(p, '#share');
      assert.match(await p.textContent('#scorecard'), /🟩/);
      assert.equal(new URL(await p.inputValue('#url')).searchParams.get('p'), 'l' + i);
      await tap(p, '#close');
      console.log('Passed through lesson ' + i);
    }
    await tap(p, '#submit');
  }
  await p.waitForSelector('#resume');
  await tap(p, '#resume');
  await p.reload();
  assert.equal(await p.locator('#steps .done').count(), 6);
  assert.deepEqual(await p.locator('#chapters small').allTextContents(), Array(4).fill('6/6'));
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'), 'false');
  console.log('Campaign, retries, replay, hints, languages and saved progress passed');
  await tap(p, '#daily');
  const today = new URL(p.url()).searchParams.get('p');
  await tap(p, '#share');
  assert.equal(new URL(await p.inputValue('#url')).searchParams.get('p'), today);
  await tap(p, '#close');
  await win(p, today);
  await tap(p, '#create');
  await p.selectOption('#objective', '8');
  await tap(p, '#blind');
  await tap(p, '#shuffle');
  const link = await p.inputValue('#url');
  const key = new URL(link).searchParams.get('p');
  assert.ok(key.startsWith('b1-22-'));
  await tap(p, '#try');
  assert.equal(p.url(), link);
  assert.equal(await p.isVisible('#hint'), false);
  await win(p, key);
  await tap(p, '#share');
  assert.match(await p.textContent('#scorecard'), /🟩⬜⬜⬜/);
  assert.equal(await p.inputValue('#url'), link);
  await p.close();
  console.log('Daily and blind friend challenge passed');
  for (const [width, lang] of [
    [320, 'en'],
    [390, 'zh'],
    [540, 'en'],
    [768, 'zh'],
    [820, 'en'],
    [1024, 'en'],
    [1440, 'zh'],
  ]) {
    const q = await open(width, lang, 'l2');
    await fits(q);
    await tap(q, '#create');
    await fits(q);
    await tap(q, '#close');
    await tap(q, '[data-level="l4"]');
    await fits(q);
    if (width <= 390) await win(q, 'l4');
    for (const [chapter, n] of [
      [1, 12],
      [2, 18],
      [3, 24],
    ]) {
      await tap(q, '[data-chapter="' + chapter + '"]');
      await tap(q, '[data-level="l' + n + '"]');
      await fits(q);
      if (width === 390) {
        await tap(q, '#help');
        await tap(q, '#ok');
        await tap(q, '#hint');
        assert.ok(await q.locator('.suggest').count());
        await win(q, 'l' + n);
      }
    }
    await q.close();
  }
  console.log('Small phones through desktop passed');
  const legacy = await open(390, 'zh', 'l99');
  assert.equal(await legacy.locator('[aria-current=true]').getAttribute('data-level'), 'l1');
  await legacy.evaluate(() => localStorage.setItem('pip.passed', 'l1,l2,l3,l4,l5,l6,l33,bad'));
  await legacy.reload();
  await legacy.waitForSelector('#steps .done');
  assert.equal(await legacy.locator('#steps .done').count(), 6);
  await tap(legacy, '[data-chapter="1"]');
  await tap(legacy, '#submit');
  await phase(legacy, 'lost');
  await tap(legacy, '#submit');
  await phase(legacy, 'edit');
  await tap(legacy, '[data-chapter="2"]');
  for (const i of [0, 1]) {
    await tap(legacy, op(i));
    await tap(legacy, '#submit');
    await phase(legacy, i === 0 ? 'evidence' : 'lost');
    await tap(legacy, '#submit');
    await phase(legacy, 'edit');
  }
  await tap(legacy, '[data-chapter="3"]');
  const before = await legacy.locator('#studio').getAttribute('aria-label');
  await tap(legacy, op(0));
  await tap(legacy, '#submit');
  await phase(legacy, 'lost');
  await tap(legacy, '#submit');
  await tap(legacy, '#undo');
  await tap(legacy, '[data-belt="0"]');
  assert.equal(await legacy.locator('#studio').getAttribute('aria-label'), before);
  await legacy.close();
  const q = await open(1280, 'en', 'l1', 'no-preference');
  await tap(q, op(1));
  await tap(q, '#submit');
  await phase(q, 'watch');
  await tap(q, '#reset');
  await phase(q, 'edit');
  await tap(q, '#submit');
  await phase(q, 'test');
  await tap(q, '[data-level="l3"]');
  await q.waitForTimeout(1500);
  await phase(q, 'edit');
  assert.equal(await q.locator('[aria-current="true"]').getAttribute('data-level'), 'l3');
  await win(q, 'l3');
  await tap(q, '[data-chapter="3"]');
  await tap(q, op(0));
  await tap(q, '#submit');
  await phase(q, 'watch');
  await tap(q, '[data-chapter="2"]');
  await q.waitForTimeout(1000);
  await phase(q, 'edit');
  assert.equal(await q.getAttribute('body', 'data-mode'), 'case');
  await tap(q, '[data-chapter="3"]');
  await win(q, 'l19');
  await q.close();
  assert.deepEqual(trouble, []);
  console.log(engine + ' normal motion, interrupted grabs and error checks passed');
} finally {
  server?.close();
  await browser.close();
}
