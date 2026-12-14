// The history entry, never the shared URL, owns an unfinished attempt.
// Save inputs only. Replaying them against the level prevents stale board,
// hypothesis or win data from becoming the source of truth.
import { initial, teach, turn, worlds } from './rules.js';
import { advance, execute, investigator } from './challenges.js';

const index = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
const inputs = (list, limit, size = 3) =>
  Array.isArray(list) && list.length <= limit && list.every((i) => index(i, size));
export const applyMoves = (level, board, moves) => moves.reduce((s, i) => turn(s, level.ops[i]), board);

export function restore(level, data) {
  if (!data || typeof data !== 'object') return null;
  const { moves, active, guess } = data;
  if (!level.mode) {
    if (!Array.isArray(moves) || !moves.length || moves.length > level.demos) return null;
    const examples = [level.start];
    let rules = initial(level),
      scene;
    for (const [i, steps] of moves.entries()) {
      if (!inputs(steps, level.limit)) return null;
      scene = applyMoves(level, examples.at(-1), steps);
      if (i === moves.length - 1) break;
      rules = teach(rules, scene, level.goal);
      if (rules.length === 1) return null;
      examples.push(scene);
    }
    return { rules, scene, examples, moves };
  }
  const history = [];
  if (level.mode === 'case') {
    if (!inputs(moves, level.limit, level.probes.length) || new Set(moves).size !== moves.length)
      return null;
    const agent = investigator(level);
    let from = 0;
    let candidates = level.suspects;
    for (const probe of moves) {
      if (candidates.length === 1 || probe < from) return null;
      if (level.oneWay) from = probe + 1;
      const observed = agent.observe(candidates, probe);
      candidates = observed.rules;
      history.push({ probe, slot: observed.slot });
    }
    const probing = candidates.length === 1;
    if (!probing && (moves.length >= level.limit || from === level.probes.length)) return null;
    const probe =
      index(active, level.probes.length) && active >= from && !moves.includes(active)
        ? active
        : level.probes.findIndex((_, i) => i >= from && !moves.includes(i));
    return { history, candidates, probe, probing, guess: probing && index(guess, 3) ? guess : -1 };
  }
  if (!inputs(moves, level.limit)) return null;
  let checkpoint = false,
    board = worlds[level.board],
    heads = level.heads;
  for (const button of moves) {
    history.push({ board, heads, button, checkpoint });
    if (level.mode === 'trap') ({ board, checkpoint } = advance(level, board, button, checkpoint));
    else heads = execute(level, heads, button, history.length - 1);
  }
  return {
    history,
    board,
    heads,
    checkpoint,
    inspectIndex: index(active, level.belts?.length) ? active : 0,
  };
}

// Only one History write per edited entry. Frequent replaceState calls
// get throttled by browsers, especially during rapid input on mobile.
function draftKey() {
  const id = window.history.state?.pipId;
  return typeof id === 'string' && /^[a-z0-9-]{1,48}$/.test(id) ? 'pip.turn.' + id : null;
}

export function readDraft(code, level) {
  try {
    const key = draftKey();
    const saved = window.history.state?.pip ?? (key ? JSON.parse(sessionStorage.getItem(key)) : null);
    if (saved?.version !== 1 || saved.code !== code) return null;
    const draft = restore(level, saved.data);
    return (
      draft && {
        ...draft,
        hinted: saved.hinted === true,
        used: saved.data.used,
        misses: saved.data.misses,
      }
    );
  } catch {
    return null;
  }
}

export function writeDraft(code, data, hinted) {
  const pip = data ? { version: 1, code, data, hinted } : null;
  try {
    const prev = window.history.state;
    let key = draftKey();
    if (!pip) {
      if (key) sessionStorage.removeItem(key);
      if (prev?.pip) window.history.replaceState({ ...prev, pip: null }, '');
      return;
    }
    if (!key || prev?.pip) {
      const id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
      window.history.replaceState({ ...prev, pip: null, pipId: id }, '');
      key = draftKey();
    }
    sessionStorage.setItem(key, JSON.stringify(pip));
  } catch {
    // Blocked storage: the current history entry can still hold a short draft.
    try {
      window.history.replaceState({ pip }, '');
    } catch {
      /* Keep playing in memory. */
    }
  }
}
