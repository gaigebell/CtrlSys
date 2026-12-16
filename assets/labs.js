(() => {
  const tex = String.raw;
  const colors = {
    violet: '#584fd2',
    teal: '#007d87',
    gray: '#758299',
    coral: '#c54e55',
    cyan: '#7fe9f4',
    lavender: '#b5b5f8',
  };
  const sample = (start, end, evaluate, count = 360) =>
    Array.from({ length: count + 1 }, (_, i) => {
      const x = start + (end - start) * (i / count);
      return [x, evaluate(x)];
    });
  const trace = (label, color, data, options = {}) => ({ label, color, data, ...options });
  const fixed = (number, digits = 2) => Number(number.toFixed(digits)).toString().replace('-', '−');
  const range = (key, label, min, max, step, value, unit = '') => ({ key, label, min, max, step, value, unit });
  const reference = (end) => trace('参考值', colors.gray, [[0, 1], [end, 1]], { dashed: true });
  function timePlot(series, start, end, low, high, yLabel = '归一化输出') {
    const step = end - start > 12 ? 4 : 2;
    const xTicks = Array.from({ length: Math.floor((end - start) / step) + 1 }, (_, i) => start + i * step);
    return { series, x: [start, end], y: [low, high], xTicks, xLabel: 't (s)', yLabel, zeroY: low < 0 };
  }

  function secondOrder(t, damping, frequency) {
    if (Math.abs(damping - 1) < 1e-8) {
      const rate = Math.exp(-frequency * t);
      return [1 - (1 + frequency * t) * rate, frequency ** 2 * t * rate];
    }
    if (damping < 1) {
      const sigma = damping * frequency;
      const wd = frequency * Math.sqrt(1 - damping ** 2);
      const rate = Math.exp(-sigma * t);
      const sine = Math.sin(wd * t);
      return [
        1 - rate * (Math.cos(wd * t) + sigma / wd * sine),
        frequency ** 2 / wd * rate * sine,
      ];
    }
    const delta = Math.sqrt(damping ** 2 - 1);
    const slow = -frequency / (damping + delta);
    const fast = -frequency * (damping + delta);
    const slowMode = Math.exp(slow * t);
    const fastMode = Math.exp(fast * t);
    return [
      1 + (fast * slowMode - slow * fastMode) / (slow - fast),
      slow * fast * (slowMode - fastMode) / (slow - fast),
    ];
  }

  function trajectory(initial, duration, derivative, count = 400) {
    const h = duration / count;
    const offset = (state, rate, by) => state.map((value, i) => value + rate[i] * by);
    let state = initial;
    const states = [state];
    for (let i = 0; i < count; i++) {
      const k1 = derivative(state);
      const k2 = derivative(offset(state, k1, h / 2));
      const k3 = derivative(offset(state, k2, h / 2));
      const k4 = derivative(offset(state, k3, h));
      state = state.map((value, j) => value + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
      states.push(state);
    }
    return states;
  }

  function secondOrderPoles(damping, frequency) {
    if (damping < 1) {
      return fixed(-damping * frequency) + ' ± ' + fixed(frequency * Math.sqrt(1 - damping ** 2)) + 'j';
    }
    const delta = Math.sqrt(damping ** 2 - 1);
    return fixed(-frequency / (damping + delta)) + '，' + fixed(-frequency * (damping + delta));
  }

  function cubicPoles(gain) {
    // z = s + 1 reduces s³ + 3s² + 2s + K to z³ − z + K.
    const discriminant = (gain / 2) ** 2 - 1 / 27;
    if (discriminant <= 0) {
      const angle = Math.acos(Math.max(-1, Math.min(1, -gain * 3 * Math.sqrt(3) / 2)));
      return [0, 1, 2].map((i) => [
        2 / Math.sqrt(3) * Math.cos((angle + 2 * Math.PI * i) / 3) - 1, 0,
      ]);
    }
    const root = Math.sqrt(discriminant);
    const u = Math.cbrt(-gain / 2 + root);
    const v = Math.cbrt(-gain / 2 - root);
    return [[u + v - 1, 0], [-(u + v) / 2 - 1, (u - v) * Math.sqrt(3) / 2],
      [-(u + v) / 2 - 1, -(u - v) * Math.sqrt(3) / 2]];
  }

  function cascadePoles(gain) {
    const real = Math.cbrt(-gain);
    const imaginary = real * Math.sqrt(3) / 2;
    return [[real - 1, 0], [-1 - real / 2, imaginary], [-1 - real / 2, -imaginary]];
  }

  const labs = {
    1: {
      title: '恒温箱的扰动实验',
      instructions: '在第 5 秒打开箱门。调节反馈增益和热量损失，比较两种控制下的温度。',
      model: tex`以环境温度为零、目标温升为 1。对象满足 $\tau\dot x=-x+u+d$，$\tau=2\,\mathrm s$。开环 $u=1$，闭环 $u=1+K(1-x)$。`,
      controls: [range('gain', '反馈增益 K', 0, 8, 0.5, 3), range('loss', '开门后的热量损失', 0, 0.9, 0.05, 0.6)],
      compute({ gain, loss }) {
        const end = 12;
        const response = (k) => sample(0, end, (t) => {
          const rate = (1 + k) / 2;
          const initial = 1 - Math.exp(-rate * 5);
          const final = 1 - loss / (1 + k);
          return t <= 5 ? 1 - Math.exp(-rate * t) : final + (initial - final) * Math.exp(-rate * (t - 5));
        });
        const plot = timePlot([reference(end), trace('开环', colors.coral, response(0)),
          trace('闭环', colors.violet, response(gain))], 0, end, 0, 1.18, '归一化温升');
        plot.guides = [{ x: 5, label: '开门' }];
        return { plot, stats: [['开环稳态温升', fixed(1 - loss)], ['闭环稳态温升', fixed(1 - loss / (1 + gain))],
          ['闭环温差', fixed(loss / (1 + gain))]] };
      },
    },
    2: {
      title: '串联 RLC 的阶跃实验',
      instructions: '拖动电阻、电感和电容。观察变化的自然频率、阻尼比和电容电压。',
      model: '电源电压输入，电容电压输出。$G(s)=1/(LCs^2+RCs+1)$。同一标准二阶形式也可来自质量—弹簧—阻尼器。',
      controls: [range('r', '电阻 R', 0.2, 8, 0.1, 1.1, 'Ω'), range('l', '电感 L', 0.4, 2, 0.1, 1, 'H'),
        range('c', '电容 C', 0.2, 1, 0.1, 0.5, 'F')],
      compute({ r, l, c }) {
        const damping = r / 2 * Math.sqrt(c / l);
        const frequency = 1 / Math.sqrt(l * c);
        const end = 16;
        const response = sample(0, end, (t) => secondOrder(t, damping, frequency));
        const series = [reference(end), trace('电容电压', colors.violet, response.map(([t, [v]]) => [t, v]))];
        return { plot: timePlot(series, 0, end, 0, 2, '电压 (V)'), stats: [
          ['自然频率 ωₙ', fixed(frequency) + ' rad/s'], ['阻尼比 ζ', fixed(damping)], ['极点', secondOrderPoles(damping, frequency)],
        ], scene: { current: response.map(([t, [, derivative]]) => [t, c * derivative]) } };
      },
    },
    3: {
      title: '初值与状态轨迹',
      instructions: '设置初始位置和速度，再移动观察时刻。观察同一 A 下，初始状态如何改变相轨迹。',
      model: tex`自由运动 $\dot x_1=x_2$，$\dot x_2=-x_1-2\zeta x_2$。横轴为位置，纵轴为速度，实心点表示所选时刻。`,
      controls: [range('position', '初始位置 x₁(0)', -2, 2, 0.1, 1.5), range('velocity', '初始速度 x₂(0)', -2, 2, 0.1, 0),
        range('damping', '阻尼比 ζ', 0, 1.8, 0.05, 0.25), range('time', '观察时刻', 0, 12, 0.1, 2, 's')],
      compute({ position, velocity, damping, time }) {
        const states = trajectory([position, velocity], 12, ([x, v]) => [v, -x - 2 * damping * v], 360);
        const selected = states[Math.round(time * 30)];
        return {
          plot: {
            x: [-3, 3], y: [-3, 3], xLabel: '位置 x₁', yLabel: '速度 x₂', zeroX: true, zeroY: true,
            series: [trace('状态轨迹', colors.violet, states), trace('起点', colors.gray, [states[0]], { points: true, hollow: true }),
              trace('选定时刻', colors.teal, [selected], { points: true })],
          },
          stats: [['观察位置 x₁', fixed(selected[0])], ['观察速度 x₂', fixed(selected[1])],
            ['A 的特征值', secondOrderPoles(damping, 1)]],
          scene: { states, selected },
        };
      },
    },
    4: {
      title: '灵敏度与互补灵敏度',
      instructions: '调节回路增益 K，并选定一个观测频率。比较低频扰动通道和高频测量噪声通道。',
      model: tex`单位负反馈 $L(j\omega)=K/(1+j\omega\tau)$，输出扰动通道 $S=1/(1+L)$，测量噪声通道 $-T=-L/(1+L)$。图中比较幅值。`,
      controls: [range('gain', '低频增益 K', 0.5, 20, 0.5, 9), range('tau', '对象时间常数 τ', 0.3, 3, 0.1, 1, 's'),
        range('logFrequency', '观测频率 ω', -2, 2, 0.05, 0)],
      display: { logFrequency: (value) => fixed(10 ** value, 3) + ' rad/s' },
      compute({ gain, tau, logFrequency }) {
        const sensitivity = (logW) => {
          const wTau = (10 ** logW) * tau;
          const common = Math.hypot(1 + gain, wTau);
          return [Math.hypot(1, wTau) / common, gain / common, wTau];
        };
        const [s, t, wTau] = sensitivity(logFrequency);
        const denominatorPhase = Math.atan2(wTau, 1 + gain);
        const db = (value) => 20 * Math.log10(value);
        return {
          plot: {
            x: [-2, 2], y: [-60, 5], xLabel: 'ω (rad/s，对数刻度)', yLabel: '幅值 (dB)', zeroY: true,
            xTicks: [[-2, '0.01'], [-1, '0.1'], [0, '1'], [1, '10'], [2, '100']],
            yTicks: [-60, -45, -30, -15, 0],
            guides: [{ x: logFrequency, label: '观测' }],
            series: [trace('|S| · 输出扰动', colors.violet, sample(-2, 2, (w) => db(sensitivity(w)[0]))),
              trace('|T| · 测量噪声', colors.teal, sample(-2, 2, (w) => db(sensitivity(w)[1])))],
          },
          stats: [['|S(jω)|', fixed(db(s), 1) + ' dB'], ['|T(jω)|', fixed(db(t), 1) + ' dB'],
            ['|S(0)|', fixed(1 / (1 + gain), 3)]],
          scene: { s, t, outputPhase: Math.atan(wTau) - denominatorPhase, noisePhase: Math.PI - denominatorPhase },
        };
      },
    },
    5: {
      title: '二阶系统的性能参数',
      instructions: '先改变阻尼与自然频率，再添加极点或零点。注意右半平面零点带来的初始反向运动。',
      model: tex`基准模型的直流增益为 1。附加极点因子为 $1/(1+s/(5\omega_n))$，附加零点因子为 $1\pm s/(2\omega_n)$。`,
      controls: [range('damping', '阻尼比 ζ', 0, 1.8, 0.05, 0.45), range('frequency', '自然频率 ωₙ', 0.6, 4, 0.1, 2, 'rad/s'),
        { key: 'addition', label: '附加动态', value: 'none', choices: [['none', '标准二阶'], ['pole', '快速实极点'],
          ['left', '左半平面零点'], ['right', '右半平面零点']] }],
      compute({ damping, frequency, addition }) {
        const end = 16;
        const count = 640;
        const base = sample(0, end, (t) => secondOrder(t, damping, frequency)[0], count);
        let response = base;
        if (addition === 'pole') {
          const decay = Math.exp(-5 * frequency * end / count);
          let last = 0;
          response = base.map(([t], i) => {
            if (i > 0) last = decay * last + (1 - decay) * secondOrder(t - end / count / 2, damping, frequency)[0];
            return [t, last];
          });
        } else if (addition !== 'none') {
          const sign = addition === 'left' ? 1 : -1;
          response = base.map(([t, y]) => [t, y + sign * secondOrder(t, damping, frequency)[1] / (2 * frequency)]);
        }
        const max = Math.max(...response.map((point) => point[1]));
        const min = Math.min(...response.map((point) => point[1]));
        const lastOutside = response.findLastIndex((point) => Math.abs(point[1] - 1) > 0.02);
        const observed = damping > 0 && lastOutside >= 0 && response[lastOutside + 1];
        const series = [reference(end), trace('当前阶跃响应', colors.violet, response)];
        if (addition !== 'none') series.splice(1, 0, trace('标准二阶', colors.teal, base, { dashed: true }));
        const plot = timePlot(series, 0, end, Math.min(0, min * 1.25), Math.max(1.65, max * 1.1), '阶跃响应 y');
        plot.band = [0.98, 1.02];
        return { plot, stats: [
          ['基准极点', secondOrderPoles(damping, frequency)],
          ['16 s 内最大超出量', fixed(Math.max(0, max - 1) * 100, 1) + '%'],
          ['2% 调节时间（采样）', observed ? fixed(observed[0]) + ' s' : '观测窗内未确认'],
        ] };
      },
    },
    6: {
      title: '劳斯表与极点穿越虚轴',
      instructions: '切换特征式、滑动 K，观察极点和劳斯首列。用边界按钮查看原点根与全零行。',
      model: tex`基础模型用 $p(s)=s^3+3s^2+2s+K$，三重惯性模型用 $p(s)=(s+1)^3+K$。实部边界 $-\alpha$ 用于比较相对稳定性。`,
      controls: [
        { key: 'model', label: '闭环模型', value: 'basic', choices: [['basic', '基础三阶模型'], ['cascade', '小车 · 三重惯性']] },
        range('gain', '闭环参数 K', -3, 12, 0.1, 3), range('margin', '要求的实部裕量 α', 0, 0.8, 0.05, 0),
      ],
      presets: [
        { label: '基础 K = 0', values: { model: 'basic', gain: 0 } },
        { label: '基础 K = 6', values: { model: 'basic', gain: 6 } },
        { label: '小车 K = 8', values: { model: 'cascade', gain: 8 } },
      ],
      compute({ model, gain, margin }) {
        const cascade = model === 'cascade';
        const roots = cascade ? cascadePoles(gain) : cubicPoles(gain);
        const linear = cascade ? 3 : 2;
        const constant = cascade ? 1 + gain : gain;
        const maxReal = Math.max(...roots.map((root) => root[0]));
        const right = roots.filter((root) => root[0] > 1e-8).length;
        let routh = ['1', '3', fixed((3 * linear - constant) / 3), fixed(constant)].join('，');
        if (constant === 3 * linear) routh = 's¹ 行全零，辅助式 3s² + ' + constant;
        if (constant === 0) routh = '常数项为零，先提出原点因子 s';
        const stability = right ? right + ' 个右半平面根' : Math.abs(maxReal) < 1e-8 ? '虚轴上有零实部根' : '渐近稳定';
        return {
          plot: {
            x: [-4, 2], y: [-3, 3], xLabel: '实部 Re(s)', yLabel: '虚部 Im(s)', zeroX: true, zeroY: true,
            guides: margin > 0 ? [{ x: -margin, label: '−α' }] : [],
            series: [trace('闭环极点', colors.violet, roots, { points: true, cross: true })],
          },
          stats: [['稳定性', stability], ['劳斯首列', routh],
            ['最大实部 / 裕量要求', fixed(maxReal, 3) + ' / ' + (maxReal < -margin - 1e-8 ? '满足' : '未满足')]],
          scene: { dominant: roots.reduce((first, next) => next[0] > first[0] ? next : first) },
        };
      },
    },
    11: {
      title: '状态反馈与观测器的分离设计',
      instructions: '独立调节两组极点。比较实际位置、估计位置和误差，观察初始估计偏差怎样影响瞬态。',
      model: tex`对象 $\ddot x_1=-c\dot x_1+u$，只测位置。控制极点为 $-a,-2a$，观测极点为 $-b,-2b$。初始 $x=[1,0]^\top$，估计初速度为零。`,
      controls: [{ key: 'drag', label: '对象阻尼 c', value: '0', choices: [['0', '无阻尼双积分器'], ['1', '带黏性阻尼的小车']] },
        range('a', '反馈极点尺度 a', 0.4, 2.5, 0.1, 1),
        range('b', '观测器极点尺度 b', 0.5, 6, 0.1, 3), range('estimate', '初始位置估计 x̂₁(0)', -0.5, 1.5, 0.1, 0)],
      compute({ drag, a, b, estimate }) {
        const damping = Number(drag);
        const k1 = 2 * a ** 2;
        const k2 = 3 * a - damping;
        const l1 = 3 * b - damping;
        const l2 = 2 * b ** 2 - damping * l1;
        const end = 10;
        const states = trajectory([1, 0, 1 - estimate, 0], end, ([x, v, e1, e2]) => [
          v, -k1 * x - (damping + k2) * v + k1 * e1 + k2 * e2, e2 - l1 * e1, -l2 * e1 - damping * e2,
        ]);
        const times = (evaluate) => states.map((state, i) => [end * i / (states.length - 1), evaluate(state)]);
        const series = [trace('实际 x₁', colors.violet, times(([x]) => x)), trace('估计 x̂₁', colors.teal, times(([x, , e]) => x - e)),
          trace('估计误差 e₁', colors.coral, times(([, , e]) => e), { dashed: true })];
        const values = series.flatMap((line) => line.data.map((point) => point[1]));
        const low = Math.min(-0.3, ...values);
        const high = Math.max(1.15, ...values);
        return { plot: timePlot(series, 0, end, low - 0.1, high * 1.08, '位置与误差'),
          stats: [['反馈增益 K', '[' + fixed(k1) + '，' + fixed(k2) + ']'],
            ['观测器增益 Lᵀ', '[' + fixed(l1) + '，' + fixed(l2) + ']'],
            ['组合闭环的极点', [-a, -2 * a, -b, -2 * b].map((value) => fixed(value, 1)).join('，')]] };
      },
    },
  };

  function ticks(limits, count) {
    return Array.from({ length: count + 1 }, (_, i) => limits[0] + (limits[1] - limits[0]) * i / count);
  }

  function drawPlot(canvas, spec, dark = false) {
    const { width, height } = canvas.getBoundingClientRect();
    if (width < 2 || height < 2 || !spec) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const backingWidth = Math.round(width * ratio);
    const backingHeight = Math.round(height * ratio);
    if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
      canvas.width = backingWidth;
      canvas.height = backingHeight;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const [xmin, xmax] = spec.x;
    const [ymin, ymax] = spec.y;
    let left = width < 400 ? 39 : 51;
    let right = width - 18;
    let top = 26;
    let bottom = height - 40;
    if (spec.equalUnits) {
      const unit = Math.min((right - left) / (xmax - xmin), (bottom - top) / (ymax - ymin));
      const xPadding = (right - left - unit * (xmax - xmin)) / 2;
      const yPadding = (bottom - top - unit * (ymax - ymin)) / 2;
      left += xPadding;
      right -= xPadding;
      top += yPadding;
      bottom -= yPadding;
    }
    const screenX = (x) => left + (right - left) * (x - xmin) / (xmax - xmin);
    const screenY = (y) => bottom - (bottom - top) * (y - ymin) / (ymax - ymin);
    const grid = dark ? '#3a405f' : '#e3e7f0';
    const axis = dark ? '#717b9f' : '#a1adc1';
    const ink = dark ? '#cbd2ec' : '#4e5e76';
    const line = (x1, y1, x2, y2, color) => {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };

    ctx.lineWidth = 1;
    ctx.font = '11px ui-monospace, "Microsoft YaHei", monospace';
    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    (spec.xTicks || ticks(spec.x, width < 460 ? 4 : 6)).forEach((tick) => {
      const [value, label] = Array.isArray(tick) ? tick : [tick, fixed(tick, 1)];
      const x = screenX(value);
      line(x, top, x, bottom, grid);
      ctx.fillText(label, x, bottom + 14);
    });
    ctx.textAlign = 'right';
    (spec.yTicks || ticks(spec.y, 4)).forEach((value) => {
      const y = screenY(value);
      line(left, y, right, y, grid);
      ctx.fillText(fixed(value, 1), left - 7, y);
    });
    line(left, top, left, bottom, axis);
    line(left, bottom, right, bottom, axis);
    if (spec.zeroX && xmin < 0 && xmax > 0) line(screenX(0), top, screenX(0), bottom, axis);
    if (spec.zeroY && ymin < 0 && ymax > 0) line(left, screenY(0), right, screenY(0), axis);
    ctx.textAlign = 'left';
    ctx.fillText(spec.yLabel, left, 12);
    ctx.textAlign = 'right';
    ctx.fillText(spec.xLabel, right, height - 8);

    ctx.save();
    ctx.beginPath();
    ctx.rect(left - 0.5, top - 0.5, right - left + 1, bottom - top + 1);
    ctx.clip();
    if (spec.band) {
      ctx.fillStyle = '#584fd21e';
      ctx.fillRect(left, screenY(spec.band[1]), right - left, screenY(spec.band[0]) - screenY(spec.band[1]));
    }
    for (const { color, data } of spec.regions || []) {
      const [[firstX, firstY], ...points] = data;
      ctx.beginPath();
      ctx.moveTo(screenX(firstX), screenY(firstY));
      for (const [x, y] of points) ctx.lineTo(screenX(x), screenY(y));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    for (const guide of spec.guides || []) {
      const x = screenX(guide.x);
      ctx.setLineDash([4, 4]);
      line(x, top, x, bottom, axis);
      ctx.setLineDash([]);
      ctx.fillStyle = ink;
      ctx.textAlign = guide.x > (xmin + xmax) / 2 ? 'right' : 'left';
      ctx.fillText(guide.label, x + (ctx.textAlign === 'right' ? -6 : 6), top + 10);
    }
    for (const series of spec.series) {
      ctx.strokeStyle = series.color;
      ctx.fillStyle = series.color;
      ctx.lineWidth = series.dashed ? 1.5 : 2.5;
      ctx.setLineDash(series.dashed ? [5, 5] : []);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (series.points) {
        for (const [x, y] of series.data) {
          const sx = screenX(x);
          const sy = screenY(y);
          ctx.beginPath();
          if (series.cross) {
            ctx.moveTo(sx - 5, sy - 5);
            ctx.lineTo(sx + 5, sy + 5);
            ctx.moveTo(sx - 5, sy + 5);
            ctx.lineTo(sx + 5, sy - 5);
            ctx.stroke();
          } else {
            ctx.arc(sx, sy, 4, 0, Math.PI * 2);
            if (series.hollow) ctx.stroke();
            else ctx.fill();
          }
        }
      } else {
        ctx.beginPath();
        series.data.forEach(([x, y], i) => {
          if (i === 0) ctx.moveTo(screenX(x), screenY(y));
          else ctx.lineTo(screenX(x), screenY(y));
        });
        if (series.fill) {
          const first = series.data[0];
          const last = series.data[series.data.length - 1];
          ctx.lineTo(screenX(last[0]), bottom);
          ctx.lineTo(screenX(first[0]), bottom);
          ctx.closePath();
          const gradient = ctx.createLinearGradient(0, top, 0, bottom);
          gradient.addColorStop(0, '#7fe9f445');
          gradient.addColorStop(1, '#7fe9f400');
          ctx.fillStyle = gradient;
          ctx.fill();
          ctx.beginPath();
          series.data.forEach(([x, y], i) => {
            if (i === 0) ctx.moveTo(screenX(x), screenY(y));
            else ctx.lineTo(screenX(x), screenY(y));
          });
        }
        ctx.stroke();
      }
    }
    if (spec.cursor) {
      const { x, points } = spec.cursor;
      const sx = screenX(x);
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      line(sx, top, sx, bottom, ink);
      ctx.setLineDash([]);
      for (const [value, color] of points) {
        ctx.beginPath();
        ctx.arc(sx, screenY(value), 4.6, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function legend(series) {
    return series.map(({ label, color, dashed, points, cross, hollow }) => {
      const shape = cross ? 'legend-cross' : hollow ? 'legend-ring' : points ? 'legend-point' : dashed ? 'legend-dashed' : '';
      return '<span><i class="' + shape + '" style="--series-color:' + color + '" aria-hidden="true"></i>' + label + '</span>';
    }).join('');
  }

  function watchSize(canvas, redraw) {
    const observer = new ResizeObserver(redraw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }

  function mountHero(element) {
    const end = 8;
    const spec = timePlot([
      trace('参考输入', colors.lavender, [[0, 1], [end, 1]], { dashed: true }),
      trace('系统响应', colors.cyan, sample(0, end, (t) => secondOrder(t, 0.36, 2)[0]), { fill: true }),
    ], 0, end, 0, 1.5, '输出 y');
    spec.yTicks = [0, 0.5, 1, 1.5];
    element.querySelector('.plot-legend').innerHTML = legend(spec.series);
    const canvas = element.querySelector('canvas');
    const paint = () => drawPlot(canvas, spec, true);
    paint();
    return watchSize(canvas, paint);
  }

  function mountLab(element, id) {
    const lab = labs[id];
    const motion = window.CtrlMotion;
    const drivenKey = motion?.drivenKey(id);
    const controlMarkup = (field) => {
      const inputId = 'lab-' + field.key;
      if (field.choices) {
        return '<label class="lab-control" for="' + inputId + '"><span>' + field.label + '</span>' +
          '<select id="' + inputId + '">' + field.choices.map(([value, label]) =>
            '<option value="' + value + '">' + label + '</option>').join('') + '</select></label>';
      }
      return '<label class="lab-control" for="' + inputId + '"><span>' + field.label +
        '<output for="' + inputId + '"></output></span><input id="' + inputId + '" type="range" min="' + field.min +
        '" max="' + field.max + '" step="' + field.step + '" value="' + field.value + '"></label>';
    };
    const drivenField = lab.controls.find((field) => field.key === drivenKey);
    element.innerHTML =
      '<div class="lab-intro"><h3>' + lab.title + '</h3><p>' + lab.instructions + '</p><p class="lab-scenario" hidden></p></div>' +
      '<div class="lab-layout"><figure class="lab-chart"><canvas role="img" aria-label="' + lab.title +
      '曲线图"></canvas><figcaption class="plot-legend"></figcaption></figure>' +
      '<div class="lab-panel"><div class="lab-inputs">' + lab.controls.filter((field) => field !== drivenField).map(controlMarkup).join('') +
      '</div><div class="lab-actions">' + (lab.presets || []).map((preset, i) =>
        '<button class="button button-outline button-small" type="button" data-preset="' + i + '">' + preset.label + '</button>'
      ).join('') + '<button class="button button-outline button-small" type="button" data-reset>重置参数</button></div></div></div>' +
      (motion?.markup(id, drivenField ? controlMarkup(drivenField) : '') || '') +
      '<dl class="lab-stats"></dl><p class="lab-model">' + lab.model + '</p>';
    const canvas = element.querySelector('canvas');
    const stats = element.querySelector('.lab-stats');
    const labels = element.querySelector('.plot-legend');
    const scenario = element.querySelector('.lab-scenario');
    let plot;
    const paint = () => {
      if (plot) drawPlot(canvas, { ...plot, cursor: playback?.cursor() });
    };
    const playback = motion?.mount(element.querySelector('[data-lab-motion]'), id, update, paint);

    function update() {
      const values = {};
      for (const field of lab.controls) {
        const input = element.querySelector('#lab-' + field.key);
        if (field.choices) {
          values[field.key] = input.value;
        } else {
          const value = input.valueAsNumber;
          values[field.key] = value;
          const format = lab.display?.[field.key];
          const spokenValue = format ? format(value) : fixed(value) + (field.unit ? ' ' + field.unit : '');
          element.querySelector('output[for="' + input.id + '"]').value = spokenValue;
          input.setAttribute('aria-valuetext', spokenValue);
        }
      }
      const result = lab.compute(values);
      plot = result.plot;
      labels.innerHTML = legend(plot.series);
      stats.innerHTML = result.stats.map(([name, value]) =>
        '<div><dt>' + name + '</dt><dd>' + value + '</dd></div>').join('');
      canvas.setAttribute('aria-label', lab.title + '曲线图。' + result.stats.map((item) => item.join(' ')).join('。'));
      playback?.update(result, values);
      paint();
    }

    function applySettings(settings = {}, title = '') {
      playback?.reset();
      for (const field of lab.controls) element.querySelector('#lab-' + field.key).value = settings[field.key] ?? field.value;
      scenario.textContent = title ? '当前场景 · ' + title : '';
      scenario.hidden = !title;
      update();
    }

    element.querySelector('.lab-inputs').addEventListener('input', update);
    element.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-reset')) {
        applySettings();
      } else if (button.dataset.preset !== undefined) {
        playback?.pause();
        for (const [key, value] of Object.entries(lab.presets[Number(button.dataset.preset)].values)) {
          element.querySelector('#lab-' + key).value = value;
        }
        scenario.hidden = true;
        update();
      }
    });
    update();
    const disposePlot = watchSize(canvas, paint);
    return { applySettings, pause: () => playback?.pause(), dispose: () => {
      disposePlot();
      playback?.dispose();
    } };
  }

  window.CtrlLabs = { mountHero, mountLab, drawPlot, legend, sample, trace, secondOrder };
})();
