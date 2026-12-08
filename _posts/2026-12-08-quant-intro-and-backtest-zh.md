---
layout: post
title: "量化研究（QR）入门指南：从信号到仓位，科班到底在做什么"
date: 2026-12-08 08:00:00 +0800
lang: zh-CN
description: "写给做过一点量化、但不是金融科班出身的开发者：量化到底在赚哪几种钱，QR 怎么把一个弱信号变成可交易的仓位，单因子体检看什么，以及回测最容易骗人的四道暗坑。"
categories: life
---

<style>
  .q-fig { margin: 34px 0; font-family: var(--sans); }
  .q-fig svg { width: 100%; height: auto; display: block; font-family: var(--sans); }
  .q-panels { display: flex; flex-wrap: wrap; gap: 18px; }
  .q-panels svg { flex: 1 1 280px; min-width: 0; }
  .q-fig .box { fill: var(--bg); stroke: var(--line); stroke-width: 1.4; }
  .q-fig .box-wash { fill: var(--wash); stroke: var(--line); }
  .q-fig .card { fill: var(--wash); stroke: var(--line); stroke-width: 1.3; }
  .q-fig .card-clay { stroke: var(--clay); }
  .q-fig .card-olive { stroke: var(--olive); }
  .q-fig .card-sky { stroke: var(--sky); }
  .q-fig .zone-sky { fill: color-mix(in srgb, var(--sky) 6%, var(--bg)); stroke: var(--sky); stroke-width: 1.3; }
  .q-fig .zone-olive { fill: color-mix(in srgb, var(--olive) 6%, var(--bg)); stroke: var(--olive); stroke-width: 1.3; }
  .q-fig .zone-clay { fill: color-mix(in srgb, var(--clay) 5%, var(--bg)); stroke: var(--clay); stroke-width: 1.3; }
  .q-fig .pill { fill: var(--bg); stroke: var(--line); stroke-width: 1.2; }
  .q-fig .pill-out { fill: color-mix(in srgb, var(--olive) 10%, var(--bg)); stroke: var(--olive); stroke-width: 1.2; }
  .q-fig .edge { stroke: var(--muted); stroke-width: 1.5; fill: none; }
  .q-fig .axis { stroke: var(--fg); stroke-width: 1; fill: none; }
  .q-fig .grid { stroke: var(--line); stroke-width: 1; fill: none; }
  .q-fig text { fill: var(--fg); paint-order: stroke; stroke: var(--bg); stroke-width: 3px; stroke-linejoin: round; }
  .q-fig .c-title { font-size: 14px; font-weight: 600; }
  .q-fig .c-sub { font-size: 12px; fill: var(--muted); }
  .q-fig .b-title { font-size: 13px; font-weight: 600; }
  .q-fig .b-sub { font-size: 11.5px; fill: var(--muted); }
  .q-fig .title { font-size: 13px; font-weight: 600; }
  .q-fig .lbl { font-size: 11.5px; font-weight: 600; }
  .q-fig .mono-s { font-family: var(--mono); font-size: 11.5px; }
  .q-fig .tiny { font-size: 10.8px; }
  .q-fig .t-clay { fill: var(--clay); }
  .q-fig .t-olive { fill: var(--olive); }
  .q-fig .t-sky { fill: var(--sky); }
  .q-fig .t-muted { fill: var(--muted); }
</style>

我之前断断续续做过一些量化，写过回测、跑过策略，但总觉得自己不是金融或统计科班出身，脑子里缺一张完整的地图——看懂了单个指标，却不确定正规量化团队平时到底怎么串起整套研究。

