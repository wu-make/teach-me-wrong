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

主线一共六关。每日题按设备的当地日期生成。点「给好友出题」可以选目标、换题、开启困难模式。分享出去的链接会保留这道题，战报里不带操作顺序。

## 小钳是怎么学的？

每看一次示范，小钳就删掉所有与这次选择矛盾的规则。假如你抓的是一个红色圆柱，「抓蓝色」这条规则就出局了。

三件玩具的形状、颜色和花纹各有六种排列，一共 **6 × 6 × 6 = 216** 种摆法。只要还剩一条错误规则，游戏就会从中找出能让两条规则意见不合的场景，尽量少改动刚才的摆法，再把一次可能的错误演给你看。

这是一个可以穷举验证的规则学习小游戏。通关只说明在这 216 种摆法中都能选对，不能据此推断真实机械臂或神经网络的表现。[学习、找反例和关卡求解的代码](src/rules.js)都在同一个文件里。

## 在本机运行

使用 Node.js 20 或更新版本。在项目目录执行以下命令，无需安装运行依赖。

```sh
npm start
# 打开 http://127.0.0.1:4173/teach-me-wrong/
npm test
```

也可以使用任意静态文件服务器。部署到 GitHub Pages 时，选择 `main` 分支的根目录即可。语言、音效和已通过的关卡保存在浏览器本地。

<details>
<summary>浏览器测试和快捷键</summary>

```sh
npm ci
npx playwright install chromium
npm run test:browser
```

安装相应的 Playwright 浏览器后，可以把环境变量 `ENGINE` 设为 `firefox` 或 `webkit`。将 `SITE` 指向以斜杠结尾的部署网址，可以测试线上版本。

**1、2、3** 对应从左到右的三个操作，**Z** 撤销，**H** 提示。页面遵循系统的减少动态效果设置。

</details>

如果你找到了一个特别容易让人误判的摆法，欢迎[带着题目链接和操作顺序来聊聊](https://github.com/wu-make/teach-me-wrong/issues/new)。

[MIT 许可证](LICENSE) · [Nunito](assets/OFL-Nunito.txt) 和 [Fredoka](assets/OFL-Fredoka.txt) 字体采用 SIL Open Font License。
