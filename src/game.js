import { campaign, initial, pick, turn, teach, exam, solve, resolve, dayCode, worlds } from './rules.js';
import { puzzle, route } from './endless.js';
import { awards, stars } from './awards.js';
import { grade, makeAttempt } from './rating.js';
import { createArcade } from './arcade.js';
import { applyMoves, readDraft, writeDraft } from './draft.js';
import { markup, text } from './render.js';
import { studio, toy } from './studio.js';
import { words } from './words.js';
import { icon, toolIcon } from './icons.js';

const $ = (s) => document.querySelector(s);
const get = (k, fallback = '') => {
  try {
    return localStorage.getItem('pip.' + k) ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (k, v) => {
  try {
    localStorage.setItem('pip.' + k, v);
  } catch {
    /* Playable with storage disabled. */
  }
};
const qs = new URLSearchParams(location.search);
const language = (v) => (['zh', 'en'].includes(v) ? v : null);
let lang =
  language(qs.get('lang')) ||
  language(get('lang')) ||
  (navigator.language.startsWith('zh') ? 'zh' : 'en');
let t = words[lang],
  enabled = get('sound', 'on') === 'on',
  ctx;
const stage = studio($('#studio'));
const ABC = 'ABC',
  pad = (i) => String(i).padStart(2, '0');
const completed = new Set(
  get('passed')
    .split(',')
    .filter((v) => v.startsWith('l') && resolve(v)),
);
let code, level, scene, rules, history, round, phase, result, controller, toastTimer, suggestion, arcade;
let examples = [],
  rounds = [],
  review = -1,
  attempt,
  run;
const blind = () => code[0] === 'b';
const isZh = () => lang === 'zh';
const lessonNo = () => (code[0] === 'l' ? Number(code.slice(1)) : 0);
const label = ([a, b]) => t.words[a][b];
const pending = () => teach(rules, scene, level.goal);
const name = ([a, b]) => t.target[a * 3 + b];
const displayWorld = () =>
  review >= 0
    ? examples[review]
    : ['lost', 'won', 'more', 'test'].includes(phase)
      ? result.world
      : scene;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const badges = awards({
  get,
  save,
  completed,
  modal,
  start,
  zh: isZh,
  current: () => ({ id: code, attempt, run, level, won: phase === 'won' }),
});

document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
function title(key, text) {
  const el = $(key);
  el.title = text;
  el.setAttribute('aria-label', text);
}
function chrome() {
  t = words[lang];
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = 'Teach Me Wrong · ' + (isZh() ? '你把机器人教坏了' : 'Can you teach a robot?');
  document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t[el.dataset.t]));
  for (const id of ['help', 'reset', 'explain', 'daily', 'close']) title('#' + id, t[id]);
  title('#create', t.make);
  $('#lang').innerHTML = icon('globe') + t.lang;
  title('#lang', isZh() ? 'English' : '简体中文');
  soundControl();
  $('#tag').textContent = t.tag;
}
function soundControl() {
  $('#sound').innerHTML = icon(enabled ? 'sound' : 'mute');
  title('#sound', enabled ? t.sound : t.mute);
  $('#sound').setAttribute('aria-pressed', String(enabled));
}

