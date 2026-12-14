// The new chapters all use the same 216 belts as the original lessons.
// Rules 0..8 point at an attribute, 9..11 at A/B/C. Higher groups
// select a neighbour or the reflection of an attribute's position.
import { worlds, turn } from './rules.js';

export function predict(scene, id) {
  if (id >= 9 && id < 12) return id - 9;
  const feature = id < 9 ? id : (id - 12) % 9;
  const pos = scene.findIndex((t) => t[Math.floor(feature / 3)] === feature % 3);
  if (id < 9) return pos;
  if (id < 21) return (pos + 1) % 3;
  if (id < 30) return (pos + 2) % 3;
  return 2 - pos;
}

export const positions = (level, board) => level.signals.map((id) => predict(board, id));

// Only 216 boards exist. Reuse transitions across search branches and rounds.
const boardKey = (board) => board.map((toy) => toy.join('')).join('');
const canonical = new Map(worlds.map((board) => [boardKey(board), board]));
const transitions = new WeakMap();
function shifted(board, op) {
  let moves = transitions.get(board);
  if (!moves) {
    moves = [];
    transitions.set(board, moves);
  }
  const index = op[0] * 4 + op[1];
  if (!moves[index]) {
    const next = turn(board, op);
    moves[index] = canonical.get(boardKey(next)) ?? next;
  }
  return moves[index];
}
export function advance(level, board, button, checkpoint = false) {
  let next = shifted(board, level.ops[button]);
  if (level.drift) {
    next = shifted(next, [3, 0]);
    if (level.drift < 0) next = shifted(next, [3, 0]);
  }
  if (level.via && !checkpoint) checkpoint = positions(level, next).join('') === level.via;
  return { board: next, checkpoint };
}
export function trapped(level, board, checkpoint = false) {
  if (level.via && !checkpoint) return false;
  const [star, a, b] = positions(level, board);
  if (level.lock) return [star, a, b].join('') === level.lock;
  switch (level.target) {
    case 'miss':
      return star !== a && star !== b;
    case 'pair':
      return a === b && a !== star;
    case 'split':
      return new Set([star, a, b]).size === 3;
    case 'ring':
      return a === (star + 1) % 3 && b === (a + 1) % 3;
    case 'mirror':
      return star === 1 && a === 0 && b === 2;
    case 'lock':
      return star === 0 && a === 2 && b === 1;
  }
}

// A probe separates rules by the slot they predict. The opponent chooses
// a branch with maximum remaining decision-tree depth, then maximum size.
// Every observation stays consistent with all previous observations.
export function groups(ruleIds, scene, sensor) {
  const bins = [[], [], []];
  ruleIds.forEach((id) => {
    const slot = predict(scene, id);
    bins[sensor == null ? slot : Number(slot === sensor)].push(id);
  });
  return bins;
}
export function investigator(level) {
  const cache = new Map();
  function search(rules, from = 0) {
    if (rules.length === 1) return { depth: 0, probe: -1 };
    const key = from + '/' + rules.join(',');
    if (cache.has(key)) return cache.get(key);
    let best = { depth: Infinity, probe: -1 };
    level.probes.forEach((index, probe) => {
      if (probe < from) return;
      const parts = groups(rules, worlds[index], level.sensors?.[probe]).filter((p) => p.length);
      if (parts.length <= 1) return;
      const depth = 1 + Math.max(...parts.map((p) => search(p, level.oneWay ? probe + 1 : 0).depth));
      if (depth < best.depth) best = { depth, probe };
    });
    cache.set(key, best);
    return best;
  }
  function observe(rules, probe) {
    const from = level.oneWay ? probe + 1 : 0;
    return groups(rules, worlds[level.probes[probe]], level.sensors?.[probe])
      .map((part, i) => ({ rules: part, slot: i }))
      .filter((b) => b.rules.length)
      .sort(
        (a, b) =>
          search(b.rules, from).depth - search(a.rules, from).depth ||
          b.rules.length - a.rules.length ||
          a.slot - b.slot,
      )[0];
  }
  return { search, observe };
}

// One instruction reads the toy directly under each head BEFORE stepping.
// Each belt has its own head. All heads receive exactly the same tape.
export function execute(level, heads, button, step = 0) {
  const [move, condition] = level.commands[button];
  return heads.map((pos, i) => {
    if (level.tempo === i && step % 2 === 1) return pos;
    if (condition != null && predict(worlds[level.belts[i]], condition) !== pos) return pos;
    const op =
      level.reverse === i
        ? { left: 'right', right: 'left', gate: 'fork', fork: 'gate', mirror: 'mirror' }[move]
        : move;
    if (op === 'mirror') return 2 - pos;
    if (op === 'gate') return [1, 0, 2][pos];
    if (op === 'fork') return [0, 2, 1][pos];
    return (pos + (op === 'right' ? 1 : 2)) % 3;
  });
}
export const aligned = (level, heads) => heads.every((v, i) => v === level.targets[i]);
export function plan(level, state, remaining, { checkpoint = false, step = 0 } = {}) {
  const trap = level.mode === 'trap',
    queue = [[state, [], checkpoint]],
    seen = [new Set(), new Set()];
  for (let i = 0; i < queue.length; i++) {
    const [at, path, passed] = queue[i];
    const time = step + path.length;
    const visited = seen[trap ? Number(passed) : level.tempo != null ? time % 2 : 0];
    const key = trap ? at : at.join('');
    if (visited.has(key)) continue;
    visited.add(key);
    if (trap ? trapped(level, at, passed) : aligned(level, at)) return path;
    if (path.length >= remaining) continue;
    for (let button = 0; button < 3; button++) {
      if (trap) {
        const next = advance(level, at, button, passed);
        queue.push([next.board, [...path, button], next.checkpoint]);
      } else queue.push([execute(level, at, button, time), [...path, button], false]);
    }
  }
  return null;
}
