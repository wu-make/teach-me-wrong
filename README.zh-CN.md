# Teach Me Wrong · 你把机器人教坏了

**你教小钳抓圆柱，它记住了蓝色。**

[开始玩](https://wu-make.github.io/teach-me-wrong/?lang=zh) · [直接挑战盲教模式](https://wu-make.github.io/teach-me-wrong/?p=b1-01-pip&lang=zh) · [English](README.md)

[![第一关，传送带上有红色方块、蓝色条纹圆柱和紫色波点三角块。](docs/zh.png)](https://wu-make.github.io/teach-me-wrong/?p=l1&lang=zh)

进第一关，先按一下「换位置」，再点「示范抓取」。

看起来小钳学得挺快。圆柱换了地方，它还是能抓住。

等传送带换一批玩具，看看它会把什么拎起来。

## 再教一次，你会怎么摆？

开局已经示范过一次。你指着中间那个蓝色条纹圆柱，小钳记下了四件事。它在中间，是蓝色的，有条纹，还是圆柱。

你只剩一次示范机会。怎样才能让小钳知道，真正重要的是形状？

- [第一关 · 只抓圆柱](https://wu-make.github.io/teach-me-wrong/?p=l1&lang=zh)可以调整三次，再给小钳看一次。
- [第四关 · 只抓方块](https://wu-make.github.io/teach-me-wrong/?p=l4&lang=zh)可以示范两次，第二次要沿用第一次的摆法。
- [盲教挑战 · 小钳的反击](https://wu-make.github.io/teach-me-wrong/?p=b1-01-pip&lang=zh)会隐藏提示和实时预览。别急着看答案，先猜一下它会怎么错。

每轮结束后都能回看最初的摆法、自己的示范和测试现场。和朋友一起玩时，可以停在最后一次示范，让大家先猜小钳会抓哪一个。

## 四章，24 关

| 直接开玩 | 这次要做什么 |
| --- | --- |
| [01–06 · 示范课](https://wu-make.github.io/teach-me-wrong/?p=l1&lang=zh) | 换个摆法，教小钳排除错误规则。 |
| [07–12 · 陷阱工坊](https://wu-make.github.io/teach-me-wrong/?p=l7&lang=zh) | 开局三条规则全都指向同一格。想办法把两条捷径骗到错误的位置。后来还会遇到首尾相连的邻格和镜像。 |
| [13–18 · 侦探社](https://wu-make.github.io/teach-me-wrong/?p=l13&lang=zh) | 挑选最有用的测试。小钳每次都会保留最难区分的一组解释。排除到只剩一条后，在新场景里预测它会抓谁。 |
| [19–24 · 指令工厂](https://wu-make.github.io/teach-me-wrong/?p=l19&lang=zh) | 让多个夹爪执行同一段程序。带条件的指令只会移动正下方玩具匹配的夹爪。 |

[最后的夜班](https://wu-make.github.io/teach-me-wrong/?p=l24&lang=zh)只有八步，却要同时照顾四条传送带。第一条终于对准了星星？看看第四条刚才跑到哪儿去了。

[![第 24 关，四个夹爪共用一段程序。](docs/ctrl-zh.png)](https://wu-make.github.io/teach-me-wrong/?p=l24&lang=zh)

四章都可以直接进入，旧版通关进度会保留。每日题和「给好友出题」沿用示范课的规则。每一关都能单独分享，战报不带操作顺序。

在同一个标签页里，刷新或按浏览器的后退键可以接着解题。点游戏区右上角的重置按钮会清除当前尝试。好友打开分享链接，仍然从最初的题面开始。抓取和程序回放期间，点「跳过动画」或按 **S** 就能直接看结果。

## 集齐 72 颗星之后，还能去哪儿？

点「提示」旁边的星星，能看到这一关的目标。通关得一星，不用提示再得一星。想拿第三颗，就得零失误，用最少的操作或测试次数解题。撤销能退回上一步，花掉的步数仍然计入成绩。点重置可以重新计分，之前的最高星级会保留。

点紫色的 **∞** 就能开启无限挑战，随时都能进。每六关遇到六种不同的机关，各出现一次，顺序会打乱。可以从热身、进阶或极限起步，每六关升一档。到了极限，每一步都得用在刀刃上。

- [盲区探测](https://wu-make.github.io/teach-me-wrong/?p=e1-0abc1234-1&lang=zh)只告诉你小钳有没有选中星星。[单向追踪](https://wu-make.github.io/teach-me-wrong/?p=e1-0abc1234-5&lang=zh)更狠，确认一次测试，左边跳过的线索就全断了。
- [双重机关](https://wu-make.github.io/teach-me-wrong/?p=e1-0abc1234-3&lang=zh)要连续排出两组密码。[移动地板](https://wu-make.github.io/teach-me-wrong/?p=e1-0abc1234-6&lang=zh)里，每操作一次，整排玩具就会自己挪一格。
- [反向驱动](https://wu-make.github.io/teach-me-wrong/?p=e1-0abc1234-15&lang=zh)里有个夹爪左右颠倒。[隔拍行动](https://wu-make.github.io/teach-me-wrong/?p=e1-0abc1234-18&lang=zh)里有个夹爪只听奇数步的指令。给你八步，能让四个夹爪一起对准星星吗？

每道题在出现之前，[出题程序](src/endless.js)都会先求解，再把解法跑一遍。发给朋友的链接能打开同一道题。航线进度和最佳星级存在当前浏览器里，旧版已通过的关卡会先记一颗星。

## 小钳是怎么学的？

每看一次示范，小钳就删掉所有与这次选择矛盾的规则。假如你抓的是一个红色圆柱，「抓蓝色」这条规则就出局了。

三件玩具的形状、颜色和花纹各有六种排列，一共 **6 × 6 × 6 = 216** 种摆法。只要还剩一条错误规则，游戏就会从中找出能让两条规则意见不合的场景，尽量少改动刚才的摆法，再把一次可能的错误演给你看。

这项保证适用于示范课里的玩具世界，不能据此推断真实机械臂或神经网络的表现。代码里可以查看[原版学习规则](src/rules.js)、[新关卡设计](src/levels.js)和[反例搜索、决策树与指令执行逻辑](src/challenges.js)。

## 在本机运行

使用 Node.js 20 或更新版本。在项目目录执行以下命令，无需安装运行依赖。

```sh
npm start
# 打开 http://127.0.0.1:4173/teach-me-wrong/
npm test
```

也可以使用任意静态文件服务器。部署到 GitHub Pages 时，选择 `main` 分支的根目录即可。语言、音效和已通过的关卡保存在浏览器本地。未完成的操作记录保存在标签页的会话存储或当前浏览记录里。

<details>
<summary>浏览器测试和快捷键</summary>

```sh
npm ci
npx playwright install chromium
npm run test:browser
```

安装相应的 Playwright 浏览器后，可以把环境变量 `ENGINE` 设为 `firefox` 或 `webkit`。将 `SITE` 指向以斜杠结尾的部署网址，可以测试线上版本。

**1–4** 对应从左到右的操作按钮，**Z** 撤销改动，**H** 提示。页面遵循系统的减少动态效果设置。

</details>

如果你找到了一个特别容易让人误判的摆法，欢迎[带着题目链接和操作顺序来聊聊](https://github.com/wu-make/teach-me-wrong/issues/new)。

[MIT 许可证](LICENSE) · [Nunito](assets/OFL-Nunito.txt) 和 [Fredoka](assets/OFL-Fredoka.txt) 字体采用 SIL Open Font License。
