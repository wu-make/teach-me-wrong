import { newRoute, route } from './endless.js';
import { grade, starCount } from './rating.js';
import { icon } from './icons.js';
import { markup, text } from './render.js';

const $ = (s) => document.querySelector(s);
const pad = (i) => String(i).padStart(2, '0');
const star = `<svg aria-hidden="true" viewBox="0 0 24 24"><path stroke-linejoin="round" stroke-width="1.85" d="M12 1.9l3.1 6.25 6.95 1.02-5.03 4.9 1.19 6.93L12 17.73 5.79 21l1.18-6.93-5.02-4.9L8.9 8.15z"/></svg>`;
export function stars(n) {
  return (
    '<span class="stars" aria-hidden="true">' +
    [1, 2, 3].map((i) => `<i class="${i <= n ? 'lit' : ''}">${star}</i>`).join('') +
    '</span>'
  );
}
const capsule = `<svg class="cosmos" viewBox="0 0 420 122" aria-hidden="true">
  <defs><linearGradient id="space" x2="1" y2=".4"><stop stop-color="#232042"/><stop offset="1" stop-color="#584998"/></linearGradient>
  <clipPath id="window"><rect x="1" y="1" width="418" height="120" rx="17"/></clipPath></defs>
  <g clip-path="url(#window)">
    <rect width="420" height="122" fill="url(#space)"/>
    <path d="M-6 104C87 139 57 0 158 39S320 140 424 35" fill="none" stroke="#e0d8ff" stroke-width="2" stroke-dasharray="5 6"/>
    <circle cx="396" cy="120" r="65" fill="#ada2fd"/><path d="M336 100Q381 88 437 112M349 80Q391 72 433 93" fill="none" stroke="#806ce6" stroke-width="9"/>
    <circle cx="52" cy="9" r="38" fill="#7de6cf"/><path d="M15 21L85 6M26 34L81 23" stroke="#3bbfa6" stroke-width="8" stroke-linecap="round"/>
    ${Array.from({ length: 23 }, (_, i) => `<circle cx="${(i * 61 + 75) % 410}" cy="${(i * i * 7 + 23) % 113}" r="${(i % 3) * 0.6 + 0.8}" fill="#e5deff"/>`).join('')}
    <g transform="translate(208 58) rotate(16)"><path d="M-35 -11h-53m34 16h-71m94 14h-48" stroke="#b0fcff" stroke-width="4" stroke-linecap="round"/>
    <image href="./assets/pip.svg" x="-44" y="-44" width="88" height="88"/></g>
    <g fill="#ffdb57" stroke="#231e39" stroke-width="2.6" stroke-linejoin="round">
      ${[0, 1, 2].map((i) => `<path transform="translate(${284 + 43 * i} ${57 - 12 * i}) rotate(8)" d="M0 -17 5 -5 18 -4 8 5 11 17 0 11 -12 17 -8 4 -18 -4 -5 -6Z"/>`).join('')}
    </g>
  </g>
  <rect x="1" y="1" width="418" height="120" rx="17" fill="none" stroke="#232328" stroke-width="2"/>
</svg>`;

