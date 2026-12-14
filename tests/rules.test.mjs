import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  lessons,
  turn,
  teach,
  exam,
  initial,
  solve,
  pick,
  worlds,
  resolve,
  challenge,
  dayCode,
} from '../src/rules.js';

function valid(w) {
  for (let a = 0; a < 3; a++)
    assert.equal(
      w
        .map((row) => row[a])
        .sort()
        .join(''),
      '012',
    );
}

function play(level) {
  const path = solve(level);
  assert.ok(path, 'No solution: ' + JSON.stringify(level));
  let w = level.start,
    r = initial(level),
    m = 0,
    d = 0;
  for (const step of path) {
    if (step === -1) {
      assert.ok(++d <= level.demos);
      assert.ok(m > 0);
      r = teach(r, w, level.goal);
      assert.ok(r.some((x) => x[0] === level.goal[0]));
      m = 0;
    } else {
      assert.ok(++m <= level.limit);
      w = turn(w, level.ops[step]);
      valid(w);
    }
  }
  assert.deepEqual(r, [level.goal]);
  return path;
}

test('216 unique scenes, all 16 controls preserve every permutation', () => {
  assert.equal(worlds.length, 216);
  assert.equal(new Set(worlds.map((w) => w.flat().join(''))).size, 216);
  for (const w of worlds) {
    valid(w);
    for (let axis = 0; axis < 4; axis++)
      for (let pair = 0; pair < 4; pair++) {
        const op = [axis, pair],
          next = turn(w, op);
        valid(next);
        assert.notDeepEqual(next, w);
        assert.deepEqual(turn(pair ? next : turn(next, op), op), w);
      }
  }
});

test('every campaign puzzle has a playable solution within both budgets', () => {
  for (const level of lessons) {
    const solution = play(level);
    assert.equal(solution.filter((x) => x === -1).length, level.demos);
  }
  assert.equal(solve(lessons[0], lessons[0].start, initial(lessons[0]), 1), null);
});

test('for every possible lesson example, each surviving shortcut has a real counterexample', () => {
  let cases = 0;
  for (const level of lessons) {
    for (const scene of worlds) {
      const r = teach(initial(level), scene, level.goal);
      for (const rule of r) assert.equal(pick(scene, rule), pick(scene, level.goal));
      assert.deepEqual(teach(r, scene, level.goal), r);
      const test = exam(r, scene, level.goal);
      valid(test.world);
      assert.ok(r.some((x) => x[0] === test.rule[0]));
      assert.equal(pick(test.world, test.rule), test.chosen);
      assert.equal(pick(test.world, level.goal), test.correct);
      assert.equal(test.correct === test.chosen, r.length === 1);
      if (r.length > 1) assert.notDeepEqual(test.world, level.start);
      else assert.notDeepEqual(test.world, scene);
      cases++;
    }
  }
  assert.equal(cases, 1296);
});

test('all days of a leap year reproduce and solve across dates', () => {
  for (let d = 1; d <= 366; d++) {
    const id = 'd' + dayCode(new Date(2028, 0, d));
    const level = resolve(id);
    assert.deepEqual(level, resolve(id));
    play(level);
  }
  assert.equal(dayCode(new Date(2028, 1, 29)), '20280229');
});

test('all nine friend goals solve in normal and blind mode with the same deal', () => {
  for (let n = 0; n < 40; n++)
    for (let axis = 0; axis < 3; axis++)
      for (let v = 0; v < 3; v++) {
        const key = '1-' + axis + v + '-' + n;
        const level = resolve('v' + key);
        assert.deepEqual(level.goal, [axis, v]);
        assert.deepEqual(level, resolve('b' + key));
        assert.deepEqual(level, challenge(String(n), axis, v));
        play(level);
      }
  for (const code of [
    'l0',
    'l25',
    'l01',
    'l100',
    'l1junk',
    '?',
    'd-',
    'v1-33-a',
    'b1-21-@',
    'v1-01-123456789',
  ])
    assert.equal(resolve(code), null);
});
