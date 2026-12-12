(() => {
  const { equation } = window.CtrlCourse;
  const tex = String.raw;

  // Book pages are printed page numbers in the Chinese 12th edition.
  // Slide pages are one-based PDF pages in the corresponding chapter.
  window.CtrlAssigned = {
    1: [
      {
        code: 'P1.11', title: '浮球水钟如何保持滴水均匀', type: '框图设计', book: [29], slide: 89,
        prompt: '古代水钟由供水容器、带浮球的稳水室和带刻度的计时筒组成。说明浮球怎样让滴水速率大致恒定，画出定水头的负反馈框图，并指出真正读取时间的是哪一部分。',
        steps: [
          '稳水室水位偏低时，浮球下落，进水口开大。水位偏高时，浮球抬升，进水口收小。按这个方向沿环路走一圈，就能判断比较点的符号。',
          tex`滴孔截面固定时可近似写成 $q=C_d a\sqrt{2gh}$。稳定水头 $h$，就能使每单位时间通过滴孔的水量接近常数。`,
          '框图中，浮球读的是稳水室的水位。计时筒收集滴水，其液位近似随累计时间线性变化，因此可以用刻度读时。',
        ],
        answerFigures: ['water-clock'],
      },
      {
        code: 'P1.20', title: '可调扰流板怎样保持轮胎附着', type: '框图设计', book: [30], slide: 89,
        prompt: '高性能汽车用可调扰流板维持期望的轮胎附着力。画出一种可行的闭环框图，说明需要感知什么、可以调节什么，以及保持附着力有什么作用。',
        steps: [
          '可把期望附着力作为参考，轮胎载荷和滑移等量送入估计器，形成实际附着能力的估计。比较点产生偏差，控制器用执行机构改变扰流板角度。',
          tex`扰流板改变空气动力下压力，进而改变轮胎法向载荷 $F_z$。粗略地说，路面可提供的切向力上限与 $\mu F_z$ 有关。车速、侧风、湿滑路况等会改变同样板角下的效果。`,
          '在加速、制动和转弯时，轮胎都要靠路面力传递动作。维持足够的抓地余量能让车辆更好地按指令行驶。',
        ],
        answerFigures: ['spoiler-loop'],
      },
      {
        code: 'P1.25', title: '商业卫星的太空交通管制', type: '框图设计', book: [30], slide: 89,
        prompt: '商业卫星可能与其他在轨物体接近。用框图描述一个利用跟踪信息、轨道预测和修正指令的民用太空交通管制系统，使真实轨迹保持在规划的安全范围内。',
        steps: [
          '参考是规划的安全轨迹。跟踪系统测得并估计卫星位置和速度。控制器比较期望与估计的轨迹，通过执行机构作用于卫星运动。',
          '外部物体的跟踪数据送给交会预测和规划环节，其输出是更新后的参考轨迹。新的测量又用于更新预测，形成较慢的规划循环。',
          '作图时画出测量回路的方向，并把其他在轨物体信息接到规划端。这样一眼可以看出估计、规划和执行各自负责什么。',
        ],
        answerFigures: ['orbit-loop'],
      },
      {
        code: 'DP1.8', title: '站立式两轮车的平衡与机动', type: '框图设计', book: [33], slide: 89,
        prompt: '自行平衡的站立式两轮车要让驾驶人站稳，又要允许前进、后退和转弯。参考课本的反馈结构，画出一种设计并解释两个目标如何同时实现。',
        steps: [
          '内环用陀螺仪和加速度计估计车身倾角及角速度，将实测姿态与目标姿态比较后控制车轮转矩。向前倾时，车轮可向前移动，把支撑移到质心下方。',
          '外环让驾驶指令或速度偏差改变内环的目标姿态；转弯可以经左右轮差动实现。车身受推和路面起伏可画成对车身的外扰。',
          '用箭头区分目标倾角、同向轮转矩和实测倾角。驾驶人静止时，目标回到直立附近，姿态内环继续校正。',
        ],
        answerFigures: ['balance-loop'],
      },
    ],
    2: [
      {
        code: 'P2.1', title: '双网孔电路的微分方程', type: '物理建模', book: [104], supplement: 90,
        prompt: tex`图中左网孔有电压源 $v(t)$、$R_1$、$C_1$，右网孔有 $R_3$、$C_2$。两网孔共用由 $L_1$ 与 $R_2$ 串联而成的支路。规定网孔电流 $i_1,i_2$ 都沿顺时针方向，用微分方程描述电路。`,
        figure: 'mesh-circuit',
        steps: [
          tex`先定共享支路向下为正。沿共享支路，左网孔顺时针向下，右网孔顺时针向上，所以该支路电流是 $i_1-i_2$。令 $q_i$ 为按各自网孔方向计的电容电荷。`,
          equation(tex`\begin{aligned}
            R_1i_1+q_1/C_1+L_1(\dot i_1-\dot i_2)+R_2(i_1-i_2)&=v(t),\\
            R_3i_2+q_2/C_2+L_1(\dot i_2-\dot i_1)+R_2(i_2-i_1)&=0,\\
            \dot q_1=i_1,\quad \dot q_2&=i_2 .
          \end{aligned}`),
          '两式相加时共享支路的压降应抵消。也可对两式求导并代入电荷关系，得到只含网孔电流与电源导数的方程。',
        ],
      },
      {
        code: 'P2.22', title: '弹簧耦合的双摆', type: '物理建模', book: [107, 108], slide: 83,
        prompt: tex`两个相同的轻杆摆长度 $L$，杆端点质量 $M$，支点无摩擦。两根杆的中点以弹簧 $k$ 相连，同角度时弹簧无形变。水平力 $f(t)$ 作用于左杆中点。取小角度，列运动方程、画框图，求 $\Theta_1/F$ 并画出极零图。`,
        figure: 'pendulums',
        steps: [
          tex`弹簧伸缩的大小由两中点的相对位移决定。以向右摆为正，左摆的弹簧力矩为 $-k(L/2)^2(\theta_1-\theta_2)$，右摆相反；外力矩为 $fL/2$。分别计入恢复力矩 $-MgL\theta_i$ 后除以 $ML^2$。`,
          equation(tex`a=\frac gL+\frac{k}{4M},\quad b=\frac{k}{4M},\quad c=\frac{1}{2ML},\qquad
            \begin{cases}\ddot\theta_1=-a\theta_1+b\theta_2+cf,\\
            \ddot\theta_2=b\theta_1-a\theta_2.\end{cases}`),
          tex`零初值下，先写 $(s^2+a)\Theta_2=b\Theta_1$，再消去 $\Theta_2$。框图中每个摆对应一个 $1/(s^2+a)$，另一个摆的角度经过 $b$ 加到块的输入。`,
          equation(tex`\frac{\Theta_1}{F}=\frac{c(s^2+a)}{(s^2+a)^2-b^2}.`),
          tex`当 $k\gt0$，极点是 $\pm j\sqrt{a-b}$、$\pm j\sqrt{a+b}$，零点是 $\pm j\sqrt a$。两组极点分别对应同向和反向摆动；反向时弹簧存储额外能量，频率更高。`,
        ],
        answerFigures: ['coupled-blocks', 'pendulum-poles'],
      },
      {
        code: 'P2.26', title: '柔性机器人手臂的传递函数', type: '物理建模', book: [108, 109], slide: 83, supplement: 90,
        prompt: tex`柔性手臂简化成质量 $M$ 与 $m$，位移分别是 $x$ 与 $y$。二者由并联的弹簧 $k$ 和阻尼器 $b$ 耦合。外力 $F$ 只作用于 $M$，测量 $m$ 的位移。求零初态传递函数 $Y/F$。`,
        figure: 'flexible-arm',
        steps: [
          tex`令内力 $f_c=k(x-y)+b(\dot x-\dot y)$，写出 $M\ddot x=F-f_c$ 和 $m\ddot y=f_c$。把两式相加，内力消掉，这是方向选对的检查。`,
          equation(tex`
            \begin{bmatrix}Ms^2+Z&-Z\\-Z&ms^2+Z\end{bmatrix}
            \begin{bmatrix}X\\Y\end{bmatrix}=\begin{bmatrix}F\\0\end{bmatrix},
            \quad Z=bs+k.`),
          equation(tex`\frac{Y}{F}=\frac{Z}{(Ms^2+Z)(ms^2+Z)-Z^2}
            =\frac{bs+k}{Mm s^4+(M+m)bs^3+(M+m)ks^2}.`),
          '分母的两个原点因子对应整体的自由平移。两质量同时平移时，连接它们的弹簧与阻尼器没有伸缩。',
        ],
      },
      {
        code: 'P2.35', title: '双回路化简、梅森公式与临界阻尼', type: '框图化简', book: [111], slide: 95, slideExample: true,
        prompt: tex`前向通道依次为 $K_1/(s+1)$、$1/s$。中间信号 $V$ 经 $K_2$，与末端输出 $Y$ 通过正号相加，再负反馈到最左比较点。分别用框图化简和梅森公式求 $Y/R$，配置二重极点 $-10$，画单位阶跃响应并求达到稳态值 $90\%$ 的时间。`,
        figure: 'textbook-two-loops',
        steps: [
          tex`从输出往前读，$V=sY$，反馈和为 $Y+K_2V=(1+K_2s)Y$，故可先合成一个反馈块。前向增益为 $K_1/[s(s+1)]$。`,
          equation(tex`T(s)=\frac{K_1}{s^2+(1+K_1K_2)s+K_1}.`),
          tex`梅森法有一条前向通路 $K_1/[s(s+1)]$，两条有向回路分别是 $-K_1/[s(s+1)]$ 和 $-K_1K_2/(s+1)$。两环接触，故 $\Delta=1-L_1-L_2$，前向通路的余因子为 $1$，得到同一结果。`,
          tex`令特征式等于 $(s+10)^2$，比较常数项与一次项得 $K_1=100,\ K_2=0.19$。阶跃响应为 $y(t)=1-(1+10t)e^{-10t}$。它单调上升，对 $(1+10t)e^{-10t}=0.10$ 求根得到 $t_{90}=0.389\,\mathrm{s}$。`,
        ],
        answerFigures: ['textbook-mason', 'critical-step'],
      },
      {
        code: 'P2.36', title: '三阶系统的斜坡和冲激响应', type: '时域计算', book: [111], slide: 95, slideExample: true,
        prompt: tex`系统 $G(s)=24/(s^3+9s^2+26s+24)$ 从零初态开始。用部分分式求单位斜坡响应，另求单位冲激响应。分别画出两条响应，并计算各自在 $t=1\,\mathrm{s}$ 的值。`,
        steps: [
          tex`先因式分解成 $(s+2)(s+3)(s+4)$。斜坡输入使 $Y_{\rm ramp}(s)=G(s)/s^2$，因此比冲激响应多两个位于原点的分母因子。`,
          equation(tex`Y_{\rm ramp}
            =\frac{1}{s^2}-\frac{13}{12s}+\frac{3}{s+2}-\frac{8}{3(s+3)}+\frac{3}{4(s+4)}.`),
          equation(tex`y_{\rm ramp}(t)=t-\frac{13}{12}+3e^{-2t}-\frac{8}{3}e^{-3t}+\frac34 e^{-4t},
            \qquad y_{\rm ramp}(1)\approx0.20364.`),
          equation(tex`G(s)=\frac{12}{s+2}-\frac{24}{s+3}+\frac{12}{s+4},\quad
            h(t)=12e^{-2t}-24e^{-3t}+12e^{-4t},\quad h(1)\approx0.64892.`),
          '图上，斜坡响应最终以斜率 1 继续上升，冲激响应衰减到零。两条曲线的长时间行为可用各自的输入检查。',
        ],
        answerFigures: ['ramp-response', 'impulse-response'],
      },
      {
        code: 'P2.50', title: '三阶阶跃响应由哪组极点主导', type: '时域计算', book: [115], slide: 83, supplement: 90,
        prompt: tex`单位负反馈的前向块为 $14000/(s^3+45s^2+3100s+500)$。求闭环传递函数、极点和零点，以及单位阶跃输出的部分分式。画出时域响应，比较实极点和复极点作用，求稳态值。`,
        figure: 'third-order-loop',
        steps: [
          equation(tex`T(s)=\frac{14000}{s^3+45s^2+3100s+14500}
            =\frac{14000}{(s+5)((s+20)^2+2500)}.`),
          tex`无有限零点。极点是 $-5$ 和 $-20\pm50j$。单位阶跃再除以 $s$ 后可把共轭项合为一个实系数分式。`,
          equation(tex`
            Y=\frac{28}{29s}-\frac{112}{109(s+5)}
                +\frac{28(7s-300)}{3161((s+20)^2+2500)}.`),
          equation(tex`y(t)=\frac{28}{29}-\frac{112}{109}e^{-5t}
            +\frac{28}{3161}e^{-20t}\bigl(7\cos50t-8.8\sin50t\bigr).`),
          tex`初期有来自复极点的短暂振荡分量。$e^{-20t}$ 消失比 $e^{-5t}$ 快，尾部主要由实极点 $-5$ 决定，所以 $y(\infty)=28/29\approx0.9655$。`,
        ],
        answerFigures: ['third-order-step'],
      },
    ],
    3: [
      {
        code: 'E3.13', title: '由两个一阶方程读出状态矩阵', type: '状态空间', book: [166], slide: 67, supplement: 78,
        prompt: tex`系统由 $\dot y+y-2u+aw=0$、$\dot w-by+4u=0$ 描述。选状态，写出矩阵形式，并用参数 $a,b$ 表示特征根。`,
        steps: [
          tex`选 $x_1=y,\ x_2=w$。输入在第一式中为 $+2u$，在第二式中为 $-4u$。`,
          equation(tex`\dot x=\begin{bmatrix}-1&-a\\b&0\end{bmatrix}x+
            \begin{bmatrix}2\\-4\end{bmatrix}u,\quad y=\begin{bmatrix}1&0\end{bmatrix}x.`),
          equation(tex`\det(sI-A)=s^2+s+ab,\qquad s_{1,2}=\frac{-1\pm\sqrt{1-4ab}}{2}.`),
        ],
      },
      {
        code: 'P3.7', title: '遥控潜艇的深度闭环实现', type: '状态空间', book: [169], slide: 67, supplement: 78,
        prompt: tex`按课本给定的 $25\,\mathrm{m/s}$ 工况建模。前向链依次为发动机增益 $K=1$、船体 $G(s)=(s+1)^2/(s^2+1)$ 和深度积分块 $1/s$；压力测量环节 $H(s)=2s+1$ 负反馈到比较点。给出从期望深度到实际深度的一个状态空间实现。`,
        figure: 'depth-loop',
        steps: [
          equation(tex`P=\frac{(s+1)^2}{s(s^2+1)},\quad
            T=\frac{P}{1+PH}=\frac{(s+1)^2}{3s^3+5s^2+5s+1}.`),
          tex`分子分母除以 $3$，在相变量实现中令 $X_2=sX_1,\ X_3=s^2X_1$（零初值）。末行写分母，读出输出权重。`,
          equation(tex`A=\begin{bmatrix}0&1&0\\0&0&1\\-1/3&-5/3&-5/3\end{bmatrix},\
            B=\begin{bmatrix}0\\0\\1\end{bmatrix},\
            C=\begin{bmatrix}1/3&2/3&1/3\end{bmatrix},\quad D=0.`),
        ],
      },
      {
        code: 'P3.8', title: '变质量着陆模型是否线性', type: '物理建模', book: [169], slide: 67, supplement: 78,
        prompt: tex`教材的理想软着陆模型取 $x_1=y$（高度）、$x_2=\dot y$、$x_3=m$，并用 $u=k\,dm/dt$ 表示正向推力。取当地重力加速度 $g$ 为常数，推导状态空间模型并判断线性。`,
        steps: [
          tex`高度正向取向上，两个力为 $+u$ 和 $-mg$，由题设推力关系得到 $\dot m=u/k$。若把燃料消耗率定义为正，质量流量的符号应随推力系数的定义一起调整。`,
          equation(tex`\dot x_1=x_2,\qquad \dot x_2=\frac{u}{x_3}-g,\qquad
            \dot x_3=\frac{u}{k},\qquad y=x_1.`),
          tex`输入系数 $1/x_3$ 随状态变化，故这个模型非线性。在选好参考质量之后，把小扰动展开到一阶，才得到工作点附近的线性模型。`,
        ],
      },
      {
        code: 'P3.12', title: '三阶实现及完整状态转移矩阵', type: '状态空间', book: [170], slide: 121, supplement: 134,
        prompt: tex`给定 $T(s)=8(s+5)/(s^3+12s^2+44s+48)$。构造一种状态空间实现并求完整的 $\Phi(t)$。`,
        steps: [
          equation(tex`A=\begin{bmatrix}0&1&0\\0&0&1\\-48&-44&-12\end{bmatrix},\
            B=\begin{bmatrix}0\\0\\1\end{bmatrix},\quad
            C=\begin{bmatrix}40&8&0\end{bmatrix},\quad D=0.`),
          tex`分母为 $(s+2)(s+4)(s+6)$。三个不同特征值允许用二次多项式对各个特征子空间作投影。比如 $(A+4I)(A+6I)/8$ 在特征值 $-2$ 的方向上等于恒等映射，在另外两个方向上为零。`,
          equation(tex`\begin{aligned}
            \Phi(t)={}&e^{-2t}\frac{(A+4I)(A+6I)}{8}
            -e^{-4t}\frac{(A+2I)(A+6I)}4\\
            &+e^{-6t}\frac{(A+2I)(A+4I)}8.
          \end{aligned}`),
          tex`三个投影相加为 $I$，给出 $\Phi(0)=I$。分别乘以特征值后相加得到 $A$，给出 $\dot\Phi(0)=A$。`,
        ],
      },
      {
        code: 'P3.17', title: '从状态模型反求传递函数', type: '状态空间', book: [171], slide: 121,
        prompt: [
          '给定以下模型，求零初态下输入到输出的传递函数。',
          equation(tex`\dot x=\begin{bmatrix}1&1&-1\\4&3&0\\-2&1&10\end{bmatrix}x+
            \begin{bmatrix}0\\0\\4\end{bmatrix}u,\qquad y=\begin{bmatrix}1&0&0\end{bmatrix}x.`),
        ],
        steps: [
          tex`求解 $(sI-A)X=BU$。因为 $y=x_1$，只取解向量第一行。克拉默法中替换第一列为 $B$，再除以 $\det(sI-A)$。`,
          equation(tex`\frac{Y}{U}
            =\frac{\det\begin{bmatrix}0&-1&1\\0&s-3&0\\4&-1&s-10\end{bmatrix}}
            {\det(sI-A)}=\frac{4(3-s)}{s^3-14s^2+37s+20}.`),
        ],
      },
      {
        code: 'P3.31', title: '助力手臂的状态转移矩阵', type: '状态空间', book: [174], supplement: 134,
        prompt: tex`助力手臂把人的作用力 $u$ 转换成施加于负载的力 $y$，简化模型为 $G(s)=30/(s^2+4s+3)$。构造一个状态模型并求 $\Phi(t)$。`,
        steps: [
          tex`因为分子是常数，可以直接令 $x_1=y,\ x_2=\dot y$。此时 $\ddot y=-3y-4\dot y+30u$。`,
          equation(tex`A=\begin{bmatrix}0&1\\-3&-4\end{bmatrix},\quad
            B=\begin{bmatrix}0\\30\end{bmatrix},\quad C=\begin{bmatrix}1&0\end{bmatrix},\quad D=0.`),
          tex`从 $(sI-A)^{-1}$ 取部分分式；共同分母为 $(s+1)(s+3)$，对每个元素作反变换。`,
          equation(tex`\Phi(t)=\frac12\begin{bmatrix}
            3e^{-t}-e^{-3t}&e^{-t}-e^{-3t}\\
            -3e^{-t}+3e^{-3t}&-e^{-t}+3e^{-3t}
          \end{bmatrix}.`),
        ],
      },
      {
        code: 'P3.34', title: '状态转移矩阵只求一个元素', type: '状态空间', book: [175], slide: 121, supplement: 134,
        prompt: tex`给定 $T(s)=6/(s^3+6s^2+11s+6)$。给出一个状态空间模型，并求该模型状态转移矩阵的元素 $\phi_{11}(t)$。`,
        steps: [
          equation(tex`A=\begin{bmatrix}0&1&0\\0&0&1\\-6&-11&-6\end{bmatrix},\
            B=\begin{bmatrix}0\\0\\1\end{bmatrix},\quad C=\begin{bmatrix}6&0&0\end{bmatrix},\quad D=0.`),
          tex`预解矩阵左上角只需要 $sI-A$ 的左上余子式。作部分分式后直接反变换。`,
          equation(tex`[(sI-A)^{-1}]_{11}=\frac{s^2+6s+11}{(s+1)(s+2)(s+3)}
            =\frac3{s+1}-\frac3{s+2}+\frac1{s+3},\qquad
            \phi_{11}=3e^{-t}-3e^{-2t}+e^{-3t}.`),
          tex`这里的数值跟所选状态坐标有关。可设无输入、$x(0)=[1,0,0]^\top$，则 $x_1(t)=\phi_{11}(t)$。`,
        ],
      },
      {
        code: 'AP3.4', title: '山地车的阻尼怎样随颠簸调整', type: '设计分析', book: [176, 177], slide: 121,
        prompt: tex`简化车架质量为 $m$，位移 $y$。它经弹簧 $k_2=1$ 接地，并通过另一支路的串联弹簧 $k_1=2$ 与可调阻尼器 $b$ 接地；串联节点位移为 $q$。对高速遇到的大冲击和低速遇到的小冲击，分别选 $b$，让冲击后的振动小一些。`,
        figure: 'suspension',
        steps: [
          tex`用静平衡点作原点，在串联节点令两元件的力相同，得 $b\dot q=k_1(y-q)$。质量受三个力，取状态 $(y,v,q)$，其中 $v=\dot y$。`,
          equation(tex`\dot y=v,\quad m\dot v=f-k_2y-k_1(y-q),\quad b\dot q=k_1(y-q).`),
          tex`题目需自行选冲击和评价指标。这里取 $m=1$、零初态、$f(t)=F\sin(\pi t/d)$（仅 $0\le t\le d$），比较脉冲结束后 $8\,\mathrm{s}$ 内 $y$ 的均方根。大冲击取 $(F,d)=(3,0.3)$，小冲击取 $(1,2.5)$。`,
          tex`在候选 $b=1,2,2.5,4$ 中，均方根由时域积分得到。大冲击依次约为 $0.160,\ 0.142,\ 0.143,\ 0.153$，选 $b=2$；小冲击依次约为 $0.271,\ 0.204,\ 0.200,\ 0.218$，选 $b=2.5$。数值扫描随车体质量和目标指标改变。`,
          '在线性模型中，如果只增加冲击力幅值而保持其持续时间和波形，所有响应幅值同比例放大。题目中的两类路况可通过持续时间来区分。',
        ],
      },
    ],
    4: [
      {
        code: 'E4.2', title: '音响系统的增益灵敏度与输入侧噪声', type: '反馈分析', book: [221], slide: 24, supplement: 46,
        prompt: tex`音响系统用放大器 $K_1$ 驱动对象 $G(s)\approx K_2$，形成单位负反馈。干扰 $T_d$ 在放大器之后、对象之前以正号加入。求闭环对 $K_2$ 的灵敏度，求 $T_d$ 到 $V_o$ 的传递关系，并说明怎样取 $K_1$ 来减小干扰。`,
        figure: 'audio-loop',
        steps: [
          tex`按框图先写 $V_o=K_2[K_1(V_{\rm in}-V_o)+T_d]$。一次整理可以把参考输入和干扰两条通道同时读出来。`,
          equation(tex`\frac{V_o}{V_{\rm in}}=\frac{K_1 K_2}{1+K_1K_2},\quad
            S_{K_2}^T=\frac{1}{1+K_1K_2},\quad
            \frac{V_o}{T_d}=\frac{K_2}{1+K_1K_2}.`),
          tex`在题设正增益、静态对象模型中，增大 $K_1$ 使后两项减小。这里干扰经过对象 $K_2$，所以它到输出的分子是 $K_2$。`,
        ],
      },
      {
        code: 'E4.3', title: '果实采摘机械臂的定位误差', type: '反馈分析', book: [221, 222], slide: 24,
        prompt: tex`摄像机定位果实，机械臂跟随位置信息。简化为单位负反馈，前向对象 $G(s)=K/(s+5)^2$。对于幅值 $A$ 的阶跃指令，求稳态误差，并举一种可能的干扰。`,
        steps: [
          tex`采用 $E=R-Y$，则 $E/R=1/(1+G)$。在闭环稳定时，由终值定理可直接取 $s=0$。`,
          equation(tex`e_{\rm ss}=\lim_{s\to0}s\,\frac{A/s}{1+K/(s+5)^2}
            =\frac{A}{1+K/25}.`),
          '例如风吹枝条使果实在定位后发生位移，造成参考位置变化；机械臂被枝条碰触会引入外力扰动；摄像机受反光则可能让位置测量出现偏差。画框图时可分别标在对应入口。',
        ],
      },
      {
        code: 'E4.5', title: '同一个参数同时出现在分子和分母', type: '灵敏度', book: [222], slide: 24, supplement: 46,
        prompt: tex`闭环 $T(s)=(s^2+ps+10)/(s^3+2ps^2+4s+3-p)$，且 $p\gt0$。求 $T$ 对 $p$ 的归一化灵敏度，以及阶跃输入的稳态跟踪误差随 $p$ 的变化。`,
        steps: [
          tex`设分子与分母分别为 $N,D$。由 $S_p^T=(p/T)\partial T/\partial p$，求导时两项都要记入。`,
          equation(tex`S_p^T=\frac{ps}{s^2+ps+10}
            -\frac{p(2s^2-1)}{s^3+2ps^2+4s+3-p}.`),
          tex`三阶 Routh 条件给出 $3-p\gt0$、$8p\gt3-p$，与 $p\gt0$ 合起来即 $1/3\lt p\lt3$。单位阶跃且闭环稳定时，$e_{\rm ss}=1-T(0)=1-10/(3-p)$。幅值为 $A$ 时乘 $A$。`,
        ],
      },
      {
        code: 'E4.6', title: 'Ⅰ 型系统的斜坡误差与增益选择', type: '稳态误差', book: [222], slide: 24, supplement: 46,
        prompt: tex`单位负反馈开环 $L(s)=10K/[s(s+b)]$。求单位斜坡的稳态误差与 $K,b$ 的关系，并找使该误差小于 $0.1$ 的参数范围。`,
        steps: [
          tex`单位负反馈下 $E=R/(1+L)$。单位斜坡 $R=1/s^2$，速度误差常数为 $K_v=\lim_{s\to0}sL=10K/b$。`,
          equation(tex`e_{\rm ss}=\frac{1}{K_v}=\frac{b}{10K},\qquad
            0<b<K.`),
          tex`用闭环特征多项式 $s^2+bs+10K$ 核对，$b,K$ 均正时稳定。若斜坡斜率为 $a$，误差为 $a/K_v$。`,
        ],
      },
      {
        code: 'E4.9', title: '潜艇深度双反馈与扰动误差', type: '框图分析', book: [223], slide: 64, supplement: 64,
        prompt: tex`从左到右，参考 $R$ 先乘 $K$，减去测量值 $KY$ 得 $E$；再减去 $K_2Y$，经发动机增益 $K_1$；负载扰动 $T_d$ 在积分器 $1/s$ 前被减去，输出深度 $Y$。求 $T=Y/R$、对 $K_1$ 和 $K$ 的灵敏度、单位阶跃干扰导致的稳态 $E$。当 $K=K_2=1$、$1\lt K_1\lt10$，求单位阶跃指令的响应及如何得到最快响应。`,
        figure: 'nested-depth',
        steps: [
          tex`从积分器输入写 $sY=K_1[K(R-Y)-K_2Y]-T_d$。令 $\Delta=s+K_1(K+K_2)$，这条式子直接给出两条输入通道。`,
          equation(tex`T=\frac{KK_1}{\Delta},\quad S_{K_1}^T=\frac{s}{\Delta},\quad
            S_{K}^T=\frac{s+K_1K_2}{\Delta},\quad \frac{Y}{T_d}=-\frac1{\Delta}.`),
          tex`在 $R=0$ 时，图上第一个比较点 $E=-KY$。对单位阶跃扰动，$y_{\rm ss}=-1/[K_1(K+K_2)]$，故 $e_{\rm ss}=K/[K_1(K+K_2)]$。`,
          tex`令 $K=K_2=1$、$T_d=0$，得 $y(t)=(1-e^{-2K_1t})/2$。时间常数 $1/(2K_1)$ 随 $K_1$ 上升而缩短。在题设严格开区间内，可把 $K_1$ 取接近 $10$（例如 $9.9$），最快的极限对应 $K_1\to10^-$。`,
        ],
      },
      {
        code: 'E4.11', title: '非单位反馈下，误差要在哪儿量', type: '框图分析', book: [223, 224], slide: 64, supplement: 64,
        prompt: tex`负反馈系统的 $G=K/(s+10)$、$H=14/[(s+2)(s+3)]$，扰动 $T_d$ 在对象输出端以正号相加。求 $Y/R$、单位阶跃参考引起的跟踪误差 $E=R-Y$ 及终值、$Y/T_d$ 和单位阶跃扰动引起的稳态误差，并求对 $K$ 的灵敏度。`,
        figure: 'output-disturbance',
        steps: [
          tex`写 $Y=G(R-HY)+T_d$。令 $Q=(s+10)(s+2)(s+3)$、$\Delta=Q+14K$。`,
          equation(tex`\frac YR=\frac{K(s+2)(s+3)}{\Delta},\qquad
            \frac{Y}{T_d}=\frac{Q}{\Delta},\qquad S_K^T=\frac{Q}{\Delta}.`),
          tex`零扰动、单位阶跃参考时，$E(s)=[1-T(s)]/s$，所以稳定时 $e_{\rm ss}=1-6K/(60+14K)=(60+8K)/(60+14K)$。`,
          tex`零参考、单位阶跃扰动时，$E=-Y$，故 $y_{\rm ss}=60/(60+14K)$，跟踪误差为 $-60/(60+14K)$。框图比较点的 $R-HY$ 是另一个信号，题目指定的误差是 $R-Y$。`,
        ],
      },
      {
        code: 'E4.12', title: '测量噪声在传感器之前加入', type: '框图分析', book: [224], slide: 64, supplement: 64,
        prompt: tex`前向控制器 $G_c=K_1$、对象 $G=100/(s+100)$。噪声 $N$ 与 $Y$ 相加后经过传感器 $H=K_2/(s+5)$，再负反馈。分别求 $Y/R$ 和 $Y/N$，以及单位阶跃参考、单位阶跃噪声各自产生的稳态跟踪误差 $R-Y$。怎样选 $K_1,K_2$ 来同时顾及跟踪和抗测量噪声？`,
        figure: 'noise-before-sensor',
        steps: [
          tex`由 $Y=G_cG[R-H(Y+N)]$ 得共同分母 $\Delta=(s+100)(s+5)+100K_1K_2$。注意 $N$ 要乘 $H$ 后才抵达比较点。`,
          equation(tex`\frac{Y}{R}=\frac{100K_1(s+5)}{\Delta},\quad
            \frac{Y}{N}=-\frac{100K_1K_2}{\Delta}.`),
          tex`在稳定条件下，单独加阶跃参考时，$e_{{\rm ss},R}=1-5K_1/(5+K_1K_2)$；单独加阶跃噪声时，$e_{{\rm ss},N}=K_1K_2/(5+K_1K_2)$。两项均以 $R-Y$ 计算。`,
          tex`可先使 $e_{{\rm ss},R}=0$，得到 $K_1=5/(5-K_2)$，再令 $0\lt K_2\ll5$，于是 $e_{{\rm ss},N}=K_2/5$ 也小。这个选择针对题设两项静态指标。`,
        ],
      },
      {
        code: 'P4.6', title: '汽车巡航在恒定负载下的速度', type: '框图分析', book: [227, 228], slide: 144, supplement: 144,
        prompt: tex`速度单位负反馈下，油门控制器 $G_1=K_1/(\tau_1s+1)$，发动机和车体 $G=K_e/(\tau_es+1)$，其中 $\tau_e=20\,\mathrm{s}$、$K_e$ 在 $10$ 至 $1000$ 之间。负载转矩 $\Delta T_d$ 经 $K_g$ 从发动机输入中减去。求闭环对 $K_e$ 的灵敏度及负载到速度 $V$ 的传递关系。取 $R=30/s$、$K_eK_1\gg1$、$K_g/K_1=2$、$\Delta T_d=\Delta d/s$，问多大的恒定负载可使稳态速度降为零。`,
        figure: 'cruise-load',
        steps: [
          tex`由 $V=G[G_1(R-V)-K_g\Delta T_d]$ 得 $T=G_1G/(1+G_1G)$。由于 $G$ 正比于 $K_e$，可直接用环路灵敏度。`,
          equation(tex`S_{K_e}^{T}=\frac{1}{1+G_1G},\qquad
            \frac{V}{\Delta T_d}=-\frac{K_gG}{1+G_1G}.`),
          equation(tex`v_{\rm ss}=\frac{30K_1K_e-K_eK_g\Delta d}{1+K_1K_e}
            \approx30-\frac{K_g}{K_1}\Delta d.`),
          tex`令分子为零，得 $\Delta d=30K_1/K_g=15$（按模型单位）。增大 $K_e$ 会共同放大两项的裸增益，静态的失速阈值由它们的比例决定。`,
        ],
      },
      {
        code: 'P4.7', title: '机器人关节的负载扰动与速度反馈', type: '框图分析', book: [228], slide: 144, supplement: 144,
        prompt: tex`机器人关节的控制器是 $k_1$，对象 $G_2=k_2/[s(\tau s+1)]$，反馈块 $H=k_3+k_4s$。阶跃负载转矩 $T_d=D/s$ 从对象输入中减去。在 $R=0$ 时分析负载对 $Y$ 的影响，求闭环对 $k_2$ 的灵敏度，并在 $R=1/s,T_d=0$ 时求稳态跟踪误差。`,
        figure: 'joint-load',
        steps: [
          tex`写 $Y=G_2[k_1(R-HY)-T_d]$。令 $\Delta=s(\tau s+1)+k_1k_2(k_3+k_4s)$。`,
          equation(tex`\frac{Y}{T_d}=-\frac{k_2}{\Delta},\quad T=\frac{k_1k_2}{\Delta},\quad
            S_{k_2}^T=\frac{s(\tau s+1)}{\Delta}.`),
          tex`在稳定且 $k_3\ne0$ 时，阶跃负载使关节产生 $-D/(k_1k_3)$ 的静态偏移。零负载、阶跃指令下，$y_{\rm ss}=1/k_3$，所以 $e_{\rm ss}=1-1/k_3$。若所求信号是比较点输出 $R-HY$，其稳态值为 $0$。`,
        ],
      },
      {
        code: 'P4.14', title: '速度环对极点参数的灵敏度', type: '灵敏度', book: [231], slide: 144, supplement: 144,
        prompt: tex`教材飞行器速度模型的前向块为 $G(s)=10(s+4)/[s(s+a)(s+1)]$，构成单位负反馈。求闭环 $T=Y/R$ 对参数 $a$ 的归一化灵敏度。`,
        steps: [
          tex`闭环分子与 $a$ 无关；闭环分母 $\Delta=s(s+a)(s+1)+10(s+4)$ 对 $a$ 的导数为 $s(s+1)$。`,
          equation(tex`S_a^T=\frac{a}{T}\frac{\partial T}{\partial a}
            =-\frac{as(s+1)}{\Delta}
            =-\frac{a}{s+a}\frac1{1+G}.`),
          '最后一式也可由链式法则得到。第一因子来自对象本身改变，第二因子来自负反馈。',
        ],
      },
    ],
    5: [
      {
        code: 'E5.10', title: '把阶跃规格画成极点允许区域', type: '极点区域', book: [289], slide: 68,
        prompt: tex`标准二阶闭环对阶跃的超调量须不超过 $5\%$，按 $2\%$ 准则的调节时间须小于 $4\,\mathrm{s}$，峰值时间须小于 $1\,\mathrm{s}$。在复平面上画出满足设计指标的极点范围。`,
        steps: [
          tex`设极点为 $-\sigma\pm j\omega_d$。超调量比例 $M_p=\exp(-\pi\sigma/\omega_d)\le 0.05$ 意味着 $\zeta\ge0.6901$。从负实轴量，极点应落在约 $46.4^\circ$ 的扇区内。`,
          tex`教材近似 $t_s\simeq4/\sigma$ 给出 $\sigma\gt1$。$t_p=\pi/\omega_d\lt1$ 给出 $\omega_d\gt\pi$。两条水平边界分别位于 $+\pi,-\pi$。`,
          equation(tex`\sigma>1,\qquad \pi<|\operatorname{Im}p|\le
            \frac{\pi\sigma}{\ln20},\qquad \operatorname{Re}p=-\sigma.`),
          '取三个区域的交集，并选关于实轴对称的一对极点。对靠近调节时间边界的候选点，可以再用阶跃曲线核查最后一次越出容差带的时间。',
        ],
        answerFigures: ['pole-specification'],
      },
      {
        code: 'P5.22', title: '带零点的二阶系统怎样求首峰', type: '时域计算', book: [296], slide: 68,
        prompt: tex`非单位负反馈的前向块 $G_cG=2/(s+0.2K)$、反馈块 $H=2/(2s+\tau)$。令 $\tau=2.43$，选 $K$ 使单位阶跃稳态跟踪误差为零，然后求该响应的超调量和峰值时间。`,
        figure: 'second-order-zero',
        steps: [
          equation(tex`T(s)=\frac{2(2s+\tau)}{(s+0.2K)(2s+\tau)+4},
            \qquad T(0)=1\ \Longrightarrow\ K=10-\frac{20}{\tau}\approx1.76955.`),
          tex`闭环分母归一化后极点为 $-\sigma\pm j\omega_d$，$\sigma\simeq0.78445,\ \omega_d\simeq1.34708$。分子有零点，先把 $T(s)/s$ 展成时域式。用 $y(0)=0,\ \dot y(0^+)=2$ 定系数。`,
          equation(tex`y(t)=1+e^{-\sigma t}\left[-\cos(\omega_dt)+
            B\sin(\omega_dt)\right],\qquad B=\frac{2-\sigma}{\omega_d}\simeq0.90235.`),
          tex`对 $y(t)$ 求导，解 $2\cos(\omega_dt)+(\omega_d-\sigma B)\sin(\omega_dt)=0$ 的第一个正根，得 $t_p\simeq1.39572\,\mathrm{s}$。代回得 $y(t_p)\simeq1.38944$，故超调量约 $38.94\%$。`,
        ],
        answerFigures: ['zero-step'],
      },
    ],
    11: [
      {
        code: 'E11.12', title: '从状态方程得到单位阶跃响应', type: '时域计算', book: [704], slide: 84,
        prompt: [
          '下面的单输入单输出模型初态为零。求输入到输出的传递函数，并求单位阶跃输入下的时间响应。',
          equation(tex`A=\begin{bmatrix}0&1\\-6&-5\end{bmatrix},\
            B=\begin{bmatrix}0\\6\end{bmatrix},\quad C=\begin{bmatrix}1&0\end{bmatrix},
            \quad D=0.`),
        ],
        steps: [
          tex`状态关系给出 $x_2=\dot x_1$，输出 $y=x_1$，故 $\ddot y+5\dot y+6y=6u$。零初态变换后除以 $U$。`,
          equation(tex`G(s)=\frac6{(s+2)(s+3)},\quad
            Y(s)=\frac1s-\frac3{s+2}+\frac2{s+3}.`),
          tex`反变换得 $y(t)=1-3e^{-2t}+2e^{-3t}$。零时刻代入得 $0$，稳态为 $1$。$\dot y(t)=6(e^{-2t}-e^{-3t})$ 对 $t>0$ 为正，所以响应单调。`,
        ],
        answerFigures: ['state-step'],
      },
      {
        code: 'P11.11', title: '同时满足超调、调节时间和零静差', type: '状态反馈', book: [705], slide: 84,
        prompt: [
          tex`对下面的模型采用 $u=-Kx+\alpha r$。设计 $K,\alpha$，让单位阶跃响应超调约 $1\%$，按 $2\%$ 准则的调节时间小于 $1\,\mathrm{s}$，且稳态误差为零。`,
          equation(tex`A=\begin{bmatrix}-5&-2\\2&0\end{bmatrix},\
            B=\begin{bmatrix}0.5\\0\end{bmatrix},\quad C=\begin{bmatrix}0&1\end{bmatrix},
            \quad D=0.`),
        ],
        figure: 'full-state-feedback',
        steps: [
          tex`设 $K=[k_1,k_2]$。计算 $A-BK$ 后消去 $X_1$，可写出参考通道，常数项记作 $\omega_n^2$。`,
          equation(tex`\frac{Y}{R}
            =\frac{\alpha}{s^2+(5+k_1/2)s+(4+k_2)}.`),
          tex`令极点为 $-\sigma\pm j\omega_d$，选 $\sigma=4.7$、$\omega_d=\pi\sigma/\ln100\simeq3.2063$，超调比例即 $e^{-\pi\sigma/\omega_d}=0.01$。阶跃误差包络 $\sqrt{\sigma^2+\omega_d^2}\,e^{-\sigma t}/\omega_d$ 在约 $0.955\,\mathrm{s}$ 时已降到 $2\%$。`,
          tex`比较 $(s+\sigma)^2+\omega_d^2$ 的系数，得 $K\simeq[8.8,28.3703]$。令 $\alpha=4+k_2\simeq32.3703$，使 $T(0)=1$。`,
        ],
      },
      {
        code: 'P11.13', title: '先定速度误差常数，再配置状态反馈极点', type: '状态反馈', book: [705, 706], slide: 84,
        prompt: tex`对象为 $G(s)=K/[s(s+70)]$。选状态并用 $-k_1x_1-k_2x_2$ 作状态反馈。按题设使对象的速度误差常数 $K_v=35$，闭环阻尼比为 $1/\sqrt2$（约 $4\%$ 超调），按 $2\%$ 准则调节时间为 $0.11\,\mathrm{s}$。求增益。`,
        steps: [
          tex`按 $K_v=\lim_{s\to0}sG(s)=K/70$，先取对象增益 $K=2450$。令 $x_1=y,\ x_2=\dot y$，得 $\dot x_1=x_2$、$\dot x_2=-70x_2+2450u$。`,
          equation(tex`q(s)=s^2+(70+2450k_2)s+2450k_1.`),
          tex`用教材近似 $t_s\simeq4/\sigma$，得 $\sigma\simeq36.36$；因 $\zeta=1/\sqrt2$，$\omega_d=\sigma$。比较 $q(s)=s^2+2\sigma s+2\sigma^2$ 的系数，得 $k_1\simeq1.0795,\ k_2\simeq0.001113$.`,
          tex`若严格按最后一次穿过 $2\%$ 容差带来配参，可把阶跃通道归一化（参考项取 $k_1r$）。令 $x=\sigma t$，最后一次越界满足 $e^{-x}(\cos x+\sin x)=-0.02$，根为 $x\simeq4.21618$。取 $\sigma=4.21618/0.11$，比较系数给出 $k_1\simeq1.1993,\ k_2\simeq0.002718$。`,
        ],
      },
    ],
  };
})();
