(() => {
  const { drawPlot, legend, sample, trace, secondOrder } = window.CtrlLabs;
  const tex = String.raw;
  const width = 620;
  const ink = '#273550';
  const forward = '#5045bd';
  const feedback = '#007781';
  const disturbance = '#a34c19';
  const neutral = '#69778d';
  const canvasFont = '"Segoe UI", "Microsoft YaHei", sans-serif';
  const figures = {};

  function diagram(id, title, description, caption, height, draw, modes = []) {
    figures[id] = { title, description, caption, height, draw, modes, kind: 'diagram' };
  }

  function plot(id, title, description, caption, spec, modes = []) {
    figures[id] = { title, description, caption, spec, modes, kind: 'plot' };
  }

  function photo(id, title, description, caption) {
    figures[id] = { title, description, caption, kind: 'photo' };
  }

  function drawing(ctx) {
    function path(points, color = forward, arrow = true, dashed = false) {
      const [[x0, y0], ...rest] = points;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      for (const [x, y] of rest) ctx.lineTo(x, y);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.lineJoin = 'round';
      ctx.setLineDash(dashed ? [5, 4] : []);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!arrow) return;
      const [x, y] = rest.at(-1);
      const [px, py] = points.at(-2);
      const angle = Math.atan2(y - py, x - px);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-7, -3.8);
      ctx.lineTo(-7, 3.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function label(x, y, value, color = ink, size = 14, align = 'center') {
      ctx.font = size + 'px ' + canvasFont;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(value, x, y);
    }

    function dot(x, y, color = ink, size = 3.1) {
      ctx.beginPath();
      ctx.arc(x, y, size, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
    }

    function block(x, y, w, name, color = forward, h = 42) {
      ctx.beginPath();
      ctx.roundRect(x, y - h / 2, w, h, 7);
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.fill();
      ctx.stroke();
      const lines = name.split('\n');
      lines.forEach((line, i) => label(x + w / 2, y + (i - (lines.length - 1) / 2) * 17, line, ink, lines.length === 1 ? 15 : 13));
    }

    function sum(x, y, signs = { left: '+', bottom: '−' }) {
      dot(x, y, '#ffffff', 12);
      ctx.lineWidth = 1.65;
      ctx.strokeStyle = ink;
      ctx.stroke();
      label(x, y, 'Σ', ink, 12);
      const offsets = { left: [-23, -12], right: [24, -12], top: [13, -23], bottom: [13, 23] };
      for (const [side, sign] of Object.entries(signs)) {
        const [dx, dy] = offsets[side];
        label(x + dx, y + dy, sign, ink, 15);
      }
    }

    function arcArrow(x, y, radius) {
      ctx.beginPath();
      ctx.arc(x, y, radius, -1.0, 1.2);
      ctx.strokeStyle = feedback;
      ctx.lineWidth = 1.7;
      ctx.stroke();
      const ex = x + radius * Math.cos(1.2);
      const ey = y + radius * Math.sin(1.2);
      path([[ex + 10, ey - 4], [ex, ey]], feedback);
    }

    function element(kind, x1, y1, x2, y2, name) {
      const length = Math.hypot(x2 - x1, y2 - y1);
      const half = kind === 'capacitor' ? 6 : kind === 'source' ? 15 : Math.min(30, length / 2 - 4);
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      ctx.save();
      ctx.translate(midX, midY);
      ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
      const wire = (points) => path(points, ink, false);
      wire([[-length / 2, 0], [-half, 0]]);
      wire([[half, 0], [length / 2, 0]]);
      if (kind === 'capacitor') {
        wire([[-half, -13], [-half, 13]]);
        wire([[half, -13], [half, 13]]);
      } else if (kind === 'resistor' || kind === 'spring') {
        const zigzag = Array.from({ length: 9 }, (_, i) => [
          half * (i - 4) / 4, i === 0 || i === 8 ? 0 : (-1) ** i * 8,
        ]);
        wire(zigzag);
      } else if (kind === 'inductor') {
        ctx.beginPath();
        const radius = half / 4;
        for (let i = 0; i < 4; i += 1) {
          ctx.arc(-half + radius * (2 * i + 1), 0, radius, Math.PI, 2 * Math.PI);
        }
        ctx.strokeStyle = ink;
        ctx.stroke();
      } else if (kind === 'damper') {
        wire([[-half, 0], [2, 0]]);
        wire([[2, -7], [2, 7]]);
        wire([[-10, -10], [12, -10], [12, 10], [-10, 10]]);
        wire([[12, 0], [half, 0]]);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, half, 0, 2 * Math.PI);
        ctx.strokeStyle = ink;
        ctx.stroke();
      }
      ctx.restore();
      if (kind === 'source') label(midX, midY, '~', ink, 17);
      const vertical = x1 === x2;
      label(midX + (vertical ? 25 : 0), midY - (vertical ? 0 : 22), name, ink, 15, vertical ? 'left' : 'center');
    }

    return { path, label, dot, block, sum, arcArrow, element };
  }

  function standardLoop(id, title, description, labels, caption) {
    diagram(id, title, description, caption, 155, ({ path, label, dot, block, sum }) => {
      const [input, controller, plant, sensor, output, tail] = labels;
      const takeoff = tail ? 445 : 527;
      label(50, 47, input);
      path([[24, 67], [99, 67]]);
      sum(111, 67);
      path([[123, 67], [152, 67]]);
      block(152, 67, 116, controller);
      path([[268, 67], [314, 67]]);
      block(314, 67, 108, plant);
      if (tail) {
        path([[422, 67], [466, 67]]);
        label(444, 49, 'h', feedback);
        block(466, 67, 94, tail, feedback);
        path([[560, 67], [592, 67]]);
        label(541, 27, output);
      } else {
        path([[422, 67], [591, 67]]);
        label(548, 47, output);
      }
      path([[takeoff, 67], [takeoff, 125], [352, 125]], feedback);
      block(237, 125, 115, sensor, feedback, 34);
      path([[237, 125], [111, 125], [111, 79]], feedback);
      dot(takeoff, 67);
    });
  }

  const furnaceModes = [
    { label: '闭环测温', description: '设定温度送比较点正端，炉温经温度计回到负端，散热在炉体加入。',
      note: '炉门打开后，测温值下降，比较偏差增大。图中的测温回路将这一变化送回调功器。' },
    { label: '开环加热', description: '温度设定驱动调功器和炉体。炉温没有反馈回路，散热在炉体加入。',
      note: '炉门打开时，同样有散热扰动，预设功率仍按给定程序执行。' },
  ];
  diagram('furnace', '电炉的开环与闭环', furnaceModes[0].description,
    '沿箭头走一圈，输出测量能改变下一次控制动作，就形成了反馈。', 179, ({ path, label, dot, block, sum }, mode) => {
      label(49, 58, '设定温度');
      const closed = mode === 0;
      if (closed) {
        path([[20, 82], [103, 82]]);
        sum(115, 82);
        path([[127, 82], [179, 82]]);
        path([[539, 82], [539, 148], [362, 148]], feedback);
        block(246, 148, 116, '温度计', feedback, 35);
        path([[246, 148], [115, 148], [115, 94]], feedback);
      } else {
        path([[20, 82], [179, 82]]);
      }
      block(179, 82, 109, closed ? '调功器' : '预设功率');
      path([[288, 82], [384, 82]]);
      label(328, 65, '功率');
      block(384, 82, 113, '电炉');
      path([[497, 82], [596, 82]]);
      label(558, 65, '实际炉温');
      label(439, 20, '开门散热', disturbance);
      path([[439, 32], [439, 61]], disturbance);
      if (closed) dot(539, 82);
    }, furnaceModes);

  standardLoop('water-clock', '水钟的定水头框图',
    '参考水头与浮球测得的实际水头相减，进水阀调节稳水室。稳水室的水流再通过滴孔进入计时筒。',
    ['参考水头', '进水阀', '稳水室', '浮球测高', '水量读时', '滴孔 → 计时筒'],
    tex`反馈分支取自稳水室水头 $h$，干预的是进水口。计时筒用来观察累计流量。`);
  standardLoop('spoiler-loop', '扰流板附着力控制框图',
    '期望附着与实际附着估计相减，控制器调节舵机和扰流板，使车辆抓地变化。',
    ['期望附着', '控制器与舵机', '扰流板与车辆', '载荷与滑移估计', '可用附着力'],
    '路况和风况作用于车辆。反馈所用的附着能力可以由载荷与滑移信号间接估计。');
  standardLoop('orbit-loop', '在轨安全跟踪框图',
    '安全规划轨迹与轨道测量估计比较，制导控制经执行机构影响卫星轨道，实际轨道再回到跟踪系统。',
    ['规划轨迹', '制导控制', '执行器与卫星', '轨道测量与估计', '真实轨道'],
    '其他物体的信息送入交会预测和轨迹规划，再由规划器更新参考轨迹。');
  standardLoop('balance-loop', '站立式两轮车的姿态内环',
    '目标倾角与惯性传感器估计的倾角作差，姿态控制器调节车轮转矩，作用于车身姿态。',
    ['目标倾角', '姿态控制器', '车轮与车身', '惯性测量与估计', '车身姿态'],
    '速度外环或驾驶指令更新目标倾角。车轮转矩经过车体动力学改变姿态。');

  diagram('rlc-series', '串联 RLC 与两个测量端',
    '同一电流依次经过电阻、电感、电容。输出可以取电阻两端电压，也可取电容两端电压。',
    tex`紫色箭头固定电流方向。取 $v_R$ 时输出是 $Ri$，取 $v_C$ 时输出是 $q/C$。`,
    185, ({ path, label, element }) => {
      path([[91, 48], [144, 48]], ink, false);
      path([[263, 48], [284, 48]], ink, false);
      path([[417, 48], [529, 48], [529, 62]], ink, false);
      path([[529, 140], [529, 151], [91, 151]], ink, false);
      element('source', 91, 48, 91, 151, '');
      label(62, 100, 'u(t)');
      element('resistor', 144, 48, 263, 48, '');
      element('inductor', 284, 48, 417, 48, '');
      element('capacitor', 529, 62, 529, 140, 'C');
      label(204, 24, 'R');
      label(351, 24, 'L');
      label(153, 82, '+', feedback);
      label(252, 82, '−', feedback);
      label(202, 82, 'vᵣ', feedback);
      label(509, 76, '+', feedback);
      label(509, 123, '−', feedback);
      label(503, 100, 'vC', feedback);
      path([[426, 29], [482, 29]]);
      label(416, 29, 'i', forward);
    });

  diagram('mesh-circuit', 'P2.1 两个网孔共用竖直支路',
    '左电压源上端为正，左网孔顶部依次为 R1、C1。共享支路从上往下为 L1、R2。右网孔顶部 R3，右壁 C2。i1、i2 均顺时针。',
    '右网孔的顺时针电流在共享支路向上，左网孔电流向下。', 212, ({ path, label, element, dot, arcArrow }) => {
      element('source', 89, 49, 89, 179, '');
      label(57, 113, 'v(t)');
      label(75, 88, '+');
      label(75, 140, '−');
      element('resistor', 89, 49, 202, 49, 'R₁');
      element('capacitor', 202, 49, 310, 49, 'C₁');
      element('resistor', 310, 49, 524, 49, 'R₃');
      element('capacitor', 524, 49, 524, 179, 'C₂');
      element('inductor', 310, 49, 310, 113, 'L₁');
      element('resistor', 310, 113, 310, 179, 'R₂');
      path([[89, 179], [524, 179]], ink, false);
      dot(310, 49);
      dot(310, 179);
      arcArrow(176, 113, 25);
      arcArrow(412, 113, 25);
      label(176, 114, 'i₁', feedback);
      label(412, 114, 'i₂', feedback);
    });

  diagram('pendulums', 'P2.22 双摆的中点耦合',
    '两个长度 L 的摆在各自的中点用横向弹簧连接，外力 f 指向左摆中点，端点质量同为 M。',
    tex`弹簧的作用臂为 $L/2$。小角度下，两中点的相对位移也带一个 $L/2$ 因子。`,
    185, ({ path, label, element, dot }) => {
      path([[154, 30], [459, 30]], neutral, false);
      for (const x of [190, 396]) {
        path([[x, 30], [x, 144]], neutral, false, true);
        path([[x, 30], [x + 38, 150]], ink, false);
        dot(x, 30, ink, 5);
        dot(x + 38, 150, feedback, 10);
        label(x + 55, 150, 'M');
      }
      label(175, 64, 'θ₁');
      label(385, 64, 'θ₂');
      path([[100, 90], [206, 90]], disturbance);
      label(139, 73, 'f(t)', disturbance);
      element('spring', 209, 90, 415, 90, 'k');
      label(475, 90, 'L/2 处', neutral, 13);
    });

  diagram('flexible-arm', 'P2.26 柔性手臂的双质量块',
    '外力 F 向右作用在质量 M。质量 M 经平行的阻尼 b 和弹簧 k 耦合到质量 m，测 m 的位移。',
    '弹簧与阻尼的两端分别连到同一对质量块。', 164, ({ path, label, element, block }) => {
      path([[28, 87], [144, 87]], disturbance);
      label(65, 70, 'F(t)', disturbance);
      element('damper', 224, 72, 438, 72, 'b');
      element('spring', 224, 116, 438, 116, 'k');
      block(144, 94, 80, 'M', ink, 75);
      block(438, 94, 80, 'm', ink, 75);
      path([[155, 39], [206, 39]], feedback);
      label(178, 22, 'x', feedback);
      path([[449, 39], [501, 39]], feedback);
      label(471, 22, 'y', feedback);
    });

  diagram('suspension', 'AP3.4 单弹簧与串联支路并联',
    '质量块 m 受向下的冲击 f，左支路为 k2。右支路由质量下的 k1、自变量 q 的中间节点再接阻尼器 b 到固定地面。',
    '画受力图时，串联弹簧的形变是 y − q；中间节点视为无质量，两串联元件作用力大小相等。',
    236, ({ path, label, element, block, dot }) => {
      label(309, 17, 'f(t)', disturbance);
      path([[309, 29], [309, 47]], disturbance);
      block(237, 68, 144, '车身质量 m', ink);
      element('spring', 254, 89, 254, 202, 'k₂');
      element('spring', 363, 89, 363, 148, 'k₁');
      element('damper', 363, 148, 363, 202, 'b');
      dot(363, 148);
      path([[363, 148], [469, 148]], neutral, false, true);
      path([[469, 148], [469, 181]], feedback);
      label(488, 170, 'q', feedback);
      path([[381, 89], [469, 89]], neutral, false, true);
      path([[469, 89], [469, 122]], feedback);
      label(488, 111, 'y', feedback);
      path([[195, 202], [431, 202]], ink, false);
      for (let x = 200; x <= 429; x += 18) path([[x, 202], [x - 8, 213]], neutral, false);
    });

  const moveModes = [
    { label: '移动比较点', description: '上排 a 加 b 后乘 G。下排 a 和 b 各自乘 G，然后相加。',
      note: tex`比较点从 $G$ 前移到 $G$ 后，支路 $b$ 必须也乘 $G$。两幅图均给 $y=G(a+b)=Ga+Gb$。` },
    { label: '移动取样点', description: '上排从 G 前的 a 取样。下排改为从 G 后的 y 取样，经过 1/G 恢复 b。',
      note: tex`取样点从 $G$ 前移到 $G$ 后，经过 $1/G$ 才能保持 $b=a$。这是框图等效关系，作实现时还要确认逆块可实现。` },
  ];
  diagram('move-points', '移动比较点和取样点时如何补偿',
    moveModes[0].description, '等效变换要保持外部每个输入、输出的关系。切换看两种常见变换。',
    269, ({ path, label, dot, block, sum }, mode) => {
      label(57, 30, '变换前', neutral, 13);
      label(57, 150, '变换后', neutral, 13);
      path([[23, 129], [592, 129]], '#c8d0e0', false, true);
      for (const y of [76, 196]) {
        label(127, y - 15, 'a');
        label(551, y - 15, 'y');
        path([[119, y], [225, y]]);
        if (mode === 0 && y === 196) {
          path([[353, y], [460, y]]);
          path([[484, y], [555, y]]);
        } else {
          path([[353, y], [555, y]]);
        }
        if (mode === 0 && y === 76) {
          path([[225, y], [248, y]]);
          sum(260, y, { left: '+', bottom: '+' });
          path([[272, y], [293, y]]);
          path([[182, 106], [260, 106], [260, y + 12]], feedback);
          label(156, 106, 'b', feedback);
        } else {
          path([[225, y], [293, y]]);
        }
        block(293, y, 60, 'G');
      }
      if (mode === 0) {
        sum(472, 196, { left: '+', bottom: '+' });
        path([[154, 240], [224, 240]], feedback);
        label(135, 240, 'b', feedback);
        block(224, 240, 61, 'G', feedback, 32);
        path([[285, 240], [472, 240], [472, 208]], feedback);
      } else {
        dot(225, 76);
        path([[225, 76], [225, 106], [411, 106]], feedback);
        label(427, 106, 'b', feedback);
        dot(413, 196);
        path([[413, 196], [413, 240], [344, 240]], feedback);
        block(271, 240, 73, '1/G', feedback, 32);
        path([[271, 240], [201, 240]], feedback);
        label(184, 240, 'b', feedback);
      }
    }, moveModes);

  diagram('ppt-three-loops', '课件例 2.7 的三条回路',
    '前向有 G1 到 G4。最终输出经 H3 送最左负端，经 H1 送 G3 前正端。G3 输出经 H2 送 G2 前负端。',
    tex`从取样点沿反馈箭头回溯。$H_1$ 走上路到正端；$H_2$ 取 $v$，$H_3$ 取 $Y$，分别进入两个负端。`,
    229, ({ path, label, dot, block, sum }) => {
      const y = 97;
      path([[27, y], [79, y]]);
      path([[103, y], [115, y]]);
      path([[167, y], [191, y]]);
      path([[215, y], [230, y]]);
      path([[282, y], [310, y]]);
      path([[334, y], [349, y]]);
      path([[401, y], [455, y]]);
      path([[507, y], [590, y]]);
      [[115, 'G₁'], [230, 'G₂'], [349, 'G₃'], [455, 'G₄']].forEach(([x, name]) => block(x, y, 52, name));
      sum(91, y);
      sum(203, y);
      sum(322, y, { left: '+', top: '+' });
      label(41, 75, 'R');
      label(429, 77, 'v');
      label(574, 77, 'Y');
      path([[542, y], [542, 37], [448, 37]], feedback);
      block(392, 37, 56, 'H₁', feedback, 34);
      path([[392, 37], [322, 37], [322, 85]], feedback);
      path([[428, y], [428, 153], [357, 153]], feedback);
      block(299, 153, 58, 'H₂', feedback, 33);
      path([[299, 153], [203, 153], [203, 109]], feedback);
      path([[542, y], [542, 201], [340, 201]], feedback);
      block(278, 201, 62, 'H₃', feedback, 33);
      path([[278, 201], [91, 201], [91, 109]], feedback);
      dot(428, y);
      dot(542, y);
    });

  diagram('textbook-two-loops', 'P2.35 的两条反馈回路',
    'R 进入第一个比较点正端，E 经 K1/(s+1) 得 V，再经积分器得 Y。V 经 K2 与 Y 在第二加法器的两个正端相加，和信号返回第一个比较点负端。',
    tex`留意取样点 $V$ 位于积分器之前。两条回路共用返回第一个比较点的支路。`,
    209, ({ path, label, dot, block, sum }) => {
      path([[27, 58], [91, 58]]);
      sum(103, 58);
      path([[115, 58], [160, 58]]);
      block(160, 58, 98, 'K₁/(s + 1)');
      path([[258, 58], [399, 58]]);
      block(399, 58, 80, '1/s');
      path([[479, 58], [590, 58]]);
      [[41, 'R'], [136, 'E'], [327, 'V'], [564, 'Y']].forEach(([x, name]) => label(x, 38, name));
      path([[327, 58], [327, 92]], feedback);
      block(294, 112, 66, 'K₂', feedback, 40);
      path([[327, 132], [327, 158]], feedback);
      path([[527, 58], [527, 170], [339, 170]], feedback);
      sum(327, 170, { top: '+', right: '+' });
      path([[315, 170], [103, 170], [103, 70]], feedback);
      label(210, 153, 'W', feedback);
      dot(327, 58);
      dot(527, 58);
    });

  diagram('textbook-mason', 'P2.35 的梅森信号流图',
    '节点依次为 R、E、V、Y，前向增益依次为 1、K1/(s+1)、1/s。V 经 K2 送到 W，Y 经 1 送 W，W 经 −1 送 E。',
    '两条环路共用 W 到 E 的支路，故回路互相接触。', 165, ({ path, label, dot }) => {
      const x = [71, 181, 349, 537];
      const labels = ['R', 'E', 'V', 'Y'];
      for (let i = 0; i < x.length; i += 1) {
        dot(x[i], 54, ink, 4);
        label(x[i], 32, labels[i]);
        if (i < x.length - 1) path([[x[i] + 5, 54], [x[i + 1] - 5, 54]]);
      }
      label(123, 71, '1');
      label(261, 71, 'K₁/(s + 1)');
      label(441, 71, '1/s');
      path([[349, 59], [349, 114]], feedback);
      label(367, 91, 'K₂', feedback);
      path([[537, 59], [537, 119], [354, 119]], feedback);
      label(441, 132, '1', feedback);
      path([[344, 119], [181, 119], [181, 59]], feedback);
      label(257, 132, '−1', feedback);
      dot(349, 119, ink, 4);
      label(349, 142, 'W');
    });

  diagram('coupled-blocks', 'P2.22 由两条微分方程画成框图',
    '外力经 c 输入第一个正加法器，每个摆的另一输入为另一个摆的转角乘 b。两对象都是 1/(s²+a)。',
    tex`局部恢复项 $-a\theta_i$ 已并入各个摆的分母。交叉支路的增益 $b$ 为正。`,
    202, ({ path, label, dot, block, sum }) => {
      path([[26, 53], [87, 53]]);
      block(87, 53, 50, 'c');
      path([[137, 53], [179, 53]]);
      sum(191, 53, { left: '+', top: '+' });
      path([[203, 53], [274, 53]]);
      path([[203, 149], [274, 149]]);
      sum(191, 149, { left: '+', top: '+' });
      path([[119, 149], [179, 149]]);
      label(108, 149, '0', neutral);
      block(274, 53, 112, '1/(s² + a)');
      block(274, 149, 112, '1/(s² + a)');
      path([[386, 53], [583, 53]]);
      path([[386, 149], [583, 149]]);
      label(39, 33, 'F');
      label(560, 33, 'Θ₁');
      label(560, 132, 'Θ₂');
      path([[473, 53], [473, 99], [368, 99]], feedback);
      block(308, 99, 60, 'b', feedback, 32);
      path([[308, 99], [224, 99], [191, 137]], feedback);
      path([[531, 149], [531, 21], [372, 21]], feedback);
      block(312, 21, 60, 'b', feedback, 31);
      path([[312, 21], [191, 21], [191, 41]], feedback);
      dot(473, 53);
      dot(531, 149);
    });

  diagram('state-blocks', '从积分框图读出 A、B、C、D',
    '输入 u 同时进入 B 和 D。Ax 和 Bu 在第一加法器求和，积分器输出状态 x，再送 A 和 C。Cx 与 Du 在右侧求和成为 y。',
    tex`左侧比较点计算 $\dot x=Ax+Bu$，积分器输出状态 $x$。右侧相加得 $y=Cx+Du$。有 $D$ 时输入存在一条直达输出的路径。`,
    226, ({ path, label, dot, block, sum }) => {
      path([[24, 109], [106, 109]]);
      block(106, 109, 60, 'B');
      path([[166, 109], [208, 109]]);
      sum(220, 109, { left: '+', bottom: '+' });
      path([[232, 109], [273, 109]]);
      block(273, 109, 63, '1/s');
      path([[336, 109], [412, 109]]);
      block(412, 109, 58, 'C');
      path([[470, 109], [526, 109]]);
      sum(538, 109, { left: '+', top: '+' });
      path([[550, 109], [595, 109]]);
      path([[70, 109], [70, 35], [266, 35]], feedback);
      block(266, 35, 62, 'D', feedback, 34);
      path([[328, 35], [538, 35], [538, 97]], feedback);
      path([[372, 109], [372, 185], [329, 185]], feedback);
      block(267, 185, 62, 'A', feedback, 34);
      path([[267, 185], [220, 185], [220, 121]], feedback);
      [[38, 'u'], [249, 'ẋ'], [373, 'x'], [580, 'y']].forEach(([x, name]) => label(x, 87, name));
      dot(70, 109);
      dot(372, 109);
    });

  diagram('depth-loop', 'P3.7 深度控制信号链',
    '参考深度进入负反馈比较点，依次过发动机增益 1、船体 G 和积分器 1/s。输出深度过 H=2s+1 反馈。',
    '先乘连续串联环节，再把传感器带进闭环分母。', 155, ({ path, label, dot, block, sum }) => {
      path([[25, 64], [83, 64]]);
      sum(95, 64);
      path([[107, 64], [148, 64]]);
      block(148, 64, 83, '发动机\nK = 1');
      path([[231, 64], [271, 64]]);
      block(271, 64, 135, '(s + 1)²/(s² + 1)');
      path([[406, 64], [448, 64]]);
      block(448, 64, 60, '1/s');
      path([[508, 64], [589, 64]]);
      path([[542, 64], [542, 123], [371, 123]], feedback);
      block(244, 123, 127, 'H(s) = 2s + 1', feedback, 35);
      path([[244, 123], [95, 123], [95, 76]], feedback);
      label(43, 45, 'R');
      label(568, 45, 'Y');
      dot(542, 64);
    });

  function singleFeedback(id, title, description, caption, options) {
    const { controller, plant, sensor = '1', input = 'R', output = 'Y', external } = options;
    diagram(id, title, description, caption, 176, ({ path, label, dot, block, sum }) => {
      const y = 76;
      const comparison = 101;
      const before = external?.at === 'input';
      const after = external?.at === 'output';
      const plantX = before ? 346 : 296;
      const plantEnd = after ? 405 : 474;
      const controllerEnd = controller ? 232 : comparison + 12;
      const takeoff = 532;
      path([[26, y], [comparison - 12, y]]);
      sum(comparison, y);
      if (controller) {
        path([[comparison + 12, y], [133, y]]);
        block(133, y, 99, controller);
      }
      if (before) {
        path([[controllerEnd, y], [270, y]]);
        sum(282, y, { left: '+', top: external.sign });
        path([[294, y], [plantX, y]]);
        label(282, 16, external.name, disturbance);
        if (external.gain) block(255, 37, 54, external.gain, disturbance, 22);
        path([[282, external.gain ? 48 : 28], [282, y - 12]], disturbance);
      } else {
        path([[controllerEnd, y], [plantX, y]]);
      }
      block(plantX, y, plantEnd - plantX, plant);
      if (after) {
        path([[plantEnd, y], [457, y]]);
        sum(469, y, { left: '+', top: external.sign });
        path([[481, y], [592, y]]);
        label(469, 17, external.name, disturbance);
        path([[469, 28], [469, y - 12]], disturbance);
      } else {
        path([[plantEnd, y], [592, y]]);
      }
      path([[takeoff, y], [takeoff, 139], [342, 139]], feedback);
      block(226, 139, 116, sensor, feedback, 34);
      path([[226, 139], [comparison, 139], [comparison, y + 12]], feedback);
      label(49, 55, input);
      label(563, 55, output);
      dot(takeoff, y);
    });
  }

  singleFeedback('third-order-loop', 'P2.50 三阶对象的单位负反馈',
    'R 与 Y 在比较点相减，前向对象为 14000 除以 s³+45s²+3100s+500，输出 Y 直接回到比较点负端。',
    '单位负反馈直接将实际输出 Y 送回比较点。', { plant: '14000 ÷\n(s³ + 45s² + 3100s + 500)' });
  singleFeedback('audio-loop', 'E4.2 放大器之后的干扰',
    'Vin 与 Vo 作负反馈比较，K1 放大后的信号和 Td 相加，经 K2 成为输出 Vo。',
    '扰动在 K₁ 后、K₂ 前进入，列式时只取其后方的前向块。', {
      input: 'Vᵢₙ', output: 'Vₒ', controller: 'K₁', plant: 'K₂', external: { at: 'input', sign: '+', name: 'T_d' },
    });
  singleFeedback('output-disturbance', 'E4.11 对象之后的扰动',
    'R 减去 H 乘 Y，经 G=K/(s+10)，在对象输出与 Td 相加后得到 Y，再回送给 H。',
    '反馈取样包含输出端扰动，跟踪误差定义为 R−Y。', {
      plant: 'K/(s + 10)', sensor: '14/[(s+2)(s+3)]', external: { at: 'output', sign: '+', name: 'T_d' },
    });
  singleFeedback('cruise-load', 'P4.6 巡航系统的负载进入点',
    'R 与实际速度 V 作单位负反馈比较。控制器 G1 的油门输出减去由 Kg 缩放的负载，形成 G 的输入。',
    '比例 K_g 先作用在负载通道，随后从油门信号中减去。', {
      output: 'V', controller: 'K₁/(τ₁s + 1)', plant: 'Kₑ/(τₑs + 1)', external: { at: 'input', sign: '−', name: 'ΔT_d', gain: 'K_g' },
    });
  singleFeedback('joint-load', 'P4.7 机器人关节的角度与速度反馈',
    'R 减去经 H 计算的角度和速度组合，先经过 k1，然后减去 Td，信号送入关节对象。',
    '反馈块的常数项对应角度，s 项对应零初始条件下的角速度。', {
      controller: 'k₁', plant: 'k₂/[s(τs + 1)]', sensor: 'k₃ + k₄s', external: { at: 'input', sign: '−', name: 'T_d' },
    });
  singleFeedback('second-order-zero', 'P5.22 分子零点来自测量通道',
    'R 与反馈量相减，前向块为 2/(s+0.2K)，输出的反馈环节为 2/(2s+τ)。',
    tex`把 $1+GH$ 通分后，可看见闭环参考通道的分子含 $2s+\tau$。`, {
      plant: '2/(s + 0.2K)', sensor: '2/(2s + τ)',
    });
  singleFeedback('drill-loop', '课件例 4.2 的两个输入通道',
    '参考 R 减去输出 Y 经 K+11s，随后与 Td 相加，一起经过对象 1/[s(s+1)]。',
    '分别令另一个输入为零。指令路径经过控制器，转矩扰动从控制器后进入。', {
      controller: 'K + 11s', plant: '1/[s(s + 1)]', external: { at: 'input', sign: '+', name: 'T_d' },
    });

  diagram('nested-depth', 'E4.9 深度控制的两个负反馈',
    'R 乘 K 到第一个比较点，Y 乘 K 到同一负端，比较后为 E。E 再减去 K2Y，经过 K1，减去 Td，最后积分得到 Y。',
    tex`第一个比较点的误差是 $K(R-Y)$。内回路 $K_2Y$ 加在控制器 $K_1$ 之前，负载在积分器前进入。`,
    235, ({ path, label, dot, block, sum }) => {
      const y = 75;
      path([[19, y], [65, y]]);
      block(65, y, 56, 'K');
      path([[121, y], [151, y]]);
      sum(163, y);
      path([[175, y], [225, y]]);
      sum(237, y);
      path([[249, y], [280, y]]);
      block(280, y, 65, 'K₁');
      path([[345, y], [374, y]]);
      sum(386, y, { left: '+', top: '−' });
      path([[398, y], [432, y]]);
      block(432, y, 67, '1/s');
      path([[499, y], [593, y]]);
      path([[386, 29], [386, y - 12]], disturbance);
      label(386, 16, 'T_d', disturbance);
      path([[536, y], [536, 143], [409, 143]], feedback);
      block(343, 143, 66, 'K₂', feedback, 34);
      path([[343, 143], [237, 143], [237, y + 12]], feedback);
      path([[552, y], [552, 201], [330, 201]], feedback);
      block(264, 201, 66, 'K', feedback, 34);
      path([[264, 201], [163, 201], [163, y + 12]], feedback);
      [[35, 'R'], [197, 'E'], [575, 'Y']].forEach(([x, name]) => label(x, 55, name));
      dot(536, y);
      dot(552, y);
    });

  diagram('noise-before-sensor', 'E4.12 噪声在传感器之前加入',
    'R 减反馈后经 K1 和 G 产生 Y。Y 与 N 在返回路径相加，合成的信号经 H 后进入主比较点负端。',
    tex`此图的反馈信号是 $H(Y+N)$。测量噪声的传递函数分子会带上 $H$。`,
    196, ({ path, label, dot, block, sum }) => {
      path([[25, 56], [105, 56]]);
      sum(117, 56);
      path([[129, 56], [176, 56]]);
      block(176, 56, 73, 'K₁');
      path([[249, 56], [329, 56]]);
      block(329, 56, 137, '100/(s + 100)');
      path([[466, 56], [591, 56]]);
      path([[535, 56], [535, 130], [457, 130]], feedback);
      sum(445, 130, { right: '+', bottom: '+' });
      path([[433, 130], [342, 130]], feedback);
      block(215, 130, 127, 'K₂/(s + 5)', feedback, 36);
      path([[215, 130], [117, 130], [117, 68]], feedback);
      path([[445, 171], [445, 142]], disturbance);
      label(446, 182, 'N', disturbance);
      label(47, 37, 'R');
      label(572, 37, 'Y');
      dot(535, 56);
    });

  const channelModes = [
    { label: '全部通道', description: 'R 经 F 到比较点，控制器后加 Di，对象后加 Do，反馈传感器之后加 N。',
      note: tex`在图上依次写 $E_b=FR-(HY+N)$ 与 $Y=P(C_cE_b+D_i)+D_o$。四个输入的起点各不相同。` },
    { label: '参考 R', description: '参考从左上通路经 F、正比较点、控制器、对象抵达 Y。',
      note: tex`令其余输入为零。参考从 $F$ 进入，再经过 $C_c$ 和 $P$，所以 $Y/R=FC_cPS$，$E_b/R=FS$。` },
    { label: '输入扰动 Dᵢ', description: '输入扰动在控制器后、对象前的正加法器汇入，再经过对象抵达输出。',
      note: tex`$D_i$ 从控制器后面进入，只通过对象 $P$ 的前向路径，故 $Y/D_i=PS$，$E_b/D_i=-HPS$。` },
    { label: '输出扰动 Dₒ', description: '输出扰动在对象之后的正加法器汇入，直接到输出。',
      note: tex`$D_o$ 直接加在对象输出，故 $Y/D_o=S$，$E_b/D_o=-HS$。` },
    { label: '测量噪声 N', description: '噪声在 H 之后汇入，随后从主比较点负端进入控制器、对象和输出。',
      note: tex`传感器输出再加 $N$ 后送入负端，故 $Y/N=-C_cPS$，$E_b/N=-S$。其中 $S=1/(1+C_cPH)$。` },
  ];
  diagram('feedback-channels', '参考、扰动与噪声从哪儿进入',
    channelModes[0].description, '点击输入，跟随高亮箭头看它到输出的直接路径。闭环分母仍由整条反馈回路决定。',
    224, ({ path, label, dot, block, sum }, mode) => {
      const y = 80;
      const line = (points, modes, color = forward) => {
        const active = !mode || modes.includes(mode);
        path(points, active ? color : '#a5aec0', true, !active);
      };
      line([[19, y], [59, y]], [1]);
      block(59, y, 45, 'F');
      line([[104, y], [135, y]], [1]);
      sum(147, y);
      line([[159, y], [190, y]], [1, 4]);
      block(190, y, 67, 'C_c');
      line([[257, y], [284, y]], [1, 4]);
      sum(296, y, { left: '+', top: '+' });
      line([[308, y], [343, y]], [1, 2, 4]);
      block(343, y, 62, 'P');
      line([[405, y], [438, y]], [1, 2, 4]);
      sum(450, y, { left: '+', top: '+' });
      line([[462, y], [596, y]], [1, 2, 3, 4]);
      line([[296, 31], [296, y - 12]], [2], disturbance);
      line([[450, 31], [450, y - 12]], [3], disturbance);
      line([[532, y], [532, 159], [421, 159]], [], feedback);
      block(343, 159, 78, 'H', feedback, 35);
      line([[343, 159], [287, 159]], [], feedback);
      sum(275, 159, { right: '+', bottom: '+' });
      line([[275, 202], [275, 171]], [4], disturbance);
      line([[263, 159], [147, 159], [147, y + 12]], [4], feedback);
      [[26, 60, 'R'], [171, 60, 'E_b'], [568, 60, 'Y']].forEach(([x, top, name]) => label(x, top, name));
      label(296, 17, 'Dᵢ', disturbance);
      label(450, 17, 'Dₒ', disturbance);
      label(292, 202, 'N', disturbance);
      dot(532, y);
    }, channelModes);

  diagram('observer', '观测器输出反馈的信号方向',
    '参考 r 经过前置增益 Nr，和估计反馈 Kxhat 相减得到 u。真实对象的输入 u 与实测输出 y 都送观测器，估计状态 xhat 经 K 回到负端。',
    tex`实际施加的 $u$ 和测得的 $y$ 一起驱动观测器。控制器使用 $\hat x$，估计误差由 $A-LC$ 决定。`,
    237, ({ path, label, dot, block, sum }) => {
      path([[21, 66], [66, 66]]);
      block(66, 66, 60, 'Nᵣ');
      path([[126, 66], [160, 66]]);
      sum(172, 66);
      path([[184, 66], [307, 66]]);
      block(307, 66, 155, '受控对象\nẋ = Ax + Bu');
      path([[462, 66], [590, 66]]);
      path([[247, 66], [247, 124], [334, 124], [334, 145]]);
      path([[530, 66], [530, 124], [435, 124], [435, 145]], feedback);
      block(282, 172, 200, '观测器\nẋ̂ = A x̂ + Bu + L(y − C x̂)', feedback, 54);
      path([[282, 172], [258, 172]], feedback);
      block(206, 172, 52, 'K', feedback, 36);
      path([[206, 172], [172, 172], [172, 78]], feedback);
      label(36, 48, 'r');
      label(245, 47, 'u');
      label(557, 47, 'y');
      label(269, 194, 'x̂', feedback);
      label(386, 116, '观测器的两个输入', neutral, 12);
      dot(247, 66);
      dot(530, 66);
    });

  diagram('integral-feedback', '积分跟踪与状态反馈一起工作',
    'r 减去 y 后经积分器得到 z，经 ki 得到正的控制分量。对象的状态 x 经 K 送入第二比较点负端。对象的输出 y 返回第一个比较点负端。',
    tex`写出 $\dot z=r-y$ 和 $u=k_i z-Kx$。第一个比较点驱动内模，第二个比较点形成执行器命令。`,
    238, ({ path, label, dot, block, sum }) => {
      const y = 68;
      path([[20, y], [68, y]]);
      sum(80, y);
      path([[92, y], [119, y]]);
      block(119, y, 56, '1/s');
      path([[175, y], [219, y]]);
      block(219, y, 54, 'k_i');
      path([[273, y], [308, y]]);
      sum(320, y);
      path([[332, y], [376, y]]);
      block(376, y, 123, '受控对象');
      path([[499, y], [593, y]]);
      path([[534, y], [534, 202], [80, 202], [80, y + 12]], feedback);
      path([[436, 89], [436, 134], [411, 134]], feedback);
      block(357, 134, 54, 'K', feedback, 34);
      path([[357, 134], [320, 134], [320, y + 12]], feedback);
      [[35, 'r'], [197, 'z'], [352, 'u'], [570, 'y']].forEach(([x, name]) => label(x, 48, name));
      label(461, 112, 'x', feedback);
      dot(534, y);
    });

  diagram('disk-speed-loop', '磁盘读头的位置与速度反馈',
    '参考与负反馈比较，前向依次为 Ka、1/(s+20) 与 5000/[s(s+1000)]，输出为 Y。反馈支路含等效的 1+K1s。',
    tex`速度反馈接入时，位置和按 $K_1$ 加权的速度一起返回。断开速度反馈相当于 $K_1=0$，可用两种情况核对特征多项式。`,
    155, ({ path, label, dot, block, sum }) => {
      const y = 60;
      path([[24, y], [77, y]]);
      sum(89, y);
      path([[101, y], [133, y]]);
      block(133, y, 62, 'Kₐ');
      path([[195, y], [230, y]]);
      block(230, y, 91, '1/(s + 20)');
      path([[321, y], [351, y]]);
      block(351, y, 148, '5000/[s(s+1000)]');
      path([[499, y], [592, y]]);
      path([[535, y], [535, 121], [349, 121]], feedback);
      block(223, 121, 126, '1 + K₁s', feedback, 35);
      path([[223, 121], [89, 121], [89, y + 12]], feedback);
      label(40, 41, 'R');
      label(568, 41, 'Y');
      dot(535, y);
    });

  diagram('full-state-feedback', '前置增益与全状态反馈',
    '参考输入 r 经过 α，与 Kx 相减得到 u；对象以 u 产生状态 x 与输出 y，状态分支由 K 反馈。',
    tex`$K$ 改变矩阵 $A-BK$。$\alpha$ 调节参考通道的比例，可用 $T(0)=1$ 确定。`,
    161, ({ path, label, dot, block, sum }) => {
      path([[24, 60], [98, 60]]);
      block(98, 60, 63, 'α');
      path([[161, 60], [200, 60]]);
      sum(212, 60);
      path([[224, 60], [318, 60]]);
      block(318, 60, 138, '受控对象\nA、B、C');
      path([[456, 60], [592, 60]]);
      path([[389, 81], [389, 122], [335, 122]], feedback);
      block(271, 122, 64, 'K', feedback, 34);
      path([[271, 122], [212, 122], [212, 72]], feedback);
      [[42, 'r'], [268, 'u'], [553, 'y']].forEach(([x, name]) => label(x, 41, name));
      label(406, 111, 'x', feedback);
    });

  diagram('fixed-spring', '质量块对固定端的相对运动',
    '固定墙和同一个质量块 m 之间并联弹簧 k、阻尼 b。质量块上的外力 u 和位移 x 均向右为正。',
    tex`两元件都随质量块位移改变长度。以向右为正，弹簧和阻尼力依次是 $-kx$ 与 $-b\dot x$。`,
    168, ({ path, label, element, block }) => {
      path([[128, 43], [128, 132]], ink, false);
      for (let y = 50; y <= 132; y += 12) path([[115, y + 7], [128, y]], neutral, false);
      element('spring', 128, 66, 350, 66, 'k');
      element('damper', 128, 112, 350, 112, 'b');
      block(350, 90, 93, 'm', ink, 82);
      path([[445, 90], [576, 90]], disturbance);
      label(552, 71, 'u', disturbance);
      path([[361, 29], [425, 29]], feedback);
      label(390, 16, 'x', feedback);
    });

  photo('control-cart', '桌面小车驶上地毯',
    '教学小车的车轮接触地毯边缘，裸露的底盘上可见电机和编码器。',
    '场景示意。地毯改变负载，编码器的测速结果进入反馈回路。');
  photo('rlc-lab', '示波器上看振铃',
    '实验台上有线圈、电容、电阻和示波器，屏幕显示振幅逐渐减小的振荡。',
    '场景示意。振荡反映储能元件之间的能量交换，衰减反映电阻耗散。');
  photo('camera-gimbal', '双轴相机云台',
    '安装了相机的双轴云台，可见横向转轴、底座转轴和电机。',
    '场景示意。真实机身转动施加到对象上，编码器抖动出现在测量通道中。');

  const dashed = { dashed: true };
  const marked = { points: true };
  const cross = { points: true, cross: true };
  const circle = { points: true, hollow: true };
  const steadyLine = (end, level = 1) => trace('稳态值', neutral, [[0, level], [end, level]], dashed);
  const timeAxes = (end, low, high, series, extras = {}) => ({
    x: [0, end], y: [low, high], xLabel: 't (s)', yLabel: '输出', zeroY: low < 0, series, ...extras,
  });
  const poleAxes = (x, y, series, extras = {}) => ({
    x, y, xLabel: 'Re(s)', yLabel: 'Im(s)', zeroX: true, zeroY: true, series, ...extras,
  });

  const performanceResponse = (t) => secondOrder(t, 0.45, 3)[0];
  const performancePeak = Math.PI / (3 * Math.sqrt(1 - 0.45 ** 2));
  const performanceSamples = sample(0, 5, performanceResponse, 1200);
  const lastOutside = performanceSamples.findLastIndex(([, y]) => Math.abs(y - 1) > 0.02);
  const settles = performanceSamples[lastOutside + 1][0];
  const tenPercent = performanceSamples.find(([, y]) => y >= 0.1);
  const ninetyPercent = performanceSamples.find(([, y]) => y >= 0.9);
  plot('step-metrics', '读阶跃图上的四个时间和幅值标记',
    '曲线标有首次穿过 10% 与 90% 的点、第一次峰值，以及最后进入 2% 稳态容差带的时间。',
    tex`采用 10% 到 90% 定义时，两点之差是上升时间。$t_p$ 读首峰，峰高比终值多出的比例是超调量。$t_s$ 对应最后进入并留在紫色带内。`,
    timeAxes(5, 0, 1.36, [
      steadyLine(5),
      trace('单位阶跃响应', forward, performanceSamples),
      trace('从 10% 到 90%', feedback, [tenPercent, ninetyPercent], marked),
      trace('首峰', disturbance, [[performancePeak, performanceResponse(performancePeak)]], marked),
    ], {
      band: [0.98, 1.02], xTicks: [0, 1, 2, 3, 4, 5], yTicks: [0, 0.5, 1, 1.3],
      guides: [{ x: settles, label: 'tₛ ≈ ' + settles.toFixed(2) + ' s' }],
    }));

  const criticalResponse = (t) => secondOrder(t, 1, 10)[0];
  plot('critical-step', 'P2.35 临界阻尼阶跃响应',
    '曲线从 0 单调到 1，在 0.389 秒经过 0.9。',
    tex`用点 $t\simeq0.389\,\mathrm{s}$ 检查 $90\%$ 的响应读数。`,
    timeAxes(1, 0, 1.12, [
      steadyLine(1), trace('y(t)', forward, sample(0, 1, criticalResponse)),
      trace('90% 响应', disturbance, [[0.388972, 0.9]], marked),
    ], { xTicks: [0, 0.2, 0.4, 0.6, 0.8, 1], guides: [{ x: 0.388972, label: '0.389 s' }] }));

  const rampResponse = (t) => t - 13 / 12 + 3 * Math.exp(-2 * t) - 8 / 3 * Math.exp(-3 * t) + 3 / 4 * Math.exp(-4 * t);
  const impulseResponse = (t) => 12 * Math.exp(-2 * t) - 24 * Math.exp(-3 * t) + 12 * Math.exp(-4 * t);
  plot('ramp-response', 'P2.36 单位斜坡响应',
    '斜坡输入从零开始以斜率 1 上升，输出起初缓慢，经过 1 秒时约为 0.204，随后趋于与输入平行。',
    '灰色虚线是斜坡输入，紫色曲线是系统输出。', timeAxes(4, 0, 4, [
      trace('输入 r(t) = t', neutral, [[0, 0], [4, 4]], dashed),
      trace('斜坡响应', forward, sample(0, 4, rampResponse)),
      trace('t = 1 s', disturbance, [[1, rampResponse(1)]], marked),
    ], { xTicks: [0, 1, 2, 3, 4] }));
  plot('impulse-response', 'P2.36 单位冲激响应',
    '响应从零开始先升后降，在 1 秒时约为 0.649，随后趋向零。',
    '曲线显示有限的响应 h(t)。标记是 1 秒时的读数。', timeAxes(3, 0, 0.8, [
      trace('冲激响应', forward, sample(0, 3, impulseResponse)),
      trace('t = 1 s', disturbance, [[1, impulseResponse(1)]], marked),
    ], { xTicks: [0, 0.5, 1, 1.5, 2, 2.5, 3] }));

  const thirdOrderSlow = (t) => 28 / 29 - (112 / 109) * Math.exp(-5 * t);
  const thirdOrderResponse = (t) =>
    thirdOrderSlow(t) + (28 / 3161) * Math.exp(-20 * t) * (7 * Math.cos(50 * t) - 8.8 * Math.sin(50 * t));
  plot('third-order-step', 'P2.50 全响应与慢模态',
    '全响应最初与实极点近似略有差异，随后两曲线几乎重合并到达 0.9655。',
    '紫色曲线保留全部模态。绿色虚线含终值与慢实极点，早期偏差来自衰减更快的共轭极点。',
    timeAxes(1.2, -0.1, 1.08, [
      steadyLine(1.2, 28 / 29),
      trace('终值与慢实极点', feedback, sample(0, 1.2, thirdOrderSlow), dashed),
      trace('完整阶跃响应', forward, sample(0, 1.2, thirdOrderResponse)),
    ], { xTicks: [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2] }));

  plot('pendulum-poles', 'P2.22 双摆的极零位置',
    '纯虚轴上从原点向上依次是同向模态极点、零点、反向模态极点；下半部分镜像对称。',
    tex`选 $a=3,b=1$ 示意。$k\gt0$ 时，$\sqrt{a-b}$、$\sqrt a$、$\sqrt{a+b}$ 的大小顺序固定。`,
    poleAxes([-1.5, 1.5], [-2.5, 2.5], [
      trace('同向模态', forward, [[0, Math.sqrt(2)], [0, -Math.sqrt(2)]], cross),
      trace('反向模态', disturbance, [[0, 2], [0, -2]], cross),
      trace('传递零点', feedback, [[0, Math.sqrt(3)], [0, -Math.sqrt(3)]], circle),
    ], { xTicks: [-1, 0, 1], yTicks: [-2, -1, 0, 1, 2] }));

  const slopeBound = Math.PI / Math.log(20);
  const lowerCorner = -Math.log(20);
  plot('pole-specification', 'E5.10 阶跃规格的交集',
    '阴影区域位于实部负一的左侧、正负 π 的外侧，且在从负实轴量的阻尼扇区内，上下对称。',
    tex`填色区域显示交集。峰值时间要求严格小于 $1\,\mathrm{s}$，因此 $|\operatorname{Im}p|=\pi$ 的边界不取。`,
    poleAxes([-9, 1], [-6, 6], [
      trace('5% 超调边界', feedback, [[-9, 9 * slopeBound], [0, 0], [-9, -9 * slopeBound]]),
      trace('峰值时间边界', forward, [[-9, Math.PI], [1, Math.PI]], dashed),
      trace('', forward, [[-9, -Math.PI], [1, -Math.PI]], dashed),
      trace('调节时间边界', disturbance, [[-1, -6], [-1, 6]], dashed),
    ], {
      equalUnits: true, xTicks: [-8, -6, -4, -2, 0], yTicks: [-6, -3, 0, 3, 6],
      regions: [1, -1].map((sign) => ({
        color: '#584fd232', data: [[-9, sign * Math.PI], [lowerCorner, sign * Math.PI], [-9, sign * 9 * slopeBound]],
      })),
    }));

  const responseSigma = 0.7844547325102882;
  const responseFrequency = 1.3470823184357414;
  const zeroResponse = (t) =>
    1 + Math.exp(-responseSigma * t) * (-Math.cos(responseFrequency * t) +
      (2 - responseSigma) / responseFrequency * Math.sin(responseFrequency * t));
  plot('zero-step', 'P5.22 带零点的阶跃响应',
    '单位阶跃响应第一次最高点出现在 1.396 秒，峰值约为 1.3894，随后振荡衰减到 1。',
    '用首峰和终值读超调。零点通过初始斜率影响曲线的形状。',
    timeAxes(8, 0, 1.5, [
      steadyLine(8), trace('阶跃响应', forward, sample(0, 8, zeroResponse)),
      trace('首峰', disturbance, [[1.39572, zeroResponse(1.39572)]], marked),
    ], { guides: [{ x: 1.39572, label: 'tₚ ≈ 1.396 s' }] }));

  plot('stability-shift', '相对稳定性要求怎样画到 s 平面',
    '实部小于负一为允许区域。有一极点负二在此区域内，另两极点负一加减 j 恰落在边界上。',
    tex`课件例 6.6 的极点是 $-2$ 和 $-1\pm j$。把边界 $s=-1$ 移到新坐标虚轴，可令 $s=z-1$ 后再用劳斯阵列。`,
    poleAxes([-3, 1], [-2, 2], [
      trace('极点', forward, [[-2, 0], [-1, 1], [-1, -1]], cross),
      trace('衰减率边界', disturbance, [[-1, -2], [-1, 2]], dashed),
    ], { xTicks: [-3, -2, -1, 0, 1], yTicks: [-2, -1, 0, 1, 2],
      regions: [{ color: '#00778128', data: [[-3, -2], [-1, -2], [-1, 2], [-3, 2]] }],
    }));

  plot('state-step', 'E11.12 从状态模型得到的阶跃响应',
    '曲线由零单调升到一，无超调。',
    tex`两个实负极点决定自由衰减项。可检查 $y(0)=0$、$\dot y(0)=0$ 与 $y(\infty)=1$。`,
    timeAxes(4, 0, 1.12, [
      steadyLine(4), trace('y(t)', forward, sample(0, 4, (t) => 1 - 3 * Math.exp(-2 * t) + 2 * Math.exp(-3 * t))),
    ]));

  const placements = {
    1: { 's-2': 'furnace', 'app-cart': 'control-cart' },
    2: { 'ppt-1': 'rlc-series', 's-5': 'move-points', 'ppt-6': 'ppt-three-loops', 'app-energy': 'rlc-lab' },
    3: { 's-2': 'state-blocks' },
    4: { 's-3': 'feedback-channels', 'ppt-3': 'drill-loop', 'app-camera': 'camera-gimbal' },
    5: { 's-3': 'step-metrics' },
    6: { 's-5': 'stability-shift', 's-7': 'disk-speed-loop' },
    11: { 's-5': 'observer', 'ppt-6': 'integral-feedback' },
    exam: { 'q-7': 'rlc-series', 'q-8': 'fixed-spring', 'q-10': 'observer' },
  };

  const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const chartSpec = (spec, mode = 0) => typeof spec === 'function' ? spec(mode) : spec;

  function markup(id) {
    if (!id) return '';
    const { kind, title, description, caption, height, modes, spec } = figures[id];
    const modesMarkup = modes?.length ? '<div class="figure-controls" role="group" aria-label="切换图示">' +
      modes.map(({ label }, i) => '<button type="button" data-figure-mode="' + i + '" aria-pressed="' + (i === 0) + '">' +
        escape(label) + '</button>').join('') + '</div>' : '';
    const body = kind === 'photo' ?
      '<img src="assets/illustrations/' + id + '.webp" width="1120" height="747" loading="lazy" decoding="async" alt="' +
        escape(description) + '">' :
      '<div class="figure-viewport"' + (kind === 'diagram' ? ' role="region" aria-label="' + escape(title) + '"' : '') +
      '><canvas role="img" aria-label="' + escape(description) + '"' +
      (height ? ' style="--drawing-ratio:' + width + '/' + height + '"' : '') + '></canvas></div>' +
      (kind === 'diagram' ? '<div class="figure-scroll-hint">左右滑动查看完整图示</div>' : '');
    return '<figure class="study-figure figure-' + kind + '" data-figure="' + id + '"><div class="figure-title"><strong>' +
      escape(title) + '</strong></div>' + modesMarkup + body + '<figcaption>' +
      (spec ? '<div class="plot-legend">' + legend(chartSpec(spec).series.filter(({ label }) => label)) + '</div>' : '') +
      '<span>' + escape(caption) + '</span>' +
      (modesMarkup ? '<div class="figure-notes" aria-live="polite">' + modes.map(({ note }, i) =>
        '<div data-figure-note="' + i + '"' + (i ? ' hidden' : '') + '>' + escape(note) + '</div>'
      ).join('') + '</div>' : '') + '</figcaption></figure>';
  }

  function paint(canvas, figure, mode) {
    if (figure.spec) {
      drawPlot(canvas, chartSpec(figure.spec, mode));
      return;
    }
    const { width: w, height: h } = canvas.getBoundingClientRect();
    if (!w || !h) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelsWide = Math.round(w * pixelRatio);
    const pixelsHigh = Math.round(h * pixelRatio);
    if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
    if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(pixelsWide / width, 0, 0, pixelsHigh / figure.height, 0, 0);
    ctx.clearRect(0, 0, width, figure.height);
    figure.draw(drawing(ctx), mode);
  }

  function mount(root) {
    const redraws = new Map();
    const near = new Set();
    const observer = new ResizeObserver((entries) => {
      for (const { target } of entries) redraws.get(target)?.();
    });
    const visibility = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
          near.add(target);
          redraws.get(target)?.();
        } else near.delete(target);
      }
    }, { rootMargin: '480px 0px' });
    const controller = new AbortController();
    for (const canvas of root.querySelectorAll('.study-figure canvas')) {
      const element = canvas.closest('[data-figure]');
      const figure = figures[element.dataset.figure];
      const viewport = canvas.parentElement;
      let mode = 0;
      const redraw = () => { if (near.has(canvas)) paint(canvas, figure, mode); };
      redraws.set(canvas, redraw);
      observer.observe(canvas);
      visibility.observe(canvas);
      if (figure.kind === 'diagram') {
        redraws.set(viewport, () => {
          viewport.tabIndex = viewport.scrollWidth > viewport.clientWidth ? 0 : -1;
        });
        observer.observe(viewport);
      }
      if (!figure.modes?.length) continue;
      const buttons = [...element.querySelectorAll('[data-figure-mode]')];
      const notes = [...element.querySelectorAll('[data-figure-note]')];
      buttons.forEach((button, index) => button.addEventListener('click', () => {
        mode = index;
        buttons.forEach((item, i) => item.setAttribute('aria-pressed', i === mode));
        notes.forEach((note, i) => { note.hidden = i !== mode; });
        canvas.setAttribute('aria-label', figure.modes[mode].description);
        if (figure.spec) {
          element.querySelector('.plot-legend').innerHTML = legend(chartSpec(figure.spec, mode).series.filter(({ label }) => label));
        }
        redraw();
      }, { signal: controller.signal }));
    }
    return () => {
      observer.disconnect();
      visibility.disconnect();
      controller.abort();
    };
  }

  function place(chapter, part) {
    const ids = placements[chapter]?.[part];
    if (!Array.isArray(ids)) return markup(ids);
    const [first, ...remaining] = ids;
    if (!remaining.length) return markup(first);
    return markup(first) + '<details class="model-more"><summary>展开其余模型图</summary>' +
      remaining.map(markup).join('') + '</details>';
  }

  function addPlacements(chapter, locations) {
    placements[chapter] = { ...placements[chapter], ...locations };
  }

  window.CtrlFigures = { mount, markup, placed: place, addPlacements, diagram, plot, standardLoop, singleFeedback };
})();