最近读到 Datawhale《Hello-Agents》里讲 RL 环境的 [Extra14](https://github.com/datawhalechina/hello-agents/blob/main/Extra-Chapter/Extra14-Agent-RL环境入门与合成实战.md)，很喜欢它那种大白话配简图的写法：先讲直觉，再落术语，不靠公式吓人。于是顺着这种表达方式，让大模型帮忙一起整理了两篇量化入门科普。这一篇写 **QR（Quantitative Researcher，量化研究员）**，讲策略是怎么做出来的；配套的另一篇写 [QD（量化开发）](/blog/2026/quant-dev-systems-guide-zh/)，讲交易系统是怎么搭起来的。

## 量化到底在赚哪几种钱

没进过圈子之前，很容易把量化想成一件事：拿机器学习模型去猜某只股票明天是涨是跌。

真正在市场里跑的量化策略，按持仓时间和利润来源，大致分成三条完全不同的赛道。它们的盈利逻辑、资金容量，甚至对人和机器的要求都不太一样。

<figure class="q-fig" markdown="0" role="img" aria-label="量化策略按持仓周期分成三条赛道：秒到分钟的高频做市与套利赚买卖价差，天到周的截面多因子赚相对强弱的大数定律，周到月的 CTA 与宏观赚资产趋势与风险溢价。">
<svg viewBox="0 0 700 226" xmlns="http://www.w3.org/2000/svg">
  <line x1="26" y1="32" x2="674" y2="32" stroke="var(--fg)" stroke-width="1.2"/>
  <polygon points="674,32 666,28 666,36" fill="var(--fg)"/>
  <circle cx="118" cy="32" r="4" fill="var(--clay)"/>
  <circle cx="350" cy="32" r="4" fill="var(--olive)"/>
  <circle cx="582" cy="32" r="4" fill="var(--sky)"/>
  <text class="tiny t-muted" x="118" y="18" text-anchor="middle">微秒 — 分钟</text>
  <text class="tiny t-muted" x="350" y="18" text-anchor="middle">天 — 周</text>
  <text class="tiny t-muted" x="582" y="18" text-anchor="middle">周 — 月</text>
  <rect class="card card-clay" x="18" y="54" width="202" height="156" rx="8"/>
  <text class="c-title t-clay" x="34" y="82">高频做市 / 套利</text>
  <text class="c-sub" x="34" y="106">赚什么：买卖价差、短暂错价</text>
  <text class="c-sub" x="34" y="128">怎么赢：速度与盘口微结构</text>
  <text class="c-sub" x="34" y="150">资金容量：较小（偏自营）</text>
  <text class="tiny t-clay" x="34" y="188">更依赖 QD 基础设施</text>
  <rect class="card card-olive" x="249" y="54" width="202" height="156" rx="8"/>
  <text class="c-title t-olive" x="265" y="82">股票多因子 / 统计套利</text>
  <text class="c-sub" x="265" y="106">赚什么：截面上谁跑赢谁</text>
  <text class="c-sub" x="265" y="128">怎么赢：广度 + 弱信号叠加</text>
  <text class="c-sub" x="265" y="150">资金容量：大（主流对冲基金）</text>
  <text class="tiny t-olive" x="265" y="188">QR 招聘与研究的绝对主战场</text>
  <rect class="card card-sky" x="480" y="54" width="202" height="156" rx="8"/>
  <text class="c-title t-sky" x="496" y="82">CTA 趋势 / 宏观择时</text>
  <text class="c-sub" x="496" y="106">赚什么：大类资产趋势与溢价</text>
  <text class="c-sub" x="496" y="128">怎么赢：跨品种分散与风控</text>
  <text class="c-sub" x="496" y="150">资金容量：极大（期货/外汇）</text>
  <text class="tiny t-sky" x="496" y="188">押注次数少，更看周期适应</text>
</svg>
<figcaption>图 1　量化不是一种打法，按持仓周期和利润来源可以粗分成三条赛道。后文以最常见、也最能体现科班体系的“股票多因子”为主线。</figcaption>
</figure>

最左边是**高频做市和套利**，持仓从几微秒到几分钟。做市商同时在买盘和卖盘挂单，赚的是买卖价差（Spread）以及交易所给流动性的返佣；套利者盯的是同一标的在不同交易所或现货期货之间的短暂价差。这条赛道拼的更多是工程速度和盘口微结构，资金容量有限，大多是自营盘。

最右边是**CTA 趋势和宏观择时**，持仓按周或月算，主要做商品期货、股指期货、外汇和国债。它不挑个股，而是押大类资产的趋势延续、期限结构或者宏观周期。因为标的少、调仓慢，一年真正独立的下注次数不多，更考验跨资产分散和回撤忍耐力。

正中间是**股票多因子和统计套利**，持仓通常在几天到几周。它不太去赌明天大盘涨还是跌，而是每天给市场里几百上千只股票打分排序，做多排在前面的，同时用股指期货对冲大盘（或者直接做空排在后面的），赚的是“买的那组比卖的那组多涨一点点”的相对收益。这条赛道资金容量大，也是绝大多数公募私募量化基金里 QR 的主战场，后文主要顺着它往下讲。

## QR 的流水线：把一个想法变成仓位

非科班写策略，最常见的套路是“算一个指标 → 买排名前 5 的股票 → 等权持有”。到了科班手里，从信号到最终持仓，中间通常隔着四个明确的步骤。

<figure class="q-fig" markdown="0" role="img" aria-label="科班量化研究流水线：原始信号先通过行业和市值中性化剥离大盘与风格噪音，得到纯 Alpha；再和风险模型、交易成本模型一起送进组合优化器，算出最终持仓权重。">
<svg viewBox="0 0 700 242" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="q-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--muted)"/>
    </marker>
    <marker id="q-arr-o" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--olive)"/>
    </marker>
  </defs>
  <rect class="box" x="14" y="28" width="128" height="68" rx="8"/>
  <text class="b-title" x="78" y="55" text-anchor="middle">原始因子打分</text>
  <text class="b-sub" x="78" y="76" text-anchor="middle">混着市值与行业偏置</text>
  <line class="edge" x1="142" y1="62" x2="174" y2="62" marker-end="url(#q-arr)"/>
  <rect class="box box-wash" x="180" y="28" width="144" height="68" rx="8"/>
  <text class="b-title" x="252" y="55" text-anchor="middle">中性化处理</text>
  <text class="b-sub" x="252" y="76" text-anchor="middle">回归剥掉大盘/行业/市值</text>
  <line class="edge" x1="324" y1="62" x2="356" y2="62" marker-end="url(#q-arr-o)"/>
  <rect class="box card-olive" x="362" y="28" width="152" height="178" rx="10"/>
  <text class="b-title t-olive" x="438" y="64" text-anchor="middle">组合优化器</text>
  <text class="b-sub" x="438" y="92" text-anchor="middle">最大化：</text>
  <text class="mono-s" x="438" y="114" text-anchor="middle">预期 Alpha</text>
  <text class="mono-s t-clay" x="438" y="136" text-anchor="middle">− λ · 组合方差</text>
  <text class="mono-s t-clay" x="438" y="158" text-anchor="middle">− 换手交易成本</text>
  <text class="tiny t-muted" x="438" y="186" text-anchor="middle">满足单票/行业上限</text>
  <rect class="box" x="180" y="112" width="144" height="42" rx="7"/>
  <text class="b-sub" x="252" y="137" text-anchor="middle">风险模型（协方差矩阵）</text>
  <line class="edge" x1="324" y1="133" x2="356" y2="133" marker-end="url(#q-arr)"/>
  <rect class="box" x="180" y="164" width="144" height="42" rx="7"/>
  <text class="b-sub" x="252" y="189" text-anchor="middle">成本模型（滑点与冲击）</text>
  <line class="edge" x1="324" y1="185" x2="356" y2="185" marker-end="url(#q-arr)"/>
  <line class="edge" x1="514" y1="117" x2="548" y2="117" marker-end="url(#q-arr-o)"/>
  <rect class="box card-sky" x="554" y="75" width="132" height="84" rx="8"/>
  <text class="b-title t-sky" x="620" y="109" text-anchor="middle">目标持仓权重</text>
  <text class="b-sub" x="620" y="131" text-anchor="middle">交由 QD 拆单执行</text>
</svg>
<figcaption>图 2　科班多因子不是“挑分数最高的几只票满仓买入”，而是把纯 Alpha、风险模型和交易成本放进同一个优化目标里求平衡。</figcaption>
</figure>

第一步是拿到**原始因子打分**。所谓因子（Factor），本质上就是机器学习里的特征（Feature）：用来给每只股票排个高低。它可能来自量价（比如过去 20 天的动量、成交量异动），可能来自基本面（估值、盈利增速），也可能来自另类数据（研报情绪、订单流）。

