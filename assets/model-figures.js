(() => {
  const registry = window.CtrlFigures;
  if (!registry) return;
  const { diagram, plot, standardLoop, singleFeedback, addPlacements } = registry;
  const { sample, trace, secondOrder } = window.CtrlLabs;
  const tex = String.raw;
  const violet = '#5448c6';
  const teal = '#007b83';
  const orange = '#a85223';
  const slate = '#647591';
  const ink = '#253550';
  const dashed = { dashed: true };
  const marked = { points: true };
  const crosses = { points: true, cross: true };

  function flow(id, title, caption, ...rows) {
    const description = rows.map((row) => row.join('，流向')).join('。').replaceAll('\n', '，');
    diagram(id, title, description, caption, rows.length * 65 + 13, ({ block, path }) => {
      rows.forEach((row, index) => {
        const y = 38 + 65 * index;
        const gap = 32;
        const w = Math.min(150, (564 - gap * (row.length - 1)) / row.length);
        const start = 310 - (w * row.length + gap * (row.length - 1)) / 2;
        const tint = [violet, teal, orange][index % 3];
        row.forEach((name, i) => {
          const x = start + i * (w + gap);
          if (i) path([[x - gap, y], [x, y]], tint);
          block(x, y, w, name, tint, 46);
        });
      });
    });
  }

  const line = (label, ink, limits, fn, style) => trace(label, ink, sample(...limits, fn), style);
  function timeChart(id, title, description, caption, x, y, series, extras = {}) {
    plot(id, title, description, caption, {
      x, y, xLabel: 't (s)', yLabel: '信号幅值', zeroX: x[0] < 0, zeroY: y[0] < 0, series, ...extras,
    });
  }
  const exp = (rate) => (t) => Math.exp(-rate * t);
  const seriesStep = (t, low = 0, high = 1) => [[-1, low], [0, low], [0, high], [t, high]];

  standardLoop('water-level-model', '水箱的受控量与执行机构',
    '目标液位送入比较点，通过控制器和进水阀改变水箱液位，液位计将实际液位返回比较点。',
    ['目标液位', '控制器与进水阀', '水箱', '液位计', '实际液位'],
    tex`水箱储存水量，截面恒定时 $A\dot h=q_{\rm in}-q_{\rm out}$。进水阀调节 $q_{\rm in}$，打开用水口会改变 $q_{\rm out}$。`);

  standardLoop('mix-valves', '手动或自动调温的闭环',
    '目标温度与温度计读数在操作者或控制器处比较，调节混水阀冷热比例，得到实测出水温度。',
    ['目标水温', '人或控制器', '混水阀与管路', '温度计', '出水温度'],
    '手动方案由人看表并调阀。自动方案由传感器和控制器完成相同的比较动作。');

  standardLoop('governor', '飞球、连杆与蒸汽阀',
    '转速设定与机械测量比较，经套筒连杆和进汽阀改变发动机转速。旋转飞球感知转速。',
    ['转速设定', '连杆与进汽阀', '蒸汽机', '飞球测转速', '轴转速'],
    '轴转速上升使飞球外张，连杆带动阀门关小。作用方向可沿反馈箭头逐步推回。');

  flow('hybrid-operations', '采样控制中的连续量与离散量',
    tex`在采样时刻读 $y[k]=y(kh)$。计算得到的控制量在两个采样时刻之间由保持器送给连续对象。`,
    ['传感器\n连续信号', '采样器', '数字控制\n逐拍更新', '保持器', '连续对象']);
  flow('control-methods', '四种控制建模视角',
    '经典控制常从传递函数研究回路。现代控制显式保留状态。大系统分析子系统的相互作用，智能控制可用规则或数据补足建模。',
    ['频域输入', 'G(s) 与回路', '频域输出'],
    ['当前状态 x', '状态方程 A、B', '未来状态与输出'],
    ['子系统 1', '协调层 / 耦合', '子系统 2'],
    ['测量与历史', '规则或学习器', '动作命令']);
  flow('design-workflow', '从工程指标回到模型',
    '先写清什么量要控制、要求多快或多准。用模型选参数后，再用曲线和误差验收，指标偏差会引导下一轮建模。',
    ['需求与扰动', '状态与测量', '模型和控制器', '仿真与验收']);
  flow('queue-model', '数据包进入、等待和离开',
    tex`对缓冲未满的队列，$\dot q=\lambda-\mu$；排队时延也取决于服务率 $\mu$。CoDel 用数据包的实际停留时间识别持续积压。`,
    ['到达包 λ', '缓存 q\n记录入队时刻', '服务率 μ', '出队\n读停留时间']);
  plot('stock-model', '补货比例怎样改变库存缺口',
    '当天到货时，两种反馈增益的初始缺口相同。K 为 0.6 时同号收敛，K 为 1.4 时每一天交替符号。',
    tex`取 $e_0=1$、需求冲击后不再叠加新扰动。每一步乘以 $1-K$。点为每日缺口，连线用来提示变化方向。`,
    {
      x: [0, 7], y: [-0.55, 1.12], xLabel: '天数 k', yLabel: '库存缺口 eₖ', zeroY: true, xTicks: [0, 1, 2, 3, 4, 5, 6, 7],
      series: [trace('K = 0.6', violet, sample(0, 7, (k) => 0.4 ** k, 7)),
        trace('K = 1.4', teal, sample(0, 7, (k) => (-0.4) ** k, 7)),
        trace('', violet, sample(0, 7, (k) => 0.4 ** k, 7), marked),
        trace('', teal, sample(0, 7, (k) => (-0.4) ** k, 7), marked)],
    });
  flow('belt-feedforward', '传送带的前馈与反馈各读什么',
    '质量或上料量测量可以先修正电机命令。速度测量回到闭环，用实际误差修正模型未覆盖的变化。',
    ['上料量测量', '前馈估计', '额外驱动力'],
    ['实际带速', '速度误差', '反馈校正力']);
  flow('tracking-variables', '跟踪任务中的参考、对象与测量',
    '连续对象可以用采样数据控制。分类时分别看信号时间、输入输出维数以及参数是否随时间改变。',
    ['目标轨迹', '跟踪控制器', '被控对象', '输出测量']);

  function curveSteps(timeout, range, configs) {
    return {
      x: [0, timeout], y: range, xLabel: 't (s)', yLabel: '归一化输出', zeroY: range[0] < 0,
      series: configs.map(([name, ink, fn, style]) => line(name, ink, [0, timeout], fn, style)),
    };
  }

  const tangentModes = [
    { label: '下垂平衡 θ₀ = 0', description: '正弦恢复力矩曲线在零点的切线斜率为正一。', note: tex`在 $\theta_0=0$ 附近，$\sin\theta\approx\theta$，归一化恢复力矩的斜率为 $+1$。` },
    { label: '直立平衡 θ₀ = π', description: '正弦恢复力矩曲线在 π 的切线斜率为负一。', note: tex`在 $\theta_0=\pi$ 附近，$\sin\theta\approx-(\theta-\pi)$，局部斜率反号。` },
  ];
  plot('sine-linearization', '单摆恢复力矩与工作点切线', tangentModes[0].description,
    tex`纵轴用 $Mg\ell$ 归一化。切线附近的差距用来判断小角度近似的有效范围。`,
    (mode) => {
      const point = mode * Math.PI;
      return {
        x: [-3.5, 4.3], y: [-2, 2], xLabel: 'θ (rad)', yLabel: '归一化力矩', zeroX: true, zeroY: true,
        xTicks: [[-Math.PI, '−π'], [-Math.PI / 2, '−π/2'], [0, '0'], [Math.PI / 2, 'π/2'], [Math.PI, 'π']],
        series: [
          line('sin θ', violet, [-3.5, 4.3], Math.sin),
          line('一阶切线', teal, [point - 1.7, point + 1.3], (t) => Math.cos(point) * (t - point), dashed),
          trace('工作点', orange, [[point, 0]], marked),
        ],
      };
    }, tangentModes);
  plot('cubic-linearization', '非线性弹簧的切线刚度',
    '立方弹簧的力随位移变化，选工作点 x0 为 1，其切线斜率大于原点切线。',
    tex`用 $F=x+x^3$ 画出示例。原点斜率为 $1$，$x_0=1$ 时斜率为 $4$，同样的位移增量在两个工作点对应不同的力增量。`,
    {
      x: [-1.5, 1.5], y: [-5, 5], xLabel: '位移 x', yLabel: '弹力 F', zeroX: true, zeroY: true,
      series: [line('F = x + x³', violet, [-1.5, 1.5], (x) => x + x ** 3),
        line('x₀ = 0 的切线', teal, [-0.9, 0.9], (x) => x, dashed),
        line('x₀ = 1 的切线', orange, [0.35, 1.5], (x) => 2 + 4 * (x - 1), dashed)],
    });

  timeChart('laplace-modes', '实极点和重极点对应的时间函数',
    '负实极点给指数衰减，重复极点多出 t 因子，使重极点对应项先升后降。',
    tex`$1/(s+2)$ 变回 $e^{-2t}$，$1/(s+2)^2$ 变回 $te^{-2t}$。观察为什么重复极点能留下较长的瞬态形状。`,
    [0, 5], [0, 1.08], [
      line('e⁻²ᵗ', violet, [0, 5], exp(2)), line('te⁻²ᵗ', teal, [0, 5], (t) => t * exp(2)(t)),
      line('e⁻ᵗ⁄²', orange, [0, 5], exp(0.5), dashed),
    ]);
  plot('typical-blocks', '同一个单位阶跃经过不同环节',
    '惯性输出从 0 缓慢接近 1，纯延时输出先保持零再阶跃，积分输出随时间增长。',
    tex`取 $\tau=1$ 秒和延时 $T=1$ 秒。惯性块、积分块和纯延时对相同输入产生三种不同的时间指纹。`,
    {
      x: [0, 3], y: [0, 3.2], xLabel: 't (s)', yLabel: '输出',
      series: [
        line('惯性 1/(s+1)', violet, [0, 3], (t) => 1 - Math.exp(-t)),
        trace('积分 1/s', teal, [[0, 0], [3, 3]]),
        trace('延时 e⁻ˢ', orange, [[0, 0], [1, 0], [1, 1], [3, 1]], dashed),
      ],
    });

  timeChart('spring-return', '两个实模态怎样叠成自由回程',
    '始于一且初始速度为零的自由响应由两个指数之和组成，尾部的较慢项占主导。',
    tex`对应课件 $y(t)=2e^{-t}-e^{-2t}$。两项在起点的斜率相抵，后段主要由慢极点 $-1$ 决定。`,
    [0, 6], [-1.15, 2.15], [
      line('自由位移', violet, [0, 6], (t) => 2 * exp(1)(t) - exp(2)(t)),
      line('慢项 2e⁻ᵗ', teal, [0, 6], (t) => 2 * exp(1)(t), dashed),
      line('快项 −e⁻²ᵗ', orange, [0, 6], (t) => -exp(2)(t), dashed),
    ]);
  timeChart('superposition-example', '初始储能与外加阶跃如何相加',
    '零输入曲线从一衰减，零状态曲线从零升至三分之二，两者的和是全响应。',
    tex`课件例 2.2 的三个图例对应 $y_{\rm zi},y_{\rm zs},y$，任一时刻的紫色纵值都是另两条纵值之和。`,
    [0, 5], [0, 1.15], [
      line('全响应', violet, [0, 5], (t) => 2 / 3 + exp(1)(t) / 2 - exp(3)(t) / 6),
      line('零输入', teal, [0, 5], (t) => 1.5 * exp(1)(t) - 0.5 * exp(3)(t), dashed),
      line('零状态', orange, [0, 5], (t) => 2 / 3 - exp(1)(t) + exp(3)(t) / 3, dashed),
    ]);

  diagram('inverting-amp', '理想反相运放的两条阻抗支路',
    '输入通过 Zin 达到反相节点，输出经 Zf 返回同一节点。同相输入连接参考地。',
    tex`求和节点的输入电流来自 $Z_{\rm in}$ 和 $Z_f$。取 $Z_f=1/(sC)$ 时就是倒相积分器。`,
    165, ({ label, block, path, dot }) => {
      path([[32, 91], [131, 91]], violet);
      block(131, 91, 84, 'Z_in');
      path([[215, 91], [325, 91]], violet);
      path([[325, 61], [325, 126], [439, 96], [325, 61]], ink, false);
      path([[439, 96], [570, 96]], violet);
      path([[504, 96], [504, 33], [383, 33]], teal);
      block(291, 33, 92, 'Z_f', teal, 32);
      path([[291, 33], [260, 33], [260, 91]], teal);
      path([[300, 110], [325, 110]], slate, false);
      path([[300, 110], [300, 141]], slate, false);
      path([[291, 141], [309, 141]], slate, false);
      dot(260, 91);
      dot(504, 96);
      label(47, 71, 'v_in');
      label(349, 89, '−');
      label(349, 110, '+');
      label(552, 76, 'v_o');
    });

  flow('motor-head', '电机驱动磁头的位置模型',
    tex`电压驱动电枢，电流产生力矩。惯性与黏性阻尼决定角速度，通过 $1/s$ 累积得到角位置。转速还会产生反电势 $k_b\omega$。`,
    ['电枢电压', '绕组电流 i', '转矩 kₜi', '角速度 ω', '磁头位置']);
  flow('base-acceleration', '加速度计中的基座与相对位移',
    tex`以随基座运动的坐标计算，用 $-Ma$ 作为等效输入，读取质量块相对基座的位移 $z$。`,
    ['基座加速度 a', '惯性力 −Ma', '质量与弹簧\n并联阻尼', '相对位移 z']);
  flow('storage-models', '流体、电路与热的储能状态',
    '三个对象的变化率都由流入减流出决定。选择状态时先找能积累的量，再写跨越储能元件的守恒式。',
    ['净流入流量', '水箱截面 A', '液位 h'],
    ['净流入电流', '电容 C', '电压 v'],
    ['净流入热功率', '热容 C_th', '温度 T']);

  timeChart('first-order-analogy', '电容电压和小车速度共享一条曲线',
    '两种模型从零开始对单位阶跃上升。一个时间常数处输出约为 0.632。',
    tex`当 $RC=1$ 且小车 $M/b=1$ 时，两者归一化后满足 $\dot y+y=u$。纵轴可分别读为电压或速度。`,
    [0, 5], [0, 1.08], [line('1 − e⁻ᵗ', violet, [0, 5], (t) => 1 - Math.exp(-t)),
      trace('一个时间常数', teal, [[1, 1 - Math.exp(-1)]], marked)],
    { guides: [{ x: 1, label: 'τ = 1 s' }] });
  plot('screen-smoothing', '鼠标跟随点逐帧靠近新位置',
    '输入在第一帧从零变到一， α 较大时每帧运动较少，追上目标需要更多帧。',
    tex`从 $y_0=0$ 开始，每帧的剩余误差按 $\alpha$ 缩小。横轴上只有整数帧对应实际更新。`,
    {
      x: [0, 20], y: [0, 1.1], xLabel: '帧 k', yLabel: '归一化位置', xTicks: [0, 5, 10, 15, 20],
      series: [trace('α = 0.5', violet, sample(0, 20, (k) => 1 - 0.5 ** k, 20)),
        trace('α = 0.9', teal, sample(0, 20, (k) => 1 - 0.9 ** k, 20)),
        trace('目标位置', slate, [[0, 1], [20, 1]], dashed)],
    });

  addPlacements(1, {
    's-1': ['mix-valves', 'water-level-model'], 's-2': ['furnace', 'belt-feedforward'],
    's-3': 'hybrid-operations', 's-4': 'control-methods', 's-5': 'step-metrics', 's-6': 'design-workflow',
    'ppt-1': 'mix-valves', 'ppt-2': 'furnace', 'ppt-3': 'governor', variant: 'furnace',
    'app-cart': 'control-cart', 'app-queue': 'queue-model', 'app-stock': 'stock-model',
  });
  addPlacements(2, {
    's-1': ['rlc-series', 'fixed-spring', 'storage-models'], 's-2': ['sine-linearization', 'cubic-linearization'],
    's-3': 'laplace-modes', 's-4': ['rlc-series', 'typical-blocks'], 's-6': ['motor-head', 'base-acceleration'],
    'ppt-2': 'sine-linearization', 'ppt-3': ['spring-return', 'fixed-spring'], 'ppt-4': 'superposition-example',
    'ppt-5': 'inverting-amp', variant: 'rlc-series',
    'app-cart': 'first-order-analogy', 'app-pixels': 'screen-smoothing', 'app-energy': ['rlc-lab', 'rlc-series'],
  });

  diagram('dual-carts', '双联推车的四个物理状态',
    '左车 M2 由弹簧 k2 和阻尼 b2 并联接墙，左右两车之间由 k1 和 b1 并联相连，外力 u 作用于右车。',
    tex`两车分别储存动能。每辆车的位移和速度各记一个状态，车间弹簧及阻尼取相对位移、相对速度。`,
    161, ({ label, dot, block, element, path }) => {
      path([[34, 39], [34, 130]], ink, false);
      path([[32, 134], [589, 134]], slate, false);
      element('spring', 34, 66, 159, 66, 'k₂');
      element('damper', 34, 110, 159, 110, 'b₂');
      element('spring', 243, 66, 400, 66, 'k₁');
      element('damper', 243, 110, 400, 110, 'b₁');
      block(159, 89, 84, 'M₂', teal, 62);
      block(400, 89, 84, 'M₁', violet, 62);
      [177, 225, 418, 466].forEach((x) => dot(x, 126, slate, 6));
      path([[484, 89], [555, 89]], orange);
      label(532, 70, 'u', orange);
      label(202, 28, 'q，q̇', teal, 17);
      label(444, 28, 'p，ṗ', violet, 17);
    });

  diagram('companion-chain', '从三阶分母到积分器链',
    '输入先和由状态形成的反馈量作差，再经过三个积分器产生 x3、x2、x1。三状态经分子系数组合成输出。',
    tex`比较点给 $\dot x_3=u-a_0x_1-a_1x_2-a_2x_3$。积分器从左到右输出 $x_3,x_2,x_1$，与状态向量的书写顺序相反。`,
    235, ({ block, path, sum, label, dot }) => {
      const y = 93;
      path([[21, y], [57, y]], violet);
      sum(69, y);
      label(34, y - 17, 'u');
      path([[81, y], [105, y]], violet);
      const xs = [105, 246, 387];
      const nodes = [189, 330, 471];
      xs.forEach((x, i) => {
        block(x, y, 56, '1/s');
        path([[x + 56, y], [i < 2 ? xs[i + 1] : 584, y]], violet);
        dot(nodes[i], y);
        label(nodes[i] + 18, y + 18, ['x₃', 'x₂', 'x₁'][i], ink, 15);
        path([[nodes[i], y], [nodes[i], 59]], slate);
        path([[nodes[i], y], [nodes[i], 160]], teal);
      });
      block(170, 38, 329, '分子加权  y = b₀x₁ + b₁x₂ + b₂x₃', slate, 41);
      block(158, 179, 337, '分母加权  a₀x₁ + a₁x₂ + a₂x₃', teal, 38);
      path([[158, 179], [69, 179], [69, 105]], teal);
    });

  flow('dual-form', '两个不同状态坐标产生同一个传递函数',
    tex`令 $D=0$。相变量实现对积分链状态加权，转置后分子权重成为各输入支路的权重。对标量传递函数取转置，$C(sI-A)^{-1}B$ 的值不变。`,
    ['输入 B', '状态链 A', '输出加权 C'],
    ['输入加权 Cᵀ', '转置链 Aᵀ', '输出 Bᵀ']);
  flow('parallel-poles', '并联支路中的重极点',
    tex`课件的 $-1/(s+2)^2$ 由同极点串联产生。同一输入进入三条支路，最后按对应的系数加权相加。`,
    ['输入 u', '1/(s+2) 两级', '权重 −1'],
    ['输入 u', '1/(s+2) 一级', '权重 5'],
    ['输入 u', '1/(s+1) 一级', '权重 −1']);
  flow('inverse-route', '一列一列地解传递函数矩阵',
    tex`施加第 $j$ 个输入，解 $(sI-A)v_j=B_j$，再接输出 $Cv_j+D_j$。它就是 $G(s)$ 的第 $j$ 列。`,
    ['输入列 Bⱼ', '解线性方程\n(sI − A)vⱼ = Bⱼ', '乘 C 并加 Dⱼ', '输出列 Gⱼ']);

  timeChart('state-matrix-exponent', '矩阵指数的四个元素如何随时间变化',
    '二阶例子中，矩阵指数两个对角元从一出发，两个非对角元从零出发，分量最终全部衰减。',
    tex`取 $A=\bigl[\begin{smallmatrix}0&1\\-3&-4\end{smallmatrix}\bigr]$。以单位向量作初值，所得两组自由轨迹分别是 $\Phi(t)$ 的两列。`,
    [0, 6], [-0.75, 1.08], [
      line('φ₁₁', violet, [0, 6], (t) => (3 * exp(1)(t) - exp(3)(t)) / 2),
      line('φ₁₂', teal, [0, 6], (t) => (exp(1)(t) - exp(3)(t)) / 2),
      line('φ₂₁', orange, [0, 6], (t) => (-3 * exp(1)(t) + 3 * exp(3)(t)) / 2, dashed),
      line('φ₂₂', slate, [0, 6], (t) => (-exp(1)(t) + 3 * exp(3)(t)) / 2, dashed),
    ]);
  timeChart('state-example-trajectory', '初态 [2,5] 的两个状态',
    '位移初始为二先上升再下降，速度初始为五先过零并短暂变负，两者尾部都趋于零。',
    tex`课件自由响应中 $x_2=\dot x_1$。速度曲线第一次过零时，位移曲线同时达到最高点。`,
    [0, 5], [-1.8, 5.4], [
      line('位置 x₁', violet, [0, 5], (t) => (11 * exp(1)(t) - 7 * exp(3)(t)) / 2),
      line('速度 x₂', teal, [0, 5], (t) => (-11 * exp(1)(t) + 21 * exp(3)(t)) / 2),
    ]);
  flow('transition-columns', '用两组自由轨迹识别状态转移矩阵',
    tex`每组实验轨迹作为一列，组成 $X(t)$。若 $X(0)$ 的两列独立，就能用 $X(t)X(0)^{-1}$ 还原任意初态的演化。`,
    ['两组初始状态', '同一个系统 A', '两列轨迹 X(t)', '求状态转移 Φ(t)']);
  flow('attitude-model', '姿态角与角速度的状态选取',
    '三个姿态通道由力矩驱动。先以角速度、姿态角写非线性模型，再在标称姿态的小邻域用状态矩阵描述耦合。',
    ['控制力矩 + 扰动', '横滚 ωₓ\n俯仰 ωᵧ\n偏航 ω_z', '姿态运动学', '姿态角测量']);
  flow('state-sensors', '小车的两种测量方案',
    tex`速度由 $u$ 作用并通过积分影响位置。只测速度时，两个不同的 $p(0)$ 可以给完全相同的读数；只测绝对位置时还可从其变化辨认速度。`,
    ['输入 u', '速度状态 v', '积分器', '位置状态 p'],
    ['编码器方案 A', '测 v', '未知位置偏置'],
    ['位置测量方案 B', '测 p', '由变化辨认 v']);
  plot('oscillator-phase', '能量等值线与有阻尼的相轨迹',
    '初始位置 1.5，速度为零。无阻尼轨迹是圆，有阻尼轨迹向原点卷入。',
    tex`归一化方程 $\ddot x+2\zeta\dot x+x=0$。位置与速度画在同一相平面。有阻尼时 $\dot E=-2\zeta\dot x^2$。`,
    {
      x: [-1.7, 1.7], y: [-1.7, 1.7], xLabel: 'x₁', yLabel: 'x₂', zeroX: true, zeroY: true, equalUnits: true,
      series: [trace('ζ = 0', teal, sample(0, 2 * Math.PI, (t) => 1.5 * Math.sin(-t)).map(([t, v]) => [1.5 * Math.cos(t), v]), dashed),
        trace('ζ = 0.25', violet, sample(0, 12, (t) => secondOrder(t, 0.25, 1))
          .map(([, [y, derivative]]) => [1.5 * (1 - y), -1.5 * derivative])),
        trace('初态', orange, [[1.5, 0]], marked)],
    });

  const eulerModes = [
    { label: '步长 h = 0.75', description: 'Euler 数值解交替符号并收敛。精确采样保持正值。',
      note: tex`步长为 $0.75$，Euler 乘子 $1-2h=-0.5$。其绝对值小于一，负号令相邻样本反向。` },
    { label: '步长 h = 1.2', description: 'Euler 数值解交替符号并发散。精确采样仍衰减。',
      note: tex`步长为 $1.2$，Euler 乘子是 $-1.4$。改变步长会让离散数值近似跨出单位圆。` },
  ];
  plot('euler-sampling', '同一系统的精确采样与 Euler 步进', eulerModes[0].description,
    tex`横轴为步数 $k$，初态 $x_0=1$。紫线使用 $e^{-2h}$，橙线使用 $1-2h$。`,
    (mode) => {
      const h = mode ? 1.2 : 0.75;
      const discrete = (factor) => sample(0, 7, (k) => factor ** k, 7);
      return { x: [0, 7], y: mode ? [-11, 9] : [-0.6, 1.1], xLabel: '步 k', yLabel: '状态', zeroY: true,
        xTicks: [0, 1, 2, 3, 4, 5, 6, 7], series: [
          trace('精确采样', violet, discrete(Math.exp(-2 * h))), trace('显式 Euler', orange, discrete(1 - 2 * h)),
        ] };
    }, eulerModes);

  diagram('landing-forces', '变质量模型的两个力与三个状态',
    '向上是高度正方向。对象受到向上推力 u 和向下重力 mg，状态是高度、速度、质量。',
    tex`加速度由 $u/m-g$ 决定，因此即使高度与速度相同，只要质量不同，同一个推力给的加速度就不同。`,
    167, ({ path, block, label }) => {
      block(270, 81, 107, '质量 m', violet, 47);
      path([[294, 57], [294, 19]], teal);
      path([[352, 105], [352, 143]], orange);
      label(313, 26, 'u', teal);
      label(375, 139, 'mg', orange);
      path([[155, 141], [155, 33]], slate);
      label(172, 47, 'y');
      label(453, 75, '状态：y、ẏ、m');
      path([[140, 145], [487, 145]], slate, false);
    });

  diagram('feedback-errors', '跟踪误差和比较点偏差分别在哪里',
    '参考先经标定 F 进入比较点，输出先经测量 H 返回负端。比较点后的控制器驱动对象。实际跟踪误差由 R 和 Y 直接相减。',
    tex`回路偏差是 $E_b=FR-HY$，跟踪误差是 $E_t=R-Y$。作图时给两个比较式分别标变量。`,
    151, ({ path, block, sum, dot, label }) => {
      const y = 53;
      path([[27, y], [62, y]], violet);
      label(32, 34, 'R');
      block(62, y, 53, 'F');
      path([[115, y], [160, y]], violet);
      sum(172, y);
      path([[184, y], [230, y]], violet);
      label(209, 33, 'E_b');
      block(230, y, 79, 'C_c');
      path([[309, y], [350, y]], violet);
      block(350, y, 72, 'P');
      path([[422, y], [588, y]], violet);
      label(572, 34, 'Y');
      path([[521, y], [521, 116], [354, 116]], teal);
      block(277, 116, 77, 'H', teal, 35);
      path([[277, 116], [172, 116], [172, 65]], teal);
      dot(521, y);
    });

  plot('gain-sensitivity', '改变开环增益，两个灵敏度怎样分配',
    '横轴是正值环路静态增益，灵敏度 S 从接近一降至零，T 从接近零升到一。',
    tex`横轴按对数排列。在放大器的静态近似中，可令 $L=A\beta$，开环增益相对灵敏度为 $S$，反馈因子的灵敏度为 $-T$。`,
    {
      x: [-2, 2], y: [0, 1.06], xLabel: 'L（对数刻度）', yLabel: '灵敏度幅值',
      xTicks: [[-2, '0.01'], [-1, '0.1'], [0, '1'], [1, '10'], [2, '100']],
      series: [line('S = 1/(1+L)', violet, [-2, 2], (x) => 1 / (1 + 10 ** x)),
        line('T = L/(1+L)', teal, [-2, 2], (x) => 1 - 1 / (1 + 10 ** x))],
    });
  timeChart('one-loop-times', '一阶比例闭环的速度与静差',
    '回路增益从一增至四时，阶跃响应上升更快且最终更靠近单位目标。',
    tex`取 $\tau=1$、$K_p=1$。不同 $K$ 同时改变时间常数 $1/(1+K)$ 和终值 $K/(1+K)$。`,
    [0, 4], [0, 1.08], [
      line('K = 1', violet, [0, 4], (t) => 0.5 * (1 - exp(2)(t))),
      line('K = 4', teal, [0, 4], (t) => 0.8 * (1 - exp(5)(t))),
      trace('参考', slate, [[0, 1], [4, 1]], dashed),
    ]);
  flow('motor-feedback', '电枢、转动与两种速度回传',
    tex`内部电机反电势 $K_b\omega$ 改变有效电枢电压。外加测速反馈 $K_t\omega$ 经放大器另外改变 $V_a$。负载 $T_d$ 直接进入转矩平衡。`,
    ['有效电枢电压', '电流 i', '电机转矩\n减去负载', '转速 ω'],
    ['速度 ω', '内部 K_b', '返回电枢'],
    ['速度 ω', '外部 K_t', '返回放大器']);
  flow('rover-structure', '同一标称曲线，两种反馈结构',
    '开环和闭环都可以在标称增益下给相同的参考响应。改变参数或加入转矩扰动，两个系统的通道关系会显露差异。',
    ['开环指令', '预设驱动', '车轮与车体', '速度'],
    ['速度测量', '闭环比较', '校正驱动', '速度']);
  standardLoop('pressure-control', '血压例中的抽象测量与调节模型',
    '目标平均压力与测量压力比较，经 PID 和抽象对象改变压力值，再由传感器闭环返回。',
    ['参考压力', 'PID', '对象模型', '测量环节', '模型压力'],
    '课件用拟合的动态块代表对象。课堂计算考察模型的极点、扰动峰值和稳态偏差。');
  standardLoop('camera-paths', '云台的风扰和编码器抖动',
    '期望角与编码器读数比较，控制器驱动云台，真实角度经编码器测量后返回。',
    ['期望角度', '控制器', '电机与云台', '角度编码器', '实际角度'],
    '风作用于云台本体，读数抖动进入测量路径。实验可以按频率比较两种单独注入的影响。');
  timeChart('logging-delay', '平均读数跟上真实阶跃需要多长时间',
    '真实延迟在零时刻跃升。过去四个样本的平均在每次采样后加四分之一，四个新样本到齐后到达一。',
    '取四点滑动平均作为示例。聚合窗口减弱孤立尖峰，也使持续变化经过几拍才完整出现。',
    [-1, 6], [0, 1.08], [
      trace('实际延迟变化', violet, seriesStep(6)),
      trace('四点平均', teal, [[-1, 0], [0, 0], [0, 0.25], [1, 0.25], [1, 0.5], [2, 0.5],
        [2, 0.75], [3, 0.75], [3, 1], [6, 1]], dashed),
    ], { xLabel: '采样间隔 k' });

  singleFeedback('picker-model', '采摘机械臂的位置跟踪',
    '目标位置与摄像估计位置作差，前向对象 K/(s+5)² 使机械臂到达实际位置。',
    '题设将摄像测量视为单位反馈。枝条受风移动会改变目标位置，机械臂受力可另列为扰动入口。',
    { plant: 'K/(s + 5)²', input: '目标位置', output: '实测位置' });
  singleFeedback('flight-speed-model', 'P4.14 速度回路中的可变极点',
    '对象为 10(s+4) 除以 s(s+a)(s+1)，输出速度经单位负反馈返回。',
    tex`$a$ 出现在前向对象的一阶因子中，速度闭环的灵敏度由对象变化和闭环校正共同决定。`,
    { plant: '10(s+4) ÷\ns(s+a)(s+1)', input: '目标速度', output: '实际速度' });
  singleFeedback('ramp-loop', 'Ⅰ 型反馈回路的斜坡输入',
    '输入为单位斜坡，前向对象含原点积分极点，形成单位负反馈。',
    tex`研究斜坡跟踪时，由低频 $\lim_{s\to0}sL(s)$ 读速度误差常数。`,
    { plant: '10K/[s(s+b)]', input: '斜坡指令' });
  plot('parameter-error', 'E4.5 稳定区内的阶跃误差',
    '在参数从三分之一到三的稳定区间内，单位阶跃稳态误差随 p 增大而变得更负。',
    tex`沿 $1/3\lt p\lt3$ 读 $1-T(0)=1-10/(3-p)$。绘图截取到 $p=2.8$，接近右边界时绝对误差继续增大。`,
    {
      x: [1 / 3, 2.8], y: [-52, 0], xLabel: '参数 p', yLabel: 'eₛₛ',
      series: [line('单位阶跃稳态误差', violet, [1 / 3 + 0.001, 2.8], (p) => 1 - 10 / (3 - p))],
    });

  addPlacements(3, {
    's-1': ['fixed-spring', 'rlc-series'], 's-3': ['companion-chain', 'dual-form', 'parallel-poles'],
    's-4': 'inverse-route', 's-5': 'state-matrix-exponent', 's-6': ['attitude-model', 'flexible-arm'],
    'ppt-1': 'dual-carts', 'ppt-2': 'dual-form', 'ppt-3': 'companion-chain', 'ppt-4': 'parallel-poles',
    'ppt-5': 'state-example-trajectory', 'ppt-6': 'transition-columns', variant: 'fixed-spring',
    'app-cart': 'state-sensors', 'app-phase': 'oscillator-phase', 'app-sample': 'euler-sampling',
  });
  addPlacements(4, {
    's-1': 'feedback-errors', 's-2': 'gain-sensitivity', 's-4': 'one-loop-times',
    's-5': ['drill-loop', 'rover-structure', 'pressure-control'], 's-6': ['motor-feedback', 'motor-head'],
    'ppt-1': 'gain-sensitivity', 'ppt-2': 'motor-feedback', 'ppt-4': 'rover-structure', variant: 'feedback-channels',
    'app-cart': 'feedback-channels', 'app-camera': ['camera-gimbal', 'camera-paths'], 'app-logging': 'logging-delay',
  });

  timeChart('test-inputs', '阶跃、斜坡、抛物线与有限脉冲',
    '在零时刻，阶跃到达一，斜坡以单位斜率上升，抛物线从水平切线起步。有限脉冲的矩形面积为一。',
    tex`橙色窄矩形以高 $4$、宽 $0.25$ 表示单位面积脉冲。缩短宽度并保持面积，可理解冲激 $\delta(t)$ 的作用。`,
    [-1, 3], [0, 4.8], [
      trace('单位阶跃', violet, seriesStep(3)),
      trace('单位斜坡', teal, [[-1, 0], [0, 0], [3, 3]]),
      line('单位抛物线', slate, [-1, 3], (t) => Math.max(0, t) ** 2 / 2),
      trace('脉冲近似', orange, [[-1, 0], [0, 0], [0, 4], [0.25, 4], [0.25, 0], [3, 0]], dashed),
    ]);
  plot('second-order-family', '同一自然频率下的四种阻尼',
    '无阻尼保持振荡，欠阻尼有衰减振荡，临界阻尼和过阻尼单调趋向目标。',
    tex`统一令 $\omega_n=2$。区分曲线的包络和摆动周期，再回实验修改 $\zeta$ 和 $\omega_n$。`,
    curveSteps(10, [0, 2.1], [
      ['ζ = 0', slate, (t) => secondOrder(t, 0, 2)[0], dashed],
      ['ζ = 0.4', violet, (t) => secondOrder(t, 0.4, 2)[0]],
      ['ζ = 1', teal, (t) => secondOrder(t, 1, 2)[0]],
      ['ζ = 1.6', orange, (t) => secondOrder(t, 1.6, 2)[0], dashed],
    ]));
  plot('overshoot-formula', '阻尼比与超调量的函数图',
    '超调量从阻尼为零时的百分之百，随阻尼上升快速下降，于 ζ 约 0.69 时达到百分之五。',
    tex`曲线为 $100\exp[-\pi\zeta/\sqrt{1-\zeta^2}]$。虚线是 $5\%$ 规格，从图上可读出最小阻尼比。`,
    {
      x: [0, 1], y: [0, 104], xLabel: '阻尼比 ζ', yLabel: '超调 (%)',
      series: [
        line('标准二阶超调', violet, [0, 0.9999], (z) => 100 * Math.exp(-Math.PI * z / Math.sqrt(1 - z ** 2))),
        trace('5% 规格', teal, [[0, 5], [1, 5]], dashed),
        trace('最小阻尼比', orange, [[-Math.log(0.05) / Math.hypot(Math.PI, Math.log(0.05)), 5]], marked),
      ],
    });
  const stepWithZero = (sign) => (t) => {
    const [y, rate] = secondOrder(t, 0.5, 2);
    return y + sign * rate / 4;
  };
  plot('zero-directions', '同一对极点，两侧零点改变响应起步',
    '两种带零点模型直流增益相同。右半平面零点使阶跃初始向下，左半平面零点使初始斜率向上。',
    tex`基准取 $\zeta=0.5$、$\omega_n=2$，零点位于 $\mp4$。加入因子 $(1\pm s/4)$ 等价于在阶跃上加减 $h(t)/4$。`,
    curveSteps(5, [-0.25, 1.3], [
      ['无附加零点', slate, stepWithZero(0), dashed], ['左半平面零点', teal, stepWithZero(1)],
      ['右半平面零点', violet, stepWithZero(-1)],
    ]));
  timeChart('ramp-errors', '同一斜坡下，系统型别改变误差形状',
    '零型误差长期增大，一型留有限偏差，二型先有瞬态误差再归零。',
    tex`示例选择 $L_0=4/(s+1)$、$L_1=2/s$、$L_2=(2s+1)/s^2$。三种闭环都稳定，分别画单位斜坡的 $E=R/(1+L)$。`,
    [0, 8], [0, 1.85], [
      line('0 型', slate, [0, 8], (t) => 0.2 * t + 0.16 * (1 - exp(5)(t)), dashed),
      line('Ⅰ 型', violet, [0, 8], (t) => 0.5 * (1 - exp(2)(t))),
      line('Ⅱ 型', teal, [0, 8], (t) => t * exp(1)(t)),
    ]);
  singleFeedback('pi-robot', '移动机器人从比例控制到 PI',
    '参考方向与测得方向比较，控制器的比例和积分动作驱动一阶对象，再作单位负反馈。',
    tex`把积分系数设为零，可回到比例结构。接入积分后，稳定时斜坡误差常数由对象增益和积分系数共同决定。`,
    { controller: 'K₁ + K₂/s', plant: 'K/(τs + 1)' });
  flow('camera-sync', '双摄影机同步的误差回路',
    tex`先读它们的角差，再通过控制电机调整跟随相机。课件用 $\omega_n$ 给标准 ITAE 多项式定时间尺度，比较三阶分母的系数求其余参数。`,
    ['主机角 − 跟随角', '放大及控制', '跟随电机', '跟随角']);
  flow('telescope-loops', '望远镜定向中的外位置环和内速度环',
    '内环用角速度来改变等效阻尼，外环用姿态角误差产生修正指令。性能验收还要检查扰动和执行器约束。',
    ['指向误差', '位置环', '速度指令'],
    ['速度指令 − 实测速度', '速度环和执行器', '速度', '积分得姿态角']);
  flow('performance-modes', '把姿态模态接进性能验证',
    '课件选出侧滚、螺旋和荷兰滚模态，加入执行器、比例环节和测量模型，再比较完整模型与约化模型。',
    ['执行器', '姿态模态', '陀螺测量', '响应及性能指标']);
  const reduced2 = Math.sqrt(7 / 18);
  const reduced1 = Math.sqrt(49 / 36 + 2 * reduced2);
  plot('reduction-frequency', '三阶降到二阶，幅频曲线在哪个区间重合',
    '原三阶和降阶二阶模型低频幅值重合，高频衰减速率不同。',
    tex`课件例 5.9 用低频系数匹配得到 $d_2=\sqrt{7/18}$、$d_1=\sqrt{49/36+2d_2}$。图中用同一对数频率轴比较幅值。`,
    {
      x: [-2, 1.2], y: [-68, 3], xLabel: 'ω (rad/s，对数刻度)', yLabel: '幅值 (dB)',
      xTicks: [[-2, '0.01'], [-1, '0.1'], [0, '1'], [1, '10']],
      series: [
        line('三阶原模型', violet, [-2, 1.2], (x) => {
          const w = 10 ** x;
          return -20 * Math.log10([1, 2, 3].reduce((product, a) => product * Math.hypot(1, w / a), 1));
        }),
        line('二阶近似', teal, [-2, 1.2], (x) => {
          const w = 10 ** x;
          return -20 * Math.log10(Math.hypot(1 - reduced2 * w ** 2, reduced1 * w));
        }, dashed),
      ],
    });
  const costModes = [
    { label: 'IAE', description: '两条绝对误差曲线的面积都为四。', note: '甲更高更窄，乙更低更宽，两块面积都为 4。' },
    { label: 'ISE', description: '平方后，甲的面积为十六，乙为四。', note: '平方把大偏差放大。甲的面积为 16，乙为 4。' },
    { label: 'ITAE', description: '按时间加权后，甲的面积为二，乙为八。', note: '时间权重放大持续误差。甲的面积为 2，乙为 8。' },
  ];
  plot('cost-curves', '同一组误差怎样被三种指标加权', costModes[0].description,
    '每个图例下曲线围成的面积对应当前指标，切换即可比较指标关注的是幅值还是持续时间。',
    (mode) => {
      const weighted = (amplitude, t) => mode === 2 ? amplitude * t : mode === 1 ? amplitude ** 2 : amplitude;
      const data = (amplitude, duration) => [[0, weighted(amplitude, 0)], [duration, weighted(amplitude, duration)], [duration, 0], [5, 0]];
      return {
        x: [0, 5], y: [0, mode === 1 ? 17 : 4.5], xLabel: 't (s)', yLabel: '积分被积函数',
        series: [trace('甲 · 高而短', violet, data(4, 1)), trace('乙 · 低而长', teal, data(1, 4), dashed)],
      };
    }, costModes);
  plot('variant-step5', '变式例题的标准二阶响应',
    '这个系统的欠阻尼响应有轻微超调，实线趋于稳态一。',
    tex`用同一分母比较得 $\omega_n=5,\zeta=0.6$。用曲线检验从极点推得的首峰和稳定时间。`,
    curveSteps(3, [0, 1.17], [['阶跃输出', violet, (t) => secondOrder(t, 0.6, 5)[0]]]));
  plot('small-car-poles', '小车增加增益时，实部和虚部如何变化',
    '闭环极点沿实部负一的垂线向上和向下移动，增益越高与实轴的距离越远。',
    tex`例中 $p(s)=(s+1)^2+K$。$K$ 从 $0$ 加到 $9$，极点始终满足 $\operatorname{Re}s=-1$，虚部大小从 $0$ 增至 $3$。`,
    {
      x: [-2, 0.45], y: [-3.4, 3.4], xLabel: 'Re(s)', yLabel: 'Im(s)', zeroX: true, zeroY: true,
      series: [trace('移动方向', teal, [[-1, -3], [-1, 3]], dashed),
        trace('K = 0, 1, 4, 9', violet, [-3, -2, -1, 0, 1, 2, 3].map((y) => [-1, y]), crosses)],
    });

  timeChart('pole-modes', '极点实部决定振幅包络',
    '同样的振荡频率，负实部对应衰减，零实部对应等幅，正实部对应增长。',
    tex`三条曲线都画 $e^{\sigma t}\cos(2t)$。即使振荡频率相同，$\sigma$ 的符号也会改变长期行为。`,
    [0, 6], [-6.2, 6.2], [
      line('σ = −0.45', violet, [0, 6], (t) => exp(0.45)(t) * Math.cos(2 * t)),
      line('σ = 0', teal, [0, 6], (t) => Math.cos(2 * t), dashed),
      line('σ = +0.3', orange, [0, 6], (t) => Math.exp(0.3 * t) * Math.cos(2 * t)),
    ]);
  flow('routh-rows', '多项式系数如何进入劳斯首列',
    tex`三阶首项为一时，奇偶次幂分成前两行。对首列 $1,a,(ab-c)/a,c$ 逐项比符号。遇到分母为零时先处理相应的退化情况。`,
    ['s³ + as² + bs + c', 's³ 行：1，b', 's² 行：a，c'],
    ['前两行', 's¹ 行：(ab−c)/a', 's⁰ 行：c', '数首列变号']);
  flow('routh-epsilon', 'ε 法的两条符号链',
    tex`在例 6.3 中暂令 $s^2$ 行首项为正 $\varepsilon$。下一行含 $1-K/\varepsilon$，$K$ 的符号决定它趋于正无穷还是负无穷。`,
    ['首列单零', '用 ε 代换', '求下一行', 'ε 从右趋零'],
    ['整行全零', '上一行辅助式', '求导系数', '另查对称根']);
  plot('routh-zero-row', '例 6.4 全零行发生时的全部极点',
    '两根位于虚轴，另有一对位于右半平面及一个负实根。',
    tex`辅助因子 $s^2+3$ 给出虚轴根，余因子 $(s+3)(s^2-2s+7)$ 给出其余三根。`,
    {
      x: [-4, 2], y: [-3, 3], xLabel: 'Re(s)', yLabel: 'Im(s)', zeroX: true, zeroY: true,
      series: [trace('辅助因子给出的根', teal, [[0, Math.sqrt(3)], [0, -Math.sqrt(3)]], crosses),
        trace('其余特征根', orange, [[-3, 0], [1, Math.sqrt(6)], [1, -Math.sqrt(6)]], crosses)],
    });

  const weldBoundary = (k) => (60 - k) * (k + 6) / (36 * k);
  plot('weld-region', '焊接机器人例题的二维稳定区',
    '正增益范围内，稳定区在下降的上边界以下，K 等于 40 的上边界约为 0.639。',
    tex`阴影是图示范围内 $0\lt a\lt(60-K)(K+6)/(36K)$ 的区域片段。横轴为 $K$，在 $K=40$ 处对照课件。`,
    {
      x: [10, 60], y: [0, 2.4], xLabel: 'K', yLabel: 'a',
      regions: [{ color: '#5448c626', data: [[10, 0], ...sample(10, 60, weldBoundary, 80), [60, 0]] }],
      series: [line('劳斯上边界', violet, [10, 60], weldBoundary),
        trace('K = 40 的上界', orange, [[40, weldBoundary(40)]], marked)],
    });
  const trackUpper = (k) => (126 - k) * (k + 10) / (64 * k);
  const trackLower = (k) => 125 / (3 * k);
  const trackHalfWidth = Math.sqrt(58 ** 2 - (64 * 125 / 3 - 1260));
  const trackSpan = [58 - trackHalfWidth, 58 + trackHalfWidth];
  plot('track-region', '履带车的稳定区与斜坡精度区',
    '阴影是劳斯上边界和稳态误差下边界的交集，课件点 K 为 70、a 为 0.6 落在其中。',
    tex`紫线由劳斯不等式得到，青线来自 $Ka\gt125/3$。位于两线之间并满足严格不等式的点同时满足两项要求。`,
    {
      x: [10, 116], y: [0, 4.5], xLabel: 'K', yLabel: 'a',
      regions: [{ color: '#5448c632', data: [...sample(...trackSpan, trackUpper, 70), ...sample(...trackSpan, trackLower, 70).reverse()] }],
      series: [line('稳定上边界', violet, [10, 116], trackUpper),
        line('精度下边界', teal, [10, 116], trackLower, dashed), trace('设计点', orange, [[70, 0.6]], marked)],
    });
  singleFeedback('unstable-plant-loop', '例 6.13 的开环不稳定对象',
    '参考方向与实测方向比较后，经 K(s+z)/(s+p) 调节器，再经对象 1/[s(s−1)]，构成负反馈。',
    '比较极点参数、零点参数和增益的组合时，需要检查完整闭环的特征式。下方三维曲面显示其临界边界。',
    { controller: 'K(s + z)\n÷ (s + p)', plant: '1/[s(s − 1)]' });
  standardLoop('tilt-control', '两轮模型的直立姿态回路',
    '直立参考与实测倾角差经过控制和驱动，改变两轮模型的倾角，再由传感器返回。',
    ['目标倾角 0', '调节器与执行器', '直立动力学', '倾角传感器', '真实倾角'],
    '课件用不同速度下的谱，以及开环和闭环的扰动响应，检验倾角能否回到工作点附近。');
  flow('cascade-loop', '小车模型的三处惯性',
    tex`执行器、速度响应和测量滤波各含 $1/(s+1)$。三者在环路内，特征式为 $(s+1)^3+K$。`,
    ['比例增益 K', '执行器惯性', '车速惯性', '测量滤波', '回到比较点']);
  diagram('sample-circle', '连续极点经过指数映射进入单位圆',
    '左图是连续时间的左半平面，右图是离散时间的单位圆，三点分别示意衰减、临界与增长。',
    tex`示意取 $h=1$，三个示例有相同的虚部 $\pi/2$。指数映射把实部转换为半径 $e^{h\operatorname{Re}s}$，把虚部转换为转角。`,
    188, ({ path, label, dot }) => {
      path([[40, 104], [261, 104]], slate);
      path([[177, 164], [177, 39]], slate);
      label(258, 121, 'Re(s)');
      label(184, 23, 'Im(s)');
      path([[273, 98], [338, 98]], violet);
      label(307, 80, 'eˢ');
      path([[366, 104], [578, 104]], slate);
      path([[470, 162], [470, 42]], slate);
      const circle = Array.from({ length: 73 }, (_, i) => [470 + 49 * Math.cos(i * Math.PI / 36), 104 - 49 * Math.sin(i * Math.PI / 36)]);
      path(circle, teal, false, true);
      label(564, 122, 'Re(z)');
      label(480, 21, 'Im(z)');
      for (const [sigma, ink] of [[-0.8, violet], [0, teal], [0.4, orange]]) {
        dot(177 + 72 * sigma, 68, ink, 4.5);
        dot(470, 104 - 49 * Math.exp(sigma), ink, 4.5);
      }
    });
  const backlog = (gain) => {
    const data = [[0, 1], [1, 1]];
    for (let k = 2; k <= 13; k += 1) data.push([k, data[k - 1][1] - gain * data[k - 2][1]]);
    return data;
  };
  plot('delay-backlog', '晚一拍的反馈让积压来回摆动',
    '三种增益中的 0.25 和 0.8 趋于零，增益为一时持续摆动。',
    tex`从 $e_{-1}=0,e_0=1$ 开始，按 $e_{k+1}=e_k-Ke_{k-1}$ 逐拍计算。曲线的结点是实际的离散时刻。`,
    {
      x: [0, 13], y: [-1.14, 1.14], xLabel: '时刻 k', yLabel: '积压偏差 eₖ', zeroY: true,
      series: [trace('K = 0.25', violet, backlog(0.25)), trace('K = 0.8', teal, backlog(0.8)),
        trace('K = 1', orange, backlog(1), dashed)],
    });

  addPlacements(5, {
    's-1': ['test-inputs', 'first-order-analogy'], 's-2': 'second-order-family', 's-3': ['step-metrics', 'overshoot-formula'],
    's-4': 'zero-directions', 's-5': ['ramp-errors', 'pi-robot'], 's-6': ['cost-curves', 'reduction-frequency'],
    's-7': ['telescope-loops', 'performance-modes', 'disk-speed-loop'],
    'ppt-1': 'overshoot-formula', 'ppt-2': 'pi-robot', 'ppt-3': 'camera-sync', 'ppt-4': 'reduction-frequency', variant: 'variant-step5',
    'app-cart': 'small-car-poles', 'app-game': 'second-order-family', 'app-cost': 'cost-curves',
  });
  addPlacements(6, {
    's-1': 'pole-modes', 's-2': 'sine-linearization', 's-3': 'routh-rows', 's-4': 'routh-epsilon',
    's-6': ['unstable-plant-loop', 'track-region', 'tilt-control'],
    'ppt-1': 'routh-epsilon', 'ppt-2': 'routh-zero-row', 'ppt-3': 'weld-region', 'ppt-4': 'stability-shift',
    'ppt-5': 'track-region', variant: 'routh-rows', 'app-cart': 'cascade-loop', 'app-discrete': 'sample-circle', 'app-delay': 'delay-backlog',
  });

  flow('compensator-design', '反馈设计中先看哪两个模型',
    tex`状态可用时先配置 $A-BK$，再依据实际测量配置 $A-LC$。最后把观测器接回实际对象，核对组合响应。`,
    ['全状态反馈 K', '由输入与输出\n构造观测器 L', '以估计状态\n实际闭合回路']);
  flow('rank-geometry', '从输入影响空间与输出测量看秩',
    tex`能控矩阵的列来自 $B,AB,\ldots$，看输入影响能否张成整个状态空间。能观矩阵的行来自 $C,CA,\ldots$，看测量历史能否独立辨认全部状态方向。`,
    ['输入 u', 'B、AB、A²B', '能影响哪些\n状态方向'],
    ['初态 x(0)', 'C、CA、CA²', '能识别哪些\n状态方向']);
  timeChart('hidden-state', '输出为零时，状态仍可能增长',
    '沿课件 B 方向设置初态，状态分量 x1 指数增长，输出 y 一直为零。',
    tex`课件例 11.4 中 $AB=2B$、$CB=0$。取 $x(0)=B$、$u=0$，得到 $x(t)=e^{2t}B$，该轨迹的输出为零。`,
    [0, 1.5], [-0.55, 21], [line('状态分量 x₁', violet, [0, 1.5], (t) => Math.exp(2 * t)),
      trace('实测输出 y', teal, [[0, 0], [1.5, 0]], dashed)]);
  diagram('observer-innovation', '先预测，再用创新量修正',
    '已知输入和已有估计状态进入模型。预测输出与实测输出相减，创新量经 L 修正后进入下一时刻状态估计。',
    tex`输入 $u$ 同时送给对象和观测模型。用实测的 $y$ 减去 $C\hat x+Du$，经 $L$ 补到 $\dot{\hat x}$ 上。`,
    159, ({ path, block, sum, label, dot }) => {
      path([[26, 104], [114, 104]], violet);
      block(114, 104, 110, '预测输出\nŷ = Cx̂ + Du');
      path([[224, 104], [277, 104]], violet);
      sum(289, 104, { left: '−', top: '+' });
      path([[289, 34], [289, 92]], teal);
      label(289, 21, '实测输出 y', teal);
      path([[301, 104], [344, 104]], teal);
      block(344, 104, 57, 'L', teal);
      path([[401, 104], [471, 104]], teal);
      block(471, 104, 110, '修正 ẋ̂', teal);
      label(44, 84, 'x̂，u');
      dot(289, 34, teal, 2.7);
      label(326, 85, 'y − ŷ', teal, 14);
    });
  flow('separation-blocks', '组合闭环里的单向耦合',
    tex`估计误差先按 $(A-LC)e$ 演化，再经 $BK$ 进入真实状态方程。块上三角结构让两组极点直接合并。`,
    ['误差状态 e', '误差动态 A−LC', '误差注入 BK', '真实状态 x\n动态 A−BK']);
  plot('lqr-tradeoff', '一阶 LQR 中状态衰减与控制幅值',
    '提高状态权重时，初始控制幅值增大，状态更快回零。图示比较状态权重四分之一和四。',
    tex`取 $\dot x=u$、$R=1$、$x(0)=1$。$K=\sqrt{Q}$，故 $x=e^{-Kt}$、$|u|=K e^{-Kt}$。同色线属于同一组权重，虚线为控制幅值。`,
    curveSteps(5, [0, 2.12], [
      ['状态 Q = 0.25', teal, exp(0.5)], ['控制幅值 Q = 0.25', teal, (t) => 0.5 * exp(0.5)(t), dashed],
      ['状态 Q = 4', violet, exp(2)], ['控制幅值 Q = 4', violet, (t) => 2 * exp(2)(t), dashed],
    ]));
  flow('riccati-design', '从给定代价矩阵到闭环验证',
    tex`课件双积分器例子的交叉项来自 $Q$ 的两个非对角元。Riccati 方程的稳定化解给 $K$，再用 $A-BK$ 的谱验证。`,
    ['状态权重 Q\n控制权重 R', 'Riccati 方程', '反馈 K', '验证极点与代价']);
  flow('plant-packages', '同一状态设计流程用于不同的对象',
    '探针与磁头常见位置、速度反馈，机车常检查转速和稳态误差。每个对象都要先确认传感器能提供哪些状态信息。',
    ['检测探针与磁头', '位置、速度', '定位与稳态误差'],
    ['机车转速系统', '角速度', '速度校准'],
    ['轨道状态', '位置与速度测量', '状态反馈与估计']);
  flow('cart-pendulum', '倒立摆的小角度模型与执行器',
    '小车驱动会同时影响底座运动和杆角。杆偏离直立很远时，直立点的线性模型适用范围要重新评估。',
    ['底座驱动力', '小车与摆\n几何耦合', '位置、速度\n摆角、角速度', '测量与反馈']);
  plot('vision-occlusion', '目标遮挡时，匀速模型继续预测',
    '像素测量在第三到第五帧缺失。模型按照先前速度继续预测，恢复测量后沿创新量修正。',
    '示例中虚线画匀速外推，圆点是收到的测量。箭头式连线展示恢复观测时预测与测量的差值。',
    {
      x: [0, 8], y: [0, 10], xLabel: '帧 k', yLabel: '像素位置（归一化）',
      series: [
        trace('匀速预测', violet, [[0, 1], [8, 9]], dashed),
        trace('有效测量', teal, [[0, 1], [1, 2], [2, 3], [6, 6.2], [7, 7], [8, 7.8]], marked),
        trace('恢复时的差值', orange, [[6, 7], [6, 6.2]]),
      ],
    });
  flow('P11-13-model', '双积分形式中的速度状态和反馈',
    tex`令 $x_1=y$、$x_2=\dot y$。对象的输入作用于加速度，$-70x_2$ 表示速度衰减。把 $x_1,x_2$ 都送入反馈增益即可独立调整闭环常数项和一次项。`,
    ['加权输入 u', '速度动态\nẋ₂ = −70x₂ + Ku', '位置动态 ẋ₁ = x₂', '测量 y = x₁']);

  addPlacements(11, {
    's-1': 'compensator-design', 's-2': ['rank-geometry', 'hidden-state'], 's-3': 'full-state-feedback',
    's-4': 'observer-innovation', 's-5': ['observer', 'separation-blocks'], 's-6': 'full-state-feedback',
    's-7': ['lqr-tradeoff', 'riccati-design'], 's-8': 'integral-feedback', 's-9': 'plant-packages',
    'ppt-1': 'companion-chain', 'ppt-2': 'hidden-state', 'ppt-3': 'full-state-feedback',
    'ppt-4': 'observer-innovation', 'ppt-5': 'riccati-design', variant: 'observer',
    'app-cart': 'observer', 'app-robot': ['cart-pendulum', 'sine-linearization'], 'app-vision': 'vision-occlusion',
  });

  flow('initial-data', '同一个输入怎样得到不同的全响应',
    tex`按线性叠加，初始条件生成零输入项，外部输入生成零状态项。两条通路相加才是实测波形。`,
    ['已有储能', '零输入轨迹', '全响应的一部分'],
    ['施加输入', '零初态卷积', '全响应的另一部分']);
  diagram('rc-model', '串联 RC 的电压输出端',
    '电源、电阻和电容串联，输出读取电容两极的电压。',
    tex`电源和电容电压相差 $Ri$。先由 $i=C\dot v_C$ 写电容变化，再只在电容两端读输出。`,
    156, ({ path, element, label }) => {
      element('source', 124, 47, 124, 124, 'u');
      path([[124, 47], [214, 47]], ink, false);
      element('resistor', 214, 47, 361, 47, 'R');
      path([[361, 47], [474, 47]], ink, false);
      element('capacitor', 474, 47, 474, 124, 'C');
      path([[474, 124], [124, 124]], ink, false);
      path([[379, 31], [435, 31]], teal);
      label(370, 31, 'i', teal);
      label(447, 61, '+', violet);
      label(447, 108, '−', violet);
      label(429, 85, 'v_C', violet);
    });
  singleFeedback('mason-node-example', '节点方程对应的反馈和外扰',
    '比较点减去两倍输出，控制信号依次通过 G1、G2，对象后加 d 再作为反馈取样。',
    tex`先从扰动发生处往后追踪，再检查回到左端的反馈通路。`,
    { controller: 'G₁', plant: 'G₂', sensor: '2', external: { at: 'output', sign: '+', name: 'd' } });
  diagram('mason-disjoint', '两条互不接触的回路',
    '前向链从 r 到节点 x、节点 v 再到 y，增益一、a、b。x 和 v 各有一个自环，增益分别负 c 和负 d。',
    '两个自环都接触前向通路。它们分别使用不同的节点，因此可以在梅森行列式中组成不接触回路的乘积。',
    133, ({ path, dot, label }) => {
      const nodes = [62, 207, 380, 549];
      for (let i = 0; i < nodes.length; i++) {
        const x = nodes[i];
        dot(x, 89);
        label(x, 109, ['r', 'x', 'v', 'y'][i]);
        if (i < nodes.length - 1) {
          path([[x + 4, 89], [nodes[i + 1] - 4, 89]], violet);
          label((x + nodes[i + 1]) / 2, 74, ['1', 'a', 'b'][i]);
        }
      }
      for (const [x, name] of [[207, '−c'], [380, '−d']]) {
        path([[x, 85], [x - 29, 55], [x - 29, 43], [x + 28, 43], [x + 28, 55], [x, 85]], teal);
        label(x, 23, name, teal);
      }
    });
  timeChart('final-value-counter', '持续振荡会使阶跃终值失效',
    '输出从零开始在零和二之间持续振荡，没有向单一值收敛。',
    tex`这里 $Y=1/[s(s^2+1)]$，输出是 $1-\cos t$。观察虚轴极点造成的周期性，理解为什么不能直接取 $sY$ 的低频极限作为终值。`,
    [0, 14], [0, 2.15], [line('1 − cos t', violet, [0, 14], (t) => 1 - Math.cos(t))]);
  flow('parallel-direct', '并联一阶支路与代数直通',
    tex`原练习中三个通道分别给 $2u$、$3X_1$ 和 $-X_2$。第一条的变化瞬间到达输出，其他两条通过状态积累。`,
    ['输入 u', '直接增益 2', '输出贡献 2u'],
    ['输入 u', '状态块 1/(s+1)', '输出贡献 3x₁'],
    ['输入 u', '状态块 1/(s+2)', '输出贡献 −x₂']);
  flow('two-mode-hidden', '可见传递通道与隐藏状态',
    tex`在该对角模型中，$x_1$ 由输入驱动也能被输出读到，$x_2$ 按 $e^{2t}$ 自己演化。用非零初态看内部行为，用零初态看传递函数。`,
    ['输入 u', 'x₁：衰减模态', '输出 y'],
    ['x₂(0)', 'x₂：增长模态', '内部状态轨迹']);
  plot('scalar-cube', '相同的原点斜率，不同的平衡点',
    '两条向量场曲线在原点的斜率都是零。负立方在负半轴给正速度，在正半轴给负速度。',
    tex`在 $x=0$，两个模型的一阶导数都为零。$\dot x=-x^3$ 在两侧朝向原点，$\dot x=x^3$ 的两侧远离原点。`,
    {
      x: [-1.45, 1.45], y: [-3.1, 3.1], xLabel: '状态 x', yLabel: '变化率 ẋ', zeroX: true, zeroY: true,
      series: [line('ẋ = −x³', violet, [-1.45, 1.45], (x) => -(x ** 3)),
        line('ẋ = x³', teal, [-1.45, 1.45], (x) => x ** 3)],
    });
  plot('sample-linear-snapshot', '同一时刻两个静态映射的截面',
    '不同时间观察 t 乘 u 得到不同斜率的直线。平方系统的截面始终是同一抛物线。',
    tex`直线 $y=tu$ 在固定 $t$ 时对输入线性，但斜率随时间变。$y=u^2$ 在任何时刻的形状相同，其加法性可以用曲线检查。`,
    {
      x: [-1.5, 1.5], y: [-3.2, 3.2], xLabel: '输入 u', yLabel: '固定时刻的输出 y', zeroX: true, zeroY: true,
      series: [line('tu · t = 1', violet, [-1.5, 1.5], (u) => u),
        line('tu · t = 2', slate, [-1.5, 1.5], (u) => 2 * u, dashed),
        line('u² · 任意时刻', teal, [-1.5, 1.5], (u) => u ** 2)],
    });
  timeChart('phi11-third-order', 'P3.34 的三个模态如何组成 φ₁₁',
    '仅有第一个状态初值为一时，总响应从一缓慢开始变化，最终由最慢的指数项主导。',
    tex`把 $x(0)=[1,0,0]^\top$ 送入所选相变量实现。$\phi_{11}(t)=3e^{-t}-3e^{-2t}+e^{-3t}$，三项在零时刻分别为 $3,-3,1$。`,
    [0, 5], [-3.15, 3.15], [
      line('φ₁₁', violet, [0, 5], (t) => 3 * exp(1)(t) - 3 * exp(2)(t) + exp(3)(t)),
      line('慢项 3e⁻ᵗ', teal, [0, 5], (t) => 3 * exp(1)(t), dashed),
      line('其余两项', orange, [0, 5], (t) => -3 * exp(2)(t) + exp(3)(t), dashed),
    ]);
  timeChart('tau-exercise', 'G = 3/(2s+1) 的时间常数与稳态带',
    '一阶响应终值三。两秒时到达终值的约百分之六十三点二，约七点八二秒后进入百分之二带。',
    tex`终值和时间尺度分开读。实际纵轴为 $3(1-e^{-t/2})$，两个标记对应 $t=\tau$ 及 $t=-\tau\ln0.02$。`,
    [0, 10], [0, 3.25], [
      line('阶跃输出', violet, [0, 10], (t) => 3 * (1 - exp(0.5)(t))),
      trace('终值 3', slate, [[0, 3], [10, 3]], dashed),
      trace('时间常数和调节时间', teal, [[2, 3 * (1 - Math.exp(-1))], [-2 * Math.log(0.02), 2.94]], marked),
    ], { band: [2.94, 3.06] });
  timeChart('inverse-step-exercise', '右半平面零点怎样让输出初始反向',
    '同一二阶分母下，带右半平面零点的输出先变负再上升，两条响应最终都趋近一。',
    tex`原练习中 $T=(1-s/2)T_b$，$T_b=4/(s^2+2s+4)$。紫线按 $y=y_b-\dot y_b/2$ 计算。`,
    [0, 6], [-0.43, 1.45], [
      line('带零点的响应', violet, [0, 6], (t) => {
        const [y, rate] = secondOrder(t, 0.5, 2);
        return y - rate / 2;
      }),
      line('基准二阶', teal, [0, 6], (t) => secondOrder(t, 0.5, 2)[0], dashed),
    ]);
  const recap = {
    1: [
      'water-level-model', 'furnace', 'hybrid-operations', 'feedback-errors', 'design-workflow',
      'sample-linear-snapshot', 'belt-feedforward', 'step-metrics',
    ],
    2: [
      'initial-data', 'rc-model', 'fixed-spring', 'cubic-linearization', 'laplace-modes',
      'inverting-amp', 'mason-node-example', 'mason-disjoint', 'initial-data', 'final-value-counter',
    ],
    3: [
      'fixed-spring', 'rlc-series', 'state-blocks', 'parallel-direct', 'laplace-modes',
      'initial-data', 'transition-columns', 'inverse-route', 'state-sensors', 'two-mode-hidden',
    ],
    4: [
      'feedback-channels', 'feedback-errors', 'gain-sensitivity', 'feedback-channels', 'one-loop-times',
      'feedback-errors', 'feedback-channels', 'one-loop-times', 'small-car-poles',
    ],
    5: [
      'pole-modes', 'tau-exercise', 'second-order-family', 'overshoot-formula', 'ramp-errors',
      'cost-curves', 'reduction-frequency', 'inverse-step-exercise', 'step-metrics',
    ],
    6: [
      'two-mode-hidden', 'routh-rows', 'routh-rows', 'routh-epsilon', 'routh-zero-row',
      'stability-shift', 'routh-rows', 'laplace-modes', 'routh-zero-row', 'scalar-cube',
    ],
    11: [
      'rank-geometry', 'observer-innovation', 'rank-geometry', 'full-state-feedback', 'observer-innovation',
      'full-state-feedback', 'lqr-tradeoff', 'integral-feedback', 'observer', 'separation-blocks', 'integral-feedback',
    ],
    exam: [
      'rank-geometry', 'feedback-channels', 'state-blocks', 'pole-modes', 'separation-blocks',
      'integral-feedback', 'rlc-series', 'fixed-spring', 'routh-rows', 'observer',
    ],
  };
  for (const [chapter, ids] of Object.entries(recap)) {
    addPlacements(chapter, Object.fromEntries(ids.map((id, index) => ['review-' + (index + 1), id])));
  }
  addPlacements(3, {
    'book-E3.13': 'state-blocks', 'book-P3.8': 'landing-forces', 'book-P3.12': 'companion-chain',
    'book-P3.17': 'inverse-route', 'book-P3.31': 'state-matrix-exponent', 'book-P3.34': ['companion-chain', 'phi11-third-order'],
  });
  addPlacements(4, {
    'book-E4.3': 'picker-model', 'book-E4.5': 'parameter-error', 'book-E4.6': 'ramp-loop', 'book-P4.14': 'flight-speed-model',
  });
  addPlacements(11, { 'book-P11.13': 'P11-13-model' });
})();