// A few milliseconds of filtered noise for the switches and the grab motor.
let warming = false;
function tick(duration = 0.055, frequency = 1300) {
  if (!enabled || !window.AudioContext) return;
  if (!ctx) {
    if (warming) return;
    warming = true;
    // Let the first tap paint before opening the system audio device.
    requestAnimationFrame(() =>
      setTimeout(() => {
        warming = false;
        if (!enabled || document.hidden) return;
        try {
          ctx = new AudioContext();
          tick(duration, frequency);
        } catch {
          /* Muted platform. */
        }
      }, 0),
    );
    return;
  }
  try {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const b = ctx.createBuffer(1, Math.round(ctx.sampleRate * duration), ctx.sampleRate);
    const data = b.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] = (Math.random() - 0.5) * Math.pow(1 - i / data.length, 2);
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    src.buffer = b;
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    gain.gain.value = 0.53;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  } catch {
    /* Sound is optional. */
  }
}
function toast(text) {
  const e = $('#toast');
  clearTimeout(toastTimer);
  e.textContent = text;
  e.classList.add('up');
  toastTimer = setTimeout(() => e.classList.remove('up'), 2600);
}
function url(id) {
  const u = new URL(location.href);
  u.hash = '';
  u.search = '';
  u.searchParams.set('p', id);
  u.searchParams.set('lang', lang);
  return u.href;
}
function start(id, nav = true, resume = false, previous = null) {
  controller?.abort();
  arcade?.dispose();
  arcade = null;
  controller = null;
  $('#dialog').close();
  $('#bits').replaceChildren();
  $('#toast').classList.remove('up');
  level = puzzle(id);
  if (!level) {
    id = 'l1';
    level = campaign[0];
    toast(t.outdated);
  }
  code = id;
  run = route(id);
  document.body.classList.toggle('flight', !!run);
  $('#mission').hidden = true;
  document.body.dataset.mode = level.mode || 'classic';
  stage.theme(level.mode);
  $('#program').hidden = $('#legend').hidden = true;
  $('#rules').className = '';
  $('#ops').classList.remove('scenes');
  $('#ops').style.gridTemplateColumns = '';
  if (nav && new URL(location.href).searchParams.get('p') !== code)
    window.history.pushState(null, '', url(code));
  const draft = resume ? readDraft(code, level) : null;
  rules = level.mode ? [] : (draft?.rules ?? initial(level));
  scene = draft?.scene ?? level.start;
  rounds = draft?.moves ?? [[]];
  history = rounds.at(-1);
  round = rounds.length;
  phase = draft?.probing ? 'predict' : 'edit';
  result = null;
  suggestion = -1;
  examples = draft?.examples ?? [scene];
  review = -1;
  attempt = previous ?? makeAttempt(level, draft);
  if (level.mode) {
    arcade = createArcade(level, {
      stage,
      number: run ? '∞' : pad(lessonNo()),
      count: () => attempt.used++,
      tick,
      toast,
      draft,
      opDesc,
      modal,
      words: () => t,
      zh: isZh,
      phase: () => phase,
      update(next) {
        if (next) phase = next;
        if (next === 'lost') attempt.misses++;
        if (next === 'won') complete();
        render();
      },
    });
  } else draw(true);
  render();
  if (draft) toast(isZh() ? '已恢复上次的解题进度' : 'Resumed your puzzle');
  if (nav && window.scrollY > 50) scrollTo({ top: 0, behavior: 'instant' });
}
function draw(instant = false) {
  const board = displayWorld();
  stage.show(
    board,
    pick(board, level.goal),
    lessonNo() ? pad(lessonNo()) : code[0] === 'd' ? 'D' : '?',
    instant,
  );
}
function glyph([a, b]) {
  const hue = ['#ff6b59', '#499bff', '#ad85ff'][b];
  const shape = [
    '<path d="M3 6 11 2 21 5 21 17 13 22 3 19Z" fill="#ffe39a"/><path d="m3 6 10 3 8-4M13 9v13"/>',
    '<path d="M3 6V18C3 23 21 23 21 18V6Z" fill="#ffe39a"/><ellipse cx="12" cy="6" rx="9" ry="4" fill="#fff1bd"/>',
    '<path d="M1 20 10 4 15 2 23 17 19 20Z" fill="#ffe39a"/><path d="m10 4 9 16"/>',
  ][b];
  const pat = [
    '',
    '<path d="M3 12 12 3 M5 19 19 5 M12 21 21 12"/>',
    '<path d="M7 7h.2M17 7h.2M12 12h.2M7 17h.2M17 17h.2" stroke-width="3.3"/>',
  ][b];
  const draw = [
    shape,
    `<circle cx="12" cy="12" r="9.5" fill="${hue}"/><path d="m7 9 2-2" stroke="#fff" stroke-width="2.5"/>`,
    `<rect x="3" y="3" width="18" height="18" rx="4" fill="#fffdf8"/>${pat}`,
    [0, 1, 2]
      .map(
        (i) =>
          `<rect x="${1 + 8 * i}" y="5" width="6" height="14" rx="2" fill="${i === b ? '#58cbb0' : '#fff'}"/>`,
      )
      .join(''),
  ][a];
  return `<svg class="glyph" viewBox="0 0 24 24" stroke="#26272a" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">${draw}</svg>`;
}
const ruleSet = (candidates, answer, wrong) =>
  initial(level)
    .map((r) => {
      const exists = candidates.some((q) => q[0] === r[0]),
        right = answer && r[0] === level.goal[0],
        bad = wrong && wrong[0] === r[0];
      return `<div class="chip ${exists ? (right ? 'good' : bad ? 'bad' : '') : 'gone'}" ${exists ? '' : 'aria-hidden="true"'}>${glyph(r)}${label(r)}${right ? icon('ok') : bad ? icon('close') : ''}</div>`;
    })
    .join('');
