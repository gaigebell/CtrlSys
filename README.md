# 现代控制系统 · 复习实验室

这是一个基于往年中文课件和 Dorf、Bishop《现代控制系统》第十二版编写的静态复习网站。课程保留课件的原章号，覆盖第 1–6 章和第 11 章。章末练习和模拟卷按 2024 年秋考场回忆中的题型重新命题。

[在 GitHub Pages 打开复习网页](https://gaigebell.github.io/CtrlSys/)

## 本地打开

在浏览器中打开 `index.html` 即可学习。交互实验与 KaTeX 公式渲染均随站点提供，可离线运行。进度保存在浏览器本地。若浏览器限制本地文件的存储，可在项目目录执行 `python -m http.server 8000`，再访问 `http://localhost:8000`。

## 维护和发布

- `assets/course.js` 保存中文讲义、对应页码、例题、章末练习和模拟卷。
- `assets/lesson-notes.js` 保存知识点的背景与折叠推导，`assets/examples.js` 保存 PPT 例题、跨学科案例和实验预设。用 `$…$` 写行内公式，用 ``equation(String.raw`…`)`` 写独立公式块。行内不等式可写成 `\lt` 或 `\gt`。
- `assets/labs.js` 实现数值模型以及响应曲线、相图和极点图。
- GitHub Pages 使用 `main` 分支的 `/(root)`。更新推送后由 GitHub 构建和发布。

公式排版使用本地捆绑的 [KaTeX 0.19.1](https://github.com/KaTeX/KaTeX/releases/tag/v0.19.1)，授权声明见 `assets/vendor/katex/LICENSE`。
