(() => {
  const { chapters, exam } = window.CtrlCourse;
  const notes = window.CtrlLessonNotes;
  const { slides: slideExamples, applications } = window.CtrlExamples;
  const assigned = window.CtrlAssigned;
  const figures = window.CtrlFigures;
  const motion = window.CtrlMotion;
  const figure = (id) => figures?.markup(id) || '';
  const placedFigure = (chapter, part) => figures?.placed(chapter, part) || '';
  const { mountHero, mountLab } = window.CtrlLabs;
  const view = document.getElementById('view');
  const sidebar = document.getElementById('sidebar');
  const menu = document.getElementById('menu-toggle');
  const scrim = document.getElementById('scrim');
  const main = document.getElementById('main');
  const searchDialog = document.getElementById('search-dialog');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  const storageKey = 'ctrlsys-review-progress-v1';
  const assignedFor = (chapter) => assigned[chapter.id] || [];
  const totalAssigned = Object.values(assigned).flat().length;
  const totalExercises = chapters.reduce((sum, chapter) => sum + chapter.exercises.length, totalAssigned);
  const byRoute = new Map(chapters.map((chapter) => ['ch-' + chapter.id, chapter]));
  const pad = (number) => String(number).padStart(2, '0');
  const toArray = (content) => Array.isArray(content) ? content : [content];
  const block = (value) => /^<(div|pre|ul|ol)\b/.test(value) ? value : '<p>' + value + '</p>';
  const blocks = (content) => toArray(content).map(block).join('');
  function ordered(steps) {
    const items = [];
    for (const step of steps) {
      if (items.length && /^<(div|pre)\b/.test(step)) items[items.length - 1].push(step);
      else items.push([step]);
    }
    return '<ol class="solution-steps">' + items.map((item) => '<li>' + blocks(item) + '</li>').join('') + '</ol>';
  }
  const fragment = (chapter, part = '') => '#ch-' + chapter.id + (part ? '/' + part : '');
  const slidePath = (chapter) => '现代控制系统PPT（ch）/第' + chapter.id + '章 ' + chapter.title + '.pdf';
  const plain = (value) => value.replace(/<\/?[a-z][^>]*>/gi, ' ').replaceAll('&lt;', '<').replaceAll('&gt;', '>');
  const normalize = (value) => plain(value).normalize('NFKC').toLowerCase();
  const titleMarkup = (title) => '<h1 id="page-title" tabindex="-1">' + title + '</h1>';
  const titles = { home: '课程总览', exam: '模拟试卷', references: '资料索引' };
  const action = (label, href, variant = 'primary') => '<a class="button button-' + variant + '" href="' + href + '">' + label + '</a>';
  const completed = (group, id) => progress[group].includes(String(id));
  let currentRoute;
  let disposeChart;
  let disposeFigures;
  let disposeSurface;
  let currentLab;
  const progress = loadProgress();
  const learning = [
    { label: '课件章节', value: chapters.length, unit: '章', icon: '▤', tone: 'indigo' },
    { label: '交互实验', value: chapters.length, unit: '组', icon: '∿', tone: 'teal' },
    { label: '章末练习', value: totalExercises, unit: '题', icon: '✓', tone: 'amber' },
  ];

  function loadProgress() {
    const initial = { chapters: [], questions: [], recent: null };
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (!saved) return initial;
      return {
        chapters: Array.isArray(saved.chapters) ? [...new Set(saved.chapters.filter((id) => byRoute.has('ch-' + id)))] : [],
        questions: Array.isArray(saved.questions) ? [...new Set(saved.questions.filter((id) => typeof id === 'string'))] : [],
        recent: byRoute.has('ch-' + saved.recent) ? saved.recent : null,
      };
    } catch {
      return initial;
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(progress));
    } catch {
      sidebar.querySelector('.sidebar-progress small').textContent = '进度保留在当前页面';
    }
  }

  function updateProgress() {
    const count = progress.chapters.length;
    const meter = document.getElementById('chapter-progress');
    meter.value = count;
    meter.max = chapters.length;
    document.getElementById('chapter-progress-text').textContent = count + ' / ' + chapters.length + ' 章';
  }

  function updatePracticeCount(list) {
    const done = [...list.querySelectorAll('[data-question]')].filter((item) =>
      completed('questions', item.dataset.question)
    ).length;
    list.querySelector('[data-practice-count]').textContent = '已做 ' + done + ' / ' + list.dataset.count + ' 题';
  }

  const searchIndex = chapters.flatMap((chapter) => {
    const name = '第 ' + chapter.id + ' 章';
    return [
      { href: fragment(chapter), title: chapter.title, location: name, terms: chapter.summary + ' ' + chapter.keywords.join(' ') },
      ...chapter.topics.map((topic, i) => ({
        href: fragment(chapter, 's-' + (i + 1)), title: topic.title, location: name + ' · 知识点',
        terms: [notes[chapter.id].topics[i].context, notes[chapter.id].topics[i].title, ...topic.content].join(' '),
      })),
      ...(chapter.id === 6 ? [{
        href: fragment(chapter, 'stability-surface'), title: '课件例 6.13 · 三维稳定曲面',
        location: name + ' · 可旋转图解', terms: '3D Routh 劳斯判据 系统增益 参数空间',
      }] : []),
      ...slideExamples[chapter.id].map((example, i) => ({
        href: fragment(chapter, 'ppt-' + (i + 1)), title: example.title,
        location: name + ' · 课件例题', terms: toArray(example.prompt).join(' '),
      })),
      ...applications[chapter.id].map((application) => ({
        href: fragment(chapter, 'app-' + application.id), title: application.title,
        location: name + ' · ' + application.field, terms: toArray(application.prompt).join(' '),
      })),
      ...assignedFor(chapter).map((question) => ({
        href: fragment(chapter, 'book-' + question.code), title: question.code + ' · ' + question.title,
        location: name + ' · 教材习题', terms: toArray(question.prompt).join(' '),
      })),
      ...chapter.exercises.map((question, i) => ({
        href: fragment(chapter, 'q-' + (i + 1)), title: question.title, location: name + ' · ' + question.type, terms: toArray(question.prompt).join(' '),
      })),
    ];
  }).concat(exam.map((question, i) => ({
    href: '#exam/q-' + (i + 1), title: question.title, location: '模拟卷 · ' + question.type, terms: toArray(question.prompt).join(' '),
  }))).map((item) => ({ ...item, titleText: normalize(item.title), searchText: normalize(item.title + ' ' + item.location + ' ' + item.terms) }));

  document.getElementById('chapter-nav').innerHTML = chapters.map((chapter) =>
    '<a class="nav-link" data-route="ch-' + chapter.id + '" href="' + fragment(chapter) + '"><span class="chapter-num">' +
    pad(chapter.id) + '</span><span>' + chapter.short + '</span></a>'
  ).join('');

  function chapterCard(chapter) {
    return '<a class="chapter-card" href="' + fragment(chapter) + '">' +
      '<div class="chapter-card-top"><span class="chapter-stamp tone-' + (chapter.id % 3) + '">' + pad(chapter.id) + '</span>' +
      '<span class="card-arrow" aria-hidden="true">↗</span></div>' +
      '<h3>' + chapter.title + '</h3><p>' + chapter.summary + '</p>' +
      '<div class="card-meta"><span>' + slideExamples[chapter.id].length + ' 道课件例题</span><span>' + chapter.exercises.length + ' 道练习</span>' +
      (assignedFor(chapter).length ? '<span>' + assignedFor(chapter).length + ' 道教材题</span>' : '') +
      (completed('chapters', chapter.id) ? '<strong>已完成</strong>' : '') + '</div></a>';
  }

  function renderHome() {
    const recent = chapters.find((chapter) => chapter.id === progress.recent);
    const first = recent || chapters.find((chapter) => !completed('chapters', chapter.id)) || chapters[0];
    return '<section class="hero" aria-labelledby="page-title"><div class="hero-copy">' +
      '<p class="hero-label"><span aria-hidden="true"></span>现代控制系统 · 交互式复习</p>' + titleMarkup('从系统建模<br>到状态反馈') +
      '<p class="hero-description">从图解读懂模型，播放实验看状态如何变化，再用考场题型检验掌握程度。</p>' +
      '<div class="hero-actions">' + action((recent ? '继续学习' : '开始学习') + ' <span aria-hidden="true">→</span>', fragment(first), 'hero') +
      action('查看模拟卷', '#exam', 'hero-secondary') + '</div></div>' +
      '<figure class="hero-plot" id="hero-plot"><div class="hero-plot-title"><strong>二阶系统阶跃响应</strong><span>ζ = 0.36</span></div>' +
      '<canvas role="img" aria-label="二阶系统的欠阻尼阶跃响应，出现超调后逐渐收敛到参考值 1"></canvas><figcaption class="plot-legend"></figcaption></figure></section>' +
      '<dl class="overview-stats" aria-label="课程内容">' + learning.map((stat) =>
        '<div><dt><span class="stat-icon ' + stat.tone + '" aria-hidden="true">' + stat.icon + '</span>' +
        stat.label + '</dt><dd>' + stat.value + '<small>' + stat.unit + '</small></dd></div>'
      ).join('') + '</dl>' +
      '<section id="chapters" aria-labelledby="chapters-heading"><div class="section-heading"><div><h2 id="chapters-heading">章节学习</h2>' +
      '<p>回看课件例题，用交互实验检验直觉，再按原题号练习课件指定的教材题。</p></div><a href="#references" class="text-link">查看资料索引 <span aria-hidden="true">→</span></a></div>' +
      '<div class="chapter-grid">' + chapters.map(chapterCard).join('') + '</div></section>';
  }

  function questionCard(question, index, group, chapter) {
    const id = question.code ? 'book-' + question.code : 'q-' + (index + 1);
    const key = question.code ? id : group + '-' + (index + 1);
    const mainFigure = figure(question.figure) || placedFigure(group, id);
    const solutionFigures = (question.answerFigures || []).map(figure).join('') +
      (question.code ? placedFigure(chapter.id, id) : mainFigure ? '' : placedFigure(chapter?.id || group, 'review-' + (index + 1)));
    return '<article class="question" data-question="' + key + '" data-type="' + question.type + '" id="' + id + '" tabindex="-1">' +
      '<div class="question-head"><div><span class="question-id">' + (question.code || pad(index + 1)) + '</span><span class="question-type">' + question.type + '</span>' +
      (question.points ? '<span class="points">' + question.points + ' 分</span>' : '') +
      '<h3>' + question.title + '</h3></div><button type="button" class="button button-outline button-small question-done" ' +
      'data-done="' + key + '" aria-label="标记已做：' + question.title + '" aria-pressed="' + completed('questions', key) + '">' +
      (completed('questions', key) ? '✓ 已做' : '标记已做') + '</button></div>' +
      (question.code ? assignedSources(question, chapter) : '') +
      '<div class="question-prompt">' + blocks(question.prompt) + '</div>' +
      mainFigure +
      '<details class="answer"><summary><span class="answer-closed">展开参考答案</span><span class="answer-open">收起参考答案</span></summary>' +
      '<div class="answer-body">' + ordered(question.steps) + solutionFigures + '</div></details></article>';
  }

  function practiceMarkup(questions, group, showFilters, chapter) {
    const types = [...new Set(questions.map((question) => question.type))];
    return '<div class="practice" data-count="' + questions.length + '">' +
      '<div class="practice-tools">' +
      (showFilters ? '<div class="filters" aria-label="按题型筛选" role="group">' +
        ['全部', ...types].map((type, i) => '<button type="button" data-filter="' + type + '" aria-pressed="' + (i === 0) + '">' + type + '</button>').join('') +
        '</div>' : '') + '<span data-practice-count></span></div>' +
      '<div class="question-list">' + questions.map((question, i) => questionCard(question, i, group, chapter)).join('') + '</div></div>';
  }

  function callout(title, steps, kind = 'derivation') {
    return '<details class="study-callout ' + kind + '"><summary>' + title + '</summary><div class="callout-body">' +
      ordered(steps) + '</div></details>';
  }

  function renderExamples(chapter) {
    const fromSlides = slideExamples[chapter.id].map((example, i) =>
      '<article class="worked-example slide-example" id="ppt-' + (i + 1) + '" tabindex="-1">' +
      '<p class="source-label">' + sourceMarkup(slidePath(chapter), 'PPT 第 ' + example.pages + ' 页', parseInt(example.pages, 10)) +
      '</p><h3>' + example.title + '</h3>' + blocks(example.prompt) + placedFigure(chapter.id, 'ppt-' + (i + 1)) +
      callout('解题过程', example.steps, 'worked') + '</article>'
    );
    return fromSlides.join('') + '<article class="worked-example supplemental-example">' +
      '<p class="source-label">变式例题</p><h3>' + chapter.example.title + '</h3>' +
      blocks(chapter.example.prompt) + placedFigure(chapter.id, 'variant') + callout('解题过程', chapter.example.steps, 'worked') + '</article>';
  }

  function renderApplications(chapter) {
    return applications[chapter.id].map((application) => {
      const links = [];
      if (application.lab) {
        links.push('<a class="button button-outline button-small" data-lab-link href="' +
          fragment(chapter, 'lab/' + application.id) + '">用这组参数做实验 <span aria-hidden="true">→</span></a>');
      }
      if (application.next) {
        links.push('<a class="text-link" href="#ch-' + application.next + '/app-cart">小车案例续篇 · 第 ' +
          application.next + ' 章 <span aria-hidden="true">→</span></a>');
      }
      const source = application.source;
      return '<article class="application-card" id="app-' + application.id + '" tabindex="-1"><p class="source-label">' +
        application.field + '</p><h3>' + application.title + '</h3>' + blocks(application.prompt) +
        placedFigure(chapter.id, 'app-' + application.id) +
        callout('展开解析', application.steps, 'application-answer') +
        (links.length ? '<div class="case-links">' + links.join('') + '</div>' : '') +
        (source ? '<p><a class="text-link" href="' + source.url + '">' + source.label + '</a></p>' : '') + '</article>';
    }).join('');
  }

  function renderChapter(chapter) {
    const order = chapters.indexOf(chapter);
    const next = chapters[order + 1];
    const previous = chapters[order - 1];
    const isCompleted = completed('chapters', chapter.id);
    const guidance = notes[chapter.id];
    const textbook = assignedFor(chapter);
    const sections = [['notes', '知识点'], ['example', '课件例题'], ['lab', '交互实验'], ['applications', '跨学科应用'],
      ...(textbook.length ? [['textbook', '教材习题']] : []), ['exercises', '章末练习']];
    return '<header class="chapter-header"><div class="chapter-eyebrow"><span class="chapter-stamp tone-' + (chapter.id % 3) + '">' +
      pad(chapter.id) + '</span>第 ' + chapter.id + ' 章</div>' + titleMarkup(chapter.title) + '<p>' + chapter.summary + '</p>' +
      '<div class="topic-tags">' + chapter.keywords.map((word) => '<span>' + word + '</span>').join('') + '</div></header>' +
      '<div class="chapter-jump"><nav aria-label="本章内容">' + sections
        .map(([part, label]) => '<a href="' + fragment(chapter, part) + '">' + label + '</a>').join('') + '</nav>' +
      '<button type="button" class="button button-outline button-small chapter-done" data-chapter-done="' + chapter.id +
      '" aria-pressed="' + isCompleted + '">' + (isCompleted ? '✓ 本章已完成' : '标记本章完成') + '</button></div>' +
      '<div class="lesson-layout"><div class="lesson-content">' +
      '<section class="reading" aria-labelledby="notes" id="lesson-notes"><h2 id="notes" tabindex="-1">知识点</h2>' +
      '<p class="lesson-lead">' + guidance.intro + '</p>' +
      chapter.topics.map((part, i) => {
        const commentary = guidance.topics[i];
        return '<article class="lesson-topic" id="s-' + (i + 1) + '" tabindex="-1">' +
          '<p class="source-label">PPT ' + part.pages + ' 页</p><h3>' + part.title + '</h3>' +
          '<p class="lesson-context">' + commentary.context + '</p>' + blocks(part.content) +
          placedFigure(chapter.id, 's-' + (i + 1)) +
          (chapter.id === 6 && i === 5 ? motion?.surfaceMarkup() || '' : '') +
          (commentary.title ? callout(commentary.title, commentary.steps) : '') + '</article>';
      }).join('') + '</section>' +
      '<section class="lesson-part" aria-labelledby="example"><h2 id="example" tabindex="-1">课件例题</h2>' +
      '<p class="section-description">题目沿用 PPT 的场景和条件。先写出第一步，再展开解题过程。</p>' + renderExamples(chapter) + '</section>' +
      '<section class="lesson-part" aria-labelledby="lab"><h2 id="lab" tabindex="-1">交互实验</h2><div class="lab" id="lab-mount"></div></section>' +
      '<section class="lesson-part" aria-labelledby="applications"><h2 id="applications" tabindex="-1">跨学科应用</h2>' + renderApplications(chapter) + '</section>' +
      (textbook.length ? '<section class="lesson-part textbook-part" aria-labelledby="textbook">' +
        '<h2 id="textbook" tabindex="-1">课件指定的教材习题</h2><p class="section-description">题意按中文版第十二版整理。题号和页码可直接对照教材。</p>' +
        practiceMarkup(textbook, 'book', true, chapter) + '</section>' : '') +
      '<section class="lesson-part" aria-labelledby="exercises"><h2 id="exercises" tabindex="-1">章末练习</h2>' +
      '<p class="section-description">先独立作答，再展开参考答案核对推导和模型图。</p>' +
      practiceMarkup(chapter.exercises, 'ch' + chapter.id, true, chapter) + '</section>' +
      '<nav class="chapter-pagination" aria-label="切换章节">' +
      action(previous ? '← 第 ' + previous.id + ' 章' : '← 课程总览', previous ? fragment(previous) : '#home', 'outline') +
      action(next ? '第 ' + next.id + ' 章 →' : '模拟试卷 →', next ? fragment(next) : '#exam') + '</nav></div>' +
      '<aside class="topic-index" aria-label="本章目录"><h2>本章目录</h2><ol>' +
      chapter.topics.map((part, i) => '<li><a href="' + fragment(chapter, 's-' + (i + 1)) + '">' + part.title + '</a></li>').join('') +
      '</ol><ul class="topic-index-sections">' + sections.slice(1).map(([part, label]) =>
        '<li><a href="' + fragment(chapter, part) + '">' + label + '</a></li>'
      ).join('') + '</ul><a class="text-link" href="#references">对应资料与页码 →</a></aside></div>';
  }

  function renderExam() {
    const score = exam.reduce((total, question) => total + question.points, 0);
    return '<header class="chapter-header exam-header">' + titleMarkup('现代控制系统模拟卷') +
      '<p>按 2024 年秋考场回忆中的题型编写。用简答检验概念，用计算和分析题串起建模、稳定性与状态反馈。</p>' +
      '<div class="topic-tags"><span>6 道简答</span><span>4 道大题</span><span>总分 ' + score + ' 分</span></div></header>' +
      '<section class="exam-sheet" aria-labelledby="exam-heading"><div class="section-heading"><div><h2 id="exam-heading">试题与参考解答</h2>' +
      '<p>先做完试题，再按小问核对推导。最后一题沿用 24 分、四小问的结构。</p></div>' +
      '<button type="button" class="button button-outline button-small" data-close-answers>收起所有答案</button></div>' +
      practiceMarkup(exam, 'exam', false) + '</section>';
  }

  function sourceMarkup(path, label, page) {
    if (location.protocol !== 'file:') return label;
    const href = '../' + path.split('/').map(encodeURIComponent).join('/') + (page ? '#page=' + page : '');
    return '<a class="text-link" href="' + href + '">' + label + '</a>';
  }

  function assignedSources(question, chapter) {
    const pdfPages = question.book.map((page) => page + 23);
    const labels = [
      sourceMarkup('现代控制系统_十二_中文版.pdf', '教材第 ' + question.book.join('–') + ' 页 · PDF ' + pdfPages.join('–'),
        pdfPages[0]),
    ];
    if (question.slide) {
      const role = question.slideExample ? '往年 PPT 例题' : '往年 PPT';
      labels.push(sourceMarkup(slidePath(chapter), role + '第 ' + question.slide + ' 页', question.slide));
    }
    if (question.supplement) {
      labels.push(sourceMarkup(chapter.newer, '补充 PPT 第 ' + question.supplement + ' 页', question.supplement));
    }
    return '<ul class="textbook-sources" aria-label="题目出处">' + labels.map((label) => '<li>' + label + '</li>').join('') + '</ul>';
  }

  function textbookIndex() {
    return '<section class="reference-card" aria-labelledby="ref-textbook"><h2 id="ref-textbook">课件指定的教材习题</h2>' +
      '<p>共 ' + totalAssigned + ' 题，含补充课件列出的题目。点击题号查看题意、配图和折叠参考解答。</p>' +
      '<dl class="textbook-index">' + chapters.map((chapter) => {
        const questions = assignedFor(chapter);
        const links = questions.map(({ code, title }) => '<a class="button button-outline button-small" href="' +
          fragment(chapter, 'book-' + code) + '" aria-label="' + code + ' · ' + title + '">' + code + '</a>');
        if (!links.length) links.push('<a class="text-link" href="' + fragment(chapter, 'exercises') + '">查看本章章末练习 →</a>');
        return '<div><dt><a href="' + fragment(chapter, questions.length ? 'textbook' : 'exercises') +
          '">第 ' + chapter.id + ' 章</a></dt><dd>' + links.join('') + '</dd></div>';
      }).join('') + '</dl></section>';
  }

  function renderReferences() {
    return '<header class="chapter-header">' + titleMarkup('资料索引') +
      '<p>按往年课件的原章号对照学习。下表使用 PDF 阅读器显示的页码，教材的纸面页码可能不同。</p></header>' +
      '<section class="reference-card" aria-labelledby="ref-course"><h2 id="ref-course">课件与教材</h2>' +
      '<p>Richard C. Dorf 与 Robert H. Bishop，《现代控制系统》第十二版。网页版各知识单元附有往年 PPT 的对应页码。</p>' +
      '<div class="table-wrap"><table><thead><tr><th scope="col">章节</th><th scope="col">往年课件（PDF）</th>' +
      '<th scope="col">中文版教材</th><th scope="col">英文版习题解答</th></tr></thead><tbody>' +
      chapters.map((chapter) => '<tr><th scope="row"><a href="' + fragment(chapter) + '">第 ' + chapter.id + ' 章</a></th><td>' +
        sourceMarkup(slidePath(chapter), slidePath(chapter).split('/').pop(), 1) + '</td><td>' +
        sourceMarkup('现代控制系统_十二_中文版.pdf', chapter.book.join('–') + ' 页', chapter.book[0]) + '</td><td>' +
        sourceMarkup('现代控制系统第十二版答案（英文版）.pdf', '第 ' + chapter.solutions + ' 页起', chapter.solutions) + '</td></tr>'
      ).join('') + '</tbody></table></div>' +
      '<h3>当前课程的补充课件</h3><ul class="source-list">' + chapters.filter((chapter) => chapter.newer)
        .map((chapter) => '<li>' + sourceMarkup(chapter.newer, chapter.newer, 1) + '</li>').join('') + '</ul>' +
      '<p>资料路径以本地 CtrlSys 目录为基准。课件例题在章节中附有原页码及重新整理的解法。</p>' +
      '<h3>延伸阅读</h3><p>Åström 与 Murray 的教材可对照巡航、运放、网络和多变量状态模型。' +
      ' <a class="text-link" href="https://fbswiki.org/wiki/index.php/FBS">Feedback Systems 第二版</a></p></section>' +
      textbookIndex() +
      '<section class="reference-card" aria-labelledby="ref-exam"><h2 id="ref-exam">考试题型依据</h2>' +
      '<p>' + sourceMarkup('考场回忆 现代控制系统 2024秋.md', '《考场回忆 现代控制系统 2024秋》') +
      ' 记录了六道简答，以及电路写传递函数、弹簧写状态空间模型和第 11 章 24 分四小问。简答回忆涉及能控能观、反馈作用及第 11 章分析。</p>' +
      '<p>该回忆是单次考试的片段。作者记得第 5 章当年较少涉及，本站仍按该章完整范围安排学习和练习。模拟卷和章末习题按资料主题和题型编写。</p>' +
      action('打开模拟试卷 →', '#exam', 'outline') + '</section>';
  }

  function toggleMenu(open) {
    document.body.classList.toggle('drawer-open', open);
    document.querySelector('.workspace').inert = open;
    menu.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-label', open ? '关闭课程导航' : '打开课程导航');
    scrim.hidden = !open;
  }

  function filterPractice(list, selected) {
    for (const button of list.querySelectorAll('[data-filter]')) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === selected));
    }
    for (const item of list.querySelectorAll('[data-question]')) {
      item.hidden = selected !== '全部' && item.dataset.type !== selected;
    }
  }

  function scrollToPart(part, focus) {
    const target = part && view.contains(document.getElementById(part)) ? document.getElementById(part) : null;
    if (target) {
      if (target.hidden && target.matches('[data-question]')) filterPractice(target.closest('.practice'), '全部');
      if (focus) target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'start' });
    } else if (!part) {
      window.scrollTo(0, 0);
      if (focus) document.getElementById('page-title')?.focus({ preventScroll: true });
    }
  }

  function renderRoute(focus = true) {
    if (location.hash === '#main' && currentRoute) return;
    const [candidate, part, preset] = location.hash.slice(1).split('/');
    const route = (Object.hasOwn(titles, candidate) || byRoute.has(candidate)) ? candidate : 'home';
    const chapter = byRoute.get(route);
    if (currentRoute !== route) {
      disposeChart?.();
      disposeChart = undefined;
      disposeFigures?.();
      disposeFigures = undefined;
      disposeSurface?.();
      disposeSurface = undefined;
      currentLab = undefined;
      currentRoute = route;
      if (chapter) {
        progress.recent = chapter.id;
        saveProgress();
        view.innerHTML = renderChapter(chapter);
        currentLab = mountLab(document.getElementById('lab-mount'), chapter.id);
        disposeChart = currentLab.dispose;
      } else if (route === 'exam') {
        view.innerHTML = renderExam();
      } else if (route === 'references') {
        view.innerHTML = renderReferences();
      } else {
        view.innerHTML = renderHome();
        disposeChart = mountHero(document.getElementById('hero-plot'));
      }
      const title = chapter?.title || titles[route];
      window.renderMathInElement?.(view, {
        delimiters: [
          { left: '\\[', right: '\\]', display: true },
          { left: '$', right: '$', display: false },
        ],
        trust: false,
      });
      if (chapter || route === 'exam') disposeFigures = figures?.mount(view);
      if (chapter?.id === 6) disposeSurface = motion?.mountSurface(view);
      document.title = title + ' · CtrlSys 复习实验室';
      document.getElementById('breadcrumb-current').textContent = title;
      for (const link of sidebar.querySelectorAll('[data-route]')) {
        if (link.dataset.route === route) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
      for (const list of view.querySelectorAll('.practice')) updatePracticeCount(list);
      updateProgress();
    }
    if (chapter && part === 'lab' && preset) {
      const application = applications[chapter.id].find((item) => item.id === preset);
      if (application?.lab) currentLab.applySettings(application.lab, application.title);
    }
    toggleMenu(false);
    requestAnimationFrame(() => scrollToPart(part, focus));
  }

  view.addEventListener('click', (event) => {
    const labLink = event.target.closest('[data-lab-link]');
    if (labLink?.hash === location.hash) {
      event.preventDefault();
      renderRoute();
      return;
    }
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.filter) {
      filterPractice(button.closest('.practice'), button.dataset.filter);
      return;
    }
    if (button.hasAttribute('data-close-answers')) {
      view.querySelectorAll('.answer[open]').forEach((answer) => { answer.open = false; });
      document.getElementById('announcement').textContent = '已收起所有参考答案';
      return;
    }
    const question = button.dataset.done;
    const chapter = button.dataset.chapterDone;
    if (!question && !chapter) return;
    const group = question ? 'questions' : 'chapters';
    const id = question || chapter;
    const marked = !completed(group, id);
    progress[group] = marked ? [...progress[group], id] : progress[group].filter((saved) => saved !== id);
    saveProgress();
    button.setAttribute('aria-pressed', String(marked));
    if (question) {
      button.textContent = marked ? '✓ 已做' : '标记已做';
      updatePracticeCount(button.closest('.practice'));
    } else {
      button.textContent = marked ? '✓ 本章已完成' : '标记本章完成';
      updateProgress();
    }
  });

  function updateSearch() {
    const terms = normalize(searchInput.value.trim()).split(/\s+/).filter(Boolean);
    const matches = terms.length ? searchIndex.filter((item) => terms.every((term) => item.searchText.includes(term))) : [];
    matches.sort((a, b) =>
      terms.filter((term) => b.titleText.includes(term)).length - terms.filter((term) => a.titleText.includes(term)).length);
    const shown = matches.slice(0, 20);
    document.getElementById('search-status').textContent = terms.length
      ? (matches.length ? '找到 ' + matches.length + ' 项' + (matches.length > shown.length ? '，显示前 ' + shown.length + ' 项' : '') : '未找到相关内容')
      : '输入章节名、概念或教材题号。';
    searchResults.replaceChildren(...shown.map((item) => {
      const row = document.createElement('li');
      const link = document.createElement('a');
      const label = document.createElement('strong');
      const context = document.createElement('span');
      link.href = item.href;
      label.textContent = item.title;
      context.textContent = item.location;
      link.append(label, context);
      row.append(link);
      return row;
    }));
  }

  function openSearch() {
    if (searchDialog.open) return;
    updateSearch();
    searchDialog.showModal();
    searchInput.focus();
  }

  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    toggleMenu(open);
    if (open) sidebar.querySelector('[aria-current="page"]')?.focus();
  });
  window.matchMedia('(max-width: 820px)').addEventListener('change', () => toggleMenu(false));
  scrim.addEventListener('click', () => { toggleMenu(false); menu.focus(); });
  sidebar.addEventListener('click', (event) => {
    if (event.target.closest('a')?.hash === location.hash) {
      toggleMenu(false);
      scrollToPart('', true);
    }
  });
  document.querySelector('.skip-link').addEventListener('click', (event) => {
    event.preventDefault();
    main.focus();
    main.scrollIntoView({ block: 'start' });
  });
  document.getElementById('search-trigger').addEventListener('click', openSearch);
  document.getElementById('search-close').addEventListener('click', () => searchDialog.close());
  searchInput.addEventListener('input', updateSearch);
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing && searchResults.firstElementChild) {
      event.preventDefault();
      searchResults.querySelector('a').click();
    }
  });
  searchResults.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    searchDialog.close();
    if (link.hash === location.hash) scrollToPart(link.hash.split('/')[1] || '', true);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.body.classList.contains('drawer-open')) {
      toggleMenu(false);
      menu.focus();
    }
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey &&
      !event.target.closest('input, select, textarea, [contenteditable="true"]') && !searchDialog.open) {
      event.preventDefault();
      openSearch();
    }
  });
  window.addEventListener('hashchange', () => renderRoute());
  renderRoute(false);
})();
