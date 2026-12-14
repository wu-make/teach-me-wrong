import { worlds, resolve } from './rules.js';
import {
  advance,
  aligned,
  execute,
  investigator,
  plan,
  positions,
  predict,
  trapped,
} from './challenges.js';

// Route v1: tier + route key + 1-based round. A round never depends on
// language, the day, player performance or the order in which links are opened.
const names = {
  drift: ['Moving floor', '移动地板'],
  relay: ['Double lock', '双重机关'],
  case: ['One-way trail', '单向追踪'],
  scan: ['One-bit witness', '盲区探测'],
  reverse: ['Mirror drive', '反向驱动'],
  tempo: ['Half speed', '隔拍行动'],
};
const families = [
  ['drift', 'relay'],
  ['case', 'scan'],
  ['reverse', 'tempo'],
];
const orders = ['012', '021', '102', '120', '201', '210'];
function random(key) {
  let seed = 2166136261;
  for (const c of key) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return (n) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), seed | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return Math.floor((((x ^ (x >>> 14)) >>> 0) / 4294967296) * n);
  };
}
function shuffle(r, values) {
  const list = values.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = r(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
function sample(r, size, count) {
  const values = [];
  for (let j = 0; j < count; j++) {
    let i = r(size - j);
    for (const used of values.slice().sort((a, b) => a - b)) if (used <= i) i++;
    values.push(i);
  }
  return values;
}
export function route(code) {
  const m = /^e1-([0-2][a-z0-9]{6,10})-([1-9][0-9]*)$/.exec(code);
  if (!m) return null;
  const key = m[1],
    n = BigInt(m[2]),
    sector = (n - 1n) / 6n,
    index = Number((n - 1n) % 6n);
  const tier = Math.min(2, Number(key[0]) + Number(sector));
  const r = random('deck/' + key + '/' + sector);
  const [a, b, c] = shuffle(random(key), families);
  const [first, second, third] = [a, b, c].map((pair) => shuffle(r, pair));
  // Every six rounds contain all variants. Consecutive rounds, including
  // the two sides of a sector boundary, never share the same controls.
  const variants = r(2)
    ? [first[0], second[0], third[0], second[1], first[1], third[1]]
    : [first[0], third[0], second[0], third[1], first[1], second[1]];
  return {
    code,
    key,
    n: n.toString(),
    index,
    tier,
    variant: variants[index],
    next: 'e1-' + key + '-' + (n + 1n),
  };
}
export function newRoute(tier = 0) {
  const key = crypto.getRandomValues(new Uint32Array(1))[0].toString(36).padStart(7, '0');
  return 'e1-' + tier + key + '-1';
}

function trapCandidate(r, kind, tier) {
  const board = r(216),
    slot = r(3);
  const signals = shuffle(r, [0, 1, 2]).map((axis) => {
    const family = r(tier === 0 ? 3 : 4);
    const pos = [slot, (slot + 2) % 3, (slot + 1) % 3, 2 - slot][family];
    return [0, 12, 21, 30][family] + axis * 3 + worlds[board][pos][axis];
  });
  const axes = sample(r, 3, 2);
  const ops = shuffle(r, [
    [3, r(4)],
    [axes[0], r(4)],
    [axes[1], r(4)],
  ]);
  const [lock, via] = shuffle(r, orders);
  const level = { mode: 'trap', board, signals, ops, lock };
  if (kind === 'relay') level.via = via;
  else level.drift = r(2) ? 1 : -1;
  const path = plan(level, worlds[board], kind === 'relay' ? 8 : 6);
  if (!path || path.length < 3 || new Set(path).size < 2) return;
  if (level.drift) {
    const fixed = { ...level, drift: 0 };
    if (
      trapped(
        fixed,
        path.reduce((s, b) => advance(fixed, s, b).board, worlds[board]),
      )
    )
      return;
  }
  return { ...level, par: path.length };
}
function caseCandidate(r, kind, tier) {
  const size = (kind === 'scan' ? 4 : 5) + tier + r(2);
  const [final, ...probes] = sample(r, 216, 5);
  const sensors = kind === 'scan' ? probes.map(() => r(3)) : undefined;
  const suspects = [],
    seen = new Set();
  // Distinct signatures mean at least one test can separate any pair.
  for (const id of shuffle(
    r,
    Array.from({ length: 39 }, (_, i) => i),
  )) {
    const signature = probes
      .map((index, i) => {
        const slot = predict(worlds[index], id);
        return sensors ? Number(slot === sensors[i]) : slot;
      })
      .join('');
    if (seen.has(signature)) continue;
    suspects.push(id);
    seen.add(signature);
    if (suspects.length === size) break;
  }
  if (suspects.length < size) return;
  const level = { mode: 'case', suspects, probes, final, sensors, oneWay: kind === 'case' };
  const agent = investigator(level),
    par = agent.search(suspects).depth;
  if (!Number.isFinite(par) || par < 2 || par > 4) return;
  // Require a genuine choice: at least one possible opening wastes a test.
  if (
    !probes.some(
      (_, i) => agent.search(agent.observe(suspects, i).rules, level.oneWay ? i + 1 : 0).depth >= par,
    )
  )
    return;
  // Predictions must differ on the final unseen belt.
  if (new Set(suspects.map((id) => predict(worlds[final], id))).size < 2) return;
  return { ...level, par };
}
function tapeCandidate(r, kind, tier, prefer) {
  const size = tier === 0 ? 3 : 4;
  const moves = shuffle(r, ['left', 'right', 'mirror', 'gate', 'fork']);
  const conditions = sample(r, 9, 2);
  const commands = shuffle(r, [[moves[0]], [moves[1], conditions[0]], [moves[2], conditions[1]]]);
  const level = {
    mode: 'tape',
    belts: sample(r, 216, size),
    heads: Array.from({ length: size }, () => r(3)),
    commands,
    [kind]: r(size),
  };
  // Enumerate reachable end states, never roll an arbitrary destination.
  const regular = { ...level, [kind]: undefined };
  const q = [[level.heads, 0, 0, level.heads]],
    seen = new Set(),
    goals = new Set(),
    choices = [];
  for (let i = 0; i < q.length; i++) {
    const [state, d, mask, ordinary] = q[i],
      id = state.join('');
    const key = id + (kind === 'tempo' ? d % 2 : 0);
    if (seen.has(key)) continue;
    seen.add(key);
    if (
      !goals.has(id) &&
      mask === 7 &&
      d >= 4 &&
      state[level[kind]] !== ordinary[level[kind]] &&
      state.filter((p, j) => p !== level.heads[j]).length >= 2
    ) {
      choices.push({ targets: state, par: d });
    }
    goals.add(id);
    if (d < 8)
      for (let b = 0; b < 3; b++)
        q.push([execute(level, state, b, d), d + 1, mask | (1 << b), execute(regular, ordinary, b, d)]);
  }
  if (!choices.length) return;
  const goal = choices.filter((x) => x.par === prefer);
  return { ...level, ...(goal.length ? goal[r(goal.length)] : choices.at(-1)) };
}
export function verify(l) {
  if (l.mode === 'case') {
    const agent = investigator(l);
    if (agent.search(l.suspects).depth !== l.par || l.par > l.limit) return false;
    let rules = l.suspects,
      from = 0;
    for (let i = 0; i < l.par; i++) {
      const p = agent.search(rules, from).probe;
      if (p < 0) return false;
      rules = agent.observe(rules, p).rules;
      if (l.oneWay) from = p + 1;
    }
    return rules.length === 1 && [0, 1, 2].includes(predict(worlds[l.final], rules[0]));
  }
  const from = l.heads ?? worlds[l.board];
  const path = plan(l, from, l.limit);
  if (!path || path.length !== l.par || !path.length) return false;
  if (l.mode === 'trap') {
    if (new Set(positions(l, from)).size !== 1) return false;
    const state = path.reduce((s, b) => advance(l, s.board, b, s.checkpoint), { board: from });
    return trapped(l, state.board, state.checkpoint);
  }
  return aligned(
    l,
    path.reduce((s, b, i) => execute(l, s, b, i), from),
  );
}
function build(r, kind, tier) {
  const factory =
    kind === 'case' || kind === 'scan'
      ? caseCandidate
      : kind === 'relay' || kind === 'drift'
        ? trapCandidate
        : tapeCandidate;
  const prefer =
    factory === tapeCandidate
      ? [4, 5, 7][tier] + r(2)
      : { case: [2, 3, 3], scan: [2, 3, 3], drift: [3, 4, 5], relay: [4, 5, 6] }[kind][tier];
  let best;
  for (let attempt = 0; attempt < 24; attempt++) {
    const candidate = factory(r, kind, tier, prefer);
    if (!candidate) continue;
    if (!best || Math.abs(candidate.par - prefer) < Math.abs(best.par - prefer)) best = candidate;
    if (best.par === prefer) break;
  }
  return best;
}
function checked(seed, variant, tier) {
  const candidate = build(random(seed), variant, tier);
  if (!candidate) return null;
  const slack = tier === 2 ? 0 : 1;
  const limit = Math.min(candidate.mode === 'case' ? 4 : 9, candidate.par + slack);
  const level = { ...candidate, limit, variant, title: names[variant] };
  return verify(level) ? level : null;
}
// These deterministic reserves go through the same solver and replay check
// as fresh candidates. Tests cover all six variants on every difficulty.
export function reserve(variant, tier) {
  return checked('reserve/' + variant, variant, tier);
}
export function generate({ variant, tier, code }) {
  return checked(code, variant, tier) ?? reserve(variant, tier);
}
export function puzzle(code) {
  const run = route(code);
  return run ? generate(run) : resolve(code);
}