第二步很关键，叫**中性化（Neutralization）**。假设你写了一个“买最近波动率低的股票”的因子，直接拿去选股，结果买进去的全是银行和公用事业。过了一年你赚了钱，其实只是因为那一年银行股走强，跟你选股没太大关系。

科班的做法是在每天的股票截面上，拿你的原始打分对市值和各行业哑变量做一次线性回归，把拟合出来的部分减掉，**只留残差**。这样剩下的打分，才代表“在同样规模、同一个行业里，你觉得哪只股票比同行更强”。同时，如果你不想赌大盘涨跌，就做多选出来的股票、卖空等额的股指期货，把大盘的涨跌（叫 **Beta**）剥出去，剩下那部分相对超额才叫 **Alpha**。

第三步是把纯 Alpha 送进**组合优化器（Portfolio Optimizer）**。科班不会简单把排名前几的股票买满，因为还有两件事必须同时权衡：

- **风险模型（Risk Model）**：股票不是各自独立波动的，同一行业或同一风格的票会同涨同跌。风险模型会估计所有股票之间的协方差矩阵（最出名的是 Barra 风格因子模型，把风险拆成市值、动量、波动率、流动性等几十个共同因子），帮你压住整体波动。
- **交易成本模型（Cost Model）**：调仓要交佣金、印花税，大资金买卖还会把盘口价格买高、卖低（滑点与冲击成本）。如果一只股票的新打分只比老持仓高一点点，换仓赚的钱还不够交过路费，优化器就会按住不动。

把这三项写进同一个目标函数——“最大化预期 Alpha，减去风险惩罚，再减去换手交易成本”，加上单票权重上限、行业偏离上限等约束，解出来的才是今天真正要交出去的目标仓位。

## 怎么判断一个信号真有用，还是蒙的

新手验证想法，习惯直接写完整个买卖逻辑、拉一条净值曲线出来看年化收益率。这样有个问题：最终净值混着大盘行情、运气、持仓集中度和交易规则，很难看清“信号本身到底有没有预测力”。

科班拿到一个新因子，在建组合之前，通常会先做三项**单因子体检**。

第一项看 **IC（Information Coefficient，信息系数）**。做法简单到不能再简单：每天把你对所有股票的打分，和它们下一期的真实涨跌幅算一个相关系数。为了不被一两只极端暴涨暴跌的票带偏，平时更常用排名相关性，叫 **Rank IC**（就是 Spearman 相关系数）。

做惯了深度学习的人，第一次听到股票因子的真实 IC 往往会吓一跳：**日频或周频单因子的 Rank IC 均值能稳定做到 0.02 到 0.05，就已经很值钱了。** 0.02 的相关性在视觉或 NLP 里几乎等于纯噪音，为什么在量化里能赚钱？

答案藏在量化界最著名的一条经验公式里——Grinold 提出的**主动管理基本定律**：

$$\text{IR} \approx \text{IC} \times \sqrt{\text{BR}}$$

这里的 **IR（信息比率）** 是超额收益除以超额波动，用来衡量赚钱稳不稳；**BR（广度，Breadth）** 是你一年里做的独立预测次数。单次预测胜率只比抛硬币高 1%–2% 没关系，只要每天能在几百只股票上分散下注，一年累积成千上万次独立判断，大数定律就会把微弱的优势叠成可观的夏普比率。这也是为什么多因子策略偏爱“小仓位买几百只票”，而不是重仓押两只。

除了看 IC 均值，还要看 **ICIR**（IC 均值除以 IC 的标准差），用来衡量这个因子是天天稳定有效，还是只靠某两个月瞎蒙的。

第二项看**分组单调性**。每天按你的因子打分，把所有股票从低到高切成 5 组或 10 组，分别统计每组的累计表现。好因子画出来应该像一把整齐散开的折扇：最高分组（Q5）跑在最上面，Q4、Q3、Q2 依次排开，最低分组（Q1）垫底。如果中间几组缠在一起，只有最极端那几只票撑起收益，八成是碰上了偶然事件。

第三项看**因子衰减（IC Decay）**。把今天的打分分别和 1 天后、3 天后、5 天后、20 天后的收益算 IC。量价类的短周期信号往往三五天就衰减光了，必须高频调仓，交易成本高；基本面或中期趋势类信号衰减慢，可以周频甚至月频换仓，资金容量大得多。

