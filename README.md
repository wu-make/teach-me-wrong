# Teach Me Wrong

**You taught Pip to pick the cylinder. Pip learned to pick blue.**

[Play in English](https://wu-make.github.io/teach-me-wrong/?lang=en) · [中文试玩](https://wu-make.github.io/teach-me-wrong/?lang=zh) · [中文说明](README.zh-CN.md)

[![Pip watches the striped cylinder move to the right, then grabs a blue triangle on the test belt.](docs/pip.gif)](https://wu-make.github.io/teach-me-wrong/?p=l1&lang=en)

Try moving the toys once, then press **Teach Pip**. The claw follows the cylinder. Good so far.

Now watch what it picks on the next belt.

## One more example

The first lesson starts halfway through a conversation. You've already pointed at a toy. Pip knows four things about it. It was blue, striped, shaped like a cylinder, and sitting in the middle.

You get **one more demonstration**. What would you change so that only one of those details matters?

- [Lesson 1 · Pick the cylinder](https://wu-make.github.io/teach-me-wrong/?p=l1&lang=en) — Three edits. One demonstration.
- [Lesson 4 · Pick the cube](https://wu-make.github.io/teach-me-wrong/?p=l4&lang=en) — Two short demonstrations. The second starts where the first ended.
- [Blind challenge · Pip's revenge](https://wu-make.github.io/teach-me-wrong/?p=b1-01-pip&lang=en) — Same little robot. No hints or rule previews.

After a miss, use **Replay** to flip between your examples and Pip's test. In a classroom, pause on the last demonstration and ask everyone which toy they'd bet on.

## Four chapters, 24 levels

| Jump in | Your move |
| --- | --- |
| [01–06 · Teach Pip](https://wu-make.github.io/teach-me-wrong/?p=l1&lang=en) | Find a demonstration that rules out the wrong explanations. |
| [07–12 · Trap Lab](https://wu-make.github.io/teach-me-wrong/?p=l7&lang=en) | Three rules agree. Make the two shortcuts land on the wrong toys. Later, the rules start following neighbours and reflections. |
| [13–18 · Detective](https://wu-make.github.io/teach-me-wrong/?p=l13&lang=en) | Pick which experiments to run. Pip keeps the hardest group of rules to separate. Once one remains, predict the grab on a fresh belt. |
| [19–24 · Code Lab](https://wu-make.github.io/teach-me-wrong/?p=l19&lang=en) | Write one sequence of instructions for several claws. A conditional command moves only the claws above a matching toy. |

In [The Last Shift](https://wu-make.github.io/teach-me-wrong/?p=l24&lang=en) you have eight commands for four belts. Watch what happens to belt IV when you finally line up belt I.

[![The last puzzle, with four independent claws sharing one program.](docs/cover.png)](https://wu-make.github.io/teach-me-wrong/?p=l24&lang=en)

All chapters are open. Your browser remembers completed levels. **Daily puzzle** and **Challenge a friend** use the original teaching rules. **Share puzzle** works on any level, and **Share result** copies a scorecard without giving away your moves.

You can refresh the page or use your browser’s Back button to resume an unfinished attempt in the same tab. The reset button clears that attempt. Friends opening the link get a fresh puzzle. During a grab or a long program, select **Skip** or press **S** to jump to the result.

## 72 stars and a one-way ticket

Tap the stars next to **Hint** to see your targets. Clearing a level earns a star. Skipping hints earns another. For the third, finish without a miss in the fewest edits or tests. Undo rewinds the board but still counts the edit. Reset starts a fresh attempt and keeps your best score.

Select **∞ Endless** to start a flight. Each stretch of six puzzles has all six twists, in a shuffled order. Pick Warm-up, Tricky or Expert. The difficulty goes up every six rounds until you reach Expert, where there's no spare move.

- [One-bit witness](https://wu-make.github.io/teach-me-wrong/?p=e1-0abc1234-1&lang=en) only tells you whether Pip picked the starred slot. In [One-way trail](https://wu-make.github.io/teach-me-wrong/?p=e1-0abc1234-5&lang=en), testing a scene shuts off every scene to its left.
- [Double lock](https://wu-make.github.io/teach-me-wrong/?p=e1-0abc1234-3&lang=en) needs two combinations in sequence. On the [Moving floor](https://wu-make.github.io/teach-me-wrong/?p=e1-0abc1234-6&lang=en), the whole board slides after each move.
- In [Mirror drive](https://wu-make.github.io/teach-me-wrong/?p=e1-0abc1234-15&lang=en), one claw has its controls reversed. In [Half speed](https://wu-make.github.io/teach-me-wrong/?p=e1-0abc1234-18&lang=en), a claw ignores every even instruction. Can you line up all four in eight steps?

Each link gives everyone the same puzzle. The [generator](src/endless.js) solves and replays each one before it appears. The browser remembers your flight and best stars locally. Levels cleared before the star system start with one star.

## What counts as learning?

Pip keeps every single-feature rule consistent with the examples so far. On each turn, it drops the rules that would have picked a different toy.

Shape, color and pattern can each be arranged in six orders across the belt. That gives **6 × 6 × 6 = 216** scenes. If a shortcut survives, the game searches them for a counterexample, preferring small changes to the last demonstration. Pip acts out one possible mistake.

That guarantee applies to this teaching game. It says nothing about how a neural network or physical robot would generalize. Read the [original learner](src/rules.js), the [new chapter puzzles](src/levels.js), or the [counterexample search, decision trees and command interpreter](src/challenges.js).

## Run it

Serve this folder as static files. With Node.js 20 or newer, the game and rule tests run without installing packages.

```sh
npm start
# http://127.0.0.1:4173/teach-me-wrong/
npm test
```

For GitHub Pages, publish the root of the `main` branch. All game assets use relative URLs. The browser stores language, sound and completed lessons locally. In-progress moves stay in tab session storage or the current history entry. A shared puzzle URL contains the puzzle identifier and language.

<details>
<summary>Browser checks and keyboard controls</summary>

```sh
npm ci
npx playwright install chromium
npm run test:browser
```

Set `ENGINE` to `firefox` or `webkit` after installing the corresponding Playwright browser. Set `SITE` to a deployed base URL ending in a slash to test that copy.

Press **1–4** for the visible controls from left to right, **Z** to undo an edit, and **H** for a hint. Enter activates the focused button. Reduced motion follows your system setting.

</details>

## Bring a puzzle

Found a setup where a really convincing shortcut survives? [Open an issue](https://github.com/wu-make/teach-me-wrong/issues/new) with the puzzle link and your sequence of moves. The best puzzles are the ones where two people look at the same example and disagree about what Pip learned.

[MIT](LICENSE) · [Nunito](assets/OFL-Nunito.txt) and [Fredoka](assets/OFL-Fredoka.txt) are bundled under the SIL Open Font License.
