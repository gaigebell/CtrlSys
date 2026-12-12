(() => {
  const tex = String.raw;
  const color = {
    ink: '#263750', muted: '#617393', grid: '#dfe7f4', violet: '#5448c6',
    teal: '#007d84', amber: '#a65a24', rose: '#b83f59', surface: '#fff',
  };
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const number = (value, digits = 2) => Number(value.toFixed(digits)).toString().replace('-', '−');
  const radians = (degrees) => Math.PI * degrees / 180;

  function valueAt(points, t) {
    let low = 0;
    let high = points.length - 1;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (points[mid][0] <= t) low = mid;
      else high = mid;
    }
    const [t0, v0] = points[low];
    const [t1, v1] = points[high];
    const fraction = clamp((t - t0) / (t1 - t0), 0, 1);
    return v0 + fraction * (v1 - v0);
  }

  function canvasTools(canvas, width, height) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const pixelsWide = Math.round(rect.width * scale);
    const pixelsHigh = Math.round(rect.height * scale);
    if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
    if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(pixelsWide / width, 0, 0, pixelsHigh / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const path = (points, ink = color.ink, width = 2, dashed = false) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.setLineDash(dashed ? [6, 5] : []);
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.setLineDash([]);
    };
    const label = (x, y, str, ink = color.ink, size = 16, align = 'center') => {
      ctx.font = size + 'px "Segoe UI", "Microsoft YaHei", sans-serif';
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ink;
      ctx.fillText(str, x, y);
    };
    const dot = (x, y, r, fill, outline = '') => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fillStyle = fill;
      ctx.fill();
      if (outline) {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    };
    const box = (x, y, w, h, fill, outline = '', radius = 8) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fillStyle = fill;
      ctx.fill();
      if (outline) {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    };
    const polygon = (points, fill, outline, width = 0.7) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (outline) {
        ctx.strokeStyle = outline;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    };
    const arrow = (from, to, ink = color.ink) => {
      path([from, to], ink, 2);
      const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
      const end = (offset) => [to[0] - 8 * Math.cos(angle + offset), to[1] - 8 * Math.sin(angle + offset)];
      polygon([to, end(0.55), end(-0.55)], ink);
    };
    return { path, label, dot, box, polygon, arrow };
  }

  function projection(centerX, centerY, scale, angle, heightScale = scale) {
    const sine = Math.sin(radians(angle));
    const cosine = Math.cos(radians(angle));
    return ([x, y, z]) => {
      const depth = sine * x + cosine * y;
      return [centerX + scale * (cosine * x - sine * y), centerY + heightScale * (0.43 * depth - z), depth];
    };
  }

  function floorGrid(draw, project) {
    for (let index = 0; index <= 8; index += 1) {
      const v = -1 + index / 4;
      draw.path([project([-1, v, 0]), project([1, v, 0])], color.grid, 1);
      draw.path([project([v, -1, 0]), project([v, 1, 0])], color.grid, 1);
    }
  }

  function axis3D(draw, project, from, to, name, offset = [0, 0]) {
    const end = project(to);
    draw.arrow(project(from), end, color.muted);
    draw.label(end[0] + offset[0], end[1] + offset[1], name, color.ink, 16);
  }

  function timelinePlot(result, time) {
    return {
      x: time,
      points: result.plot.series.map((series) => [valueAt(series.data, time), series.color]),
    };
  }

  const timeCaption = (time) => 't = ' + number(time) + ' s';
  const profiles = {
    1: {
      title: '开门以后，闭环怎样补偿热量损失？', max: 12, seconds: 9, cursor: timelinePlot,
      alt: '并排的两个恒温箱，左侧开环，右侧闭环。温度以同一刻度表示，箱门在第 5 秒打开。',
      caption: '箱门在第 5 秒打开，折线读数与箱内温升共用同一时刻。',
      render(d, result, { gain, loss }, time) {
        const [open, closed] = result.plot.series.slice(1).map((trace) => valueAt(trace.data, time));
        const doorOpen = time >= 5;
        for (const { x, value, heat, name, ink } of [
          { x: 58, value: open, heat: 1, name: '开环', ink: color.rose },
          { x: 334, value: closed, heat: 1 + gain * (1 - closed), name: '闭环', ink: color.violet },
        ]) {
          d.label(x + 96, 27, name, ink, 19);
          d.box(x, 49, 192, 136, '#eef2fa', ink, 11);
          d.box(x + 13, 61, 135, 106, '#fff', '', 7);
          d.box(x + 19, 66, 126, 96, 'rgba(243,108,45,' + (0.06 + 0.47 * clamp(value, 0, 1)) + ')', '', 5);
          for (let i = 0; i < 3; i += 1) {
            const y = 119 + i * 11;
            d.path([[x + 34, y], [x + 55, y - 5], [x + 75, y], [x + 97, y - 5], [x + 118, y]],
              heat > 1.05 ? '#db642a' : '#a7745b', 2.6);
          }
          const end = doorOpen ? [x + 225, 93] : [x + 152, 163];
          d.path([[x + 152, 69], end], ink, 4);
          if (doorOpen && loss > 0) d.arrow([x + 168, 111], [x + 184 + 25 * loss, 119], color.teal);
          d.path([[x + 168, 141], [x + 168, 88]], color.grid, 7);
          d.path([[x + 168, 141], [x + 168, 141 - 53 * clamp(value, 0, 1)]], ink, 5);
          d.label(x + 96, 205, '温升 ' + number(value) + '  ·  加热 ' + number(heat), ink, 16);
        }
        return timeCaption(time) + '，' + (doorOpen ? '箱门已打开' : '箱门关闭') +
          ' · 开环温升 ' + number(open) + ' · 闭环温升 ' + number(closed);
      },
    },
    2: {
      title: 'RLC：电流换向时，电容继续充电还是开始放电？', max: 16, seconds: 10, cursor: timelinePlot,
      alt: '串联电源、电阻、电感和电容的电路。电流箭头随正负换向，两个能量条表示电场和磁场能量。',
      caption: tex`动画读取同一条阶跃响应及其导数。电容的能量 $E_C=Cv_C^2/2$，电感的能量 $E_L=Li^2/2$，$i=C\dot v_C$。`,
      render(d, result, { l, c }, time) {
        const voltage = valueAt(result.plot.series[1].data, time);
        const current = valueAt(result.scene.current, time);
        const electric = c * voltage ** 2 / 2;
        const magnetic = l * current ** 2 / 2;
        d.path([[80, 72], [80, 145], [540, 145], [540, 117]], color.ink);
        d.path([[80, 72], [141, 72]], color.ink);
        d.dot(80, 105, 15, '#f7f9fe', color.ink);
        d.label(80, 105, '1 V', color.ink, 12);
        d.path(Array.from({ length: 9 }, (_, i) => [141 + 10 * i, 72 + (i === 0 || i === 8 ? 0 : (-1) ** i * 7)]));
        d.path([[221, 72], [283, 72]], color.ink);
        const coil = Array.from({ length: 49 }, (_, i) => [283 + 2 * i, 72 - 11 * Math.abs(Math.sin(Math.PI * i / 12))]);
        d.path(coil);
        d.path([[379, 72], [540, 72], [540, 102]], color.ink);
        d.path([[524, 102], [556, 102]], color.violet, 3);
        d.path([[524, 117], [556, 117]], color.violet, 3);
        d.label(181, 47, 'R');
        d.label(332, 47, 'L');
        d.label(574, 110, 'C', color.violet);
        d.label(443, 27, '电流 i', color.teal);
        if (Math.abs(current) > 0.004) {
          const span = 15 + 42 * clamp(Math.abs(current) / 1.6, 0, 1);
          const dx = current < 0 ? -span : span;
          d.arrow([446 - dx / 2, 46], [446 + dx / 2, 46], color.teal);
        } else d.dot(446, 46, 4, color.teal);
        for (const [x, name, energy, fill] of [[80, 'E_C', electric, color.violet], [327, 'E_L', magnetic, color.teal]]) {
          d.label(x, 180, name, fill, 16, 'left');
          d.box(x + 49, 173, 134, 14, '#e1e8f6');
          if (energy > 0.001) d.box(x + 49, 173, 134 * clamp(energy / 2, 0, 1), 14, fill);
          d.label(x + 49, 209, number(energy, 3) + ' J', fill, 15, 'left');
        }
        return timeCaption(time) + ' · v_C = ' + number(voltage) + ' V · i = ' + number(current, 3) + ' A';
      },
    },
    3: {
      title: '从小车的位置、速度到三维相轨迹', driven: 'time', seconds: 9,
      variants: ['弹簧小车', '三维相轨迹'],
      alt: '显示同一振子的小车位置和速度，亦可旋转三维位置、速度、时间轨迹。',
      caption: tex`小车位置是 $x_1$，箭头表示 $x_2$ 的方向。三维视图把相平面的每个点按时刻抬高。投回底面，就是上方的相图。`,
      render(d, { scene }, values, time, view) {
        const [x, v] = scene.selected;
        if (view.variant === 1) {
          const project = projection(310, 171, 130, view.angle, 98);
          floorGrid(d, project);
          const zero = project([0, 0, 0]);
          const points = scene.states.map(([pos, vel], i, states) => project([pos / 3, vel / 3, 1.36 * i / (states.length - 1)]));
          const index = Math.round(time * 30);
          d.path(points, '#b8c2eb', 1.8);
          d.path(points.slice(0, index + 1), color.violet, 3);
          const point = points[index];
          const floor = project([x / 3, v / 3, 0]);
          d.path([point, floor], color.teal, 1.4, true);
          d.dot(floor[0], floor[1], 3, color.teal);
          d.dot(point[0], point[1], 6, color.violet, '#fff');
          axis3D(d, project, [-1, 0, 0], [1.13, 0, 0], 'x₁', [14, 8]);
          axis3D(d, project, [0, -1, 0], [0, 1.13, 0], 'x₂', [-13, 6]);
          axis3D(d, project, [0, 0, 0], [0, 0, 1.48], 't', [12, 1]);
          d.dot(zero[0], zero[1], 2.3, color.muted);
        } else {
          const car = 310 + x * 58;
          d.path([[56, 164], [574, 164]], color.muted, 2.5);
          d.path([[310, 177], [310, 64]], color.muted, 1.3, true);
          d.path([[56, 67], [56, 164]], color.ink, 3);
          const spring = Array.from({ length: 17 }, (_, i) => [57 + (car - 99) * i / 16, 111 + (i === 0 || i === 16 ? 0 : (-1) ** i * 9)]);
          d.path(spring, color.teal, 2.3);
          d.box(car - 42, 84, 84, 65, '#e5e2fd', color.violet);
          d.dot(car - 23, 153, 9, color.violet);
          d.dot(car + 23, 153, 9, color.violet);
          d.label(car, 111, 'M', color.violet, 21);
          d.label(310, 193, '平衡位置', color.muted);
          if (Math.abs(v) > 0.025) d.arrow([car, 63], [car + v * 30, 63], color.rose);
          d.label(car, 34, '速度 ' + number(v), color.rose);
        }
        return timeCaption(time) + ' · x₁ = ' + number(x) + ' · x₂ = ' + number(v);
      },
    },
    4: {
      title: '同一频率的输入怎样穿过反馈回路？', max: 1, seconds: 5,
      variants: ['输出端扰动 S', '测量噪声 −T'],
      alt: '归一化周期内的输入正弦和输出正弦。跟随播放标记比较两条曲线的振幅及相位。',
      caption: tex`两种注入位置分别测试。每次输入都是单位幅值正弦，输出的幅值和相位都取自当前频率的复频响。`,
      format(value) { return '周期进度 ' + Math.round(value * 100) + '%'; },
      render(d, { scene }, values, fraction, view) {
        const noise = view.variant === 1;
        const amplitude = noise ? scene.t : scene.s;
        const phase = noise ? scene.noisePhase : scene.outputPhase;
        const frequency = 10 ** values.logFrequency;
        const toX = (u) => 70 + 497 * u;
        const toY = (y) => 118 - 57 * y;
        for (const y of [-1, 0, 1]) {
          d.path([[70, toY(y)], [567, toY(y)]], color.grid, 1);
          d.label(51, toY(y), number(y), color.muted, 13);
        }
        const input = (u) => Math.sin(2 * Math.PI * u);
        const output = (u) => amplitude * Math.sin(2 * Math.PI * u + phase);
        for (const [fn, ink, dashed] of [[input, color.muted, true], [output, color.teal, false]]) {
          d.path(Array.from({ length: 121 }, (_, i) => [toX(i / 120), toY(fn(i / 120))]), ink, 2.2, dashed);
          d.dot(toX(fraction), toY(fn(fraction)), 5, ink, '#fff');
        }
        d.path([[toX(fraction), 46], [toX(fraction), 187]], color.violet, 1, true);
        d.label(70, 204, '0', color.muted, 14);
        d.label(567, 204, '一个周期', color.muted, 14);
        d.label(180, 30, '虚线：输入正弦', color.muted);
        d.label(409, 30, '实线：输出正弦', color.teal);
        return 'ω = ' + number(frequency, 3) + ' rad/s · 输出幅值 ' + number(amplitude, 3) +
          ' · 相位差 ' + number(phase * 180 / Math.PI, 1) + '°';
      },
    },
    5: {
      title: '输出从哪里起步，何时进入目标带？', max: 16, seconds: 9, cursor: timelinePlot,
      alt: '一条有符号的测量刻度，显示标准二阶响应与当前模型的输出。零点和目标值均有标记。',
      caption: '上、下两行用同一输出刻度。选右半平面零点，把时间拖回起点附近，留意输出的初始方向。',
      render(d, result, values, time) {
        const [low, high] = result.plot.y;
        const x = (value) => 94 + 463 * (value - low) / (high - low);
        d.path([[x(0), 55], [x(0), 171]], color.muted, 1.5, true);
        d.path([[x(1), 55], [x(1), 171]], color.teal, 1.6, true);
        d.box(x(0.98), 56, x(1.02) - x(0.98), 114, '#d9eeee', '', 3);
        d.label(x(0), 37, '零位', color.muted);
        d.label(x(1), 37, '目标 1', color.teal);
        const [, base, current] = result.plot.series;
        const currentValue = valueAt((current || base).data, time);
        const baseValue = valueAt(base.data, time);
        for (const [y, value, text, ink] of [
          [87, baseValue, '基准二阶', color.teal], [146, currentValue, '当前模型', color.violet],
        ]) {
          d.path([[94, y], [557, y]], color.grid, 4);
          if (Math.abs(value) > 0.008) d.arrow([x(0), y], [x(value), y], ink);
          d.dot(x(value), y, 7, ink, '#fff');
          d.label(88, y - 18, text, ink, 16, 'left');
          d.label(553, y + 17, 'y = ' + number(value), ink, 15, 'right');
        }
        d.label(310, 202, '紫色圆点与响应图中的时间标记同步', color.muted, 15);
        return timeCaption(time) + ' · 基准输出 ' + number(baseValue) + ' · 当前输出 ' + number(currentValue);
      },
    },
    6: {
      title: '扫过 K 的范围，观察最慢模态如何改变', driven: 'gain', seconds: 10,
      alt: '随闭环增益变化，图形显示实部最大的极点对应的指数包络及其中的实模态。',
      caption: tex`上面的极点图与这里共用 $K$。这幅曲线取实部最大的极点，画 $e^{\sigma t}\cos(\omega t)$ 及包络 $\pm e^{\sigma t}$，用于观察该模态。`,
      render(d, { scene }, values) {
        const [sigma, omega] = scene.dominant;
        const duration = 5;
        const max = Math.max(1, Math.exp(duration * sigma));
        const x = (u) => 81 + 468 * u;
        const y = (value) => 113 - value / max * 64;
        d.path([[81, 113], [550, 113]], color.muted, 1);
        d.path([[81, 49], [81, 177]], color.muted, 1);
        for (const sign of [-1, 1]) {
          d.path(Array.from({ length: 81 }, (_, i) => [x(i / 80), y(sign * Math.exp(duration * i / 80 * sigma))]), color.teal, 1.6, true);
        }
        d.path(Array.from({ length: 181 }, (_, i) => {
          const t = duration * i / 180;
          return [x(i / 180), y(Math.exp(sigma * t) * Math.cos(omega * t))];
        }), sigma > 1e-8 ? color.rose : color.violet, 2.5);
        d.label(310, 26, '最大实部极点模态', color.ink, 17);
        d.label(73, 49, number(max, 1), color.muted, 13, 'right');
        d.label(73, 113, '0', color.muted, 13, 'right');
        d.label(73, 177, number(-max, 1), color.muted, 13, 'right');
        d.label(81, 197, '0 s', color.muted, 14);
        d.label(549, 197, '5 s', color.muted, 14);
        const status = Math.abs(sigma) < 1e-8 ? '振幅保持' : sigma < 0 ? '振幅衰减' : '振幅增长';
        return 'K = ' + number(values.gain, 1) + ' · σ = ' + number(sigma, 3) +
          ' · |ω| = ' + number(Math.abs(omega), 3) + ' · ' + status;
      },
    },
    11: {
      title: '看真实小车与观测器的估计逐渐重合', max: 10, seconds: 8, cursor: timelinePlot,
      alt: '同一轨道标出真实位置和估计位置。两个位置之间的水平差就是观测误差。',
      caption: tex`两行表示实际位置 $x_1$ 和估计位置 $\hat x_1$。改变观测器极点后，用两车之间的距离观察 $e_1$ 的收敛。`,
      render(d, { plot }, values, time) {
        const [actual, estimated, error] = plot.series.map((series) => valueAt(series.data, time));
        const [low, high] = plot.y;
        const x = (value) => 90 + 440 * (value - low) / (high - low);
        const origin = x(0);
        d.path([[origin, 41], [origin, 177]], color.muted, 1.6, true);
        d.label(origin, 27, '目标位置 0', color.muted, 15);
        for (const [y, cx, name, ink] of [[80, x(actual), '实际位置', color.violet], [149, x(estimated), '估计位置', color.teal]]) {
          d.path([[64, y + 10], [561, y + 10]], color.grid, 3);
          d.box(cx - 26, y - 22, 52, 24, ink, '', 6);
          d.dot(cx - 14, y + 6, 6, ink);
          d.dot(cx + 14, y + 6, 6, ink);
          d.label(81, y - 22, name, ink, 15, 'left');
        }
        const from = x(estimated);
        const to = x(actual);
        if (Math.abs(to - from) > 1) {
          d.path([[from, 164], [from, 195], [to, 195], [to, 91]], color.rose, 1.4, true);
        }
        d.label(308, 214, 'e₁ = ' + number(error, 3), color.rose, 17);
        return timeCaption(time) + ' · 实际 ' + number(actual, 3) + ' · 估计 ' +
          number(estimated, 3) + ' · 误差 ' + number(error, 3);
      },
    },
  };

  function markup(id, driven) {
    const profile = profiles[id];
    const input = driven || '<label class="lab-control motion-slider"><span>' +
      (id === 4 ? '在一个周期内选相位' : '选观察时刻') + '</span><input type="range" data-motion-time min="0" max="' +
      profile.max + '" step="' + (id === 4 ? 0.01 : 0.02) + '" value="0"></label>';
    const choices = profile.variants ? '<div class="figure-controls motion-variants" role="group" aria-label="切换动画视图">' +
      profile.variants.map((title, i) => '<button type="button" data-motion-view="' + i + '" aria-pressed="' + (i === 0) +
        '">' + title + '</button>').join('') + '</div>' : '';
    const rotation = id === 3 ? '<label class="lab-control motion-rotation" hidden><span>旋转三维视图</span>' +
      '<input type="range" data-motion-angle min="-55" max="55" step="1" value="-34"></label>' : '';
    return '<figure data-lab-motion class="motion-figure"><div class="motion-heading"><strong>' + profile.title +
      '</strong>' + choices + '</div><canvas role="img" aria-label="' + profile.alt + '"></canvas>' +
      '<div class="motion-controls"><div class="motion-buttons"><button type="button" class="button button-outline button-small" data-motion-play>播放</button>' +
      '<button type="button" class="button button-outline button-small" data-motion-rewind>回到起点</button></div>' +
      input + rotation + '</div><output class="motion-readout" aria-live="off" data-motion-readout></output><figcaption>' +
      profile.caption + '</figcaption></figure>';
  }

  function mount(element, id, updateDriven, drawPlot) {
    const profile = profiles[id];
    const input = element.querySelector('input[type=range]');
    const canvas = element.querySelector('canvas');
    const play = element.querySelector('[data-motion-play]');
    const readout = element.querySelector('[data-motion-readout]');
    const angle = element.querySelector('[data-motion-angle]');
    const eventScope = new AbortController();
    const options = { signal: eventScope.signal };
    const min = Number(input.min);
    const max = Number(input.max);
    const view = { variant: 0, angle: -34 };
    let result;
    let values;
    let frame = 0;
    let start;
    let lastDraw;
    let startValue;

    function redraw() {
      if (!result) return;
      const d = canvasTools(canvas, 620, 235);
      if (!d) return;
      const current = input.valueAsNumber;
      readout.value = profile.render(d, result, values, current, view);
      if (!profile.driven) input.setAttribute('aria-valuetext', (profile.format || timeCaption)(current));
    }

    function updatePosition() {
      if (profile.driven) updateDriven();
      else {
        redraw();
        drawPlot();
      }
    }

    function pause() {
      cancelAnimationFrame(frame);
      frame = 0;
      play.textContent = '播放';
    }

    function step(timestamp) {
      if (start === undefined) start = timestamp;
      const next = startValue + (max - min) * (timestamp - start) / (1000 * profile.seconds);
      if (next >= max || timestamp - lastDraw >= 32) {
        lastDraw = timestamp;
        input.value = String(Math.min(max, next));
        updatePosition();
      }
      if (next >= max) pause();
      else frame = requestAnimationFrame(step);
    }

    play.addEventListener('click', () => {
      if (frame) {
        pause();
        return;
      }
      if (input.valueAsNumber >= max) input.value = String(min);
      start = undefined;
      lastDraw = -Infinity;
      startValue = input.valueAsNumber;
      play.textContent = '暂停';
      frame = requestAnimationFrame(step);
    }, options);
    element.querySelector('[data-motion-rewind]').addEventListener('click', () => {
      pause();
      input.value = String(min);
      updatePosition();
    }, options);
    input.addEventListener('input', () => {
      pause();
      updatePosition();
    }, options);
    const variants = [...element.querySelectorAll('[data-motion-view]')];
    variants.forEach((button, i) => button.addEventListener('click', () => {
      view.variant = i;
      variants.forEach((choice, index) => choice.setAttribute('aria-pressed', String(index === i)));
      if (angle) angle.closest('label').hidden = i === 0;
      redraw();
    }, options));
    angle?.addEventListener('input', () => {
      view.angle = angle.valueAsNumber;
      redraw();
    }, options);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, options);
    const resize = new ResizeObserver(redraw);
    resize.observe(canvas);
    return {
      update(model, parameters) {
        result = model;
        values = parameters;
        redraw();
      },
      cursor: () => result && profile.cursor?.(result, input.valueAsNumber),
      pause,
      reset() {
        pause();
        if (!profile.driven) input.value = input.defaultValue;
      },
      dispose() {
        pause();
        resize.disconnect();
        eventScope.abort();
      },
    };
  }

  const surfaceDomain = { p: [1.2, 8], z: [0.1, 7], gain: [0, 30] };
  const threshold = (p, z) => {
    const margin = p - 1 - z;
    return margin > 1e-10 ? p * (p - 1) / margin : Infinity;
  };
  const normalize = (value, [lo, hi]) => 2 * (value - lo) / (hi - lo) - 1;
  const scaledPoint = (p, z, gain) => [normalize(p, surfaceDomain.p), normalize(z, surfaceDomain.z), 1.29 * gain / surfaceDomain.gain[1]];
  const surfaceGrid = Array.from({ length: 22 }, (_, i) => {
    const [minimum, maximum] = surfaceDomain.p;
    const p = minimum + (maximum - minimum) * i / 21;
    const zMin = surfaceDomain.z[0];
    const gainMax = surfaceDomain.gain[1];
    const zMax = (p - 1) * (1 - p / gainMax);
    return Array.from({ length: 19 }, (_, j) => {
      const z = zMin + (zMax - zMin) * j / 18;
      return scaledPoint(p, z, threshold(p, z));
    });
  });

  function drawSurface(draw, { p, z, gain, angle }) {
    const project = projection(302, 236, 137, angle, 107);
    floorGrid(draw, project);
    const corner0 = scaledPoint(surfaceDomain.p[0], surfaceDomain.p[0] - 1, 0);
    const corner1 = scaledPoint(surfaceDomain.p[1], surfaceDomain.z[1], 0);
    draw.polygon([corner0, corner1, [-1, 1, 0]].map(project), '#f5cdbb42');
    draw.path([project(corner0), project(corner1)], color.amber, 2, true);
    const faces = [];
    for (let i = 0; i < surfaceGrid.length - 1; i += 1) {
      for (let j = 0; j < surfaceGrid[i].length - 1; j += 1) {
        const corners = [surfaceGrid[i][j], surfaceGrid[i + 1][j], surfaceGrid[i + 1][j + 1], surfaceGrid[i][j + 1]];
        const points = corners.map(project);
        const depth = points.reduce((sum, point) => sum + point[2], 0);
        const height = corners.reduce((sum, point) => sum + point[2], 0) / 4;
        faces.push({ points, depth, height });
      }
    }
    faces.sort((a, b) => a.depth - b.depth);
    for (const face of faces) {
      draw.polygon(face.points, 'rgba(97, 107, 210,' + (0.25 + face.height * 0.28) + ')', '#5867bf66');
    }
    const pAxis = [[-1, -1, 0], [1.12, -1, 0]];
    const zAxis = [[-1, -1, 0], [-1, 1.12, 0]];
    axis3D(draw, project, ...pAxis, 'p', [12, 4]);
    axis3D(draw, project, ...zAxis, 'z', [-12, 2]);
    axis3D(draw, project, [-1, -1, 0], [-1, -1, 1.4], 'K', [-10, -6]);
    for (let k = 0; k <= 30; k += 10) {
      const [x, y] = project([-1, -1, 1.29 * k / 30]);
      draw.label(x - 11, y + 4, String(k), color.muted, 12, 'right');
    }
    [2, 4, 6, 8].forEach((tick) => {
      const [x, y] = project(scaledPoint(tick, surfaceDomain.z[0], 0));
      draw.label(x, y + 13, String(tick), color.muted, 12);
    });
    [1, 3, 5, 7].forEach((tick) => {
      const [x, y] = project(scaledPoint(surfaceDomain.p[0], tick, 0));
      draw.label(x - 14, y + 8, String(tick), color.muted, 12);
    });

    const limit = threshold(p, z);
    const onBoundary = Math.abs(gain - limit) < 1e-8;
    const stable = gain > limit && !onBoundary;
    const pointColor = onBoundary ? color.amber : stable ? color.teal : color.rose;
    const point = project(scaledPoint(p, z, gain));
    const floor = project(scaledPoint(p, z, 0));
    draw.path([floor, point], pointColor, 1.8, true);
    if (limit <= surfaceDomain.gain[1]) {
      const onMesh = project(scaledPoint(p, z, limit));
      draw.dot(onMesh[0], onMesh[1], 4, color.surface, color.violet);
      draw.path([onMesh, point], pointColor, 2.8);
    }
    draw.dot(point[0], point[1], 7, pointColor, '#fff');
    draw.label(point[0] + 10, point[1] - 12, '所选点', pointColor, 15, 'left');
    return { limit, stable, onBoundary };
  }

  function surfaceMarkup() {
    const controls = [
      { key: 'p', label: '控制器极点参数 p', lower: 1.2, upper: 8, value: 4, step: 0.1 },
      { key: 'z', label: '控制器零点参数 z', lower: 0.1, upper: 7, value: 1.5, step: 0.1 },
      { key: 'gain', label: '增益 K', lower: 0, upper: 30, value: 12, step: 0.1 },
      { key: 'angle', label: '旋转视角', lower: -62, upper: 62, value: -32, step: 1 },
    ];
    return '<figure class="motion-figure surface-figure" data-stability-space id="stability-surface" tabindex="-1">' +
      '<div class="motion-heading"><strong>课件例 6.13 · 旋转三维稳定曲面</strong></div>' +
      '<canvas role="img" aria-label="三维坐标中的 p、z、K，紫色曲面为增益临界面，标出当前选择的设计点"></canvas>' +
      '<div class="surface-controls">' + controls.map(({ key, label, lower, upper, value, step }) =>
        '<label class="lab-control"><span>' + label + '<output data-space-output="' + key + '"></output></span>' +
        '<input type="range" data-space-input="' + key + '" min="' + lower + '" max="' + upper + '" value="' + value +
        '" step="' + step + '"></label>').join('') + '</div>' +
      '<div class="figure-controls surface-presets" role="group" aria-label="比较代表性设计点">' +
      '<button type="button" data-space-preset="stable">曲面上方</button><button type="button" data-space-preset="edge">临界面上</button>' +
      '<button type="button" data-space-preset="outside">越过可行边界</button></div>' +
      '<output class="motion-readout" data-space-readout aria-live="off"></output>' +
      '<figcaption>' +
      tex`课件 96–101 页从 $P(s)=1/[s(s-1)]$ 与 $C(s)=K(s+z)/(s+p)$ 建模。劳斯首列的一次项为
      $[K(p-1-z)-p(p-1)]/(p-1)$。在 $p\gt1$、$0\lt z\lt p-1$ 时，稳定区是紫色曲面 $K=p(p-1)/(p-1-z)$ 的上方。
      橙色虚线表示 $z=p-1$。在 $z\ge p-1$ 一侧，正增益可行区为空。所绘曲面截取至 $K=30$。` +
      '</figcaption></figure>';
  }

  function mountSurface(root) {
    const element = root.querySelector('[data-stability-space]');
    if (!element) return;
    const canvas = element.querySelector('canvas');
    const controls = [...element.querySelectorAll('[data-space-input]')];
    const readout = element.querySelector('[data-space-readout]');
    const presets = { stable: [4, 1.5, 12], edge: [4, 1.5, 8], outside: [4, 4, 12] };
    const events = new AbortController();
    function refresh() {
      const draw = canvasTools(canvas, 620, 318);
      if (!draw) return;
      const values = {};
      for (const input of controls) {
        const key = input.dataset.spaceInput;
        const value = input.valueAsNumber;
        values[key] = value;
        const shown = number(value) + (key === 'angle' ? '°' : '');
        input.setAttribute('aria-valuetext', shown);
        input.closest('label').querySelector('output').value = shown;
      }
      const { limit, stable, onBoundary } = drawSurface(draw, values);
      readout.value = Number.isFinite(limit)
        ? '临界增益 K = ' + number(limit, 3) + ' · 当前 ' + (stable ? '渐近稳定' : onBoundary ? '临界，存在虚轴极点' : '不满足渐近稳定')
        : 'z ≥ p − 1 · 正增益可行区为空';
      readout.dataset.status = onBoundary ? 'boundary' : stable ? 'stable' : 'outside';
    }
    element.addEventListener('input', refresh, { signal: events.signal });
    for (const button of element.querySelectorAll('[data-space-preset]')) {
      button.addEventListener('click', () => {
        presets[button.dataset.spacePreset].forEach((value, i) => { controls[i].value = String(value); });
        refresh();
      }, { signal: events.signal });
    }
    const resize = new ResizeObserver(refresh);
    resize.observe(canvas);
    refresh();
    return () => {
      events.abort();
      resize.disconnect();
    };
  }

  window.CtrlMotion = { markup, mount, surfaceMarkup, mountSurface, drivenKey: (id) => profiles[id].driven };
})();