<figure class="q-fig" markdown="0" role="img" aria-label="单因子体检双面板。左图：日均 Rank IC 仅 0.02 的因子，在 100 只股票上分 5 组跑 3 年，五条曲线从 Q1 到 Q5 严格单调散开。右图：快信号与慢信号的预测相关性随持有天数衰减的速度对比。">
<div class="q-panels">
<svg viewBox="0 0 345 268" xmlns="http://www.w3.org/2000/svg">
  <text class="title" x="44" y="22">5 分组单调性（日均 Rank IC = 0.02）</text>
  <line class="grid" x1="44" y1="198.7" x2="324" y2="198.7"/>
  <line class="grid" x1="44" y1="148.2" x2="324" y2="148.2"/>
  <line class="grid" x1="44" y1="97.6" x2="324" y2="97.6"/>
  <path class="axis" d="M44 42 V224 H324"/>
  <text class="tiny t-muted" x="38" y="101.1" text-anchor="end">2.0x</text>
  <text class="tiny t-muted" x="38" y="151.7" text-anchor="end">1.5x</text>
  <text class="tiny t-muted" x="38" y="202.2" text-anchor="end">1.0x</text>
  <text class="tiny t-muted" x="44" y="242" text-anchor="middle">第1年</text>
  <text class="tiny t-muted" x="184" y="242" text-anchor="middle">第2年</text>
  <text class="tiny t-muted" x="324" y="242" text-anchor="end">第3年</text>
  <path d="M44.0,198.7 L47.7,198.4 L51.4,195.0 L55.1,190.9 L58.7,187.3 L62.4,183.8 L66.1,184.9 L69.8,182.4 L73.5,172.4 L77.2,170.4 L80.8,168.2 L84.5,170.9 L88.2,175.0 L91.9,173.9 L95.6,171.7 L99.3,171.8 L102.9,170.6 L106.6,166.3 L110.3,170.9 L114.0,170.0 L117.7,176.0 L121.4,181.2 L125.1,178.4 L128.7,181.8 L132.4,177.5 L136.1,183.1 L139.8,184.1 L143.5,181.2 L147.2,180.2 L150.8,179.5 L154.5,186.2 L158.2,183.4 L161.9,188.2 L165.6,183.4 L169.3,184.0 L172.9,182.8 L176.6,186.4 L180.3,189.9 L184.0,195.2 L187.7,186.3 L191.4,184.6 L195.1,188.0 L198.7,190.5 L202.4,189.0 L206.1,187.5 L209.8,190.1 L213.5,192.9 L217.2,197.6 L220.8,200.5 L224.5,193.8 L228.2,195.2 L231.9,193.4 L235.6,196.3 L239.3,194.1 L242.9,191.7 L246.6,190.8 L250.3,193.2 L254.0,185.7 L257.7,192.2 L261.4,191.5 L265.1,190.1 L268.7,190.1 L272.4,187.4 L276.1,193.1 L279.8,193.3 L283.5,198.7 L287.2,198.8 L290.8,198.2 L294.5,191.9 L298.2,189.4 L301.9,192.4 L305.6,191.6 L309.3,188.8 L312.9,190.2 L316.6,194.2 L320.3,194.4 L324.0,194.4" fill="none" stroke="var(--clay)" stroke-width="2.0"/><path d="M44.0,198.7 L47.7,196.3 L51.4,194.2 L55.1,190.0 L58.7,189.5 L62.4,187.2 L66.1,188.2 L69.8,186.6 L73.5,178.5 L77.2,175.4 L80.8,171.3 L84.5,170.1 L88.2,174.7 L91.9,172.7 L95.6,170.6 L99.3,170.5 L102.9,170.9 L106.6,168.0 L110.3,168.1 L114.0,164.7 L117.7,169.5 L121.4,174.6 L125.1,174.6 L128.7,179.8 L132.4,170.0 L136.1,170.7 L139.8,168.0 L143.5,163.6 L147.2,167.0 L150.8,169.2 L154.5,172.3 L158.2,169.4 L161.9,172.6 L165.6,163.0 L169.3,163.2 L172.9,155.4 L176.6,158.7 L180.3,162.6 L184.0,167.1 L187.7,157.6 L191.4,152.9 L195.1,160.4 L198.7,164.9 L202.4,162.6 L206.1,161.8 L209.8,165.4 L213.5,168.1 L217.2,171.3 L220.8,176.7 L224.5,171.9 L228.2,176.3 L231.9,176.4 L235.6,176.1 L239.3,173.8 L242.9,171.5 L246.6,169.0 L250.3,170.0 L254.0,161.9 L257.7,169.0 L261.4,169.3 L265.1,167.4 L268.7,165.5 L272.4,166.4 L276.1,174.9 L279.8,172.0 L283.5,178.2 L287.2,178.5 L290.8,179.1 L294.5,178.4 L298.2,176.5 L301.9,180.0 L305.6,180.6 L309.3,180.6 L312.9,182.1 L316.6,186.1 L320.3,183.4 L324.0,183.4" fill="none" stroke="#d49a84" stroke-width="1.5"/><path d="M44.0,198.7 L47.7,197.2 L51.4,196.8 L55.1,193.7 L58.7,192.0 L62.4,189.0 L66.1,189.4 L69.8,188.2 L73.5,181.6 L77.2,181.0 L80.8,177.1 L84.5,174.7 L88.2,176.8 L91.9,174.4 L95.6,168.3 L99.3,170.6 L102.9,167.7 L106.6,170.6 L110.3,168.8 L114.0,168.8 L117.7,175.3 L121.4,180.2 L125.1,181.5 L128.7,187.6 L132.4,182.9 L136.1,183.3 L139.8,179.2 L143.5,173.9 L147.2,175.6 L150.8,173.8 L154.5,179.6 L158.2,178.7 L161.9,181.7 L165.6,174.9 L169.3,173.2 L172.9,170.9 L176.6,177.5 L180.3,180.4 L184.0,183.3 L187.7,177.6 L191.4,177.4 L195.1,179.8 L198.7,181.6 L202.4,178.2 L206.1,173.4 L209.8,176.8 L213.5,177.0 L217.2,177.6 L220.8,181.8 L224.5,176.5 L228.2,176.3 L231.9,174.7 L235.6,176.4 L239.3,175.2 L242.9,167.1 L246.6,163.5 L250.3,165.5 L254.0,156.1 L257.7,161.8 L261.4,163.6 L265.1,163.7 L268.7,159.8 L272.4,161.6 L276.1,169.8 L279.8,169.3 L283.5,171.6 L287.2,168.1 L290.8,167.0 L294.5,163.5 L298.2,156.9 L301.9,159.1 L305.6,155.6 L309.3,154.6 L312.9,157.9 L316.6,161.6 L320.3,155.3 L324.0,155.3" fill="none" stroke="var(--cloud)" stroke-width="1.5"/><path d="M44.0,198.7 L47.7,195.4 L51.4,191.2 L55.1,190.4 L58.7,189.2 L62.4,189.2 L66.1,190.2 L69.8,183.9 L73.5,175.5 L77.2,174.9 L80.8,173.1 L84.5,170.8 L88.2,172.6 L91.9,170.7 L95.6,163.1 L99.3,164.8 L102.9,161.8 L106.6,162.8 L110.3,165.8 L114.0,160.7 L117.7,166.9 L121.4,170.1 L125.1,173.5 L128.7,183.4 L132.4,178.2 L136.1,180.0 L139.8,180.0 L143.5,174.5 L147.2,175.9 L150.8,175.9 L154.5,182.1 L158.2,177.6 L161.9,178.5 L165.6,174.0 L169.3,172.4 L172.9,171.6 L176.6,175.6 L180.3,179.2 L184.0,182.7 L187.7,177.7 L191.4,178.2 L195.1,179.0 L198.7,181.6 L202.4,179.1 L206.1,177.5 L209.8,180.8 L213.5,176.9 L217.2,179.3 L220.8,183.2 L224.5,178.5 L228.2,180.0 L231.9,177.0 L235.6,174.4 L239.3,172.1 L242.9,167.1 L246.6,165.1 L250.3,167.0 L254.0,159.7 L257.7,167.7 L261.4,168.5 L265.1,166.9 L268.7,160.0 L272.4,157.9 L276.1,167.5 L279.8,162.8 L283.5,162.0 L287.2,159.3 L290.8,159.8 L294.5,158.5 L298.2,154.6 L301.9,156.0 L305.6,152.8 L309.3,150.3 L312.9,148.5 L316.6,150.3 L320.3,144.0 L324.0,144.0" fill="none" stroke="var(--sky)" stroke-width="1.8"/><path d="M44.0,198.7 L47.7,191.4 L51.4,185.4 L55.1,180.8 L58.7,179.2 L62.4,177.6 L66.1,179.3 L69.8,178.0 L73.5,168.3 L77.2,165.9 L80.8,163.0 L84.5,158.3 L88.2,159.9 L91.9,159.5 L95.6,157.6 L99.3,158.4 L102.9,161.5 L106.6,158.4 L110.3,155.4 L114.0,154.2 L117.7,157.8 L121.4,160.1 L125.1,161.9 L128.7,168.2 L132.4,159.1 L136.1,156.9 L139.8,151.5 L143.5,142.4 L147.2,140.3 L150.8,138.8 L154.5,144.0 L158.2,134.5 L161.9,138.0 L165.6,131.7 L169.3,132.5 L172.9,127.2 L176.6,136.2 L180.3,140.6 L184.0,142.2 L187.7,133.1 L191.4,131.2 L195.1,137.9 L198.7,137.3 L202.4,136.1 L206.1,130.5 L209.8,134.7 L213.5,124.2 L217.2,129.7 L220.8,132.9 L224.5,128.4 L228.2,127.3 L231.9,119.8 L235.6,118.3 L239.3,115.9 L242.9,108.3 L246.6,107.8 L250.3,103.1 L254.0,87.6 L257.7,99.2 L261.4,99.6 L265.1,99.2 L268.7,89.3 L272.4,86.1 L276.1,94.6 L279.8,82.4 L283.5,83.9 L287.2,76.2 L290.8,73.4 L294.5,65.7 L298.2,67.6 L301.9,75.4 L305.6,66.9 L309.3,65.1 L312.9,68.9 L316.6,72.3 L320.3,59.2 L324.0,59.2" fill="none" stroke="var(--olive)" stroke-width="2.5"/>
  <text class="tiny t-olive" x="52" y="58" font-weight="600">Q5 最高分组（毛净值 2.38x）</text>
  <text class="tiny t-sky" x="52" y="75">Q4 → Q3 → Q2 依次递减</text>
  <text class="tiny t-clay" x="52" y="92" font-weight="600">Q1 最低分组（1.04x）</text>
  <text class="tiny t-muted" x="184" y="261" text-anchor="middle">好因子像一把折扇，五组按顺序整齐散开</text>
