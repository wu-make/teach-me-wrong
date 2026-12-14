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

There are six lessons and a daily puzzle. **Challenge a friend** creates a link to a fresh puzzle. **Share result** copies a little scorecard without giving away your moves.

## What counts as learning?

Pip keeps every single-feature rule consistent with the examples so far. On each turn, it drops the rules that would have picked a different toy.

Shape, color and pattern can each be arranged in six orders across the belt. That gives **6 × 6 × 6 = 216** scenes. If a shortcut survives, the game searches them for a counterexample, preferring small changes to the last demonstration. Pip acts out one possible mistake.

A win is exact within this tiny world. It says nothing about how a neural network or physical robot would generalize. The entire learner, test selector and puzzle solver live in [rules.js](src/rules.js).

## Run it

Serve this folder as static files. With Node.js 20 or newer, the game and rule tests run without installing packages.

```sh
npm start
# http://127.0.0.1:4173/teach-me-wrong/
npm test
```

For GitHub Pages, publish the root of the `main` branch. All game assets use relative URLs. The browser stores language, sound and completed lessons locally. A shared puzzle URL contains the puzzle identifier and language.

<details>
<summary>Browser checks and keyboard controls</summary>

```sh
npm ci
npx playwright install chromium
npm run test:browser
```

Set `ENGINE` to `firefox` or `webkit` after installing the corresponding Playwright browser. Set `SITE` to a deployed base URL ending in a slash to test that copy.

Press **1**, **2** or **3** for the controls from left to right, **Z** to undo, and **H** for a hint. Enter activates the focused button. Reduced motion follows your system setting.

</details>

## Bring a puzzle

Found a setup where a really convincing shortcut survives? [Open an issue](https://github.com/wu-make/teach-me-wrong/issues/new) with the puzzle link and your sequence of moves. The best puzzles are the ones where two people look at the same example and disagree about what Pip learned.

[MIT](LICENSE) · [Nunito](assets/OFL-Nunito.txt) and [Fredoka](assets/OFL-Fredoka.txt) are bundled under the SIL Open Font License.