const opDesc = ([axis, index]) =>
  t.ops[axis] + ' · ' + (index ? ['', 'A ↔ B', 'B ↔ C', 'A ↔ C'][index] : t.rot);
let navKey;
function navigation(no) {
  const key = [lang, code, completed.size].join(':');
  if (key === navKey) return;
  navKey = key;
  const chapter = Math.max(0, Math.floor((no - 1) / 6));
  const focus = document.activeElement?.dataset;
  $('#chapters').setAttribute('aria-label', isZh() ? '章节' : 'Chapters');
  $('#chapters').innerHTML = t.chapters
    .map((name, c) => {
      const count = campaign
        .slice(6 * c, 6 * c + 6)
        .filter((_, i) => completed.has('l' + (c * 6 + i + 1))).length;
      return `<button data-chapter="${c}" aria-pressed="${no > 0 && c === chapter}">${icon(['brain', 'bolt', 'search', 'code'][c])}${name}<small>${count}/6</small></button>`;
    })
    .join('');
  $('#total').innerHTML = icon('star') + badges.total() + '/72';
  $('#total').title = isZh() ? '主线星星手册' : 'Campaign stars';
  $('#steps').innerHTML = run
    ? badges.progress(run)
    : Array.from({ length: 6 }, (_, i) => {
        const j = chapter * 6 + i + 1,
          done = completed.has('l' + j);
        const n = badges.best('l' + j);
        return `<button class="${done ? 'done' : ''}" aria-label="${isZh() ? '第 ' + j + ' 关' : 'Lesson ' + j} · ${n}/3" aria-current="${j === no}" data-level="l${j}">${pad(j)}${n ? stars(n) : ''}</button>`;
      }).join('');
  if (focus?.level) $(`[data-level="${focus.level}"]`)?.focus({ preventScroll: true });
  if (focus?.chapter) $(`[data-chapter="${focus.chapter}"]`)?.focus({ preventScroll: true });
}
function checkpoint() {
  if (phase === 'won') {
    writeDraft(code, null, false);
    return;
  }
  if (!['edit', 'evidence', 'predict', 'more', 'lost'].includes(phase)) return;
  let data = arcade
    ? arcade.draft()
    : round > 1 || history.length || phase === 'more' || attempt.hinted
      ? { moves: phase === 'more' ? [...rounds, []] : rounds }
      : null;
  if (phase === 'lost' && level.mode === 'case' && data?.guess < 0) data = null;
  if (!data && (attempt.hinted || attempt.used || attempt.misses)) data = { moves: arcade ? [] : [[]] };
  if (data) Object.assign(data, { used: attempt.used, misses: attempt.misses });
  writeDraft(code, data, attempt.hinted);
}
function render() {
  checkpoint();
  const edit = phase === 'edit',
    won = phase === 'won',
    miss = phase === 'lost' || phase === 'more',
    busy = phase === 'watch' || phase === 'test';
  const no = lessonNo(),
    remaining = level.limit - history.length,
    chosen = !arcade && edit && !blind() ? pending() : rules;
  document.body.dataset.phase = phase;
  $('#skip').hidden = !busy || stage.clock.instant();
  navigation(no);
  $('#daily').classList.toggle('active', code[0] === 'd');
  $('#create').classList.toggle('active', code[0] === 'v' || blind());
  text($('#share [data-t]'), won || miss ? t.score : t.share);
  if (!arcade) text($('#mode'), (review >= 0 ? t.review : t[phase] || '').toUpperCase());
  $('#mode').dataset.phase = phase;
  const number = no
    ? isZh()
      ? '第 ' + pad(no) + ' 关'
      : 'LESSON ' + pad(no)
    : code[0] === 'd'
      ? t.date + ' · ' + code.slice(5, 7) + '/' + code.slice(7)
      : t.special;
  if (!run) text($('#number'), number);
  badges.paint();
  if (arcade) {
    arcade.render();
    if (run && !busy && !won) text($('#mode'), '∞ #' + run.n);
    if (won) {
      $('#round').textContent = run ? '∞ #' + run.n : t.progress(completed.size);
      markup($('#submit'), icon('next') + (run ? t.fly : no === campaign.length ? t.all : t.next));
    }
    return;
  }
  markup(
    $('#goal'),
    won
      ? t.win
      : miss
        ? phase === 'more'
          ? t.oops2
          : t.oops
        : t.pick + '<em>' + name(level.goal) + '</em>',
  );
  let brief = round > 1 ? t.keep : level.demos > 1 ? t.start2 : t.start;
  if (blind()) brief = t.blindNote;
  if (busy) brief = phase === 'watch' ? t.seen : t.testing;
  if (won) brief = t.pass(label(level.goal), worlds.length);
  if (miss)
    brief = t.fail(label(result.rule), label(level.goal), ABC[result.chosen], ABC[result.correct]);
  $('#brief').textContent = brief;
  $('#hint').hidden = !edit || blind();
  $('#guess').textContent = won
    ? t.correct
    : miss
      ? t.wrong
      : blind()
        ? t.blind
        : history.length || round > 1
          ? t.thinking
          : t.brain;
  markup($('#rules'), ruleSet(chosen, won || miss, miss ? result.rule : null));
  $('#toolsTitle').textContent = won || miss ? t.review : edit ? t.tools : t.doneTools;
  $('#moves').hidden = $('#undo').hidden = won || miss;
  markup(
    $('#moves'),
    Array.from(
      { length: level.limit },
      (_, i) => `<i aria-hidden="true" class="${i < remaining ? '' : 'off'}"></i>`,
    ).join('') + t.left(remaining),
  );
  $('#round').textContent =
    won && no ? t.progress(completed.size) : t.demo + ' ' + round + ' / ' + level.demos;
  $('#undo').disabled = !edit || !history.length;
  if (!won && !miss) {
    markup(
      $('#ops'),
      level.ops
        .map(
          ([axis, index], i) =>
            `<button data-op="${i}" data-axis="${axis}" title="${opDesc([axis, index])}" aria-label="${opDesc([axis, index])}" class="op">${icon(toolIcon[axis])}${t.ops[axis]}${index ? '<small>' + ['', 'A↔B', 'B↔C', 'A↔C'][index] + '</small>' : ''}</button>`,
        )
        .join(''),
    );
    $('#ops')
      .querySelectorAll('button')
      .forEach((button, i) => {
        button.disabled = !edit || !remaining;
        button.classList.toggle('suggest', suggestion === i);
      });
    $('#ops').style.gridTemplateColumns = '';
  } else {
    $('#ops').style.gridTemplateColumns = 'repeat(' + (examples.length + 1) + ',minmax(0,1fr))';
    markup(
      $('#ops'),
      [...examples, result.world]
        .map((_, i) => {
          const idx = i === examples.length ? -1 : i;
          return `<button data-review="${idx}" class="op" aria-pressed="${review === idx}">${i === 0 ? t.first : i === examples.length ? t.showTest : t.demo + ' ' + i}</button>`;
        })
        .join(''),
    );
  }
  $('#submit').disabled = busy;
  const action = edit
    ? t.teach
    : phase === 'more'
      ? t.cont
      : phase === 'lost'
        ? t.again
        : won
          ? no === campaign.length
            ? t.all
            : no
              ? t.next
              : t.back
          : t[phase];
  markup(
    $('#submit'),
    icon(edit ? 'play' : phase === 'lost' ? 'reset' : busy ? 'brain' : 'next') + action,
  );
  const board = displayWorld();
  const description =
    board.map((v, i) => ABC[i] + ' ' + v.map((j, a) => t.words[a][j]).join(' ')).join(', ') +
    '. ' +
    t.answer +
    ' ' +
    ABC[pick(board, level.goal)];
  $('#studio').setAttribute('aria-label', description);
  $('#announce').textContent = edit
    ? description + '. ' + t.remaining + ' ' + chosen.map(label).join(', ')
    : brief;
}
function editBoard(i) {
  if (arcade) return arcade.edit(i);
  if (phase !== 'edit' || !level.ops[i]) return;
  if (history.length >= level.limit) {
    toast(t.exhausted);
    return;
  }
  attempt.used++;
  history.push(i);
  scene = turn(scene, level.ops[i]);
  suggestion = -1;
  tick();
  draw();
  render();
}
function undo() {
  if (arcade) return arcade.undo();
  if (phase !== 'edit' || !history.length) return;
  history.pop();
  scene = applyMoves(level, examples.at(-1), history);
  suggestion = -1;
  tick();
  draw();
  render();
}
function hint() {
  if (arcade) {
    if (!$('#hint').hidden) {
      attempt.hinted = true;
      arcade.hint();
    }
    return;
  }
  if (phase !== 'edit' || blind()) return;
  attempt.hinted = true;
  const plan = solve(level, scene, rules, level.limit - history.length, level.demos - round + 1);
  suggestion = plan?.[0] ?? -1;
  toast(
    !plan
      ? history.length
        ? t.tryUndo
        : t.tryReset
      : suggestion < 0
        ? t.submitHint
        : t.use + opDesc(level.ops[suggestion]),
  );
  render();
}
function confetti() {
  if (reduced()) return;
  $('#bits').innerHTML = Array.from(
    { length: 44 },
    (_, i) =>
      `<b style="background:${['#ffcc3d', '#ff735f', '#65e6c5', '#b291ff'][i % 4]};left:${Math.random() * 100}%;--drift:${Math.random() * 140 - 70}px;animation-delay:${Math.random() * 0.48}s"></b>`,
  ).join('');
}
async function demonstrate() {
  if (phase !== 'edit') return;
  examples.push(scene);
  tick();
  const playback = new AbortController();
  controller = playback;
  const { signal } = playback;
  const click = () => tick(0.14, 600);
  suggestion = -1;
  rules = pending();
  stage.clock.begin();
  phase = 'watch';
  render();
  try {
    await stage.grab(scene, pick(scene, level.goal), 'focus', signal, click);
    await stage.clock.wait(220, signal);
    if (signal.aborted) return;
    // Cancel only the first grab's filled keyframes, then start a fresh take.
    playback.abort();
  } catch (e) {
    if (signal.aborted) return;
    throw e;
  }
  result = exam(rules, scene, level.goal);
  const correct = rules.length === 1;
  controller = new AbortController();
  const test = controller.signal;
  phase = 'test';
  draw(true);
  stage.hidePointer();
  render();
  await stage.clock.wait(480, test);
  if (test.aborted) return;
  try {
    await stage.grab(result.world, result.chosen, correct ? 'happy' : 'oops', test, click);
  } catch (e) {
    if (test.aborted) return;
    throw e;
  }
  if (test.aborted) return;
  phase = correct ? 'won' : round < level.demos ? 'more' : 'lost';
  if (phase === 'lost') attempt.misses++;
  if (correct) complete();
  render();
}
function complete() {
  badges.finish(code, attempt, run);
  navKey = null;
  if (lessonNo()) {
    for (const saved of get('passed').split(','))
      if (saved.startsWith('l') && resolve(saved)) completed.add(saved);
    completed.add(code);
    save('passed', [...completed].join(','));
  }
  confetti();
}
function submit() {
  if (arcade && phase !== 'won') return arcade.submit();
  switch (phase) {
    case 'edit':
      return demonstrate();
    case 'more':
      controller.abort();
      round++;
      history = [];
      rounds.push(history);
      review = -1;
      phase = 'edit';
      draw(true);
      render();
      break;
    case 'lost':
      start(code, false, false, attempt);
      break;
    case 'won':
      if (run) return badges.onward(run);
      if (lessonNo() === campaign.length) return report();
      start('l' + (lessonNo() + 1));
      break;
  }
}
const dialog = $('#dialog'),
  content = $('#content');