</svg>
<svg viewBox="0 0 345 268" xmlns="http://www.w3.org/2000/svg">
  <text class="title" x="44" y="22">因子衰减曲线（IC Decay）</text>
  <rect x="44" y="29" width="10" height="7" rx="1.5" fill="var(--clay)" opacity="0.82"/>
  <text class="tiny t-muted" x="58" y="36">短周期量价信号</text>
  <rect x="160" y="29" width="10" height="7" rx="1.5" fill="var(--sky)"/>
  <text class="tiny t-muted" x="174" y="36">中周期趋势/基本面</text>
  <line class="grid" x1="44" y1="163.3" x2="330" y2="163.3"/>
  <line class="grid" x1="44" y1="102.7" x2="330" y2="102.7"/>
  <path class="axis" d="M44 42 V224 H330"/>
  <text class="tiny t-muted" x="38" y="106.2" text-anchor="end">0.04</text>
  <text class="tiny t-muted" x="38" y="166.8" text-anchor="end">0.02</text>
  <text class="tiny t-muted" x="38" y="227.5" text-anchor="end">0</text>
  <rect x="54.8" y="71.1" width="11" height="152.9" rx="2" fill="var(--clay)" opacity="0.82"/><rect x="69.8" y="108.7" width="11" height="115.3" rx="2" fill="var(--sky)"/><text class="tiny t-muted" x="67.8" y="242" text-anchor="middle">1天</text><rect x="102.5" y="126.6" width="11" height="97.4" rx="2" fill="var(--clay)" opacity="0.82"/><rect x="117.5" y="118.1" width="11" height="105.9" rx="2" fill="var(--sky)"/><text class="tiny t-muted" x="115.5" y="242" text-anchor="middle">3天</text><rect x="150.2" y="168.5" width="11" height="55.5" rx="2" fill="var(--clay)" opacity="0.82"/><rect x="165.2" y="124.5" width="11" height="99.5" rx="2" fill="var(--sky)"/><text class="tiny t-muted" x="163.2" y="242" text-anchor="middle">5天</text><rect x="197.8" y="206.1" width="11" height="17.9" rx="2" fill="var(--clay)" opacity="0.82"/><rect x="212.8" y="136.6" width="11" height="87.4" rx="2" fill="var(--sky)"/><text class="tiny t-muted" x="210.8" y="242" text-anchor="middle">10天</text><rect x="245.5" y="221.0" width="11" height="3.0" rx="2" fill="var(--clay)" opacity="0.82"/><rect x="260.5" y="158.5" width="11" height="65.5" rx="2" fill="var(--sky)"/><text class="tiny t-muted" x="258.5" y="242" text-anchor="middle">20天</text><rect x="293.2" y="221.0" width="11" height="3.0" rx="2" fill="var(--clay)" opacity="0.82"/><rect x="308.2" y="192.2" width="11" height="31.8" rx="2" fill="var(--sky)"/><text class="tiny t-muted" x="306.2" y="242" text-anchor="middle">40天</text>
  <text class="tiny t-muted" x="187" y="261" text-anchor="middle">衰减越快，换手越高，交易成本越重</text>
