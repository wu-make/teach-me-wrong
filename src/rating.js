import { initial, teach, turn, worlds } from './rules.js';
import { investigator, plan } from './challenges.js';

// Demonstrating a layout costs no edit. Enumerate legal lesson boundaries
// separately instead of counting the submit clicks in a shortest UI path.
export function par(level) {
  if (level.par != null) return level.par;
  if (level.mode === 'case') return investigator(level).search(level.suspects).depth;
  if (level.mode) return plan(level, level.heads ?? worlds[level.board], level.limit).length;
  let best = Infinity;
  function visit(scene, rules, edits, left, rounds) {
    if (edits >= best) return;
    const next = teach(rules, scene, level.goal);
    if (next.length === 1) {
      best = edits;
      return;
    }
    if (rounds > 1 && next.length < rules.length) visit(scene, next, edits, level.limit, rounds - 1);
    if (left > 0) for (const op of level.ops) visit(turn(scene, op), rules, edits + 1, left - 1, rounds);
  }
  visit(level.start, initial(level), 0, level.limit, level.demos);
  return best;
}
export function grade(attempt) {
  return 1 + Number(!attempt.hinted) + Number(!attempt.misses && attempt.used <= attempt.par);
}
export function starCount(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 3 ? n : 0;
}
export function makeAttempt(level, draft) {
  const checked = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);
  const min = draft?.history?.length ?? draft?.moves?.flat().length ?? 0;
  return {
    par: par(level),
    used: Math.max(min, checked(draft?.used)),
    hinted: !!draft?.hinted,
    misses: checked(draft?.misses),
  };
}
