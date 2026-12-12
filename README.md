# 现代控制系统 · 复习实验室

这是一个基于往年中文课件和 Dorf、Bishop《现代控制系统》第十二版编写的静态复习网站。课程保留课件的原章号，覆盖第 1–6 章和第 11 章。章末练习和模拟卷按 2024 年秋考场回忆中的题型重新命题。

[在 GitHub Pages 打开复习网页](https://gaigebell.github.io/CtrlSys/)

## 本地打开

在浏览器中打开 `index.html` 即可学习。网页使用相对路径，无需安装依赖或连接第三方 CDN。进度保存在浏览器本地。若浏览器限制本地文件的存储，可在项目目录执行 `python -m http.server 8000`，再访问 `http://localhost:8000`。

## 维护和发布

- `assets/course.js` 保存中文讲义、对应页码、例题、章末练习和模拟卷。
- `assets/labs.js` 实现数值模型以及响应曲线、相图和极点图。
- GitHub Pages 使用 `main` 分支的 `/(root)`。更新推送后由 GitHub 构建和发布。