export function awards({ get, save, completed, modal, start, current, zh }) {
  const say = (en, cn) => (zh() ? cn : en);
  const tiers = () => (zh() ? ['热身', '进阶', '极限'] : ['Warm-up', 'Tricky', 'Expert']);
  const records = new Map();
  const best = (id) =>
    Math.max(completed.has(id) ? 1 : 0, records.get(id) ?? 0, starCount(get('stars.' + id)));
  function scores() {
    return Array.from({ length: 24 }, (_, i) => best('l' + (i + 1)));
  }
  const total = () => scores().reduce((a, b) => a + b, 0);
  let ongoing = route(get('route'));

  function remember(run) {
    ongoing = run;
    save('route', run.code);
  }
  function finish(id, attempt, run) {
    const n = grade(attempt);
    const newest = Math.max(best(id), n);
    records.set(id, newest);
    save('stars.' + id, String(newest));
    if (run && (!ongoing || (ongoing.key === run.key && BigInt(run.n) >= BigInt(ongoing.n))))
      remember(route(run.next));
  }
  function meter() {
    const { attempt, won, level } = current();
    const used = attempt.used,
      optimal = attempt.par;
    const unit = level.mode === 'case' ? say('tests', '次测试') : say('moves', '步');
    const checks = [won, !attempt.hinted, used <= optimal && !attempt.misses];
    const lines = [
      say('Clear this puzzle', '完成本关'),
      say('Solve without a hint', '不使用提示'),
      say('No misses, at most ', '零失误，最多 ') + optimal + ' ' + unit,
    ];
    const record = best(current().id);
    const list = lines
      .map(
        (line, i) =>
          `<div class="requirement ${checks[i] ? 'available' : i ? 'forfeit' : ''}">${stars(checks[i] && won ? 1 : 0)}<span>${line}</span>${!checks[i] && i > 0 ? icon('close') : won ? icon('ok') : ''}</div>`,
      )
      .join('');
    return `<div class="receipt"><div class="summary">${say('Best', '最佳')} <span role="img" aria-label="${record}/3">${stars(record)}</span> <b>${used} / ${optimal} ${unit} · ${attempt.misses} ${say('misses', '次失误')}</b></div>${list}</div>`;
  }
  function ledger() {
    const { attempt, won } = current();
    const levels = scores()
      .map(
        (n, i) =>
          `<button class="medal" data-jump="l${i + 1}" aria-label="${say('Lesson ', '关卡 ')}${i + 1} · ${n}/3">${pad(i + 1)}${stars(n)}</button>`,
      )
      .join('');
    modal(
      say('Stars & records', '星星手册'),
      meter() +
        `<p>${say('On a win, each goal earns one star. Edits and observations count even after undo. Previews are free. Reset for a fresh attempt. Your best score stays.', '通关后，每满足一项得一星。调整和确认测试计步，预览免费，撤销不退步数。点重置重新计分，最高星级保留。')}</p>` +
        (won
          ? `<button class="secondary" id="retry">${icon('reset')}${say('Play again', '再挑战一次')}</button>`
          : '') +
        `<div class="book"><strong>${say('Campaign', '主线星星')} · ${total()} / 72</strong><div class="medals">${levels}</div></div>`,
    );
    $('#content .medals').onclick = (e) => {
      const id = e.target.closest('button')?.dataset.jump;
      if (id) start(id);
    };
    if ($('#retry')) $('#retry').onclick = () => start(current().id, false);
  }

  function hub() {
    const { run } = current();
    let tier = 0;
    const stay = ongoing && ongoing.code === run?.code;
    const copy = say(
      'Six puzzle types per sector. Each new sector gets harder until Expert. Every puzzle has a verified solution.',
      '每段航线有六种不同的机关，每过一段升一级，最高为极限。每题都经过求解验证。',
    );
    modal(
      say('Endless flight', '无限挑战'),
      capsule +
        `<p>${copy}</p>` +
        (ongoing
          ? `<button id="resumeRoute" class="action">${icon('play')}${say('Continue', '继续航线')} · #${ongoing.n} · ${tiers()[ongoing.tier]}</button>`
          : '') +
        `<strong>${say('Starting difficulty', '新航线起始难度')}</strong><div class="tiers">${tiers()
          .map((x, i) => `<button data-tier="${i}" aria-pressed="${tier === i}">${x}</button>`)
          .join('')}</div>
      <p class="tierNote"></p>
      <button id="launch" class="${ongoing ? 'secondary' : 'action'}">${icon('infinite')}${say(ongoing ? 'New flight' : 'Start flight', ongoing ? '开启新航线' : '开始挑战')}</button>`,
    );
    const choose = (i) => {
      tier = i;
      $('#content')
        .querySelectorAll('[data-tier]')
        .forEach((el, n) => el.setAttribute('aria-pressed', String(tier === n)));
      $('.tierNote').textContent = [
        say(
          'Short programs, fewer suspects and room for an extra move.',
          '从短程序和少量候选规则开始，有额外步数可尝试。',
        ),
        say('More suspects and four belts to coordinate.', '更多候选规则，四条传送带同步行动。'),
        say(
          'No spare moves. Each puzzle needs an optimal solution.',
          '不给多余步数，每道题都得找到最短解。',
        ),
      ][tier];
    };
    $('.tiers').onclick = (e) => {
      const btn = e.target.closest('button');
      if (btn) choose(Number(btn.dataset.tier));
    };
    choose(tier);
    if (ongoing) $('#resumeRoute').onclick = () => (stay ? $('#dialog').close() : start(ongoing.code));
    $('#launch').onclick = () => {
      const next = route(newRoute(tier));
      remember(next);
      start(next.code);
    };
  }
  function onward(run) {
    const next = route(run.next);
    if (ongoing?.key !== next.key || BigInt(ongoing.n) < BigInt(next.n)) remember(next);
    start(next.code);
  }
  function progress(run) {
    const startAt = BigInt(run.n) - BigInt(run.index);
    return Array.from({ length: 6 }, (_, i) => {
      const n = startAt + BigInt(i),
        id = 'e1-' + run.key + '-' + n;
      const earned = best(id);
      return `<button data-level="${id}" class="${earned ? 'done' : ''}" aria-current="${run.index === i}" ${i > run.index && !earned && !(ongoing?.key === run.key && BigInt(ongoing.n) >= n) ? 'disabled' : ''} aria-label="${say('Round ', '第 ')}${n} · ${earned}/3">${n < 1000n ? n : i + 1}${earned ? stars(earned) : ''}</button>`;
    }).join('');
  }
  function paint() {
    const { id, run, level, won, attempt } = current();
    if (run && !ongoing) remember(run);
    const n = won ? grade(attempt) : best(id),
      badge = $('#rating');
    const label = won ? say('Earned ', '本次 ') + n + '/3' : say('Best ', '最佳 ') + n + '/3';
    const limit =
      say('Perfect: ', '三星目标 ') +
      attempt.par +
      (level.mode === 'case' ? say(' tests', ' 次测试') : say(' moves', ' 步'));
    const active = attempt.used <= attempt.par && !attempt.misses;
    badge.title = label + ' · ' + limit + say(' · View goals', ' · 查看星级条件');
    badge.setAttribute('aria-label', badge.title);
    badge.dataset.stars = n;
    markup(badge, stars(n) + `<span>${won ? n + '/3' : '≤' + attempt.par}</span>`);
    badge.classList.toggle('over', !won && !active);
    $('#endless').classList.toggle('current', !!run);
    $('#endless').title = say('Endless flight', '无限挑战');
    $('#endless').setAttribute('aria-label', $('#endless').title);
    const award = $('#award');
    award.hidden = !won;
    if (won) {
      const info = attempt.hinted ? say('Hint used', '使用了提示') : say('No hints', '无提示');
      const unit = level.mode === 'case' ? say(' tests', ' 次测试') : say(' moves', ' 步');
      const clean = attempt.misses ? say(' · Misses ', ' · 失误 ') + attempt.misses : '';
      markup(
        award,
        `<button id="details" aria-label="${label} · ${say('View goals', '查看星级条件')}">${stars(n)}<span>${attempt.used}/${attempt.par}${unit} · ${info}${clean}</span></button><button id="replayNow">${icon('reset')}${say('Retry', '重玩')}</button>`,
      );
    }
    if (run) text($('#number'), '∞ ' + tiers()[run.tier] + ' · #' + run.n);
  }
  $('#total').onclick = $('#rating').onclick = ledger;
  $('#award').onclick = (e) => {
    if (e.target.closest('#replayNow')) start(current().id, false);
    else if (e.target.closest('#details')) ledger();
  };
  $('#endless').onclick = hub;
  return { finish, onward, progress, paint, hub, total, best };
}