</svg>
</div>
<figcaption>图 3　科班拿到一个新想法，先不急着调仓画净值，先看这两张图：左图确认“排得高的是不是真比排得低的好”（100 只股 3 年仿真，毛收益未扣费用），右图决定这个信号该日频换还是月频换。</figcaption>
</figure>

左图是我在 100 只仿真股票上跑 3 年的真实结果：日均 Rank IC 才 0.02，肉眼看着几乎和噪声没区别，可每天按它切 5 组坚持 3 年，五条毛净值曲线依然散成了非常清晰的阶梯。右图对比了两类信号的衰减速度，它直接决定了你后面该配多低的换手率，以及该把多少个不同周期、低相关性的弱因子合成到一起。

把上面这些术语汇总成一张速查表，平时翻研报或看框架文档就不容易晕：

| 科班术语 | 一句话直觉 | 平时怎么用 |
| --- | --- | --- |
| Alpha / Beta | 相对超额能力 / 随大盘涨跌的公共收益 | 评价策略先把 Beta 剥掉，别把牛市当成自己的本事 |
| 中性化 | 回归减掉市值和行业影响 | 保证赚的是选股钱，不是暗中押注了小盘股或某个板块 |
| Rank IC / ICIR | 预测排名与真实涨幅排名的相关度 / 稳定性 | 剥离组合噪音，先看信号本身有没有料 |
| 夏普比率（Sharpe） | 年化超额收益 / 年化波动率 | 衡量每承担一份风险换来多少回报，实盘长期 1.0 以上已很好 |
| 信息比率（IR） | 相对基准的超额收益 / 跟踪误差 | 多因子选股最核心的综合成绩单 |
| 换手率（Turnover） | 一段时间内买卖了多少倍本金 | 直接决定交易成本账单，高换手需要极强的短周期 IC 才扛得住 |

## 回测为什么总爱骗人

懂了怎么造信号和看指标，接下来最磨人的部分是**回测（Backtest）**。金融数据信噪比本来就极低，回测里只要漏进一点点偏差，造出来的假收益能轻轻松松比真 Alpha 大出一个数量级。平时最常把人坑惨的，基本跑不出下面四件事。

### 1. 时间泄露（前视偏差）

最常见的一种是代码写错了一格：用今天收盘价算出 20 日涨幅、挑出前几名，算组合收益时顺手把仓位乘在了今天的涨幅上（忘了 `.shift(1)`），等于提前知道了今天谁涨得好并在开盘前买好了它。我用一套 50 只股票的仿真数据试过，每周调仓只要在调仓日漏写这一个移位，纸面年化就能从 11% 直接飙到 **62%**，夏普冲到 **2.56**。

比移位更隐蔽的是数据管道里的泄露。比如预处理特征时，对整张四年历史表顺手跑了一句 `(x - x.mean()) / x.std()`，或者拿全样本做了 PCA 和聚类——未来几年的均值和方差就悄悄混进了过去的特征里。还有基本面数据：公司 2025 年年报的“报告期”写的是 12 月 31 日，但真正发公告往往在次年 3、4 月，如果按报告期对齐，回测就等于提前三个月偷看了财报。科班管严格还原“历史上那一天当时能看到的数据”叫**点时数据（Point-in-Time）**。

<figure class="q-fig" markdown="0" role="img" aria-label="回测时间隔离线：左侧是 t 日收盘前策略允许读取的历史点时信息，右侧是 t+1 日撮合独享的未来价格与交易摩擦，中间红线标出三种最常见的信息泄露路径。">
<svg viewBox="0 0 700 244" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="q-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--olive)"/>
    </marker>
    <marker id="q-bad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--clay)"/>
    </marker>
  </defs>
  <rect class="zone-sky" x="14" y="16" width="262" height="212" rx="10"/>
  <text class="c-title t-sky" x="30" y="44">策略可见（≤ t 日）</text>
  <text class="b-sub" x="30" y="74">· 截至 t 日的点时行情（含退市股）</text>
  <text class="b-sub" x="30" y="102">· 截至 t 日已公告的财报与事件</text>
  <text class="b-sub" x="30" y="130">· 只用过去滚动窗口算的统计量</text>
  <rect class="pill-out" x="30" y="176" width="230" height="34" rx="6"/>
  <text class="b-sub t-olive" x="145" y="197" text-anchor="middle" font-weight="600">唯一输出：t+1 目标仓位单</text>
  <line x1="350" y1="14" x2="350" y2="230" stroke="var(--clay)" stroke-width="1.8" stroke-dasharray="6 4"/>
  <rect x="308" y="18" width="84" height="22" rx="11" fill="var(--bg)" stroke="var(--clay)" stroke-width="1.2"/>
  <text class="tiny t-clay" x="350" y="33" text-anchor="middle" font-weight="600">t 日收盘线</text>
  <rect class="zone-olive" x="424" y="16" width="262" height="212" rx="10"/>
  <text class="c-title t-olive" x="440" y="44">撮合独享（t+1 日）</text>
  <text class="b-sub" x="440" y="74">· t+1 日真实成交价（开盘 / VWAP）</text>
  <text class="b-sub" x="440" y="102">· 佣金、印花税与滑点冲击</text>
  <text class="b-sub" x="440" y="130">· 涨跌停、停牌与退市清仓规则</text>
  <rect class="pill-out" x="440" y="176" width="230" height="34" rx="6"/>
  <text class="b-sub t-olive" x="555" y="197" text-anchor="middle" font-weight="600">产出：费后净值与超额归因</text>
  <line x1="424" y1="74" x2="282" y2="74" stroke="var(--clay)" stroke-width="1.4" stroke-dasharray="3 3" marker-end="url(#q-bad)"/>
  <rect x="294" y="54" width="112" height="17" rx="4" fill="var(--bg)"/>
  <text class="tiny t-clay" x="350" y="66" text-anchor="middle">× 当天收盘价成交</text>
  <line x1="424" y1="106" x2="282" y2="106" stroke="var(--clay)" stroke-width="1.4" stroke-dasharray="3 3" marker-end="url(#q-bad)"/>
  <rect x="294" y="86" width="112" height="17" rx="4" fill="var(--bg)"/>
  <text class="tiny t-clay" x="350" y="98" text-anchor="middle">× 事后存活股票池</text>
  <line x1="424" y1="138" x2="282" y2="138" stroke="var(--clay)" stroke-width="1.4" stroke-dasharray="3 3" marker-end="url(#q-bad)"/>
  <rect x="294" y="118" width="112" height="17" rx="4" fill="var(--bg)"/>
  <text class="tiny t-clay" x="350" y="130" text-anchor="middle">× 全样本均值方差</text>
  <line x1="276" y1="193" x2="418" y2="193" stroke="var(--olive)" stroke-width="2" marker-end="url(#q-ok)"/>
  <rect x="302" y="174" width="96" height="17" rx="4" fill="var(--bg)"/>
  <text class="tiny t-olive" x="350" y="186" text-anchor="middle" font-weight="600">合法单向传递</text>
