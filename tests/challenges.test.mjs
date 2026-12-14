import assert from 'node:assert/strict';
import { test } from 'node:test';
import { campaign, worlds, resolve, turn } from '../src/rules.js';
import {
  positions,
  plan,
  execute,
  aligned,
  trapped,
  predict,
  investigator,
  groups,
} from '../src/challenges.js';

test('all campaign links round-trip; legacy blind links keep the original deal', () => {
  assert.equal(campaign.length, 24);
  campaign.forEach((level, i) => assert.equal(resolve('l' + (i + 1)), level));
  assert.deepEqual(resolve('b1-01-pip'), {
    goal: [0, 1],
    start: [
      [0, 1, 1],
      [1, 2, 2],
      [2, 0, 0],
    ],
    ops: [
      [1, 3],
      [2, 1],
      [3, 2],
    ],
    demos: 2,
    limit: 2,
  });
});
test('both neighbour directions wrap. The mirror leaves the centre fixed', () => {
  for (const world of worlds)
    for (let f = 0; f < 9; f++) {
      const pos = predict(world, f);
      assert.equal(world[pos][Math.floor(f / 3)], f % 3);
      assert.equal(predict(world, 12 + f), (pos + 1) % 3);
      assert.equal(predict(world, 21 + f), (pos + 2) % 3);
      assert.equal(predict(world, 30 + f), 2 - pos);
    }
});
test('six different traps start in agreement and end in the requested arrangement', () => {
  const targets = new Set();
  for (const l of campaign.filter((l) => l.mode === 'trap')) {
    const initial = worlds[l.board];
    targets.add(l.target);
    assert.equal(new Set(positions(l, initial)).size, 1);
    const path = plan(l, initial, l.limit);
    assert.equal(path.length, l.limit);
    assert.equal(plan(l, initial, l.limit - 1), null);
    const end = path.reduce((w, b) => turn(w, l.ops[b]), initial);
    assert.ok(trapped(l, end));
    const [star, a, b] = positions(l, end);
    assert.notEqual(star, a);
    assert.notEqual(star, b);
    if (l.target === 'pair') assert.equal(a, b);
    if (l.target === 'split') assert.notEqual(a, b);
    if (l.target === 'ring') assert.deepEqual([a, b], [(star + 1) % 3, (star + 2) % 3]);
    if (l.target === 'mirror') assert.deepEqual([a, star, b], [0, 1, 2]);
    if (l.target === 'lock') assert.deepEqual([star, b, a], [0, 1, 2]);
  }
  assert.equal(targets.size, 6);
});

test('the best question wins against every possible answer. Wrong questions cost real turns', () => {
  for (const l of campaign.filter((l) => l.mode === 'case')) {
    const agent = investigator(l);
    assert.equal(agent.search(l.suspects).depth, l.limit);
    assert.ok(!l.probes.includes(l.final));
    assert.ok(
      l.probes.some((_, i) => agent.search(agent.observe(l.suspects, i).rules).depth >= l.limit),
    );
    const visit = (rules, n, history) => {
      if (rules.length === 1) {
        for (const [scene, slot] of history) assert.equal(predict(scene, rules[0]), slot);
        return;
      }
      assert.ok(n > 0);
      const { probe } = agent.search(rules);
      const scene = worlds[l.probes[probe]];
      groups(rules, scene).forEach((bin, i) => {
        if (bin.length) visit(bin, n - 1, [...history, [scene, i]]);
      });
    };
    visit(l.suspects, l.limit, []);
    function tryAll(rules, left, used) {
      if (left === 0 || rules.length === 1) return;
      const depths = l.probes.map((_, i) => agent.search(agent.observe(rules, i).rules).depth);
      l.probes.forEach((idx, i) => {
        if (used.includes(i)) return;
        const answer = agent.observe(rules, i);
        assert.deepEqual(
          answer.rules,
          rules.filter((id) => predict(worlds[idx], id) === answer.slot),
        );
        assert.ok(answer.rules.length > 0);
        if (i === agent.search(rules).probe) assert.equal(depths[i], Math.min(...depths));
        tryAll(answer.rules, left - 1, [...used, i]);
      });
    }
    tryAll(l.suspects, l.limit, []);
  }
});
test('all six tape lengths are minimal, verified by enumerating every program up to budget', () => {
  for (const l of campaign.filter((l) => l.mode === 'tape')) {
    const path = plan(l, l.heads, l.limit);
    assert.equal(path.length, l.limit);
    assert.equal(new Set(path).size, 3);
    assert.deepEqual(
      path.reduce((h, i) => execute(l, h, i), l.heads),
      l.targets,
    );
    let solutions = 0;
    function visit(heads, depth) {
      if (aligned(l, heads)) {
        assert.equal(depth, l.limit);
        solutions++;
      }
      if (depth === l.limit) return;
      for (let i = 0; i < 3; i++) visit(execute(l, heads, i), depth + 1);
    }
    visit(l.heads, 0);
    assert.ok(solutions > 0);
  }
});
test('conditional moves read each belt independently', () => {
  const l = {
    belts: [0, 215, 0],
    commands: [['right', 0], ['left', 2], ['mirror'], ['fork'], ['gate']],
  };
  assert.deepEqual(execute(l, [0, 0, 1], 0), [1, 0, 1]);
  assert.deepEqual(execute(l, [0, 0, 2], 1), [0, 2, 1]);
  assert.deepEqual(execute(l, [0, 1, 2], 2), [2, 1, 0]);
  assert.deepEqual(execute(l, [0, 1, 2], 3), [0, 2, 1]);
  assert.deepEqual(execute(l, [0, 1, 2], 4), [1, 0, 2]);
});
