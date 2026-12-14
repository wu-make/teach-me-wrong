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
export function trapped(level, board) {
  const [star, a, b] = positions(level, board);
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
export function groups(ruleIds, scene) {
  const bins = [[], [], []];
  ruleIds.forEach((id) => bins[predict(scene, id)].push(id));
  return bins;
}
export function investigator(level) {
  const cache = new Map();
  function search(rules) {
    if (rules.length === 1) return { depth: 0, probe: -1 };
    const key = rules.join(',');
    if (cache.has(key)) return cache.get(key);
    let best = { depth: Infinity, probe: -1 };
    level.probes.forEach((index, probe) => {
      const parts = groups(rules, worlds[index]).filter((p) => p.length);
      if (parts.length <= 1) return;
      const depth = 1 + Math.max(...parts.map((p) => search(p).depth));
      if (depth < best.depth) best = { depth, probe };
    });
    cache.set(key, best);
    return best;
  }
  function observe(rules, probe) {
    return groups(rules, worlds[level.probes[probe]])
      .map((part, i) => ({ rules: part, slot: i }))
      .filter((b) => b.rules.length)
      .sort(
        (a, b) =>
          search(b.rules).depth - search(a.rules).depth ||
          b.rules.length - a.rules.length ||
          a.slot - b.slot,
      )[0];
  }
  return { search, observe };
}

// One instruction reads the toy directly under each head BEFORE stepping.
// Each belt has its own head. All heads receive exactly the same tape.
export function execute(level, heads, button) {
  const [move, condition] = level.commands[button];
  return heads.map((pos, i) => {
    if (condition != null && predict(worlds[level.belts[i]], condition) !== pos) return pos;
    if (move === 'mirror') return 2 - pos;
    if (move === 'gate') return [1, 0, 2][pos];
    if (move === 'fork') return [0, 2, 1][pos];
    return (pos + (move === 'right' ? 1 : 2)) % 3;
  });
}
export const aligned = (level, heads) => heads.every((v, i) => v === level.targets[i]);
export function plan(level, state, remaining) {
  const trap = level.mode === 'trap',
    queue = [[state, []]],
    seen = new Set();
  for (let i = 0; i < queue.length; i++) {
    const [at, path] = queue[i];
    if (trap ? trapped(level, at) : aligned(level, at)) return path;
    const key = at.flat().join('');
    if (path.length >= remaining || seen.has(key)) continue;
    seen.add(key);
    for (let button = 0; button < 3; button++) {
      const next = trap ? turn(at, level.ops[button]) : execute(level, at, button);
      queue.push([next, [...path, button]]);
    }
  }
  return null;
}