</svg>
<figcaption>图 4　回测最核心的一条纪律：左边策略进程绝不能碰到红线右侧的任何未来信息，就像给考试上锁的评测容器。</figcaption>
</figure>

### 2. 幸存者偏差

如果你今天打开行情接口，拉一份“目前在交易所正常上市的全部股票”过去五年的 K 线来做回测，那些在这五年里业绩暴雷、跌去八九成然后退市的股票，压根不会出现在名单里。

这相当于让策略站在五年后的上帝视角，提前避开了所有地雷。同样在那套 50 只股票、4 年的仿真市场里（其中 10 只中途退市），如果只拉活下来的 40 只股，连每周闭着眼睛随机抓 6 只股的“猴子策略”都能跑出 **+14.6%** 的年化；把 10 只退市股补齐后，全市场真实基准其实只涨了 **+1.6%**。漏掉退市股，凭空给所有策略送了十几个点的假收益。

### 3. 忽略交易摩擦和流动性

回测里把手续费设成 0、假设按收盘价想买多少就买多少，是最容易造出“纸面印钞机”的办法。真实交易里，每买卖一次都有佣金、印花税和买卖价差滑点；碰到一字涨停根本买不进，碰到暴雷跌停也卖不出；资金量稍微大一点，你的买单自己就会把小盘股价格顶高，把理论利润直接买没。

做回测时，除了按真实费率（比如股票单边 10–15 bps，视市场和流动性而定）扣成本，一个很管用的习惯是做**双倍成本压力测试**：把假设的滑点和费率翻倍，如果策略瞬间从大赚变成大亏，说明它太脆弱，大概率扛不住实盘。

### 4. 多重检验：试得越多，越容易撞出假冠军

上面三条都靠严密工程就能防住，第四条最反直觉，也最难克服——它甚至不是代码 bug。

假设你把回看周期试了 5、10、20、40、60 天，持仓数量试了 5、10、20 只，再加上不同的止损线和滤波条件，随手跑了几百组参数，最后挑出样本内夏普最高的那一组留下来。在统计学里，这叫**多重检验偏差（Data Snooping）**。

为了看清它有多夸张，我跑了一组 300 次重复的蒙特卡洛实验：所有候选策略的真实 Alpha 全部是 **0**（纯随机白噪声），每个策略在 3 年样本内算夏普，挑出最好的一组，再放进第 4 年样本外看表现。

<figure class="q-fig" markdown="0" role="img" aria-label="多重检验蒙特卡洛实验：在真实 Alpha 全为 0 的随机策略里试 1 到 500 组参数，挑出样本内夏普最高的一组，其均值随尝试次数涨到 1.75、90 分位达到 2.03，但拿到样本外立刻回到 0。">
<svg viewBox="0 0 700 260" xmlns="http://www.w3.org/2000/svg">
  <text class="tiny t-muted" x="58" y="20">夏普比率（Sharpe）</text>
  <line class="grid" x1="58" y1="119.7" x2="654" y2="119.7"/>
  <line class="grid" x1="58" y1="53.8" x2="654" y2="53.8"/>
  <line x1="58" y1="185.6" x2="654" y2="185.6" stroke="var(--fg)" stroke-width="1" stroke-dasharray="4 3"/>
  <path class="axis" d="M58 34 V212 H654"/>
  <text class="tiny t-muted" x="50" y="57.3" text-anchor="end">2.0</text>
  <text class="tiny t-muted" x="50" y="123.2" text-anchor="end">1.0</text>
  <text class="tiny t-muted" x="50" y="189.1" text-anchor="end">0.0</text>
  <line class="axis" x1="58.0" y1="212" x2="58.0" y2="217"/><text class="tiny t-muted" x="58.0" y="231" text-anchor="middle">1</text><line class="axis" x1="212.4" y1="212" x2="212.4" y2="217"/><text class="tiny t-muted" x="212.4" y="231" text-anchor="middle">5</text><line class="axis" x1="278.8" y1="212" x2="278.8" y2="217"/><text class="tiny t-muted" x="278.8" y="231" text-anchor="middle">10</text><line class="axis" x1="433.2" y1="212" x2="433.2" y2="217"/><text class="tiny t-muted" x="433.2" y="231" text-anchor="middle">50</text><line class="axis" x1="499.6" y1="212" x2="499.6" y2="217"/><text class="tiny t-muted" x="499.6" y="231" text-anchor="middle">100</text><line class="axis" x1="566.1" y1="212" x2="566.1" y2="217"/><text class="tiny t-muted" x="566.1" y="231" text-anchor="middle">200</text><line class="axis" x1="654.0" y1="212" x2="654.0" y2="217"/><text class="tiny t-muted" x="654.0" y="231" text-anchor="middle">500</text>
  <text class="tiny t-muted" x="356" y="250" text-anchor="middle">尝试的随机参数组合数 N（对数刻度）</text>
  <polygon points="58.0,134.9 212.4,106.5 278.8,98.6 366.7,84.8 433.2,76.9 499.6,66.3 566.1,61.0 654.0,51.8 654.0,70.3 566.1,81.5 499.6,89.4 433.2,100.6 366.7,111.1 278.8,127.6 212.4,140.8 58.0,184.3" fill="var(--clay)" opacity="0.13"/>
  <polyline points="58.0,134.9 212.4,106.5 278.8,98.6 366.7,84.8 433.2,76.9 499.6,66.3 566.1,61.0 654.0,51.8" fill="none" stroke="var(--clay)" stroke-width="1.3" stroke-dasharray="4 3"/>
  <polyline points="58.0,184.3 212.4,140.8 278.8,127.6 366.7,111.1 433.2,100.6 499.6,89.4 566.1,81.5 654.0,70.3" fill="none" stroke="var(--clay)" stroke-width="2.4"/>
  <polyline points="58.0,185.6 212.4,190.2 278.8,188.9 366.7,188.9 433.2,193.5 499.6,188.3 566.1,190.9 654.0,191.6" fill="none" stroke="var(--sky)" stroke-width="2.4"/>
  <circle cx="58.0" cy="184.3" r="3" fill="var(--clay)"/><circle cx="212.4" cy="140.8" r="3" fill="var(--clay)"/><circle cx="278.8" cy="127.6" r="3" fill="var(--clay)"/><circle cx="366.7" cy="111.1" r="3" fill="var(--clay)"/><circle cx="433.2" cy="100.6" r="3" fill="var(--clay)"/><circle cx="499.6" cy="89.4" r="3" fill="var(--clay)"/><circle cx="566.1" cy="81.5" r="3" fill="var(--clay)"/><circle cx="654.0" cy="70.3" r="3" fill="var(--clay)"/>
  <circle cx="58.0" cy="185.6" r="3" fill="var(--sky)"/><circle cx="212.4" cy="190.2" r="3" fill="var(--sky)"/><circle cx="278.8" cy="188.9" r="3" fill="var(--sky)"/><circle cx="366.7" cy="188.9" r="3" fill="var(--sky)"/><circle cx="433.2" cy="193.5" r="3" fill="var(--sky)"/><circle cx="499.6" cy="188.3" r="3" fill="var(--sky)"/><circle cx="566.1" cy="190.9" r="3" fill="var(--sky)"/><circle cx="654.0" cy="191.6" r="3" fill="var(--sky)"/>
  <text class="lbl t-clay" x="648.0" y="43.8" text-anchor="end">前 10% 运气峰值：2.03</text>
  <text class="lbl t-clay" x="648.0" y="92.3" text-anchor="end">样本内最高夏普均值：1.75</text>
  <text class="lbl t-sky" x="648.0" y="181.6" text-anchor="end">同一“冠军”的样本外夏普 ≈ 0.0</text>
