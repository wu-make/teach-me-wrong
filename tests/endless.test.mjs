import assert from 'node:assert/strict';
import test from 'node:test';
import { campaign, worlds, solve, turn } from '../src/rules.js';
import { investigator, aligned, trapped, execute, plan, predict, positions } from '../src/challenges.js';
import { restore } from '../src/draft.js';
import { grade, makeAttempt, par, starCount } from '../src/rating.js';
import { route, generate, puzzle, reserve, verify, newRoute } from '../src/endless.js';

const variants = ['case', 'drift', 'relay', 'reverse', 'scan', 'tempo'];
test('Campaign pars count edits only, tests in Detective, and instructions in Code Lab', () => {
  assert.deepEqual(
    campaign.map(par),
    [3, 3, 3, 3, 3, 3, 2, 3, 4, 4, 5, 6, 2, 2, 2, 3, 3, 3, 3, 4, 5, 6, 7, 8],
  );
  for (const level of campaign.slice(0, 6)) {
    assert.equal(solve(level).filter((i) => i >= 0).length, par(level));
  }
});
test('Stars are independent, with no refunds for undo, missed guesses or reloads', () => {
  const attempt = makeAttempt(campaign[0], { moves: [[1, 2, 0]], used: -1 });
  assert.equal(attempt.used, 3);
  assert.equal(grade(attempt), 3);
  assert.equal(grade({ ...attempt, hinted: true }), 2);
  assert.equal(grade({ ...attempt, misses: 1 }), 2);
  assert.equal(grade({ ...attempt, used: 4 }), 2);
  assert.equal(grade({ ...attempt, hinted: true, misses: 1 }), 1);
  assert.equal(grade(makeAttempt(campaign[0], { moves: [[]], used: 4, hinted: true })), 1);
  assert.deepEqual(
    ['', null, '-1', 1.2, '4', NaN, '1', '2', '3'].map(starCount),
    [0, 0, 0, 0, 0, 0, 1, 2, 3],
  );
});
test('Routes are stable, unbounded by safe integer size and rotate the controls', () => {
  for (const bad of [
    'e1-0abc1234-0',
    'e1-0abc1234-03',
    'e1-0abc1234-1.5',
    'e1-3abc1234-1',
    'e2-0abc1234-1',
    'e1-x-4',
  ])
    assert.equal(puzzle(bad), null);
  assert.equal(route('e1-0abc1234-9007199254740992').next, 'e1-0abc1234-9007199254740993');
  for (const tier of [0, 1, 2]) {
    let run = route(newRoute(tier)),
      prev;
    for (let sector = 0; sector < 25; sector++) {
      const batch = [];
      for (let i = 0; i < 6; i++) {
        assert.equal(run.index, i);
        assert.equal(run.tier, Math.min(2, tier + sector));
        const family = { case: 0, scan: 0, drift: 1, relay: 1, reverse: 2, tempo: 2 }[run.variant];
        assert.notEqual(prev, family);
        prev = family;
        batch.push(run.variant);
        run = route(run.next);
      }
      assert.deepEqual(batch.sort(), variants);
    }
  }
  for (let i = 1; i <= 18; i++) {
    const code = 'e1-0abc1234-' + i;
    assert.deepEqual(puzzle(code), generate(route(code)));
  }
});
test('Every reserve has a replayable solution at all three difficulties', () => {
  for (const v of variants)
    for (let tier = 0; tier < 3; tier++) {
      const l = reserve(v, tier);
      assert.ok(l && l.variant === v && verify(l));
    }
});

// Check every possible observation along the optimal strategy, including the
// branches that Pip's tie-break would not have selected.
function explore(l, agent, rules, from, left) {
  if (rules.length === 1) return;
  const { probe } = agent.search(rules, from);
  assert.ok(left > 0 && probe >= from);
  const parts = [[], [], []];
  for (const id of rules) {
    const slot = predict(worlds[l.probes[probe]], id);
    parts[l.sensors ? Number(slot === l.sensors[probe]) : slot].push(id);
  }
  for (const part of parts) if (part.length) explore(l, agent, part, l.oneWay ? probe + 1 : 0, left - 1);
}
function play(l) {
  if (l.mode === 'case') {
    const agent = investigator(l),
      moves = [];
    explore(l, agent, l.suspects, 0, l.par);
    let rules = l.suspects,
      from = 0;
    while (rules.length > 1) {
      const { probe } = agent.search(rules, from);
      assert.ok(probe >= from && !moves.includes(probe));
      moves.push(probe);
      rules = agent.observe(rules, probe).rules;
      if (l.oneWay) from = probe + 1;
    }
    assert.equal(moves.length, l.par);
    const draft = restore(l, { moves, guess: predict(worlds[l.final], rules[0]) });
    assert.ok(draft.probing && draft.guess >= 0);
    if (l.oneWay) assert.equal(restore(l, { moves: [2, 0] }), null);
    return;
  }
  const initial = l.heads ?? worlds[l.board];
  const moves = plan(l, initial, l.limit);
  assert.equal(moves.length, l.par);
  assert.equal(plan(l, initial, l.par - 1), null);
  const draft = restore(l, { moves });
  if (l.mode === 'trap') {
    let board = initial,
      passed = false;
    for (const i of moves) {
      board = turn(board, l.ops[i]);
      if (l.drift)
        board = l.drift === 1 ? [board[2], board[0], board[1]] : [board[1], board[2], board[0]];
      if (l.via === positions(l, board).join('')) passed = true;
    }
    assert.deepEqual(board, draft.board);
    assert.equal(passed, draft.checkpoint);
    assert.ok(trapped(l, board, passed));
    if (l.via) assert.equal(trapped(l, board, false), false);
  } else {
    assert.ok(aligned(l, draft.heads));
    const plain = { ...l, reverse: undefined, tempo: undefined };
    assert.ok(
      !aligned(
        l,
        moves.reduce((s, b, i) => execute(plain, s, b, i), initial),
      ),
    );
  }
  const split = Math.floor(moves.length / 2);
  const middle = restore(l, { moves: moves.slice(0, split) });
  assert.equal(
    plan(l, middle.heads ?? middle.board, l.limit - split, {
      checkpoint: middle.checkpoint,
      step: split,
    }).length,
    l.par - split,
  );
}
test('3,600 generated rounds are distinct in this sample and can earn three stars', () => {
  const seen = new Set();
  for (let tier = 0; tier <= 2; tier++)
    for (let n = 0; n < 200; n++)
      for (let i = 1; i <= 6; i++) {
        const code = `e1-${tier}test00${n}-${i}`,
          run = route(code),
          l = generate(run);
        assert.ok(l && l.variant === run.variant, code);
        assert.ok(l.par >= 2 && l.par <= l.limit && (tier !== 2 || l.limit === l.par), code);
        const key = JSON.stringify(l);
        assert.ok(!seen.has(key), code);
        seen.add(key);
        play(l);
      }
  assert.equal(seen.size, 3600);
});
