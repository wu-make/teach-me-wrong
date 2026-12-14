import { turn, worlds } from './rules.js';
import { predict, positions, trapped, investigator, execute, aligned, plan } from './challenges.js';
import { icon, toolIcon } from './icons.js';
import { toy } from './studio.js';

const $ = (s) => document.querySelector(s);
const letters = 'ABC';
const arrows = { right: '→', left: '←', gate: 'A↔B', fork: 'B↔C', mirror: 'A↔C' };
const tasks = {
  miss: [
    'Make both shortcuts miss the gold star. They can land together.',
    '让 ① 和 ② 都错过金星。它们可以落在同一格。',
  ],
  pair: [
    'Make ① and ② agree on the same wrong slot. Keep the star separate.',
    '让 ① 和 ② 指向同一格，金星单独占另一格。',
  ],
  split: [
    'Split ★, ① and ② across three different slots. Any order works.',
    '把 ★、①、② 分到三个不同的格子，顺序不限。',
  ],
  ring: [
    'Make a loop. Read right from ★ to ① to ②, wrapping from C to A.',
    '从 ★ 向右依次遇到 ①、②。越过 C 会回到 A。',
  ],
  mirror: ['Put the star in the middle. Send ① to A and ② to C.', '让金星居中，① 在 A，② 在 C。'],
  lock: [
    'Dial in the exact combination. From A to C, it must read ★ ② ①.',
    '从 A 到 C，按 ★、②、① 的顺序排列，打开最后一道锁。',
  ],
};
const badges = ['★', '1', '2'];
const numbers = ['I', 'II', 'III', 'IV'];