function mini(s, target) {
  return `<svg viewBox="0 0 420 152" role="img" aria-label="${t.first}">${s.map((v, i) => `<g transform="translate(${70 + i * 140} 128) scale(.8)">${toy(v)}</g>${i === target ? `<path d="M${50 + i * 140} 16h40l-20 14Z" fill="#ffcb33" stroke="#20252a" stroke-width="3"/>` : ''}`).join('')}</svg>`;
}
function modal(heading, body) {
  content.innerHTML = `<h2 id="modalTitle">${heading}</h2>` + body;
  if (!dialog.open) dialog.showModal();
}
function help(deep = false) {
  if (arcade) return arcade.help();
  const ok = ' <button id="ok" class="action">' + t.ok + '</button>';
  const visual = mini(level.start, pick(level.start, level.goal));
  modal(
    deep ? t.explain : t.help,
    deep
      ? `<p>${t.deeper}</p>${visual}<p>${t.deeper2}</p>` + ok
      : `<div><h3>1. ${t.aim}</h3><p>${t.help1}</p></div>${visual}
    <div><h3>2. ${t.rulesTitle}</h3><p>${blind() ? t.blindNote : t.help2}</p></div>
    <div><h3>3. ${t.testTitle}</h3><p>${t.help3}</p></div>` + ok,
  );
  $('#ok').onclick = () => dialog.close();
}
function share(custom = false) {
  let id = code,
    goal = level.goal ?? [0, 1];
  const shareResult = !custom && ['won', 'lost', 'more'].includes(phase);
  const heading = custom ? t.make : shareResult ? t.score : t.share;
  const randomId = () =>
    'v1-' + goal.join('') + '-' + Math.random().toString(36).slice(2, 9).padEnd(7, '0');
  if (custom) id = randomId();
  modal(
    heading,
    `<p>${custom ? t.build : code[0] === 'd' ? t.dailyLink : t.shareText}</p>` +
      (custom
        ? `<label>${t.buildGoal}<select id="objective">${t.target.map((name, i) => `<option value="${i}">${name}</option>`).join('')}</select></label>
    <div id="preview"></div>
    <label class="blindCheck"><input type="checkbox" id="blind">${t.blindOption}</label>
    <button id="shuffle" class="secondary">${icon('reset')}${t.buildNew}</button>`
        : '') +
      (shareResult
        ? `<div id="scorecard"></div><button id="copyScore" class="secondary">${icon('copy')}${t.copyScore}</button>`
        : '') +
      `<label>${t.link}<input id="url" readonly></label>
    <button class="action" id="copy">${icon('copy')}${t.copy}</button>
    ${custom ? `<button id="try" class="secondary">${icon('play')}${t.play}</button>` : ''}`,
  );
  const input = $('#url');
  const refresh = () => {
    if (custom) id = ($('#blind').checked ? 'b' : 'v') + id.slice(1);
    input.value = url(id);
    $('#copy').innerHTML = icon('copy') + t.copy;
    if (custom) {
      const board = resolve(id).start;
      $('#preview').innerHTML = mini(board, pick(board, goal));
      $('#shuffle').innerHTML = icon('reset') + t.buildNew;
    }
  };
  if (custom) {
    $('#blind').onchange = refresh;
    $('#objective').value = String(goal[0] * 3 + goal[1]);
    $('#objective').onchange = (e) => {
      const n = Number(e.target.value);
      goal = [Math.floor(n / 3), n % 3];
      id = randomId();
      refresh();
    };
    $('#shuffle').onclick = () => {
      id = randomId();
      refresh();
    };
    $('#try').onclick = () => start(id);
  }
  refresh();
  input.onclick = () => input.select();
  if (shareResult) {
    let candidates = arcade ? [] : initial(level);
    const rows = arcade
      ? arcade.score()
      : examples.map((s) => {
          candidates = teach(candidates, s, goal);
          return '🟩' + '🟨'.repeat(candidates.length - 1) + '⬜'.repeat(4 - candidates.length);
        });
    const summary = [
      'Teach Me Wrong · ' + $('#number').textContent,
      ...rows,
      phase === 'won'
        ? '★'.repeat(grade(attempt)) +
          '☆'.repeat(3 - grade(attempt)) +
          ' · ' +
          attempt.used +
          '/' +
          attempt.par +
          ' · ' +
          (attempt.hinted ? t.withHints : t.clean)
        : t.tryMine,
    ].join('\n');
    $('#scorecard').textContent = summary;
    const btn = $('#copyScore');
    btn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(summary + '\n' + input.value);
        btn.textContent = t.copied;
      } catch {
        const text = document.createElement('textarea');
        text.value = summary + '\n' + input.value;
        text.rows = 6;
        text.readOnly = true;
        btn.replaceWith(text);
        text.select();
      }
    };
  }
  $('#copy').onclick = async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(input.value);
      copied = true;
    } catch {
      input.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        /* manual copy */
      }
    }
    if ($('#url') !== input) return;
    if (!copied) input.select();
    $('#copy').textContent = copied ? t.copied : t.manual;
  };
}
function report() {
  const all = completed.size === campaign.length;
  modal(
    all ? t.graduated : t.progress(completed.size),
    `<p>★ ${badges.total()}/72 · ${t.progress(completed.size)}</p><button class="secondary" id="endMore">${icon('infinite')}${t.endless}</button>` +
      (all ? `<p>${t.graduateText}</p>` : '') +
      `<button class="action" id="resume">${all ? t.replay : t.next}</button>
    <button id="makeMore" class="secondary">${icon('send')}${t.make}</button>
    <a class="star" href="https://github.com/wu-make/teach-me-wrong" target="_blank" rel="noopener noreferrer">${icon('star')}${t.star}</a>`,
  );
  $('#resume').onclick = () =>
    start(all ? 'l1' : 'l' + (campaign.findIndex((_, i) => !completed.has('l' + (i + 1))) + 1));
  $('#makeMore').onclick = () => share(true);
  $('#endMore').onclick = badges.hub;
}
function replay(index) {
  review = index;
  controller.abort();
  tick();
  if (index === -1) {
    stage.review(
      result.world,
      result.chosen,
      phase === 'won' ? 'happy' : 'oops',
      lessonNo() ? pad(lessonNo()) : code[0] === 'd' ? 'D' : '?',
    );
  } else draw(true);
  render();
  $(`[data-review="${index}"]`)?.focus({ preventScroll: true });
}
$('#ops').onclick = (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  if (btn.dataset.review !== undefined) replay(Number(btn.dataset.review));
  else editBoard(Number(btn.dataset.op));
};
$('#steps').onclick = (e) => {
  const btn = e.target.closest('button');
  if (btn && !btn.disabled && btn.dataset.level !== code) start(btn.dataset.level);
};
$('#chapters').onclick = (e) => {
  const button = e.target.closest('[data-chapter]');
  if (!button) return;
  const first = Number(button.dataset.chapter) * 6 + 1;
  const ids = Array.from({ length: 6 }, (_, i) => 'l' + (first + i));
  const next = ids.find((id) => !completed.has(id)) || ids[0];
  if (next !== code) start(next);
};
$('#rules').onclick = (e) => {
  const btn = e.target.closest('[data-belt]');
  if (btn) arcade?.inspect(Number(btn.dataset.belt));
};
$('#submit').onclick = submit;
$('#skip').onclick = () => {
  if (phase === 'watch' || phase === 'test') stage.clock.skip();
};
$('#undo').onclick = undo;
$('#reset').onclick = () => start(code, false);
$('#hint').onclick = hint;
$('#daily').onclick = () => {
  const today = 'd' + dayCode();
  if (today !== code) start(today);
};
$('#help').onclick = () => help();
$('#explain').onclick = () => help(true);
$('#create').onclick = () => share(true);
$('#share').onclick = () => share();
$('#sound').onclick = () => {
  enabled = !enabled;
  save('sound', enabled ? 'on' : 'off');
  soundControl();
  tick();
};
$('#lang').onclick = () => {
  lang = isZh() ? 'en' : 'zh';
  save('lang', lang);
  window.history.replaceState(window.history.state, '', url(code));
  chrome();
  render();
};
$('#studio').onpointermove = (e) => {
  if (phase !== 'edit' || reduced()) return;
  const r = e.currentTarget.getBoundingClientRect();
  stage.point(Math.min(2, Math.max(0, Math.floor((3 * (e.clientX - r.left)) / r.width))));
};
$('#studio').onpointerleave = () => {
  if (phase === 'edit' && !reduced()) stage.point(arcade ? 1 : pick(scene, level.goal));
};
dialog.onclick = (e) => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    dialog.close();
};
window.addEventListener('keydown', (e) => {
  if (dialog.open || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  if (['1', '2', '3', '4'].includes(e.key)) editBoard(Number(e.key) - 1);
  if (e.key.toLowerCase() === 's' && !$('#skip').hidden) $('#skip').click();
  if (e.key.toLowerCase() === 'z') undo();
  if (e.key.toLowerCase() === 'h') hint();
  if (e.key === 'Enter' && !e.target.closest('a,button,input,select')) {
    e.preventDefault();
    submit();
  }
});
window.addEventListener('popstate', () => {
  const params = new URLSearchParams(location.search);
  lang = language(params.get('lang')) || lang;
  chrome();
  start(params.get('p') || 'l1', false, true);
});
chrome();
start(qs.get('p') || 'l1', false, true);
