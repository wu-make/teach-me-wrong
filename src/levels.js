// Each board number indexes the fixed permutation order in rules.js.
// Trap signals are [goal, shortcut 1, shortcut 2]. Ops use the original
// belt controls. Every listed budget is tight.
function trap(title, board, signals, target, ops, limit) {
  return { mode: 'trap', title, board, signals, target, ops, limit };
}
function caseFile(title, suspects, probes, final, limit) {
  return { mode: 'case', title, suspects, probes, final, limit };
}
function tape(title, belts, heads, targets, commands, limit) {
  return { mode: 'tape', title, belts, heads, targets, commands, limit };
}

export const extra = [
  trap(
    ['Double miss', '一箭双雕'],
    177,
    [1, 6, 11],
    'miss',
    [
      [3, 0],
      [2, 0],
      [3, 1],
    ],
    2,
  ),
  trap(
    ['False twins', '串通的替身'],
    39,
    [36, 0, 3],
    'pair',
    [
      [3, 3],
      [0, 0],
      [1, 3],
    ],
    3,
  ),
  trap(
    ['Three exits', '分道扬镳'],
    46,
    [28, 25, 2],
    'split',
    [
      [3, 2],
      [1, 1],
      [0, 3],
    ],
    4,
  ),
  trap(
    ['Clockwise', '环形追逐'],
    172,
    [37, 16, 31],
    'ring',
    [
      [3, 2],
      [1, 1],
      [0, 1],
    ],
    4,
  ),
  trap(
    ['Guard of honor', '左右护法'],
    131,
    [21, 27, 35],
    'mirror',
    [
      [3, 2],
      [2, 3],
      [1, 1],
    ],
    5,
  ),
  trap(
    ['The vault', '三重密码锁'],
    159,
    [12, 25, 28],
    'lock',
    [
      [3, 0],
      [1, 2],
      [2, 0],
    ],
    6,
  ),

  caseFile(['First witness', '第一位目击者'], [2, 6, 7, 4], [158, 40, 48], 153, 2),
  caseFile(['Fixed alibi', '不在场证明'], [9, 4, 11, 2, 0], [21, 144, 161], 199, 2),
  caseFile(['One step ahead', '下一站疑云'], [17, 20, 3, 12, 11, 2], [155, 195, 29, 171], 124, 2),
  caseFile(['Cold trail', '消失的脚印'], [13, 27, 10, 5, 25, 20], [38, 11, 195, 125], 82, 3),
  caseFile(['Mirror room', '镜厅迷案'], [10, 38, 19, 9, 16, 32, 29], [123, 39, 178, 124], 10, 3),
  caseFile(['Eight suspects', '八个嫌疑人'], [25, 30, 4, 36, 0, 17, 27, 16], [99, 115, 176, 148], 84, 3),

  tape(
    ['Two in sync', '一心二用'],
    [79, 115],
    [2, 2],
    [1, 2],
    [['right'], ['left', 0], ['right', 1]],
    3,
  ),
  tape(
    ['Looking glass', '穿过镜子'],
    [173, 121, 147],
    [0, 2, 0],
    [2, 0, 1],
    [['right'], ['mirror'], ['left', 8]],
    4,
  ),
  tape(
    ['Side door', '单向侧门'],
    [95, 166, 106],
    [1, 2, 0],
    [2, 0, 1],
    [['gate'], ['right', 4], ['left', 1]],
    5,
  ),
  tape(
    ['Signal relay', '信号接力'],
    [37, 115, 177],
    [2, 0, 1],
    [0, 1, 2],
    [['fork'], ['mirror', 3], ['right', 7]],
    6,
  ),
  tape(
    ['Quartet', '四线并行'],
    [197, 116, 203, 7],
    [0, 1, 1, 2],
    [2, 2, 0, 1],
    [['right', 2], ['left', 7], ['mirror']],
    7,
  ),
  tape(
    ['Last shift', '最后的夜班'],
    [98, 60, 123, 117],
    [0, 1, 0, 2],
    [1, 0, 2, 1],
    [['gate'], ['fork', 8], ['right', 0]],
    8,
  ),
];
