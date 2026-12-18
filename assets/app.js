(() => {
  const { chapters, exam } = window.CtrlCourse;
  const notes = window.CtrlLessonNotes;
  const chapterGuide = window.CtrlChapterGuide;
  const mathBasics = window.CtrlMathBasics;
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
  const titles = { home: '课程总览', math: '数学补给', exam: '模拟试卷', references: '资料索引' };
  const action = (label, href, variant = 'primary') => '<a class="button button-' + variant + '" href="' + href + '">' + label + '</a>';
  const completed = (group, id) => progress[group].includes(String(id));
  let currentRoute;
  let disposeChart;
  const chapterDisposers = [];
  let currentLab;
  const progress = loadProgress();
  const learning = [
    { label: '课件章节', value: chapters.length, unit: '章', icon: '▤', tone: 'indigo' },
    { label: '交互实验', value: chapters.length, unit: '组', icon: '∿', tone: 'teal' },
    { label: '章末练习', value: totalExercises, unit: '题', icon: '✓', tone: 'amber' },
  ];
  const chapterTabs = [
    { pane: 'guide', part: '', label: '导学' },
    { pane: 'lessons', part: 's-1', label: '讲义' },
    { pane: 'cases', part: 'example', label: '例题与应用' },
    { pane: 'lab', part: 'lab', label: '实验' },
    { pane: 'practice', part: 'exercises', label: '练习' },
  ];
  const courseStages = [
    { title: '从调速度到预测运动', chapters: [1, 2, 3] },
    { title: '看反馈管不管用', chapters: [4, 5, 6] },
    { title: '自己设计控制办法', chapters: [11] },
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
      ...chapter.topics.map((topic, i) => {
        const lesson = chapterGuide[chapter.id].lessons[i];
        return {
          href: fragment(chapter, 's-' + (i + 1)), title: chapter.id + '.' + (i + 1) + ' ' + lesson.title, location: name + ' · 讲义',
          terms: [topic.title, lesson.goal, lesson.opening, lesson.takeaway, lesson.look,
            ...lesson.parts.flatMap((part) => [part.title, ...part.content]), ...lesson.check,
            notes[chapter.id].topics[i].context, notes[chapter.id].topics[i].title, ...topic.content].filter(Boolean).join(' '),
        };
      }),
      { href: fragment(chapter, 'lab'), title: '第 ' + chapter.id + ' 章交互实验', location: name + ' · 实验', terms: chapter.keywords.join(' ') },
      { href: fragment(chapter, 'variant'), title: chapter.example.title, location: name + ' · 变式例题', terms: toArray(chapter.example.prompt).join(' ') },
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
  })), mathBasics.map((item) => ({
    href: '#math/' + item.id, title: item.title, location: '数学补给', terms: item.content.join(' '),
  }))).map((item) => ({ ...item, titleText: normalize(item.title), searchText: normalize(item.title + ' ' + item.location + ' ' + item.terms) }));
  const entriesByLink = new Map(searchIndex.map((item) => [item.href, item]));
  const readingByExample = new Map();
  const lessonHref = (chapter, part) => part.startsWith('#') ? part : fragment(chapter, part);
  function addReading(href, lesson) {
    if (!readingByExample.has(href)) readingByExample.set(href, new Set());
    readingByExample.get(href).add(lesson);
  }
  for (const chapter of chapters) {
    const guide = chapterGuide[chapter.id];
    guide.practiceReading.forEach((section, i) => addReading(fragment(chapter, 'q-' + (i + 1)), fragment(chapter, 's-' + section)));
    for (const [part, reference] of Object.entries(guide.extraReading)) {
      addReading(fragment(chapter, part), lessonHref(chapter, reference));
    }
    guide.lessons.forEach((lesson, index) => {
      const current = fragment(chapter, 's-' + (index + 1));
      for (const part of lesson.links) addReading(lessonHref(chapter, part), current);
    });
  }
  const examReading = [
    ['#ch-11/s-2'], ['#ch-4/s-2', '#ch-4/s-3'], ['#ch-3/s-5'], ['#ch-6/s-1'], ['#ch-11/s-5'],
    ['#ch-11/s-6', '#ch-11/s-8'], ['#ch-2/s-4'], ['#ch-3/s-2', '#ch-3/s-5'], ['#ch-6/s-3'], ['#ch-11/s-9'],
  ];
  examReading.forEach((references, i) => references.forEach((href) => addReading('#exam/q-' + (i + 1), href)));

  function readingLinks(label, hrefs) {
    if (!hrefs?.length) return '';
    return '<div class="reading-links"><strong>' + label + '</strong><ul>' + hrefs.map((href) =>
      '<li><a class="text-link" href="' + href + '">' + entriesByLink.get(href).title + '</a></li>'
    ).join('') + '</ul></div>';
  }

  function beforeExample(chapter, part) {
    const href = chapter ? fragment(chapter, part) : '#exam/' + part;
    return readingLinks('卡住时可以回看', [...(readingByExample.get(href) || [])]);
  }

  document.getElementById('chapter-nav').innerHTML = chapters.map((chapter) =>
    '<a class="nav-link" data-route="ch-' + chapter.id + '" href="' + fragment(chapter) + '"><span class="chapter-num">' +
    pad(chapter.id) + '</span><span>' + chapter.short + '</span></a>'
  ).join('');

  function chapterCard(chapter) {
    return '<a class="chapter-card" href="' + fragment(chapter) + '">' +
      '<div class="chapter-card-top"><span class="chapter-stamp tone-' + (chapter.id % 3) + '">' + pad(chapter.id) + '</span>' +
      '<span class="card-arrow" aria-hidden="true">↗</span></div>' +
      '<h4>' + chapter.title + '</h4><p>' + chapterGuide[chapter.id].thread + '</p>' +
      '<div class="card-meta"><span>' + chapter.topics.length + ' 节讲义</span><span>' + (chapter.exercises.length + assignedFor(chapter).length) + ' 道习题</span>' +
      (completed('chapters', chapter.id) ? '<strong>已完成</strong>' : '') + '</div></a>';
  }

  function renderHome() {
    const recent = chapters.find((chapter) => chapter.id === progress.recent);
    const first = recent || chapters.find((chapter) => !completed('chapters', chapter.id)) || chapters[0];
    return '<section class="hero" aria-labelledby="page-title"><div class="hero-copy">' +
      titleMarkup('现代控制系统复习') +
      '<p class="hero-description">小车驶上地毯，速度慢了。它怎样发现自己慢了，又该多给多少动力？跟着这辆车，从读懂第一张图到亲手设计一套控制方法。</p>' +
      '<div class="hero-actions">' + action((recent ? '继续学习' : '从第一节开始') + ' <span aria-hidden="true">→</span>',
        fragment(first, recent ? '' : 's-1'), 'hero') +
      action('数学补给', '#math', 'hero-secondary') + '</div></div>' +
      '<figure class="hero-plot" id="hero-plot"><div class="hero-plot-title"><strong>给了新目标，小车怎样追上去？</strong></div>' +
      '<canvas role="img" aria-label="横轴是时间，小车先超过目标值，摆动逐渐变小，最后接近目标 1"></canvas><figcaption class="plot-legend"></figcaption></figure></section>' +
      '<dl class="overview-stats" aria-label="课程内容">' + learning.map((stat) =>
        '<div><dt><span class="stat-icon ' + stat.tone + '" aria-hidden="true">' + stat.icon + '</span>' +
        stat.label + '</dt><dd>' + stat.value + '<small>' + stat.unit + '</small></dd></div>'
      ).join('') + '</dl>' +
      '<section id="chapters" aria-labelledby="chapters-heading"><div class="section-heading"><div><h2 id="chapters-heading">学习顺序</h2></div>' +
      '<a href="#references" class="text-link">查看资料索引 <span aria-hidden="true">→</span></a></div>' +
      courseStages.map((stage) => '<section class="course-stage"><h3>' + stage.title + '</h3><div class="chapter-grid">' +
        stage.chapters.map((id) => chapterCard(byRoute.get('ch-' + id))).join('') + '</div></section>').join('') + '</section>';
  }

  function questionCard(question, index, group, chapter) {
    const id = question.code ? 'book-' + question.code : 'q-' + (index + 1);
    const key = question.code ? id : group + '-' + (index + 1);
    const mainFigure = figure(question.figure) || placedFigure(group, id);
    const heading = group === 'book' ? 'h3' : 'h4';
    const solutionFigures = (question.answerFigures || []).map(figure).join('') +
      (question.code ? placedFigure(chapter.id, id) : mainFigure ? '' : placedFigure(chapter?.id || group, 'review-' + (index + 1)));
    return '<article class="question" data-question="' + key + '" data-type="' + question.type + '" id="' + id + '" tabindex="-1">' +
      '<div class="question-head"><div><span class="question-id">' + (question.code || pad(index + 1)) + '</span><span class="question-type">' + question.type + '</span>' +
      (question.points ? '<span class="points">' + question.points + ' 分</span>' : '') +
      '<' + heading + '>' + question.title + '</' + heading + '></div><button type="button" class="button button-outline button-small question-done" ' +
      'data-done="' + key + '" aria-label="标记已做：' + question.title + '" aria-pressed="' + completed('questions', key) + '">' +
      (completed('questions', key) ? '✓ 已做' : '标记已做') + '</button></div>' +
      (question.code ? assignedSources(question, chapter) : '') + beforeExample(chapter, id) +
      '<div class="question-prompt">' + blocks(question.prompt) + '</div>' +
      mainFigure +
      '<details class="answer"><summary><span class="answer-closed">展开参考答案</span><span class="answer-open">收起参考答案</span></summary>' +
      '<div class="answer-body">' + ordered(question.steps) + solutionFigures + '</div></details></article>';
  }

  function practiceMarkup(questions, group, showFilters, chapter) {
    const values = questions.map((question, index) => ({ question, index }));
    const availableTypes = [...new Set(questions.map((question) => question.type))];
    const preferredTypes = ['简答', '计算', '综合'];
    const types = group === 'book' ? availableTypes : [
      ...preferredTypes.filter((type) => availableTypes.includes(type)),
      ...availableTypes.filter((type) => !preferredTypes.includes(type)),
    ];
    const cards = (entries) => '<div class="question-list">' + entries.map(({ question, index }) =>
      questionCard(question, index, group, chapter)).join('') + '</div>';
    const list = group === 'book' ? cards(values) : types.map((type) =>
      '<section class="practice-group" data-practice-type="' + type + '"><h3>' + type + '题</h3>' +
      cards(values.filter(({ question }) => question.type === type)) + '</section>'
    ).join('');
    return '<div class="practice" data-count="' + questions.length + '">' +
      '<div class="practice-tools">' +
      (showFilters ? '<div class="filters" aria-label="按题型筛选" role="group">' +
        ['全部', ...types].map((type, i) => '<button type="button" data-filter="' + type + '" aria-pressed="' + (i === 0) + '">' + type + '</button>').join('') +
        '</div>' : '') + '<span data-practice-count></span></div>' +
      list + '</div>';
  }

  function callout(title, steps, kind = 'derivation') {
    return '<details class="study-callout ' + kind + '"><summary>' + title + '</summary><div class="callout-body">' +
      ordered(steps) + '</div></details>';
  }

  function renderExamples(chapter) {
    const fromSlides = slideExamples[chapter.id].map((example, i) =>
      '<article class="worked-example slide-example" id="ppt-' + (i + 1) + '" tabindex="-1">' +
      '<p class="source-label">' + sourceMarkup(slidePath(chapter), 'PPT 第 ' + example.pages + ' 页', parseInt(example.pages, 10)) +
      '</p><h3>' + example.title + '</h3>' + beforeExample(chapter, 'ppt-' + (i + 1)) +
      blocks(example.prompt) + placedFigure(chapter.id, 'ppt-' + (i + 1)) +
      callout('解题过程', example.steps, 'worked') + '</article>'
    );
    return fromSlides.join('') + '<article class="worked-example supplemental-example" id="variant" tabindex="-1">' +
      '<p class="source-label">变式例题</p><h3>' + chapter.example.title + '</h3>' + beforeExample(chapter, 'variant') +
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
        application.field + '</p><h3>' + application.title + '</h3>' + beforeExample(chapter, 'app-' + application.id) + blocks(application.prompt) +
        placedFigure(chapter.id, 'app-' + application.id) +
        callout('展开解析', application.steps, 'application-answer') +
        (links.length ? '<div class="case-links">' + links.join('') + '</div>' : '') +
        (source ? '<p><a class="text-link" href="' + source.url + '">' + source.label + '</a></p>' : '') + '</article>';
    }).join('');
  }

  function lessonLinks(chapter) {
    return chapterGuide[chapter.id].lessons.map((lesson, i) =>
      '<li><a data-lesson-link="' + (i + 1) + '" href="' + fragment(chapter, 's-' + (i + 1)) + '">' +
      '<span class="lesson-index-number">' + chapter.id + '.' + (i + 1) + '</span>' + lesson.title + '</a></li>'
    ).join('');
  }

  function renderGuide(chapter) {
    const guide = chapterGuide[chapter.id];
    const done = completed('chapters', chapter.id);
    return '<section class="guide-panel guide-opening" aria-labelledby="guide-question"><h2 id="guide-question" tabindex="-1">' + guide.question + '</h2>' +
      '<p>' + guide.intro + '</p><h3>学完能做什么</h3><ul class="guide-objectives">' +
      guide.objectives.map((goal) => '<li>' + goal + '</li>').join('') + '</ul></section>' +
      '<section class="guide-panel" aria-labelledby="sequence"><div class="pane-heading"><h2 id="sequence" tabindex="-1">分节目录</h2>' +
      '<a class="text-link" href="' + fragment(chapter, 'notes') + '">通读本章 →</a></div>' +
      '<ol class="study-path">' + guide.lessons.map((lesson, i) =>
        '<li><a href="' + fragment(chapter, 's-' + (i + 1)) + '"><span class="path-number">' +
        chapter.id + '.' + (i + 1) + '</span><span><strong>' + lesson.title + '</strong><span class="path-goal">' +
        lesson.goal + '</span></span><span class="path-arrow" aria-hidden="true">→</span></a></li>'
      ).join('') + '</ol></section>' +
      '<section class="guide-panel guide-recap" aria-labelledby="recap"><h2 id="recap" tabindex="-1">本章小结</h2><p>' + guide.recap + '</p>' +
      '<details class="guide-terms" id="terms"><summary>术语速查</summary><dl>' +
      guide.terms.map(([term, definition]) => '<div><dt>' + term + '</dt><dd>' + definition + '</dd></div>').join('') + '</dl></details>' +
      '<div class="guide-actions">' + action('做章末练习', fragment(chapter, 'exercises'), 'outline') +
      '<button type="button" class="button button-outline chapter-done" data-chapter-done="' + chapter.id +
      '" aria-pressed="' + done + '">' + (done ? '✓ 本章已完成' : '标记本章完成') + '</button></div></section>';
  }

  function checkpoint([prompt, answer], heading = 'h4') {
    return '<section class="lesson-check"><' + heading + '>试试看</' + heading + '>' + block(prompt) +
      '<details><summary>看看怎么想</summary>' + blocks(answer) + '</details></section>';
  }

  function renderMathBasics() {
    return '<header class="chapter-header">' + titleMarkup('数学补给') +
      '<p>看到一个熟悉的符号却想不起怎么用，可以在这里做个小例子，再返回原来那一节。</p></header>' +
      '<div class="math-basics"><nav class="guide-panel" aria-label="数学补给目录"><ul class="math-index">' +
      mathBasics.map(({ id, title }) => '<li><a class="text-link" href="#math/' + id + '">' + title + '</a></li>').join('') +
      '</ul></nav>' + mathBasics.map((item) =>
        '<article class="guide-panel math-card" id="' + item.id + '" tabindex="-1"><h2>' + item.title + '</h2>' +
        blocks(item.content) + checkpoint(item.check, 'h3') + '</article>'
      ).join('') + '</div>';
  }

  function renderLesson(chapter, topic, index) {
    const lesson = chapterGuide[chapter.id].lessons[index];
    const detail = notes[chapter.id].topics[index];
    const ref = 's-' + (index + 1);
    const next = chapterGuide[chapter.id].lessons[index + 1];
    const previous = index > 0 ? 's-' + index : '';
    const visual = '<div class="lesson-visual"><p>' + lesson.look + '</p>' + placedFigure(chapter.id, ref) +
      (chapter.id === 6 && index === 5 ? motion?.surfaceMarkup() || '' : '') + '</div>';
    const teaching = lesson.parts.map((part, i) =>
      '<section class="lesson-explanation"><h4>' + part.title + '</h4>' + blocks(part.content) + '</section>' +
      (i === 1 ? visual : '')
    ).join('');
    const related = lesson.links.map((part) => {
      const href = lessonHref(chapter, part);
      const entry = entriesByLink.get(href);
      return '<li><a class="text-link" href="' + href + '">' + entry.title + '</a>' +
        '<span>' + entry.location + '</span></li>';
    }).join('');
    return '<article class="lesson-topic" data-lesson="' + (index + 1) + '" id="' + ref + '" tabindex="-1">' +
      '<header class="lesson-topic-header"><h3><span class="lesson-number">' + chapter.id + '.' + (index + 1) + '</span> ' + lesson.title + '</h3>' +
      '<p class="lesson-goal">' + lesson.goal + '</p></header><p class="lesson-opening">' + lesson.opening + '</p>' +
      readingLinks('用到的旧知识', lesson.review?.map((part) => lessonHref(chapter, part))) + teaching +
      '<div class="lesson-key"><h4>这节记住一件事</h4>' + block(lesson.takeaway) + '</div>' + checkpoint(lesson.check) +
      '<section class="lesson-related"><h4>把这节的方法用一遍</h4><ul>' + related + '</ul></section>' +
      '<details class="lesson-detail"><summary>对照课件 · ' + topic.title + '</summary><div class="lesson-detail-body">' +
      '<p class="source-label">' + sourceMarkup(slidePath(chapter), '往年 PPT ' + topic.pages, parseInt(topic.pages, 10)) +
      '</p>' + block(detail.context) + blocks(topic.content) + '</div></details>' +
      (detail.title ? callout(detail.title, detail.steps) : '') +
      '<footer class="lesson-onward">' + block(lesson.onward) +
      '<nav class="lesson-pagination" aria-label="切换小节">' +
      '<a class="button button-outline" data-prev-lesson href="' + fragment(chapter, previous) + '">' +
      (previous ? '← 上一节' : '← 本章导学') + '</a>' +
      '<a class="button button-primary" data-next-lesson href="' + fragment(chapter, next ? 's-' + (index + 2) : 'exercises') + '">' +
      (next ? next.title : '去做章末练习') + ' →</a></nav></footer></article>';
  }

  function renderLessons(chapter) {
    return '<section class="reading" aria-labelledby="notes" id="lesson-notes">' +
      '<div class="pane-heading"><h2 id="notes" tabindex="-1">分节讲义</h2>' +
      '<a class="text-link" href="' + fragment(chapter, 'notes') + '" data-read-all>通读本章 →</a></div>' +
      '<details class="lesson-picker"><summary>跳到本章其他小节</summary><ol>' + lessonLinks(chapter) + '</ol></details>' +
      chapter.topics.map((topic, i) => renderLesson(chapter, topic, i)).join('') + '</section>';
  }

  function renderCases(chapter) {
    return '<section class="lesson-part" aria-labelledby="example"><div class="pane-heading"><h2 id="example" tabindex="-1">课件例题</h2>' +
      '<a class="text-link" href="' + fragment(chapter, 'applications') + '">跨学科应用 ↓</a></div>' +
      '<ol class="example-index">' + slideExamples[chapter.id].map((example, index) =>
        '<li><a href="' + fragment(chapter, 'ppt-' + (index + 1)) + '">' + example.title + '</a></li>'
      ).join('') + '</ol>' + renderExamples(chapter) + '</section>' +
      '<section class="lesson-part" aria-labelledby="applications"><h2 id="applications" tabindex="-1">跨学科应用</h2>' + renderApplications(chapter) + '</section>';
  }

  function renderPractice(chapter) {
    const textbook = assignedFor(chapter);
    return '<section class="lesson-part" aria-labelledby="exercises"><div class="pane-heading"><h2 id="exercises" tabindex="-1">章末练习</h2>' +
      (textbook.length ? '<a class="text-link" href="' + fragment(chapter, 'textbook') + '">课件指定教材题 ↓</a>' : '') +
      '</div>' + practiceMarkup(chapter.exercises, 'ch' + chapter.id, true, chapter) + '</section>' +
      (textbook.length ? '<section class="lesson-part textbook-part" aria-labelledby="textbook">' +
        '<h2 id="textbook" tabindex="-1">课件指定教材题</h2>' +
        '<p class="section-description">按中文版第十二版的原题号和页码核对。</p>' +
        practiceMarkup(textbook, 'book', true, chapter) + '</section>' : '');
  }

  const paneRenderers = {
    guide: renderGuide,
    lessons: renderLessons,
    cases: renderCases,
    lab: (chapter) => '<section class="lesson-part" aria-labelledby="lab"><h2 id="lab" tabindex="-1">交互实验</h2>' +
      '<p class="lab-first-try">' + chapterGuide[chapter.id].lab + '</p>' + beforeExample(chapter, 'lab') +
      '<div class="lab" id="lab-mount"></div></section>',
    practice: renderPractice,
  };

  function renderChapter(chapter) {
    const order = chapters.indexOf(chapter);
    const next = chapters[order + 1];
    const previous = chapters[order - 1];
    return '<div class="chapter-route"><header class="chapter-header"><div class="chapter-eyebrow">第 ' + chapter.id + ' 章</div>' +
      titleMarkup(chapter.title) + '<p>' + chapterGuide[chapter.id].thread + '</p></header>' +
      '<nav class="chapter-jump" aria-label="本章学习">' + chapterTabs.map(({ pane, part, label }) =>
        '<a data-pane-link="' + pane + '" href="' + fragment(chapter, part) + '">' + label + '</a>').join('') + '</nav>' +
      '<div class="lesson-layout"><div class="lesson-content">' +
      '<div data-chapter-panes></div><nav class="chapter-pagination" aria-label="切换章节">' +
      action(previous ? '← 第 ' + previous.id + ' 章' : '← 课程总览', previous ? fragment(previous) : '#home', 'outline') +
      action(next ? '第 ' + next.id + ' 章 →' : '模拟试卷 →', next ? fragment(next) : '#exam', 'outline') + '</nav></div>' +
      '<aside class="topic-index" aria-label="本章目录"><h2>本章目录</h2><ol>' + lessonLinks(chapter) +
      '</ol><ul class="topic-index-sections"><li><a href="' + fragment(chapter, 'recap') + '">本章小结与术语</a></li>' +
      (assignedFor(chapter).length ? '<li><a href="' + fragment(chapter, 'textbook') + '">课件指定教材题</a></li>' : '') +
      '</ul><a class="text-link" href="#references">课件与资料索引 →</a></aside></div></div>';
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
      action('打开模拟试卷 →', '#exam', 'outline') + '</section>' +
      '<section class="reference-card" aria-labelledby="ref-writing"><h2 id="ref-writing">讲义编排参考</h2>' +
      '<p>本章目标、带步骤的例题和节内自测借鉴了 OpenStax 的写法。每节先用具体情景提出问题，再通过图和方程解释，借鉴了 3Blue1Brown 的讲解顺序。</p>' +
      '<ul class="source-list"><li><a class="text-link" href="https://openstax.org/books/calculus-volume-1/pages/4-3-maxima-and-minima">' +
      'OpenStax · Maxima and Minima</a></li><li><a class="text-link" href="https://www.3blue1brown.com/lessons/eigenvalues/">' +
      '3Blue1Brown · Eigenvectors and Eigenvalues</a></li><li><a class="text-link" href="https://www.khanacademy.org/math/algebra-home/alg-linear-eq-func">' +
      'Khan Academy · Linear equations, functions, &amp; graphs</a></li></ul></section>';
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
    for (const group of list.querySelectorAll('[data-practice-type]')) {
      group.hidden = selected !== '全部' && group.dataset.practiceType !== selected;
    }
  }

  function typeset(element) {
    window.renderMathInElement?.(element, {
      delimiters: [
        { left: '\\[', right: '\\]', display: true },
        { left: '$', right: '$', display: false },
      ],
      trust: false,
    });
  }

  function chapterPane(chapter, part = '') {
    const lesson = /^s-(\d+)$/.exec(part);
    const index = lesson ? Number(lesson[1]) : 0;
    if (index >= 1 && index <= chapter.topics.length) return { name: 'lessons', index };
    if (part === 'notes') return { name: 'lessons' };
    if (chapter.id === 6 && part === 'stability-surface') return { name: 'lessons', index: 6 };
    if (part === 'lab') return { name: 'lab' };
    if (part === 'example' || part === 'variant' || part === 'applications' || /^(ppt|app)-/.test(part)) return { name: 'cases' };
    if (part === 'exercises' || part === 'textbook' || /^(q|book)-/.test(part)) return { name: 'practice' };
    return { name: 'guide' };
  }

  function showLesson(pane, index) {
    for (const lesson of pane.querySelectorAll('[data-lesson]')) {
      lesson.hidden = Boolean(index) && Number(lesson.dataset.lesson) !== index;
    }
    pane.querySelector('[data-read-all]').hidden = !index;
  }

  function showChapterPane(chapter, part) {
    const { name, index } = chapterPane(chapter, part);
    const panels = view.querySelector('[data-chapter-panes]');
    let pane = panels.querySelector('[data-chapter-pane="' + name + '"]');
    const fresh = !pane;
    if (fresh) {
      pane = document.createElement('div');
      pane.className = 'chapter-pane';
      pane.dataset.chapterPane = name;
      pane.innerHTML = paneRenderers[name](chapter);
      panels.append(pane);
    }
    for (const panel of panels.children) panel.hidden = panel !== pane;
    for (const link of view.querySelectorAll('[data-pane-link]')) {
      if (link.dataset.paneLink === name) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    for (const link of view.querySelectorAll('[data-lesson-link]')) {
      if (Number(link.dataset.lessonLink) === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    if (name === 'lessons') showLesson(pane, index);
    if (name !== 'lab') currentLab?.pause();
    if (!fresh) return;
    if (name === 'lab') {
      currentLab = mountLab(pane.querySelector('#lab-mount'), chapter.id);
      chapterDisposers.push(currentLab.dispose);
    }
    typeset(pane);
    chapterDisposers.push(figures?.mount(pane), motion?.mountSurface(pane));
    for (const list of pane.querySelectorAll('.practice')) updatePracticeCount(list);
  }

  function scrollToPart(part, focus) {
    const target = part && view.contains(document.getElementById(part)) ? document.getElementById(part) : null;
    if (target) {
      if (target.hidden && target.matches('[data-question]')) filterPractice(target.closest('.practice'), '全部');
      if (focus) target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'start' });
    } else {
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
      for (const cleanup of chapterDisposers.splice(0)) cleanup?.();
      currentLab = undefined;
      currentRoute = route;
      if (chapter) {
        progress.recent = chapter.id;
        saveProgress();
        view.innerHTML = renderChapter(chapter);
      } else if (route === 'exam') {
        view.innerHTML = renderExam();
      } else if (route === 'references') {
        view.innerHTML = renderReferences();
      } else if (route === 'math') {
        view.innerHTML = renderMathBasics();
      } else {
        view.innerHTML = renderHome();
        disposeChart = mountHero(document.getElementById('hero-plot'));
      }
      const title = chapter?.title || titles[route];
      if (!chapter) typeset(view);
      if (route === 'exam') disposeChart = figures?.mount(view);
      document.title = title + ' · CtrlSys 复习实验室';
      document.getElementById('breadcrumb-current').textContent = title;
      for (const link of sidebar.querySelectorAll('[data-route]')) {
        if (link.dataset.route === route) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
      for (const list of view.querySelectorAll('.practice')) updatePracticeCount(list);
      updateProgress();
    }
    if (chapter) showChapterPane(chapter, part);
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
