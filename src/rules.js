import { extra } from './levels.js';
// A scene is a row of three toys. Every attribute is a permutation of 0, 1, 2.
// That makes every hypothesis a total function: it always picks exactly one toy.
export const SHAPE = 0,
  COLOR = 1,
  PRINT = 2,
  SLOT = 3;
export const axes = [SHAPE, COLOR, PRINT, SLOT];
const permutations = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];
const make = (a, b, c) => a.map((v, i) => [v, b[i], c[i]]);
const all = permutations.flatMap((a) =>
  permutations.flatMap((b) => permutations.map((c) => make(a, b, c))),
);
const original = all[0];
export const worlds = all;
export const same = (a, b) => a.every((v, i) => v.every((f, j) => f === b[i][j]));
export const pick = (scene, [axis, value]) =>
  axis === SLOT ? value : scene.findIndex((toy) => toy[axis] === value);
export function initial(level) {
  const i = pick(level.start, level.goal);
  return [...level.start[i], i].map((v, axis) => [axis, v]);
}

export function teach(rules, scene, goal) {
  const answer = pick(scene, goal);
  return rules.filter((rule) => pick(scene, rule) === answer);
}

// 0 rotates all three slots. The other operations swap AB, BC, or AC.
export const maps = [
  [2, 0, 1],
  [1, 0, 2],
  [0, 2, 1],
  [2, 1, 0],
];
export function turn(scene, [axis, swap]) {
  const order = maps[swap];
  return order.map((source, i) =>
    axis === SLOT ? scene[source] : scene[i].map((x, j) => (j === axis ? scene[source][j] : x)),
  );
}

// Minimize visible changes. Prefer counterexamples on which more surviving
// distractors agree with each other but disagree with the teacher.
export function exam(rules, scene, goal) {
  let best = Infinity,
    result;
  for (const world of all) {
    const correct = pick(world, goal);
    const mistakes = rules.filter((rule) => pick(world, rule) !== correct);
    if (rules.length > 1 && !mistakes.length) continue;
    const changes = world.reduce((n, toy, i) => n + toy.filter((v, j) => v !== scene[i][j]).length, 0);
    if (rules.length === 1 && (changes < 4 || correct === pick(scene, goal))) continue;
    const score = changes * 10 - mistakes.length;
    if (score >= best) continue;
    const rule = mistakes[0] ?? goal;
    best = score;
    result = { world, rule, correct, chosen: pick(world, rule) };
  }
  return result;
}

// Breadth-first search over both edits and demonstrations. An entry of -1 is
// a lesson boundary. Only useful demonstrations need to be expanded.
export function solve(
  level,
  scene = level.start,
  rules = initial(level),
  left = level.limit,
  demos = level.demos,
) {
  const queue = [[scene, rules, left, demos, []]],
    seen = new Set();
  for (let k = 0; k < queue.length; k++) {
    const [s, r, m, d, path] = queue[k];
    const id = s.flat().join('') + ':' + r.map((x) => x[0]).join('') + ':' + m + ':' + d;
    if (seen.has(id)) continue;
    seen.add(id);
    const after = teach(r, s, level.goal);
    if (after.length === 1) return [...path, -1];
    if (d > 1 && after.length < r.length) queue.push([s, after, level.limit, d - 1, [...path, -1]]);
    if (m > 0) level.ops.forEach((op, i) => queue.push([turn(s, op), r, m - 1, d, [...path, i]]));
  }
  return null;
}

const lesson = (goal, ops, limit, demos = 1, start = original) => ({ goal, ops, limit, demos, start });
export const lessons = [
  lesson(
    [SHAPE, 1],
    [
      [SLOT, 0],
      [COLOR, 0],
      [PRINT, 0],
    ],
    3,
  ),
  lesson(
    [COLOR, 0],
    [
      [SLOT, 1],
      [SHAPE, 2],
      [PRINT, 3],
    ],
    4,
    1,
    make([2, 0, 1], [0, 2, 1], [1, 0, 2]),
  ),
  lesson(
    [PRINT, 2],
    [
      [COLOR, 2],
      [SLOT, 3],
      [SHAPE, 1],
    ],
    4,
    1,
    make([1, 2, 0], [2, 0, 1], [1, 0, 2]),
  ),
  lesson(
    [SHAPE, 0],
    [
      [PRINT, 2],
      [COLOR, 3],
      [SLOT, 1],
    ],
    2,
    2,
    make([0, 2, 1], [1, 2, 0], [2, 1, 0]),
  ),
  lesson(
    [COLOR, 2],
    [
      [SHAPE, 1],
      [SLOT, 0],
      [PRINT, 3],
    ],
    2,
    2,
    make([2, 1, 0], [1, 0, 2], [0, 2, 1]),
  ),
  lesson(
    [PRINT, 1],
    [
      [SHAPE, 3],
      [COLOR, 3],
      [SLOT, 0],
    ],
    2,
    2,
    make([1, 0, 2], [0, 2, 1], [2, 1, 0]),
  ),
];

export const campaign = [...lessons, ...extra];
// Keep this sequence stable. A v1 challenge URL must describe the same puzzle
// in both languages, offline, and on a different device.
function random(seed) {
  let x = 2166136261;
  for (const c of seed) x = Math.imul(x ^ c.charCodeAt(0), 16777619);
  return (n) => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0;
    return Math.floor((x / 4294967296) * n);
  };
}
export function challenge(seed, axis, value) {
  const rand = random('pip-1:' + seed);
  const goal = [axis ?? rand(3), value ?? rand(3)];
  const start = all[rand(all.length)];
  const traits = axes.filter((a) => a !== goal[0]);
  for (let i = 0; i < 12; i++) {
    const ops = traits.map((a) => [a, a === SLOT ? rand(4) : 1 + rand(3)]);
    const level = lesson(goal, ops, 2, 2, start);
    if (solve(level)) return level;
  }
  return lesson(
    goal,
    traits.map((a) => [a, 0]),
    2,
    2,
    start,
  );
}
export function dayCode(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('');
}
export function resolve(code) {
  if (/^l[1-9]\d?$/.test(code)) return campaign[Number(code.slice(1)) - 1] ?? null;
  if (/^d\d{8}$/.test(code)) {
    const day = new Date(
      Number(code.slice(1, 5)),
      Number(code.slice(5, 7)) - 1,
      Number(code.slice(7)),
      12,
    );
    return 'd' + dayCode(day) === code ? challenge(code) : null;
  }
  const m = /^[vb]1-([0-2])([0-2])-([a-z0-9]{1,8})$/.exec(code);
  return m ? challenge(m[3], Number(m[1]), Number(m[2])) : null;
}
