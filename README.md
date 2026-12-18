# 现代控制系统 · 复习实验室

这是一个基于往年中文课件和 Dorf、Bishop《现代控制系统》第十二版编写的静态复习网站。课程保留课件的原章号，覆盖第 1–6 章和第 11 章。课件指定的教材题保留原题号、教材页码和课件出处。另有按 2024 年秋考场回忆编写的章末练习与模拟卷。

讲义用小车、恒温箱和弹簧等情境逐步讲解概念，并把每一步和前后小节的用途接起来。数学补给提供导数、指数、复数、矩阵等短例子。例题与练习旁可以直接跳回相关讲义。

[在 GitHub Pages 打开复习网页](https://gaigebell.github.io/CtrlSys/)

## 本地打开

在浏览器中打开 `index.html` 即可学习。交互实验与 KaTeX 公式渲染均随站点提供，可离线运行。进度保存在浏览器本地。若浏览器限制本地文件的存储，可在项目目录执行 `python -m http.server 8000`，再访问 `http://localhost:8000`。

## 维护和发布

- `assets/chapter-guide.js` 保存导学、分节讲义、自测与例题的学习链接。`assets/math-basics.js` 保存数学补给。`assets/course.js` 保存课件详解、对应页码、变式例题、章末练习和模拟卷。
- `assets/lesson-notes.js` 保存知识点的背景与折叠推导，`assets/examples.js` 保存 PPT 例题、跨学科案例和实验预设。用 `$…$` 写行内公式，用 ``equation(String.raw`…`)`` 写独立公式块。行内不等式可写成 `\lt` 或 `\gt`。
- `assets/assigned.js` 保存课件所列的 33 道第十二版教材题的题意、书页、课件页和重算的解答。教材 PDF 显示页为纸面页加 23。
- `assets/study-figures.js` 提供框图、配图和曲线的绘制接口。`assets/model-figures.js` 将模型图和函数曲线放进对应的知识点、例题、应用和习题。
- `assets/labs.js` 计算实验轨迹与实时指标。`assets/model-motion.js` 用同一组计算结果驱动动画和时间标记，并绘制三维相轨迹与稳定曲面。
- GitHub Pages 使用 `main` 分支的 `/(root)`。更新推送后由 GitHub 构建和发布。

公式排版使用本地捆绑的 [KaTeX 0.19.1](https://github.com/KaTeX/KaTeX/releases/tag/v0.19.1)，授权声明见 `assets/vendor/katex/LICENSE`。

## 应用插图

三幅场景图由内置 ImageGen 生成，以下保留生成时使用的提示词。

- [小车与地毯](assets/illustrations/control-cart.webp)
  Scientific educational website illustration, wide 3:2 realistic editorial photo. A small unbranded two-wheel differential drive classroom robot on a workbench, one wheel close enough to see a motor housing and a simple optical encoder disk adjacent to it. The robot is crossing from smooth pale floor onto a narrow dark textured mat, illustrating a load disturbance. Clear three-quarter side view, soft diffuse daylight, mostly neutral blue-gray tones. No person, no diagram, no overlaid lettering, no watermark.
- [RLC 实验台](assets/illustrations/rlc-lab.webp)
  Scientific educational website illustration, wide 3:2 realistic close-up workshop photo. A simple teaching electronics bench with a compact breadboard, a clearly visible copper wire inductor, a cylindrical capacitor, and a resistor, beside a digital oscilloscope. Screen shows a single cyan decaying oscillation on a subtle grid without readable labels. Natural materials, unbranded equipment, neat visual hierarchy, soft diffuse lab light. No diagrams, no overlays, no readable markings or watermark.
- [双轴云台](assets/illustrations/camera-gimbal.webp)
  Scientific educational website illustration, wide 3:2 realistic photo of a small camera mounted on a two-axis motorized gimbal on a quiet engineering bench. Mechanical axes and motor housings are easy to distinguish, camera points sideways toward an out-of-focus window. Functional real prototype, no futuristic props, pale blue and neutral gray colors, soft daylight. No people, text, logos, diagrams or watermark.