export function createArcade(level, ui) {
  const { stage, number, update, phase, tick, toast, opDesc, modal } = ui;
  const say = (en, zh) => (ui.zh() ? zh : en);
  const { mode, limit } = level;
  const trap = mode === 'trap',
    detect = mode === 'case',
    tape = mode === 'tape';
  const detective = detect ? investigator(level) : null;
  const history = [];
  let board = worlds[level.board],
    heads = level.heads,
    inspectIndex = 0;
  let candidates = level.suspects,
    probe = 0,
    guess = -1,
    probing = false,
    lastSlot = -1;
  let run = null,
    highlight = -1,
    playhead = -1;
  const scene = () =>
    trap
      ? board
      : tape
        ? worlds[level.belts[inspectIndex]]
        : worlds[probing ? level.final : level.probes[probe]];
  const title = () => level.title[ui.zh() ? 1 : 0];
  const locked = () => phase() === 'watch';
  const left = () => limit - history.length;
  const terminal = () => ['won', 'lost'].includes(phase());
  const attr = (id) => ui.words().words[Math.floor(id / 3)][id % 3];
  function ruleName(id) {
    if (id < 12) return attr(id);
    const name = attr((id - 12) % 9);
    if (id < 21) return say(name + ' →', name + '右邻');
    if (id < 30) return say(name + ' ←', name + '左邻');
    return say('Flip ' + name, name + '镜像');
  }
  function command([move, id]) {
    return (id == null ? say('All', '全部') : attr(id)) + ' ' + arrows[move];
  }
  const countMatch = () => heads.filter((v, i) => v === level.targets[i]).length;
  const casePick = () => predict(scene(), candidates[0]);
  const allCorrect = () =>
    trap ? trapped(level, board) : tape ? aligned(level, heads) : probing && guess === casePick();
  const nextProbe = () => level.probes.findIndex((_, i) => !history.some((h) => h.probe === i));

  function show(instant = false) {
    stage.show(scene(), 1, number, instant);
    if (trap) stage.mark(positions(level, board));
    else if (tape) stage.mark([level.targets[inspectIndex]], heads[inspectIndex]);
    else stage.mark(probing && guess >= 0 ? [guess] : []);
  }
  function summary() {
    const world = scene()
      .map((v, i) => letters[i] + ' ' + v.map((j, a) => ui.words().words[a][j]).join(' '))
      .join(', ');
    if (trap)
      return (
        world +
        ' · ' +
        positions(level, board)
          .map((j, i) => badges[i] + ' ' + letters[j])
          .join(' ')
      );
    if (tape)
      return (
        world +
        ' · ' +
        say('Head ', '夹爪 ') +
        letters[heads[inspectIndex]] +
        ' · ★ ' +
        letters[level.targets[inspectIndex]]
      );
    return world;
  }
  function note() {
    const state = phase();
    if (playhead >= 0)
      return playhead === 0
        ? say('Rewinding all belts…', '所有传送带回到起点……')
        : say('Step ', '第 ') +
            playhead +
            say(' of ', ' 步，共 ') +
            history.length +
            say(' · ', ' 步 · ') +
            command(level.commands[history[playhead - 1].button]);
    if (state === 'watch') return say('Watch the claw…', '看看小钳会抓哪一个……');
    if (trap) {
      if (state === 'won')
        return say(
          'The shortcuts failed together. You built a counterexample in ' + history.length + ' moves.',
          '两条捷径都失效了！你用 ' + history.length + ' 步造出了反例。',
        );
      return tasks[level.target][ui.zh() ? 1 : 0];
    }
    if (tape) {
      if (state === 'won')
        return say(
          'One program, ' + heads.length + ' perfect grabs. Select a belt to see its final position.',
          '同一段程序让 ' + heads.length + ' 个夹爪全部到位。点选传送带，查看它们的落点。',
        );
      if (state === 'lost')
        return say(
          'Belt ' +
            numbers[inspectIndex] +
            ' missed its star. Undo a command and check the other belts too.',
          '第 ' + numbers[inspectIndex] + ' 条传送带没对准星星。试着撤销一条指令，同时观察其他传送带。',
        );
      return say(
        'Move every claw to its own ★. A toy command moves only claws above a matching toy.',
        '让所有夹爪都对准各自的 ★。带条件的指令只对正下方玩具匹配的夹爪生效。',
      );
    }
    if (state === 'won')
      return say(
        'Solved! “' +
          ruleName(candidates[0]) +
          '” picked ' +
          letters[lastSlot] +
          '. Every observation fits.',
        '破案了！「' +
          ruleName(candidates[0]) +
          '」指向 ' +
          letters[lastSlot] +
          '，也能解释之前的每一次抓取。',
      );
    if (state === 'lost' && probing)
      return say(
        'You chose ' +
          letters[guess] +
          '. “' +
          ruleName(candidates[0]) +
          '” picks ' +
          letters[lastSlot] +
          '. Try the final prediction again.',
        '你选了 ' +
          letters[guess] +
          '，但「' +
          ruleName(candidates[0]) +
          '」指向 ' +
          letters[lastSlot] +
          '。可以重试最后一次预测。',
      );
    if (state === 'lost')
      return say(
        'Pip chose ' +
          letters[lastSlot] +
          '. ' +
          candidates.length +
          ' rules still fit. Try a test that splits them earlier.',
        '小钳抓了 ' +
          letters[lastSlot] +
          '，仍有 ' +
          candidates.length +
          ' 条规则成立。换一组更能区分它们的测试吧。',
      );
    if (state === 'evidence')
      return say(
        'Pip picked ' +
          letters[lastSlot] +
          '. ' +
          candidates.length +
          (candidates.length === 1
            ? ' rule survived. Predict one last grab.'
            : ' rules still fit. Pick another test.'),
        '小钳抓了 ' +
          letters[lastSlot] +
          '，还剩 ' +
          candidates.length +
          ' 条规则。' +
          (candidates.length === 1 ? '用它预测最后一次抓取。' : '再换个场景试试。'),
      );
    if (probing)
      return say(
        'Use the last rule on this unseen belt. Where will Pip reach?',
        '用剩下的唯一规则推理一下。换到这条新传送带，小钳会抓哪一格？',
      );
    return say(
      'Pick a test that splits the rules. Pip chooses the hardest group to tell apart. Leave one rule.',
      '选择能区分规则的测试。小钳会保留最难区分的一组，想办法让它只剩一条规则。',
    );
  }
  function legend() {
    if (tape)
      return say(
        '→ and ← wrap around. ↔ swaps two slots. Select a row to inspect it.',
        '左右移动首尾相连，↔ 交换两格。点选任意一行可切换视角。',
      );
    const ids = trap ? level.signals : level.suspects;
    if (probing && !terminal())
      return say('Choose A, B or C, then confirm.', '选择 A、B 或 C，再确认预测。');
    const lines = [];
    if (ids.some((id) => id >= 12 && id < 30))
      lines.push(say('Neighbours wrap A → B → C → A.', '左右邻格按 A → B → C → A 循环。'));
    if (ids.some((id) => id >= 30))
      lines.push(say('Flip swaps A and C. B stays put.', '镜像交换 A、C，B 不变。'));
    if (!lines.length)
      lines.push(
        trap
          ? say(
              '★ is the target. ① and ② follow the other rules.',
              '★ 是目标，① 和 ② 按各自的规则移动。',
            )
          : say('Each letter predicts a slot on this test.', '字母代表每条规则在当前测试里会选的格子。'),
      );
    return lines.join(' ');
  }

  function panel() {
    if (trap)
      return positions(level, board)
        .map(
          (slot, i) =>
            `<div class="signal"><b class="tag-${i}">${badges[i]}</b>${ruleName(level.signals[i])}<strong>${letters[slot]}</strong></div>`,
        )
        .join('');
    if (detect)
      return level.suspects
        .map((id) => {
          const alive = candidates.includes(id);
          const slot = probing && !terminal() ? '?' : letters[predict(scene(), id)];
          return `<div class="suspect ${alive ? '' : 'gone'} ${alive && candidates.length === 1 ? 'unique' : ''}"><span>${ruleName(id)}</span><b>${alive ? slot : '×'}</b></div>`;
        })
        .join('');
    return level.belts
      .map((idx, i) => {
        const ok = heads[i] === level.targets[i];
        const toys = worlds[idx]
          .map((v, j) => `<g transform="translate(${j * 172 + 90} 145) scale(.9)">${toy(v)}</g>`)
          .join('');
        const aria =
          numbers[i] +
          ' · ' +
          say('Head ', '夹爪 ') +
          letters[heads[i]] +
          ' · ★ ' +
          letters[level.targets[i]];
        return `<button class="rail ${ok ? 'aligned' : ''}" data-belt="${i}" aria-label="${aria}" aria-pressed="${inspectIndex === i}" ${locked() ? 'disabled' : ''}><b>${numbers[i]}</b><svg viewBox="0 0 526 166" aria-hidden="true"><rect x="${heads[i] * 172 + 6}" width="168" y="4" height="158" rx="32" fill="${ok ? '#81dfaf' : '#ffcf49'}"/>${toys}</svg><strong>${letters[heads[i]]} → ★${letters[level.targets[i]]}</strong>${icon(ok ? 'ok' : 'next')}</button>`;
      })
      .join('');
  }
  function op(i, caption, inner, axis, disabled, pressed = null) {
    return `<button data-op="${i}" data-key="${i + 1}" class="op ${highlight === i ? 'suggest' : ''}" data-axis="${axis}" aria-label="${caption}" title="${caption}" ${pressed == null ? '' : 'aria-pressed="' + pressed + '"'} ${disabled ? 'disabled' : ''}>${inner}</button>`;
  }
  function buttons() {
    const canEdit = phase() === 'edit';
    if (trap)
      return level.ops
        .map(([axis, pair], i) =>
          op(
            i,
            opDesc([axis, pair]),
            icon(toolIcon[axis]) +
              ui.words().ops[axis] +
              '<small>' +
              ['ABC→', 'A↔B', 'B↔C', 'A↔C'][pair] +
              '</small>',
            axis,
            !canEdit || !left(),
          ),
        )
        .join('');
    if (tape)
      return level.commands
        .map(([move, id], i) =>
          op(
            i,
            command([move, id]),
            `<span>${id == null ? say('All', '全部') : attr(id)}</span><strong>${arrows[move]}</strong>`,
            id == null ? 3 : Math.floor(id / 3),
            !canEdit || !left(),
          ),
        )
        .join('');
    if (probing)
      return [0, 1, 2]
        .map((i) => op(i, letters[i], letters[i], 0, phase() !== 'predict', guess === i))
        .join('');
    return level.probes
      .map((index, i) => {
        const tested = history.find((h) => h.probe === i);
        const title = say('Test ', '测试 ') + (i + 1);
        const mini = worlds[index]
          .map((v, j) => `<g transform="translate(${j * 155 + 81} 129) scale(.86)">${toy(v)}</g>`)
          .join('');
        return op(
          i,
          title,
          `<svg viewBox="0 0 470 144" aria-hidden="true">${mini}</svg><span>${title}${tested ? ' · ' + letters[tested.slot] : ''}</span>`,
          3,
          !canEdit || !!tested,
          probe === i,
        );
      })
      .join('');
  }
  function render() {
    const t = ui.words(),
      state = phase(),
      end = terminal();
    const focus = document.activeElement?.dataset;
    const result =
      state === 'won'
        ? say('Solved!', '挑战成功！')
        : state === 'lost'
          ? say('Try again', '再试一次')
          : null;
    $('#goal').textContent = result || (probing ? say('Final call', '最后的预测') : title());
    $('#mode').textContent = (
      end ? t[state] : locked() ? t.test : t.chapters[trap ? 1 : detect ? 2 : 3]
    ).toUpperCase();
    $('#brief').textContent = note();
    $('#hint').hidden = locked() || end || state === 'evidence';
    $('#legend').hidden = false;
    $('#legend').textContent = legend();
    $('#guess').textContent = trap
      ? say('Where the rules point', '规则指向')
      : detect
        ? say('Rules left', '剩余规则') + ' · ' + candidates.length + '/' + level.suspects.length
        : say('Belts aligned', '到位的夹爪') + ' · ' + countMatch() + '/' + heads.length;
    $('#rules').innerHTML = panel();
    $('#toolsTitle').textContent = trap
      ? say('Set the trap', '布置陷阱')
      : tape
        ? say('Commands', '添加指令')
        : probing
          ? say('Your prediction', '预测落点')
          : say('Test scenes', '选择测试');
    $('#moves').hidden = detect && probing;
    $('#moves').textContent = detect
      ? say(left() + ' left', '还可测试 ' + left() + ' 次')
      : t.left(left());
    $('#undo').hidden = detect;
    $('#undo').disabled = !history.length || state !== 'edit';
    $('#program').hidden = !tape;
    if (tape)
      $('#program').innerHTML = Array.from({ length: limit }, (_, i) => {
        const step = history[i];
        return step
          ? `<span class="block ${i + 1 === playhead ? 'reading' : ''}" data-num="${step.button}" title="${command(level.commands[step.button])}">${step.button + 1}</span>`
          : `<span class="block empty">·</span>`;
      }).join('');
    $('#ops').style.gridTemplateColumns =
      `repeat(${detect && !probing ? level.probes.length : 3},minmax(0,1fr))`;
    $('#ops').classList.toggle('scenes', detect && !probing);
    $('#ops').innerHTML = buttons();
    if (focus?.op != null) $(`[data-op="${focus.op}"]`)?.focus({ preventScroll: true });
    if (focus?.belt != null) $(`[data-belt="${focus.belt}"]`)?.focus({ preventScroll: true });
    $('#round').textContent = trap
      ? say('Moves', '步数') + ' ' + history.length + '/' + limit
      : tape
        ? say('Tape', '程序长度') + ' ' + history.length + '/' + limit
        : say('Tests', '测试') + ' ' + history.length + '/' + limit;
    let action = trap
      ? say('Check the trap', '检验陷阱')
      : tape
        ? say('Run all belts', '运行全部传送带')
        : say('Observe Pip', '观察抓取');
    if (state === 'evidence')
      action =
        candidates.length === 1 ? say('Final prediction', '进行预测') : say('Next test', '下一次测试');
    if (state === 'predict') action = say('Lock in', '确认预测');
    if (state === 'lost') action = detect ? t.again : say('Edit moves', '调整步骤');
    if (locked()) action = t.test;
    $('#submit').disabled = locked() || (state === 'predict' && guess === -1);
    $('#submit').innerHTML = icon(end ? 'undo' : locked() ? 'brain' : 'play') + action;
    const description = summary();
    $('#studio').setAttribute('aria-label', description);
    $('#announce').textContent = terminal() || state === 'evidence' ? note() : description;
  }
  function edit(i) {
    if (i < 0 || locked() || terminal() || phase() === 'evidence') return;
    if (detect) {
      if (probing) {
        if (i > 2) return;
        guess = i;
      } else {
        if (i >= level.probes.length || history.some((h) => h.probe === i)) return;
        probe = i;
      }
    } else {
      if (!left() || i > 2) return;
      history.push({ board, heads, button: i });
      if (trap) board = turn(board, level.ops[i]);
      else heads = execute(level, heads, i);
    }
    highlight = -1;
    tick();
    show();
    update();
  }
  function undo() {
    if (detect || !history.length || phase() !== 'edit') return;
    ({ board, heads } = history.pop());
    highlight = -1;
    tick();
    show();
    update();
  }
  function inspect(i) {
    if (!tape || locked()) return;
    stop();
    inspectIndex = i;
    show(true);
    update();
  }
  function hint() {
    const t = ui.words();
    if (detect) {
      if (probing) {
        highlight = casePick();
        toast(ruleName(candidates[0]) + ' → ' + letters[highlight]);
      } else {
        const advice = detective.search(candidates);
        highlight = advice.probe;
        toast(
          advice.depth > left()
            ? say('Too few tests. Restart and split earlier.', '剩余次数不够，重新开始试试别的场景。')
            : say('Inspect test ', '试试测试 ') + (highlight + 1),
        );
      }
    } else {
      const path = plan(level, trap ? board : heads, left());
      highlight = path?.[0] ?? -1;
      toast(
        !path
          ? t.tryUndo
          : !path.length
            ? say('Ready to check!', '可以检验了！')
            : t.use + (trap ? opDesc(level.ops[highlight]) : command(level.commands[highlight])),
      );
    }
    update();
  }
  function stop() {
    run?.abort();
    run = null;
  }
  async function grab(slot, face) {
    stop();
    run = new AbortController();
    const signal = run.signal;
    try {
      await stage.grab(scene(), slot, face, signal, () => tick(0.12, 650));
      return !signal.aborted;
    } catch (e) {
      if (signal.aborted) return false;
      throw e;
    }
  }
  async function replayTape() {
    if (!history.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    stop();
    run = new AbortController();
    const signal = run.signal;
    heads = level.heads;
    for (playhead = 0; playhead <= history.length; playhead++) {
      if (playhead > 0) {
        heads = execute(level, heads, history[playhead - 1].button);
        tick();
      }
      show(playhead === 0);
      update();
      await new Promise((done) => setTimeout(done, 395));
      if (signal.aborted) return false;
    }
    playhead = -1;
    return true;
  }
  async function submit() {
    if (locked() || phase() === 'won') return;
    tick();
    highlight = -1;
    if (phase() === 'lost') {
      stop();
      if (detect && !probing) {
        history.length = 0;
        probe = 0;
        candidates = level.suspects;
      }
      guess = -1;
      show(true);
      update(probing ? 'predict' : 'edit');
      return;
    }
    if (phase() === 'evidence') {
      stop();
      probing = candidates.length === 1;
      if (!probing) probe = nextProbe();
      show(true);
      update(probing ? 'predict' : 'edit');
      return;
    }
    if (probing && guess < 0) return;
    update('watch');
    if (detect && !probing) {
      const answer = detective.observe(candidates, probe);
      if (!(await grab(answer.slot, 'focus'))) return;
      lastSlot = answer.slot;
      candidates = answer.rules;
      history.push({ probe, slot: lastSlot });
      update(candidates.length > 1 && !left() ? 'lost' : 'evidence');
      return;
    }
    const win = allCorrect();
    if (tape) {
      if (!(await replayTape())) return;
      for (let i = 0; i < heads.length; i++) {
        stop();
        inspectIndex = i;
        show(true);
        update();
        const ok = heads[i] === level.targets[i];
        if (!(await grab(heads[i], ok ? 'happy' : 'oops'))) return;
        if (!ok) break;
      }
    } else {
      const [star, a, b] = trap ? positions(level, board) : [];
      lastSlot = detect ? casePick() : win ? star : a === star ? b : a;
      if (!(await grab(lastSlot, win ? 'happy' : 'oops'))) return;
    }
    update(win ? 'won' : 'lost');
  }
  function help() {
    const body = trap
      ? [
          say(
            '★ is the correct rule. ① and ② are shortcuts that initially pick the same toy. Rearrange the belt until the markers satisfy the mission.',
            '★ 是目标规则，① 和 ② 是一开始也能抓对的两条捷径。改变摆法，让标记满足本关要求。',
          ),
          say(
            'A neighbour wraps across the ends. For example, the right neighbour of C is A. A mirrored rule swaps A and C but keeps B.',
            '左右邻格首尾相连，比如 C 的右邻是 A。镜像规则把 A、C 对调，B 保持原位。',
          ),
          say(
            'ABC → cycles all three slots. A pair like A ↔ B exchanges only those slots.',
            'ABC → 表示循环轮换三格，A ↔ B 表示只对调两格。',
          ),
        ]
      : detect
        ? [
            say(
              'Select a test to preview each suspect’s prediction. Spend a test by observing Pip. Crossed-out rules can never return.',
              '先点选测试，预览每条规则会选择的格子。点击观察才消耗次数，排除过的规则不会回来。',
            ),
            say(
              'Pip keeps the group that needs the most tests to separate, breaking ties by group size, then A, B, C. All clues remain consistent.',
              '小钳会保留最难分辨的一组规则。难度相同时优先保留数量较多的组，再按 A、B、C 顺序选。所有证据始终一致。',
            ),
            say(
              'Arrows move one slot and wrap. Flip exchanges A and C. Once one rule survives, predict its choice on a new belt.',
              '左右邻格首尾相连，镜像交换 A 和 C。只剩一条规则后，预测它在新传送带上的选择。',
            ),
          ]
        : [
            say(
              'One button appends one instruction for all belts. The highlighted toy is below the claw. A star marks the destination. Tap a row to inspect its belt.',
              '每按一次按钮就给所有传送带追加一条指令。高亮玩具在夹爪下方，★ 是目的地。点选一行可放大对应的传送带。',
            ),
            say(
              'All moves every claw. A condition such as Cube only moves claws currently above cubes. Right from C wraps to A. A↔C exchanges the end slots and leaves B unchanged.',
              '「全部」作用于所有夹爪。「方块」只作用于当前停在方块上方的夹爪。从 C 向右会回到 A。A↔C 交换首尾两格，B 不动。',
            ),
            say(
              'The tape records button numbers in order. Test it when every belt lines up. The run stops at the first miss.',
              '程序条按顺序记录按钮编号。全部对准后再运行，遇到第一处错误会停下。',
            ),
          ];
    modal(
      title(),
      body.map((p) => '<p>' + p + '</p>').join('') +
        '<button class="action" id="ok">' +
        ui.words().ok +
        '</button>',
    );
    $('#ok').onclick = () => $('#dialog').close();
  }
  function score() {
    return [
      (phase() === 'won' ? '🟩 ' : '🟨 ') + title(),
      $('#toolsTitle').textContent + ' · ' + history.length + '/' + limit,
    ];
  }
  show(true);
  return { render, edit, undo, submit, stop, hint, inspect, help, score };
}
