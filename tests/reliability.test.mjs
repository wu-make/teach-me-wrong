import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve, lessons, turn, initial, teach, solve, worlds } from '../src/rules.js';
import { execute, investigator, plan } from '../src/challenges.js';
import { applyMoves, restore } from '../src/draft.js';
import { playback } from '../src/playback.js';

test('only real calendar dates open daily puzzles', () => {
  for (const id of ['d20250229', 'd20280230', 'd20260431', 'd20260001', 'd20261200', 'd20261302'])
    assert.equal(resolve(id), null);
  assert.ok(resolve('d20280229'));
});
test('draft restoration rejects malformed paths without trusting saved results', () => {
  const bad = [
    {},
    null,
    { moves: [-1] },
    { moves: [2.1] },
    { moves: [null] },
    { moves: ['1'] },
    { moves: Array(10).fill(2) },
  ];
  for (const id of ['l1', 'l7', 'l18', 'l24'])
    for (const d of bad) assert.equal(restore(resolve(id), d), null);
  assert.equal(restore(resolve('l13'), { moves: [2, 2] }), null);
  assert.equal(restore(resolve('l1'), { moves: [[1, 2, 0], [2]] }), null);
  assert.equal(restore(resolve('l4'), { moves: [[1, 0, 2]] }), null);
  assert.equal(restore(resolve('l24'), { moves: [0], active: 999 }).inspectIndex, 0);
});
test('all teaching chapters, blind links and daily puzzles resume per edit and demonstration', () => {
  for (const level of [...lessons, resolve('b1-01-pip'), resolve('d20261214')]) {
    const moves = [[]];
    let scene = level.start,
      rules = initial(level);
    for (const i of solve(level)) {
      if (i < 0) {
        rules = teach(rules, scene, level.goal);
        if (rules.length === 1) break;
        moves.push([]);
      } else {
        moves.at(-1).push(i);
        scene = turn(scene, level.ops[i]);
      }
      const loaded = restore(level, { moves });
      assert.deepEqual(loaded.scene, scene);
      assert.deepEqual(loaded.rules, rules);
      assert.deepEqual(applyMoves(level, loaded.examples.at(-1), moves.at(-1)), scene);
    }
  }
});
test('traps and programs resume every prefix, with a working undo stack', () => {
  for (const n of [7, 8, 9, 10, 11, 12, 19, 20, 21, 22, 23, 24]) {
    const l = resolve('l' + n);
    let s = l.heads ?? worlds[l.board];
    const moves = [];
    for (const i of plan(l, s, l.limit)) {
      moves.push(i);
      const loaded = restore(l, { moves });
      const prior = loaded.history.at(-1);
      assert.deepEqual(prior.heads ?? prior.board, s);
      s = l.heads ? execute(l, s, i) : turn(s, l.ops[i]);
      assert.deepEqual(loaded.heads ?? loaded.board, s);
    }
  }
});
test('deduction drafts reconstruct observations and the final prediction', () => {
  for (let n = 13; n <= 18; n++) {
    const l = resolve('l' + n),
      agent = investigator(l);
    let rules = l.suspects;
    const moves = [];
    while (rules.length > 1) {
      const probe = agent.search(rules).probe;
      moves.push(probe);
      rules = agent.observe(rules, probe).rules;
      const saved = restore(l, { moves, active: probe, guess: 1 });
      assert.deepEqual(saved.candidates, rules);
      assert.equal(saved.probing, rules.length === 1);
      assert.equal(saved.guess, saved.probing ? 1 : -1);
      if (!saved.probing) assert.ok(!moves.includes(saved.probe));
    }
  }
});
test('skip completes a pending visual, abort interrupts a pause, missing APIs fall back', async (t) => {
  const prior = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: false });
  t.after(() => {
    if (prior) globalThis.matchMedia = prior;
    else delete globalThis.matchMedia;
  });
  const clock = playback(),
    abort = new AbortController();
  const frames = [{ transform: 'translateY(0)' }, { transform: 'translateY(90px)' }];
  const node = { style: {} };
  await clock.move(node, frames, 100, abort.signal);
  assert.equal(node.style.transform, frames[1].transform);
  let finished = false;
  node.animate = () => ({
    finished: new Promise(() => {}),
    cancel() {
      finished = true;
    },
  });
  const animation = clock.move(node, frames, 4000, abort.signal);
  clock.skip();
  await animation;
  assert.equal(finished, true);
  clock.begin();
  assert.equal(clock.instant(), false);
  const pending = clock.wait(10000, abort.signal);
  abort.abort();
  await pending;
});