</svg>
<figcaption>图 5　300 次蒙特卡洛实验，全部策略的真实预测力都是 0（3 年样本内 + 1 年样本外）。什么规律也没发现，光靠多试 500 组参数挑冠军，样本内就能稳稳画出夏普 1.75–2.03，一到样本外立刻归零。</figcaption>
</figure>

结果非常直观：哪怕什么规律都没找到，只要多试 100 组参数，挑出来的样本内冠军平均夏普就已经涨到 **1.46**；试到 500 组，均值高达 **1.75**，运气前 10% 直接超过 **2.0**。可放到第 4 年样本外，同一组冠军参数的真实夏普立刻摔回 **0**。

这也是为什么现在很多团队用大模型批量挖因子时，反而更容易踩雷：LLM 几小时就能帮你试完几千个公式，如果不把样本外测试集完全锁在它碰不到的地方，也不统计总共尝试了多少次（对应 Marcos López de Prado 提出的**缩水夏普比率 Deflated Sharpe Ratio**），你看到的“AI 挖出的夏普 2.5 神仙因子”，大概率只是图 5 最右端那条红线。

## 上线前的几道检查，以及怎么接着补课

一个策略在历史回测里站住脚之后，离真金白银还差最后两步确认。

第一步是**样本外与模拟盘对齐**。研究阶段最后一定要留一段从头到尾没碰过的样本外年份（或者用滚动窗口 Walk-Forward 推进），只看一次，看完如果不好就认输，绝不回头改参数去迎合样本外。通过之后，先上模拟盘（Paper Trading）或极小资金跑几周，每天收盘把模拟成交账本和回测引擎重跑出来的理论账本逐笔对齐，确认没有数据、复权和撮合口径的偏差。

第二步是**上线后的滚动监控**。真实市场的规律会变，有效因子被太多人发现之后会变得拥挤，预测力慢慢下降（叫 **Alpha Decay**）。上线后不要只盯账户今天盈亏多少，更要盯滚动 Rank IC、换手率和风格敞口——如果市场只是风格切换导致正常回撤，应该按事先定好的风控线观察；如果滚动 IC 长期归零甚至反转，就该果断降权或下线。

如果看完这篇觉得脑子里有了骨架，想顺着补齐 QR 科班的功底，下面几份材料性价比最高：

- **入门实战**：Ernest Chan 的 *Quantitative Trading*，薄且务实，把个人和小团队做量化的回测陷阱、资金管理和执行成本讲得很清楚。
- **统计与防过拟合**：Marcos López de Prado 的 *Advances in Financial Machine Learning*，重点看样本切分、多重检验和缩水夏普这几章，专门治机器学习转量化时的水土不服。
- **多因子经典教材**：Grinold & Kahn 的 *Active Portfolio Management*，不用逐页死啃，把主动管理基本定律、中性化和风险归因那几章翻明白就够受用很久。
- **开源平台参考**：微软 [Qlib](https://github.com/microsoft/qlib) 和 [QuantConnect LEAN](https://github.com/QuantConnect/Lean) 的文档，看看正规研究流程是怎么把数据、因子、风险模型和回测隔离起来的。

弄明白“怎么找信号和做组合”之后，下一半的问题就是“怎么造一台不丢单、不发重单、行情剧烈波动时不卡顿的交易系统”，可以接着看配套的工程篇：[量化开发（QD）入门指南](/blog/2026/quant-dev-systems-guide-zh/)。

---

*说明：写作风格受 Datawhale《Hello-Agents》[Extra14](https://github.com/datawhalechina/hello-agents/blob/main/Extra-Chapter/Extra14-Agent-RL环境入门与合成实战.md) 启发。图 3 与图 5 以及文中的偏差量级均来自本地确定性 Python 仿真脚本，仅用于直观说明量化研究里的统计规律，不构成任何投资建议。*
