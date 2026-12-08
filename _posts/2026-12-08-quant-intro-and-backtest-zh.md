---
layout: post
title: "量化研究入门与回测防坑：写给非科班开发者的指南"
date: 2026-12-08 08:00:00 +0800
lang: zh-CN
description: "受 Datawhale《Hello-Agents》Extra14 启发，用同一套从 v1 改到 v4、靠探针找漏洞的写法，写给做过一点量化但不是科班出身的人：从回测边界、幸存者偏差、交易成本、过拟合到实盘排查。"
categories: life
---

<style>
  .qt-fig { margin: 36px 0; font-family: var(--sans); }
  .qt-fig svg { width: 100%; height: auto; display: block; font-family: var(--sans); }
  .qt-panels { display: flex; flex-wrap: wrap; gap: 18px; }
  .qt-panels svg { flex: 1 1 280px; min-width: 0; }
  .qt-fig .box { fill: var(--bg); stroke: var(--line); stroke-width: 1.5; }
  .qt-fig .box-hi { stroke: var(--clay); stroke-width: 1.6; }
  .qt-fig .box-wash { fill: var(--wash); stroke: var(--line); }
  .qt-fig .zone-sky { fill: color-mix(in srgb, var(--sky) 6%, var(--bg)); stroke: var(--sky); stroke-width: 1.3; }
  .qt-fig .zone-olive { fill: color-mix(in srgb, var(--olive) 6%, var(--bg)); stroke: var(--olive); stroke-width: 1.3; }
  .qt-fig .pill { fill: var(--bg); stroke: var(--line); stroke-width: 1.2; }
  .qt-fig .pill-out { fill: color-mix(in srgb, var(--olive) 10%, var(--bg)); stroke: var(--olive); }
  .qt-fig .edge { stroke: var(--muted); stroke-width: 1.5; fill: none; }
  .qt-fig .edge-clay { stroke: var(--clay); stroke-width: 1.5; fill: none; }
  .qt-fig .axis { stroke: var(--fg); stroke-width: 1; fill: none; }
  .qt-fig .grid { stroke: var(--line); stroke-width: 1; fill: none; }
  .qt-fig .line-clay { stroke: var(--clay); stroke-width: 2.2; fill: none; }
  .qt-fig .line-clay-dash { stroke: var(--clay); stroke-width: 2.2; stroke-dasharray: 5 3; fill: none; }
  .qt-fig .line-olive { stroke: var(--olive); stroke-width: 2.4; fill: none; }
  .qt-fig .line-sky { stroke: var(--sky); stroke-width: 2.0; fill: none; }
  .qt-fig .line-sky-dash { stroke: var(--sky); stroke-width: 1.8; stroke-dasharray: 4 3; fill: none; }
  .qt-fig .line-cloud { stroke: var(--cloud); stroke-width: 1.8; fill: none; }
  .qt-fig text { fill: var(--fg); paint-order: stroke; stroke: var(--bg); stroke-width: 3px; stroke-linejoin: round; }
  .qt-fig .b-num { font-size: 11px; fill: var(--muted); font-weight: 600; }
  .qt-fig .b-title { font-size: 13.5px; font-weight: 600; }
  .qt-fig .b-sub { font-size: 11.5px; fill: var(--muted); }
  .qt-fig .z-head { font-size: 13.5px; font-weight: 600; }
  .qt-fig .p-txt { font-size: 12px; }
  .qt-fig .p-lbl { font-size: 12px; }
  .qt-fig .title { font-size: 13.5px; font-weight: 600; }
  .qt-fig .lbl { font-size: 11.5px; font-weight: 600; }
  .qt-fig .small { font-size: 12px; fill: var(--muted); }
  .qt-fig .tiny { font-size: 11px; }
  .qt-fig .q-title { font-size: 14px; font-weight: 600; }
  .qt-fig .q-body { font-size: 12px; fill: var(--muted); }
  .qt-fig .t-clay { fill: var(--clay); }
  .qt-fig .t-olive { fill: var(--olive); }
  .qt-fig .t-sky { fill: var(--sky); }
  .qt-fig .t-muted { fill: var(--muted); }
  .qt-steps { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  @media (max-width: 600px) { .qt-steps { grid-template-columns: 1fr; } }
  .qt-step { background: var(--wash); border-radius: 8px; padding: 14px 16px; border-left: 3px solid var(--line); }
  .qt-step-bad { border-left-color: var(--clay); }
  .qt-step-warn { border-left-color: var(--sky); }
  .qt-step-ok { border-left-color: var(--olive); }
  .qt-step-tag { font-size: 12px; font-weight: 600; color: var(--muted); margin-bottom: 4px; }
  .qt-step-metric { font-size: 20px; font-weight: 600; color: var(--fg); margin-bottom: 8px; font-variant-numeric: tabular-nums; }
  .qt-step-metric span { font-size: 12.5px; font-weight: 400; color: var(--muted); margin-left: 8px; }
  .qt-step p { margin: 0; font-size: 13px; line-height: 1.55; color: var(--muted); }
</style>

我之前断断续续做过一点量化，写过回测脚本，也调过几个策略，但一直有种不踏实的感觉：自己不是金融工程或统计科班出身，写出来的东西总觉得像野路子，真要把钱放进去心里发虚。

前几天读到 Datawhale《Hello-Agents》的 [Extra14：Agent RL 环境入门与合成实战](https://github.com/datawhalechina/hello-agents/blob/main/Extra-Chapter/Extra14-Agent-RL环境入门与合成实战.md)，读完觉得特别顺。它没一上来就扔一堆随机微积分或者强化学习公式，而是拿一件普通的日常工作，从 v1 改到 v4，每改一版就用几个探针把判分器里的漏洞当场试出来。

仔细想想，非科班程序员做量化最缺的，其实也不是随机过程推导，而是同一套工程与统计直觉：怎么保证回测不骗自己、怎么拆穿纸面高收益、怎么看懂科班嘴里的那些指标，以及最后怎么安全地接到实盘。所以我让大模型照着 Extra14 的结构，一起整理了这篇面向开发者的量化科普，还专门跑了一套可复现的仿真回测数据，把四个版本的曲线和探针结果都画了出来。放在博客里给自己当参考，也给背景差不多的朋友看。

## 量化系统到底是什么

写代码的人刚开始碰量化，最容易把“写一个选股或择时脚本”当成量化的全部：拉几年的日 K 线，算个均线或者动量，跑出一条向上走的净值曲线，觉得策略成了。

在科班眼里，信号只是整套系统里的一环。就算你能大致判断某只股票下周涨的概率高一点，这离赚钱还隔着好几步：今天拿到的行情数据有没有夹带未来信息、池子里有没有把退市股漏掉、每只股票买多少仓位才不会在某一个行业上押得太重、明天开盘能不能真的以你假设的价格买进去、手续费和滑点吃掉多少利润，以及跑完之后赚到的钱到底来自大盘普涨还是自己的预测能力。把行情底座、信号计算、组合风控、撮合账本和归因体检串在一起，才是一个完整的量化研究闭环。

<figure class="qt-fig" markdown="0" role="img" aria-label="量化研究与交易闭环：市场数据经过特征与信号计算，进入组合构建与风控约束，交给撮合与账本模拟成交，再通过绩效归因把问题反馈回研究环节。">
<svg viewBox="0 0 700 222" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="qt-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--muted)"/>
    </marker>
    <marker id="qt-arr-clay" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--clay)"/>
    </marker>
  </defs>
  <rect class="box" x="10" y="32" width="144" height="76" rx="8"/>
  <text class="b-num" x="22" y="52">01 数据底座</text>
  <text class="b-title" x="22" y="73">行情与标的池</text>
  <text class="b-sub" x="22" y="93">点时数据 · 含退市股</text>
  <line class="edge" x1="154" y1="70" x2="180" y2="70" marker-end="url(#qt-arr)"/>
  <rect class="box" x="184" y="32" width="144" height="76" rx="8"/>
  <text class="b-num" x="196" y="52">02 信号层</text>
  <text class="b-title" x="196" y="73">因子与打分</text>
  <text class="b-sub" x="196" y="93">截面排序 · 预测收益</text>
  <line class="edge" x1="328" y1="70" x2="354" y2="70" marker-end="url(#qt-arr)"/>
  <rect class="box" x="358" y="32" width="144" height="76" rx="8"/>
  <text class="b-num" x="370" y="52">03 组合与风控</text>
  <text class="b-title" x="370" y="73">权重与换手约束</text>
  <text class="b-sub" x="370" y="93">波动加权 · 风格中性</text>
  <line class="edge" x1="502" y1="70" x2="528" y2="70" marker-end="url(#qt-arr)"/>
  <rect class="box box-hi" x="532" y="32" width="158" height="76" rx="8"/>
  <text class="b-num t-clay" x="544" y="52">04 撮合与账本</text>
  <text class="b-title" x="544" y="73">真实成交与摩擦</text>
  <text class="b-sub" x="544" y="93">延迟 · 税费滑点 · 涨跌停</text>
  <path class="edge-clay" d="M611,108 L611,168 Q611,178 601,178 L450,178" marker-end="url(#qt-arr-clay)"/>
  <rect class="box box-wash" x="252" y="150" width="194" height="54" rx="8"/>
  <text class="b-title" x="349" y="172" text-anchor="middle">05 归因与体检（Verifier）</text>
  <text class="b-sub" x="349" y="191" text-anchor="middle">拆 Alpha/Beta · 查泄露 · 看样本外</text>
  <path class="edge-clay" d="M252,178 L92,178 Q82,178 82,168 L82,114" marker-end="url(#qt-arr-clay)"/>
  <text class="small t-clay" x="167" y="170" text-anchor="middle">修漏修策略，不改标准</text>
</svg>
<figcaption>图 1　量化研究的最小闭环。信号只是五步里的一步；决定结果可不可信的，往往是 04 撮合边界和 05 归因体检。</figcaption>
</figure>

很多时候大家觉得量化门槛高，一半是被科班黑话吓住的。把这些词翻译成做机器学习和工程的人熟悉的说法，其实没那么神秘：

| 量化科班术语 | 工程 / 机器学习里对应的直觉 | 一句话理解 |
| --- | --- | --- |
| 因子 / Alpha 信号 | 特征（Feature）或预测打分 | 用来给每只标的排序、预测未来相对涨跌的数字 |
| 回测引擎（Backtester） | 评测环境 / Verifier | 模拟历史撮合和记账的程序，负责给策略打分 |
| Beta 与 Alpha | 公共基线 vs 真正超额能力 | 市场普涨带飞你的叫 Beta，剥掉大盘之后多赚的才叫 Alpha |
| IC / Rank IC | 预测值和真实标签的相关系数 | 每天看你的打分和下一期真实涨跌幅排名的相关度，剥离组合噪音 |
| 夏普比率（Sharpe） | 信噪比（均值 / 波动率） | 每承受一份波动换来多少收益，年化后通常 1.0 以上就已很不错 |
| 信息比率（IR） | 超额收益的信噪比 | 相对基准的超额收益除以跟踪误差，衡量选股稳定性 |
| 换手率（Turnover） | 每次更新的改动幅度 | 一段时间内买卖了多少倍本金，直接决定你要交多少摩擦成本 |
| 滑点与冲击成本 | 真实世界执行损耗 | 看到的价格和实际成交价之间的落差，资金越大落差越痛 |
| 点时数据（Point-in-Time） | 严格无泄露的历史快照 | 还原“历史那一天当时能看到的数据”，不能用事后修正过的版本 |

判断一个回测系统靠不靠谱，大体上和判断一个 RL 评测环境一样，看四条就够了：

| 要求 | 做不到会怎样 |
| --- | --- |
| 可复现：同一份代码和数据重跑，每笔成交和净值分毫不差 | 改完策略变好了，分不清是思路有效还是随机波动 |
| 时间隔离：t 日做决策时，碰不到任何 t 日之后的价量、财报或退市名单 | 策略学会的是偷看标准答案，不是预测未来 |
| 摩擦真实：扣掉手续费、印花税、滑点，并尊重涨跌停与停牌限制 | 高换手策略在纸上翻倍，上实盘全给券商和对手盘打工 |
| 基准清晰：有对照、有样本外，能区分运气的波动和稳定的边缘 | 碰上牛市以为自己是股神，换个年份立刻还回去 |

## 一条最小回测流水线长什么样

为了不让研究代码写着写着就搅成一锅粥，科班通常会把最小流水线拆成五个分工明确的部件：标的池（Universe，决定每天有哪些资产允许交易）、点时数据（行情和财务数据怎么复权、何时可见）、信号层（只负责给每个标的打分）、组合与风控层（把分数变成目标权重，控制单票上限、波动率和换手），以及撮合与账本（按下一期的真实规则成交、扣费、记净值）。

这五个部件之间，最重要的一条防线是“t 日收盘线”。你可以把它想象成 Extra14 里 Harbor 的 separate verifier：左边是策略进程，它只读得到截至 t 日收盘为止的历史世界，唯一允许递出去的东西是一份“明天想调成什么仓位”的目标单；右边是撮合与账本进程，只有它能碰到 t+1 日的真实成交价、税费滑点和涨跌停状态。

<figure class="qt-fig" markdown="0" role="img" aria-label="回测的时间隔离边界：左侧是 t 日收盘前策略可见的历史世界，右侧是 t+1 日撮合账本独享的未来成交与摩擦成本，中间红线标出三种最常见的信息偷渡路径。">
<svg viewBox="0 0 700 296" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="qt-arr2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--olive)"/>
    </marker>
    <marker id="qt-arr-bad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--clay)"/>
    </marker>
  </defs>
  <rect class="zone-sky" x="12" y="16" width="268" height="264" rx="10"/>
  <text class="z-head t-sky" x="28" y="42">策略进程（只读 ≤ t 日信息）</text>
  <text class="b-sub" x="28" y="61">类比 Harbor 里的 Agent 容器</text>
  <rect class="pill" x="28" y="80" width="236" height="36" rx="6"/>
  <text class="p-txt" x="39" y="102">截至 t 日收盘的点时行情（含退市股）</text>
  <rect class="pill" x="28" y="128" width="236" height="36" rx="6"/>
  <text class="p-txt" x="39" y="150">截至 t 日已正式公告的财报与事件</text>
  <rect class="pill" x="28" y="176" width="236" height="36" rx="6"/>
  <text class="p-txt" x="39" y="198">只用历史滚动窗口算出的均值/方差</text>
  <rect class="pill pill-out" x="28" y="228" width="236" height="34" rx="6"/>
  <text class="p-txt t-olive" x="146" y="249" text-anchor="middle" font-weight="600">唯一合法输出：t+1 目标仓位单</text>
  <line x1="350" y1="14" x2="350" y2="282" stroke="var(--clay)" stroke-width="1.8" stroke-dasharray="6 4"/>
  <rect x="307" y="18" width="86" height="24" rx="12" fill="var(--bg)" stroke="var(--clay)" stroke-width="1.2"/>
  <text class="small t-clay" x="350" y="34" text-anchor="middle" font-weight="600">t 日收盘线</text>
  <rect class="zone-olive" x="420" y="16" width="268" height="264" rx="10"/>
  <text class="z-head t-olive" x="436" y="42">撮合与账本（t+1 日执行）</text>
  <text class="b-sub" x="436" y="61">类比 Harbor 的 Separate Verifier</text>
  <rect class="pill" x="436" y="80" width="236" height="36" rx="6"/>
  <text class="p-txt" x="447" y="102">t+1 日真实成交价（开盘 / VWAP）</text>
  <rect class="pill" x="436" y="128" width="236" height="36" rx="6"/>
  <text class="p-txt" x="447" y="150">佣金 + 印花税 + 滑点与冲击成本</text>
  <rect class="pill" x="436" y="176" width="236" height="36" rx="6"/>
  <text class="p-txt" x="447" y="198">涨跌停 / 停牌 / 退市清仓约束</text>
  <rect class="pill pill-out" x="436" y="228" width="236" height="34" rx="6"/>
  <text class="p-txt t-olive" x="554" y="249" text-anchor="middle" font-weight="600">产出：净值曲线、换手、超额归因</text>
  <line x1="420" y1="104" x2="286" y2="104" stroke="var(--clay)" stroke-width="1.5" stroke-dasharray="3 3" marker-end="url(#qt-arr-bad)"/>
  <rect x="296" y="79" width="108" height="19" rx="4" fill="var(--bg)"/>
  <text class="tiny t-clay" x="350" y="93" text-anchor="middle">× 忘写 shift(1)</text>
  <line x1="420" y1="152" x2="286" y2="152" stroke="var(--clay)" stroke-width="1.5" stroke-dasharray="3 3" marker-end="url(#qt-arr-bad)"/>
  <rect x="292" y="127" width="116" height="19" rx="4" fill="var(--bg)"/>
  <text class="tiny t-clay" x="350" y="141" text-anchor="middle">× 事后存活股票池</text>
  <line x1="420" y1="200" x2="286" y2="200" stroke="var(--clay)" stroke-width="1.5" stroke-dasharray="3 3" marker-end="url(#qt-arr-bad)"/>
  <rect x="292" y="175" width="116" height="19" rx="4" fill="var(--bg)"/>
  <text class="tiny t-clay" x="350" y="189" text-anchor="middle">× 全样本均值方差</text>
  <line x1="280" y1="245" x2="414" y2="245" stroke="var(--olive)" stroke-width="2.2" marker-end="url(#qt-arr2)"/>
  <rect x="298" y="223" width="104" height="18" rx="4" fill="var(--bg)"/>
  <text class="tiny t-olive" x="350" y="236" text-anchor="middle" font-weight="600">合法单向传递</text>
</svg>
<figcaption>图 2　回测里的“容器边界”。凡是从右侧反向漏进左侧的信息，不管代码写得多优雅，最终都是在偷看答案。</figcaption>
</figure>

把这条防线画死之后，很多新手觉得玄乎的问题一下就清楚了。只要右边的任何信息反向漏进了左边——哪怕只漏了一天收盘价，或者漏了一句“用整段数据的均值做标准化”，甚至只是拉数据时默认拉了“今天还在上市的股票名单”——整场回测就已经作废。

顺便列一下常见的量化开源框架和工具，方便对号入座，知道各自管哪一块：

| 工具 / 框架 | 定位 | 适合什么阶段 |
| --- | --- | --- |
| NumPy / Pandas 向量化 | 自己写几十行矩阵运算跑快筛 | 快速验证粗略想法，但最容易忘写移位或算漏成本 |
| [Backtrader](https://www.backtrader.com/) / [vn.py](https://github.com/vnpy/vnpy) | 事件驱动框架，逐根 K 线推演撮合 | 贴近真实下单逻辑，适合从回测过渡到国内实盘接口 |
| [Qlib](https://github.com/microsoft/qlib) | 微软开源的 AI 量化研究平台 | 股票截面因子研究、机器学习建模和标准绩效归因 |
| [QuantConnect / LEAN](https://github.com/QuantConnect/Lean) | 完整的机构级开源引擎与点时数据源 | 多资产、需要现成退市股数据与严格点时回测时很省心 |
| [NautilusTrader](https://github.com/nautechsystems/nautilus_trader) | Rust 核心的高性能事件驱动框架 | 偏高频、加密货币或需要回测与实盘共用同一套代码的场景 |

工具换来换去，核心防线其实不变。下面不用任何重型框架，直接拿一段透明的仿真数据，把最常见的四个坑当场踩一遍。

## 把一个朴素策略从 v1 改到 v4

用真实股市数据做教学有一个小麻烦：你永远不知道那几年里“真实存在的 Alpha”到底有多少，很难分清一个正收益是真规律还是碰巧赶上行情。所以这一节我用纯 Python 写了一个完全可控的仿真市场：50 只股票、4 年共 1,000 个交易日（前 3 年做样本内研究，最后 1 年封存做样本外检验）。

市场设定尽量贴近现实：大盘有涨有跌，有波动聚集；50 只股票里 40 只活满 4 年，另外 10 只在不同年份陆续暴雷、大跌并退市；个股除了跟随大盘波动外，带有一点温和缓慢的中期趋势，同时也混着轻微的短线日间回吐和 ±10% 涨跌停限制。我们拿一个最朴素的策略起步：**每周调一次仓，买过去 20 个交易日涨幅排名前 6 的股票，等权持有。**

从 v1 改到 v4，前三个版本策略逻辑几乎一字没动，光靠堵回测漏洞，纸面年化就从 +62.2% 一路掉进了负数。

<figure class="qt-fig" markdown="0" role="img" aria-label="一个 20 日动量策略从 v1 到 v4 的四轮回测迭代：v1 因前视偏差年化 62.2%；v2 修掉移位后年化 11.8% 但被随机探针拆穿幸存者偏差；v3 补全退市股和真实成本后掉到 -5.3%；v4 降换手和风控后在全池真实成本下拿到 11.2%（超额 +9.7%）。">
<div class="qt-steps">
  <div class="qt-step qt-step-bad">
    <div class="qt-step-tag">v1 · 纸面印钞机</div>
    <div class="qt-step-metric">+62.2% <span>夏普 2.56</span></div>
    <p>调仓日忘写 <code>shift(1)</code>，把当天涨完的收益算进了自己账上；同时只拉了存活股、没扣费用。</p>
  </div>
  <div class="qt-step qt-step-warn">
    <div class="qt-step-tag">v2 · 修掉前视，看似很香</div>
    <div class="qt-step-metric">+11.8% <span>夏普 0.67</span></div>
    <p>改成次日生效后降到“合理区间”，但 6 个探针一测：存活池里连猴子随机选股都能赚 <b>+14.6%</b>。</p>
  </div>
  <div class="qt-step qt-step-bad">
    <div class="qt-step-tag">v3 · 严格回测现原形</div>
    <div class="qt-step-metric">-5.3% <span>超额 -6.9%</span></div>
    <p>策略一字不改，只补回 10 只退市股并加上单边 15 bps 成本和涨跌停限制，周频硬换仓直接被摩擦吃穿。</p>
  </div>
  <div class="qt-step qt-step-ok">
    <div class="qt-step-tag">v4 · 科班修法，样本外复核</div>
    <div class="qt-step-metric">+11.2% <span>超额 +9.7%</span></div>
    <p>跳过近 2 天避开短线回吐、双周调仓 + 持仓缓冲区把换手砍掉 2/3、波动率倒数加权；样本外超额仍有 <b>+9.2%</b>。</p>
  </div>
</div>
<figcaption>图 3　从 v1 到 v4 的四轮演进。前三轮改的不是策略，是把回测器里的水分挤干；直到 v4 才真正开始改策略本身。</figcaption>
</figure>

### 第一版：跑通了，而且像台印钞机

很多人用表格做向量化回测，写到算组合收益那一行，顺手写成下面这样：

```python
# v1 典型写法：今天收盘算出 20 日涨幅、挑出前 6 名，直接乘以今天的收益
ret_20d = close.pct_change(20)
weight = select_top_k(ret_20d, k=6)
port_ret = (weight * daily_ret).sum(axis=1)  # 漏了 .shift(1)
```

再顺手只拉了“现在还上市的 40 只股票”，手续费和滑点先设成 0，想着“等策略跑出效果再加”。按下回车，结果非常震撼：

| 版本 | 年化收益 | 年化波动 | 夏普比率 | 最大回撤 | 日均换手 |
| --- | --- | --- | --- | --- | --- |
| v1（忘写 `shift(1)` · 存活池 · 0 费用） | +62.19% | 19.67% | 2.56 | -12.53% | 8.92% |

四年净值直接翻到 **6.34 倍**，最大回撤只有 -12.5%。这其实不是最夸张的情况——因为每周才调一次仓，它只在调仓日那一天偷看了未来，所以纸面年化刚好落在 50% 到 60% 这种“猛到让人心跳加速、又好像勉强能说服自己”的危险区间里。如果改成每天调仓且漏掉移位，年化甚至能直接飙到几百个点。

病根很直观：今天涨得最猛的股票，今天收盘时最容易排进 20 日涨幅前六；你没把仓位往后挪一天，就等于在今天开盘前就已经提前买好了今天涨停的票，白白把当天的涨幅记到了自己账上。

### 第二版：修掉移位，看起来依然不错

把那一行改成 `weight.shift(1) * daily_ret`，也就是今天收盘算完信号、明天才生效。再跑一遍，收益确实掉了一大截，但看数字依然挺诱人：

| 版本 | 年化收益 | 年化波动 | 夏普比率 | 最大回撤 | 日均换手 |
| --- | --- | --- | --- | --- | --- |
| v2（次日生效 · 存活池 · 0 费用） | +11.80% | 19.48% | 0.67 | -19.01% | 8.98% |

四年净值 1.53 倍，年化将近 12%，看起来没有之前那么离谱了。很多非科班玩家走到这里就会松一口气，觉得前视偏差已经修干净，开始琢磨要不要开个小账户试试水。

### 用六个探针给回测器做体检

Extra14 里让我印象最深的一招，是拿几个零成本脚本去反向测判分器准不准。量化回测也完全一样：在急着相信这 11.8% 之前，先给回测器跑六个探针，不看策略多厉害，专门看回测器有没有放水。

| 探针 | 做了什么 | 在 v2 宽松环境里 | 在 v3 严格环境里 | 暴露出的问题 |
| --- | --- | --- | --- | --- |
| 空解（买大盘不动） | 等权持有整个股票池，完全不做择时选股 | +12.94%（夏普 0.88） | +1.57%（夏普 0.18） | 漏掉 10 只退市股，大盘自己凭空多出 +11.4 个百分点 |
| 猴子探针（随机选股） | 每周随机抽 6 只股，跑 40 次取平均 | +14.56%（夏普 0.79） | -12.05%（夏普 -0.58） | 存活池里连闭眼买都比你高；加真实成本后立刻大亏 |
| 仅补全退市股 | 把 10 只中途退市股补回池子，费用仍为 0 | — | +1.77%（超额 +0.19%） | 之前 11.8% 里绝大部分来自幸存者偏差 |
| 加上真实费用与限制 | 补全 50 只股 + 单边 15 bps 成本 + 涨跌停 | — | -5.29%（超额 -6.87%） | 高换手把微弱毛利全部吃穿，这就是 v3 的底色 |
| 双倍成本压力测试 | 把单边摩擦翻倍到 30 bps | — | -11.87%（超额 -13.45%） | 对滑点极度敏感，实盘一遇流动性紧张就崩 |
| 全样本 z-score 泄露 | 故意用 4 年全样本均值方差标准化再做均值回归 | +57.11%（夏普 2.49） | — | 证明特征工程里一行全局归一化就能偷渡未来价格 |

这组探针砸下来，v2 当场站不住脚了。你在存活池里每周折腾半天赚的 +11.8%，不仅输给躺着不动的等权大盘（+12.9%），甚至输给每周随机抓阄的猴子（+14.6%）。

原因出在两处。第一处是**幸存者偏差**：如果今天打开行情软件，拉“当前所有正常上市的股票”的历史 K 线，那些在过去四年里业绩暴雷、腰斩退市的 10 只股票根本不会出现在列表里。你等于站在四年后的上帝视角，提前帮策略躲过了所有地雷，白捡了超过 11 个百分点的年化幻觉。真实全池（含退市股）的等权大盘，这四年其实只涨了 +1.57%。

第二处是**交易摩擦**。我们按现实里很温和的水平估算：佣金、印花税加上买卖价差滑点，单边按万分之 15（15 bps，双边千分之三）算。周频硬换仓的日均单边换手率接近 9.6%（相当于一年把本金倒腾二十多遍），光交易成本一年就要刨掉七八个点。

<figure class="qt-fig" markdown="0" role="img" aria-label="六个量化探针在有漏洞的 v2 回测器和严格 v3 回测器上的年化收益率对比。猴子随机选股在有漏洞池里年化 +14.6%，进严格池后跌到 -12.1%；朴素动量从 +11.8% 跌到 -5.3%；改版 v4 在严格池和双倍成本下分别保持 +11.2% 和 +8.6%。">
<svg viewBox="0 0 700 322" xmlns="http://www.w3.org/2000/svg">
  <rect x="196" y="14" width="12" height="8" rx="2" fill="var(--sky)" opacity="0.58"/>
  <text class="tiny t-muted" x="212" y="22">v2 宽松回测（存活池·0费用）</text>
  <rect x="380" y="14" width="12" height="8" rx="2" fill="var(--clay)"/>
  <rect x="394" y="14" width="12" height="8" rx="2" fill="var(--olive)"/>
  <text class="tiny t-muted" x="411" y="22">v3/v4 严格回测（全池·真实费用）</text>
  <line class="grid" x1="245.1" y1="36" x2="245.1" y2="298"/>
  <line class="grid" x1="286.1" y1="36" x2="286.1" y2="298"/>
  <line class="grid" x1="449.9" y1="36" x2="449.9" y2="298"/>
  <line class="grid" x1="490.9" y1="36" x2="490.9" y2="298"/>
  <line x1="368.0" y1="36" x2="368.0" y2="298" stroke="var(--fg)" stroke-width="1"/>
  <text class="p-lbl" x="186" y="59" text-anchor="end">空解：等权买大盘不动</text>
  <rect x="368.0" y="43" width="106.0" height="10" rx="2" fill="var(--sky)" opacity="0.58"/>
  <text class="tiny t-sky" x="478.0" y="52" text-anchor="start">+12.9%</text>
  <rect x="368.0" y="56" width="12.9" height="10" rx="2" fill="var(--olive)"/>
  <text class="tiny t-olive" x="384.9" y="65" text-anchor="start">+1.6%</text>
  <text class="tiny t-muted" x="552" y="58">存活池白送 +11.4 pp</text>
  <text class="p-lbl" x="186" y="101" text-anchor="end">猴子探针：随机选 6 只股</text>
  <rect x="368.0" y="85" width="119.3" height="10" rx="2" fill="var(--sky)" opacity="0.58"/>
  <text class="tiny t-sky" x="491.3" y="94" text-anchor="start">+14.6%</text>
  <rect x="269.3" y="98" width="98.7" height="10" rx="2" fill="var(--clay)"/>
  <text class="tiny t-clay" x="265.3" y="107" text-anchor="end">-12.1%</text>
  <text class="tiny t-muted" x="552" y="100">抓出幸存者 + 成本黑洞</text>
  <text class="p-lbl" x="186" y="143" text-anchor="end">朴素 20 日动量（v2→v3）</text>
  <rect x="368.0" y="127" width="96.6" height="10" rx="2" fill="var(--sky)" opacity="0.58"/>
  <text class="tiny t-sky" x="468.6" y="136" text-anchor="start">+11.8%</text>
  <rect x="324.7" y="140" width="43.3" height="10" rx="2" fill="var(--clay)"/>
  <text class="tiny t-clay" x="320.7" y="149" text-anchor="end">-5.3%</text>
  <text class="tiny t-muted" x="552" y="142">严格回测下直接转负</text>
  <text class="p-lbl" x="186" y="185" text-anchor="end">朴素动量 + 双倍成本</text>
  <rect x="368.0" y="169" width="96.6" height="10" rx="2" fill="var(--sky)" opacity="0.58"/>
  <text class="tiny t-sky" x="468.6" y="178" text-anchor="start">+11.8%</text>
  <rect x="270.8" y="182" width="97.2" height="10" rx="2" fill="var(--clay)"/>
  <text class="tiny t-clay" x="266.8" y="191" text-anchor="end">-11.9%</text>
  <text class="tiny t-muted" x="552" y="184">高换手被滑点彻底击穿</text>
  <text class="p-lbl" x="186" y="227" text-anchor="end">科班改版 v4（低换手）</text>
  <rect x="368.0" y="217" width="92.0" height="12" rx="2" fill="var(--olive)"/>
  <text class="tiny t-olive" x="465.0" y="227" text-anchor="start" font-weight="600">+11.2%</text>
  <text class="tiny t-muted" x="552" y="226">严格全池 + 15 bps 净收益</text>
  <text class="p-lbl" x="186" y="269" text-anchor="end">v4 压力测试（双倍成本）</text>
  <rect x="368.0" y="259" width="70.8" height="12" rx="2" fill="var(--olive)"/>
  <text class="tiny t-olive" x="443.8" y="269" text-anchor="start" font-weight="600">+8.6%</text>
  <text class="tiny t-muted" x="552" y="268">成本翻倍仍留正超额</text>
  <text class="tiny t-muted" x="245.1" y="314" text-anchor="middle">-15%</text>
  <text class="tiny t-muted" x="286.1" y="314" text-anchor="middle">-10%</text>
  <text class="tiny t-muted" x="368.0" y="314" text-anchor="middle">0%</text>
  <text class="tiny t-muted" x="449.9" y="314" text-anchor="middle">+10%</text>
  <text class="tiny t-muted" x="490.9" y="314" text-anchor="middle">+15%</text>
</svg>
<figcaption>图 5　六个探针在“宽松回测”与“严格回测”下的年化收益对照（另有一支全样本 z-score 泄露探针在宽松环境里飙到了 +57.1%，超出横轴范围未画入）。</figcaption>
</figure>

### 第三版和第四版：先接受真相，再正经改策略

把这几道漏洞全堵上——补齐 10 只退市股、扣掉单边 15 bps 交易成本、加上 ±10% 涨跌停买不进卖不出的规则——然后把刚才那个 20 日周频动量一字不改地放进去，就得到了 **v3**：年化从 +11.80% 跌到 **-5.29%**，相对全市场基准的超额年化是 **-6.87%**，信息比率 **-0.49**，最大回撤扩大到 **-34.76%**。

注意，在这个 50 只股票的小样本里，涨跌停刚好没卡住太多周频调仓单，真正把 v3 打穿的是幸存者偏差和换手成本；放到真实的 A 股小盘股或者暴跌行情里，涨停买不到、跌停卖不出还会再砍掉一大块收益。

到这里，回测器才算真正立住了。下面不动回测器的任何一条苛刻规则，完全站在真实全池和 15 bps 成本下，按科班常见的思路把策略改成 **v4**：

1. **跳过最近两天**：计算过去 40 天动量时，剔除最近 2 个交易日（`prices[t-2] / prices[t-40] - 1`），避开刚大涨完那两天的短线回吐和微观买卖价差反弹。
2. **拉长调仓周期并加持仓缓冲区**：从每周硬换改成每两周调仓一次，同时定一条缓冲规则——已经拿在手里的股票，只要排名没掉出前 14 名就继续拿着，不急着为第 8 名和第 9 名之间那点微小差距反复倒腾。这一条直接把日均换手率从 **9.58%** 压到了 **3.15%**。
3. **波动率倒数加权**：选出 8 只标的之后不再平均分仓，波动越大的票给的权重越小，减少单只妖股把整个组合带沟里的概率。
4. **锁死第 4 年做样本外检验**：所有思路只在前面 705 个交易日（样本内）推敲，最后 250 个交易日（第 4 年样本外）等到策略定型后才打开看一次。

```python
# v4 核心改动示意：跳过近 2 天 + 持仓缓冲区压换手 + 波动率倒数加权
mom = close.shift(2) / close.shift(40) - 1.0
kept = [s for s in current_holdings if rank[s] < top_k + hold_buffer]
chosen = (kept + [s for s in sorted_stocks if s not in kept])[:top_k]
inv_vol = {s: 1.0 / realized_vol_40d[s] for s in chosen}
target_weight = {s: inv_vol[s] / sum(inv_vol.values()) for s in chosen}
```

看看 v4 在同一个严格回测器里的真实成绩：

| 策略与口径（全 50 股 · 单边 15 bps · 含涨跌停） | 年化收益 | 相对基准超额 | 夏普 / IR | 最大回撤 | 日均换手 |
| --- | --- | --- | --- | --- | --- |
| 全市场等权基准（含 10 只退市股） | +1.57% | — | 夏普 0.18 | -25.65% | — |
| v3（朴素 20 日周频动量） | -5.29% | -6.87% | IR -0.49 | -34.76% | 9.58% |
| v4（40 日跳 2 天 · 双周缓冲 · 波动加权） | +11.23% | +9.66% | IR 0.92 | -20.38% | 3.15% |
| └ 其中前 3 年样本内（IS） | +4.55% | +9.71% | IR 0.98 | -20.38% | — |
| └ 其中第 4 年样本外（OOS） | +32.49% | +9.21% | IR 0.73 | -12.36% | — |
| v4 对冲大盘后（纯市场中性超额） | +9.52% | — | 夏普 0.92（样本外 0.73） | -9.38% | 3.15% |
| v4 双倍成本压力测试（单边 30 bps） | +8.64% | +7.07% | IR 0.69 | -21.69% | 3.15% |

<figure class="qt-fig" markdown="0" role="img" aria-label="四组回测净值曲线对比。左图展示带前视漏洞的 v1 净值在四年里冲到 6.34 倍，把全市场基准压成近乎水平的直线；右图放大真实区间，展示修掉漏洞后 v3 跌到 0.81 倍，而降换手与风控后的 v4 稳步涨到 1.50 倍，样本外未衰减。">
<div class="qt-panels">
<svg viewBox="0 0 345 276" xmlns="http://www.w3.org/2000/svg">
  <text class="title" x="44" y="22">带漏洞的纸面幻觉（净值倍数）</text>
  <line class="grid" x1="44" y1="214.0" x2="330" y2="214.0"/>
  <line class="grid" x1="44" y1="154.0" x2="330" y2="154.0"/>
  <line class="grid" x1="44" y1="64.0" x2="330" y2="64.0"/>
  <path class="axis" d="M44 40 V232 H330"/>
  <text class="small" x="38" y="68.0" text-anchor="end">6x</text>
  <text class="small" x="38" y="158.0" text-anchor="end">3x</text>
  <text class="small" x="38" y="218.0" text-anchor="end">1x</text>
  <text class="small" x="44" y="250" text-anchor="middle">第1年</text>
  <text class="small" x="187" y="250" text-anchor="middle">第2.5年</text>
  <text class="small" x="330" y="250" text-anchor="end">第4年</text>
  <path class="line-cloud" d="M44.0,214.0 L47.0,214.2 L50.0,213.4 L52.9,213.0 L55.9,212.3 L58.9,211.9 L61.9,212.5 L64.9,212.7 L67.8,214.0 L70.8,213.1 L73.8,211.7 L76.8,213.4 L79.8,212.6 L82.7,211.5 L85.7,212.4 L88.7,213.7 L91.7,214.3 L94.6,215.1 L97.6,215.7 L100.6,216.6 L103.6,217.2 L106.6,216.5 L109.5,216.1 L112.5,216.8 L115.5,216.5 L118.5,214.3 L121.5,213.3 L124.4,213.2 L127.4,214.7 L130.4,214.9 L133.4,215.8 L136.4,215.2 L139.3,216.1 L142.3,216.1 L145.3,216.8 L148.3,216.5 L151.2,216.6 L154.2,216.1 L157.2,216.8 L160.2,218.2 L163.2,217.3 L166.1,217.2 L169.1,217.0 L172.1,217.6 L175.1,219.3 L178.1,219.1 L181.0,218.7 L184.0,218.0 L187.0,217.7 L190.0,216.9 L193.0,218.3 L195.9,219.0 L198.9,219.0 L201.9,219.5 L204.9,217.8 L207.9,217.9 L210.8,216.7 L213.8,217.4 L216.8,218.0 L219.8,218.1 L222.8,218.7 L225.7,217.9 L228.7,217.3 L231.7,217.0 L234.7,216.9 L237.6,217.3 L240.6,216.0 L243.6,216.6 L246.6,217.0 L249.6,217.8 L252.5,217.6 L255.5,217.8 L258.5,217.8 L261.5,217.1 L264.5,216.7 L267.4,216.5 L270.4,217.0 L273.4,217.8 L276.4,217.9 L279.4,217.2 L282.3,217.1 L285.3,215.1 L288.3,216.7 L291.3,216.4 L294.2,217.1 L297.2,218.4 L300.2,218.1 L303.2,218.4 L306.2,217.3 L309.1,216.7 L312.1,215.0 L315.1,214.1 L318.1,214.5 L321.1,214.3 L324.0,212.3 L327.0,212.7 L330.0,212.2"/>
  <path class="line-clay" d="M44.0,214.0 L47.0,214.8 L50.0,214.7 L52.9,214.3 L55.9,213.8 L58.9,212.2 L61.9,213.6 L64.9,214.1 L67.8,215.6 L70.8,214.6 L73.8,213.3 L76.8,214.6 L79.8,214.2 L82.7,212.9 L85.7,214.7 L88.7,215.1 L91.7,215.8 L94.6,217.0 L97.6,216.3 L100.6,217.0 L103.6,217.7 L106.6,217.0 L109.5,217.4 L112.5,217.6 L115.5,217.6 L118.5,216.1 L121.5,215.6 L124.4,215.5 L127.4,217.2 L130.4,217.0 L133.4,217.9 L136.4,216.9 L139.3,216.9 L142.3,216.3 L145.3,216.6 L148.3,215.3 L151.2,217.4 L154.2,216.4 L157.2,218.0 L160.2,219.6 L163.2,218.4 L166.1,218.4 L169.1,218.1 L172.1,219.0 L175.1,220.7 L178.1,220.8 L181.0,220.2 L184.0,220.0 L187.0,219.5 L190.0,219.4 L193.0,219.3 L195.9,220.5 L198.9,219.9 L201.9,221.5 L204.9,220.1 L207.9,219.9 L210.8,219.0 L213.8,219.5 L216.8,220.4 L219.8,220.6 L222.8,221.7 L225.7,220.5 L228.7,218.7 L231.7,217.5 L234.7,216.7 L237.6,217.3 L240.6,216.3 L243.6,217.4 L246.6,217.6 L249.6,218.3 L252.5,218.2 L255.5,218.7 L258.5,218.9 L261.5,218.8 L264.5,219.0 L267.4,219.3 L270.4,219.0 L273.4,219.8 L276.4,220.5 L279.4,219.3 L282.3,218.6 L285.3,218.1 L288.3,219.1 L291.3,218.6 L294.2,220.0 L297.2,221.4 L300.2,222.3 L303.2,222.4 L306.2,222.1 L309.1,222.3 L312.1,220.5 L315.1,219.5 L318.1,220.1 L321.1,221.1 L324.0,219.8 L327.0,220.4 L330.0,219.6"/>
  <path class="line-clay-dash" d="M44.0,214.0 L47.0,214.3 L50.0,212.7 L52.9,211.8 L55.9,210.8 L58.9,208.7 L61.9,208.6 L64.9,207.3 L67.8,208.4 L70.8,206.1 L73.8,204.1 L76.8,204.7 L79.8,203.1 L82.7,201.4 L85.7,201.4 L88.7,201.5 L91.7,200.2 L94.6,201.3 L97.6,199.9 L100.6,200.6 L103.6,200.1 L106.6,197.8 L109.5,195.7 L112.5,193.9 L115.5,193.4 L118.5,189.4 L121.5,186.4 L124.4,185.6 L127.4,186.1 L130.4,182.7 L133.4,183.9 L136.4,180.8 L139.3,178.8 L142.3,179.6 L145.3,177.3 L148.3,173.0 L151.2,171.1 L154.2,168.0 L157.2,170.4 L160.2,175.6 L163.2,171.9 L166.1,170.4 L169.1,170.5 L172.1,171.4 L175.1,173.2 L178.1,171.8 L181.0,169.9 L184.0,167.6 L187.0,165.8 L190.0,164.5 L193.0,162.2 L195.9,164.9 L198.9,163.0 L201.9,165.9 L204.9,159.6 L207.9,158.3 L210.8,153.8 L213.8,150.5 L216.8,152.9 L219.8,152.0 L222.8,151.7 L225.7,144.8 L228.7,136.4 L231.7,129.4 L234.7,123.9 L237.6,125.0 L240.6,120.0 L243.6,121.4 L246.6,118.1 L249.6,121.0 L252.5,120.6 L255.5,119.1 L258.5,118.5 L261.5,112.0 L264.5,110.6 L267.4,110.0 L270.4,107.0 L273.4,109.8 L276.4,107.5 L279.4,99.5 L282.3,92.6 L285.3,77.2 L288.3,81.1 L291.3,74.0 L294.2,83.8 L297.2,89.1 L300.2,93.5 L303.2,91.7 L306.2,85.2 L309.1,83.8 L312.1,70.5 L315.1,61.7 L318.1,64.5 L321.1,63.2 L324.0,52.0 L327.0,56.7 L330.0,53.7"/>
  <line class="line-clay-dash" x1="56" y1="62" x2="74" y2="62"/>
  <text class="lbl t-clay" x="80" y="66">v1（忘写 shift）6.34x</text>
  <line class="line-cloud" x1="56" y1="82" x2="74" y2="82"/>
  <text class="lbl t-muted" x="80" y="86">全市场基准 1.06x</text>
  <line class="line-clay" x1="56" y1="102" x2="74" y2="102"/>
  <text class="lbl t-clay" x="80" y="106">严格回测 v3 0.81x</text>
</svg>
<svg viewBox="0 0 345 276" xmlns="http://www.w3.org/2000/svg">
  <text class="title" x="44" y="22">挤干水分后的真实区间</text>
  <rect x="255.1" y="40" width="74.9" height="192" fill="var(--wash)"/>
  <line x1="255.1" y1="40" x2="255.1" y2="232" stroke="var(--muted)" stroke-width="1" stroke-dasharray="4 3"/>
  <text class="tiny t-muted" x="292.6" y="54" text-anchor="middle">第4年样本外</text>
  <line class="grid" x1="44" y1="195.1" x2="330" y2="195.1"/>
  <line class="grid" x1="44" y1="165.5" x2="330" y2="165.5"/>
  <line class="grid" x1="44" y1="106.5" x2="330" y2="106.5"/>
  <line class="grid" x1="44" y1="47.4" x2="330" y2="47.4"/>
  <path class="axis" d="M44 40 V232 H330"/>
  <text class="small" x="38" y="51.4" text-anchor="end">1.8x</text>
  <text class="small" x="38" y="110.5" text-anchor="end">1.4x</text>
  <text class="small" x="38" y="169.5" text-anchor="end">1.0x</text>
  <text class="small" x="38" y="199.1" text-anchor="end">0.8x</text>
  <text class="small" x="44" y="250" text-anchor="middle">第1年</text>
  <text class="small" x="255.1" y="250" text-anchor="middle">切分点</text>
  <text class="small" x="330" y="250" text-anchor="end">第4年</text>
  <path class="line-cloud" d="M44.0,165.5 L47.0,166.4 L50.0,162.8 L52.9,160.8 L55.9,157.1 L58.9,155.1 L61.9,158.2 L64.9,159.1 L67.8,165.7 L70.8,161.2 L73.8,154.2 L76.8,162.8 L79.8,158.8 L82.7,153.0 L85.7,157.9 L88.7,164.1 L91.7,167.2 L94.6,170.8 L97.6,173.9 L100.6,178.3 L103.6,181.3 L106.6,177.6 L109.5,176.1 L112.5,179.4 L115.5,177.9 L118.5,166.9 L121.5,162.0 L124.4,161.5 L127.4,169.1 L130.4,170.1 L133.4,174.3 L136.4,171.5 L139.3,176.0 L142.3,176.1 L145.3,179.5 L148.3,177.9 L151.2,178.5 L154.2,176.1 L157.2,179.4 L160.2,186.4 L163.2,181.6 L166.1,181.5 L169.1,180.2 L172.1,183.5 L175.1,191.7 L178.1,190.7 L181.0,188.4 L184.0,185.0 L187.0,183.7 L190.0,180.0 L193.0,186.8 L195.9,190.3 L198.9,190.4 L201.9,192.7 L204.9,184.5 L207.9,184.9 L210.8,178.7 L213.8,182.3 L216.8,185.3 L219.8,185.8 L222.8,188.6 L225.7,184.8 L228.7,181.7 L231.7,180.1 L234.7,180.0 L237.6,181.6 L240.6,175.2 L243.6,178.4 L246.6,180.4 L249.6,184.1 L252.5,183.5 L255.5,184.2 L258.5,184.1 L261.5,180.6 L264.5,178.9 L267.4,178.1 L270.4,180.5 L273.4,184.2 L276.4,184.9 L279.4,181.5 L282.3,180.8 L285.3,171.0 L288.3,178.6 L291.3,177.5 L294.2,180.7 L297.2,187.2 L300.2,185.8 L303.2,187.0 L306.2,181.9 L309.1,178.9 L312.1,170.7 L315.1,166.0 L318.1,168.2 L321.1,166.9 L324.0,157.2 L327.0,159.2 L330.0,156.5"/>
  <path class="line-sky-dash" d="M44.0,165.5 L47.0,167.2 L50.0,161.2 L52.9,158.7 L55.9,153.9 L58.9,144.6 L61.9,144.6 L64.9,143.8 L67.8,152.9 L70.8,146.8 L73.8,140.9 L76.8,149.1 L79.8,146.0 L82.7,138.9 L85.7,139.7 L88.7,144.5 L91.7,144.7 L94.6,157.6 L97.6,155.1 L100.6,158.8 L103.6,158.5 L106.6,152.3 L109.5,151.2 L112.5,151.4 L115.5,151.7 L118.5,143.4 L121.5,135.7 L124.4,136.3 L127.4,145.6 L130.4,137.3 L133.4,143.1 L136.4,133.7 L139.3,130.9 L142.3,132.9 L145.3,129.8 L148.3,119.8 L151.2,123.5 L154.2,115.5 L157.2,125.1 L160.2,136.6 L163.2,127.0 L166.1,128.6 L169.1,122.9 L172.1,128.7 L175.1,141.1 L178.1,139.9 L181.0,132.4 L184.0,130.6 L187.0,127.7 L190.0,127.0 L193.0,127.5 L195.9,131.8 L198.9,126.6 L201.9,138.6 L204.9,127.3 L207.9,125.0 L210.8,119.7 L213.8,126.2 L216.8,132.7 L219.8,133.8 L222.8,139.1 L225.7,129.7 L228.7,115.0 L231.7,105.5 L234.7,98.0 L237.6,102.0 L240.6,93.7 L243.6,99.9 L246.6,100.6 L249.6,104.4 L252.5,104.0 L255.5,106.2 L258.5,107.1 L261.5,105.7 L264.5,106.8 L267.4,108.7 L270.4,104.2 L273.4,110.7 L276.4,112.7 L279.4,102.5 L282.3,96.2 L285.3,83.3 L288.3,92.0 L291.3,86.8 L294.2,98.2 L297.2,110.1 L300.2,117.4 L303.2,118.0 L306.2,115.1 L309.1,116.0 L312.1,98.9 L315.1,89.7 L318.1,94.0 L321.1,102.6 L324.0,89.6 L327.0,94.9 L330.0,87.1"/>
  <path class="line-clay" d="M44.0,165.5 L47.0,169.4 L50.0,168.9 L52.9,167.1 L55.9,164.5 L58.9,156.8 L61.9,163.8 L64.9,166.1 L67.8,173.4 L70.8,168.4 L73.8,162.2 L76.8,168.5 L79.8,166.3 L82.7,160.1 L85.7,168.9 L88.7,170.8 L91.7,174.6 L94.6,180.3 L97.6,177.1 L100.6,180.4 L103.6,183.6 L106.6,180.3 L109.5,182.5 L112.5,183.2 L115.5,183.3 L118.5,175.9 L121.5,173.5 L124.4,172.7 L127.4,181.0 L130.4,180.1 L133.4,184.9 L136.4,179.9 L139.3,179.8 L142.3,176.9 L145.3,178.4 L148.3,172.1 L151.2,182.3 L154.2,177.2 L157.2,185.1 L160.2,193.2 L163.2,187.1 L166.1,187.4 L169.1,185.9 L172.1,190.2 L175.1,198.7 L178.1,198.9 L181.0,196.2 L184.0,194.9 L187.0,192.5 L190.0,192.4 L193.0,191.6 L195.9,197.5 L198.9,194.4 L201.9,202.4 L204.9,195.6 L207.9,194.5 L210.8,190.3 L213.8,192.4 L216.8,197.0 L219.8,198.1 L222.8,203.3 L225.7,197.6 L228.7,188.5 L231.7,182.7 L234.7,178.8 L237.6,181.7 L240.6,176.9 L243.6,182.5 L246.6,183.4 L249.6,186.9 L252.5,186.2 L255.5,188.6 L258.5,189.6 L261.5,189.2 L264.5,190.2 L267.4,191.8 L270.4,190.1 L273.4,194.2 L276.4,197.4 L279.4,191.7 L282.3,188.4 L285.3,185.5 L288.3,190.8 L291.3,188.3 L294.2,195.0 L297.2,201.9 L300.2,206.2 L303.2,206.9 L306.2,205.7 L309.1,206.6 L312.1,197.5 L315.1,192.8 L318.1,195.3 L321.1,200.4 L324.0,193.9 L327.0,197.2 L330.0,193.2"/>
  <path class="line-sky" d="M44.0,165.5 L47.0,163.7 L50.0,168.3 L52.9,169.5 L55.9,169.3 L58.9,169.4 L61.9,172.6 L64.9,169.4 L67.8,173.9 L70.8,174.0 L73.8,173.2 L76.8,173.1 L79.8,170.2 L82.7,169.4 L85.7,168.1 L88.7,169.0 L91.7,171.4 L94.6,171.0 L97.6,165.8 L100.6,163.5 L103.6,164.1 L106.6,159.5 L109.5,159.2 L112.5,153.3 L115.5,157.5 L118.5,156.4 L121.5,153.0 L124.4,151.3 L127.4,154.5 L130.4,159.5 L133.4,156.1 L136.4,157.7 L139.3,154.6 L142.3,150.2 L145.3,152.9 L148.3,149.7 L151.2,151.9 L154.2,148.6 L157.2,146.1 L160.2,147.5 L163.2,142.3 L166.1,144.4 L169.1,148.3 L172.1,149.6 L175.1,147.4 L178.1,145.0 L181.0,141.6 L184.0,136.6 L187.0,130.6 L190.0,138.1 L193.0,137.7 L195.9,142.1 L198.9,140.0 L201.9,134.9 L204.9,132.6 L207.9,131.6 L210.8,133.2 L213.8,134.9 L216.8,136.6 L219.8,129.6 L222.8,132.5 L225.7,133.4 L228.7,129.2 L231.7,129.0 L234.7,123.1 L237.6,121.6 L240.6,123.5 L243.6,120.0 L246.6,119.3 L249.6,119.9 L252.5,118.2 L255.5,123.8 L258.5,123.4 L261.5,122.4 L264.5,128.1 L267.4,118.9 L270.4,114.0 L273.4,109.7 L276.4,105.3 L279.4,106.2 L282.3,101.5 L285.3,108.0 L288.3,104.2 L291.3,101.2 L294.2,100.1 L297.2,103.0 L300.2,100.5 L303.2,101.4 L306.2,102.2 L309.1,103.9 L312.1,104.1 L315.1,97.4 L318.1,97.5 L321.1,98.3 L324.0,101.0 L327.0,103.5 L330.0,104.2"/>
  <path class="line-olive" d="M44.0,165.5 L47.0,164.7 L50.0,165.7 L52.9,164.9 L55.9,161.2 L58.9,159.4 L61.9,165.7 L64.9,163.1 L67.8,174.1 L70.8,170.0 L73.8,162.5 L76.8,170.6 L79.8,163.8 L82.7,157.4 L85.7,160.7 L88.7,167.7 L91.7,173.2 L94.6,176.2 L97.6,174.3 L100.6,176.6 L103.6,180.2 L106.6,172.3 L109.5,170.3 L112.5,168.5 L115.5,170.6 L118.5,158.1 L121.5,149.4 L124.4,147.1 L127.4,158.6 L130.4,164.5 L133.4,165.6 L136.4,164.2 L139.3,166.1 L142.3,162.1 L145.3,168.2 L148.3,163.6 L151.2,166.2 L154.2,160.5 L157.2,161.9 L160.2,171.0 L163.2,160.9 L166.1,162.7 L169.1,164.7 L172.1,169.5 L175.1,176.8 L178.1,173.8 L181.0,168.3 L184.0,160.0 L187.0,153.2 L190.0,155.4 L193.0,163.0 L195.9,170.9 L198.9,169.1 L201.9,167.8 L204.9,155.9 L207.9,155.5 L210.8,149.4 L213.8,155.3 L216.8,160.4 L219.8,154.9 L222.8,160.9 L225.7,157.0 L228.7,149.5 L231.7,147.4 L234.7,141.8 L237.6,142.6 L240.6,136.1 L243.6,137.1 L246.6,139.1 L249.6,144.5 L252.5,142.2 L255.5,148.1 L258.5,147.5 L261.5,142.2 L264.5,145.1 L267.4,135.7 L270.4,134.4 L273.4,135.6 L276.4,132.8 L279.4,128.8 L282.3,123.6 L285.3,115.9 L288.3,122.8 L291.3,118.6 L294.2,122.1 L297.2,133.9 L300.2,129.8 L303.2,132.3 L306.2,125.7 L309.1,122.9 L312.1,111.5 L315.1,98.2 L318.1,101.4 L321.1,100.4 L324.0,89.1 L327.0,94.7 L330.0,91.4"/>
  <line class="line-sky-dash" x1="54" y1="56" x2="70" y2="56"/>
  <text class="tiny t-sky" x="75" y="60" font-weight="600">v2 存活池·0费用 1.53x</text>
  <line class="line-olive" x1="54" y1="73" x2="70" y2="73"/>
  <text class="tiny t-olive" x="75" y="77" font-weight="600">v4 严格全池·15bps 1.50x</text>
  <line class="line-sky" x1="54" y1="90" x2="70" y2="90"/>
  <text class="tiny t-sky" x="75" y="94" font-weight="600">v4 市场中性对冲 1.42x</text>
  <line class="line-cloud" x1="54" y1="205" x2="70" y2="205"/>
  <text class="tiny t-muted" x="75" y="209" font-weight="600">全市场基准 1.06x</text>
  <line class="line-clay" x1="54" y1="221" x2="70" y2="221"/>
  <text class="tiny t-clay" x="75" y="225" font-weight="600">v3 朴素策略·严格池 0.81x</text>
</svg>
</div>
<figcaption>图 4　50 只股票、4 年仿真市场（含 10 只中途退市股）上的真实运行结果。左图是忘写 <code>shift(1)</code> 的纸面火箭；右图放大 0.55x–1.85x 区间，浅色底纹是策略定型后才打开的第 4 年样本外（Out-of-Sample）。</figcaption>
</figure>

看右图里那几条曲线，有两件事特别值得体会。第一，v4 在全期拿到的总年化（+11.2%）甚至还略低于 v2 宽松回测里的数字（+11.8%），但含金量天差地别——v2 是靠漏掉退市股和免手续费撑起来的空壳，v4 是在全池、真扣费、对冲掉大盘之后实打实留下的超额，哪怕成本翻倍到单边 30 bps 依然为正。第二，样本外第 4 年的大盘正好赶上上涨，v4 总年化跟着飙到 32.5%，但把大盘剥掉看纯超额（+9.21%，中性夏普 0.73），它和前 3 年样本内（超额 +9.71%，中性夏普 0.98）落在同一个量级，有温和衰减但没有崩盘。真实量化里一个靠谱的起点，画风通常就是这样：不惊艳，但经得起拷问。

## 回测器怎么才算靠谱

上一节用的几个探针，可以归成四道通用门禁。不管你是自己写回测，还是用现成的开源框架，跑正式研究之前都值得过一遍：

| 检查项 | 期望结果 | 没过说明什么 |
| --- | --- | --- |
| 已知真信号（Oracle） | 在仿真数据里能拿到稳定正超额 | 撮合、复权或权重归一化逻辑有 bug |
| 纯随机信号（Null） | 扣除基准和成本后，超额收益应为负或接近 0 | 存在幸存者偏差、算错基准，或偷偷漏扣了费用 |
| 参数微扰（Robustness） | 回看窗口从 40 天改成 35 或 45 天，结果平滑变化 | 收益只挂在某一个孤立的幸运参数点上 |
| 故意注入泄露（Leak Test） | 给框架喂全样本标准化或未来收益，检查流水线能否拦截 | 数据准备和特征计算缺少严格的时间窗口隔离 |

除此之外，还有两个科班每天挂在嘴边的习惯，非常能治非科班的毛病。

### 别把 Beta 当成自己的本事

这和 Extra14 里说的“空解也能拿分”是一回事。如果你在 2023–2024 年的美股科技牛市里写了一个选股策略，年化赚了 25%，听上去很厉害，但同期纳斯达克 100 涨得比你还多，那你其实只是买了一篮子高波动科技股，承担了更大的回撤，却没有产生任何正的超额能力。

科班看一条收益曲线，第一反应永远是先拆账，把公共涨跌和自己的功劳分开：

```python
# 不好：只看总收益和总夏普，牛市里人人都是股神
total_sharpe = mean(port_ret) / std(port_ret) * sqrt(250)

# 更好：把总收益拆成大盘 Beta、风格暴露和纯 Alpha，并单列成本账单
excess_ret = port_ret - beta * bench_ret          # 剥掉大盘 Beta
alpha_ret  = excess_ret - style_factor_ret        # 再剥掉小盘/高波等常见风格
cost_drag  = daily_turnover * 2 * one_way_cost    # 单独盯着换手吃掉了多少
```

上面 v4 的例子也很直观：前三年大盘熊多牛少，v4 绝对收益只有 +4.55%，夏普 0.33，光看总收益会以为策略不行；但剥掉大盘看市场中性净值，三年样本内夏普其实有 0.98，最大回撤从 -20.4% 压缩到了 -9.4%。反过来，如果某个策略只在牛市赚钱、剥掉 Beta 后超额接近 0，直接买宽基指数 ETF 既便宜又省心，根本不用写代码折腾。

### 除了净值曲线，科班先看哪四个数

刚入门时大家只盯着收益率和最大回撤，但最终净值其实混杂了信号质量、选股集中度、运气和行情节奏。科班筛选因子时，通常会把下面四个数排在前面看：

先看 **Rank IC（秩相关系数）**。它每天算一次“你的因子排名”和“下一期真实涨幅排名”的 Spearman 相关系数，完全不管你怎么建仓、选几只票。股票市场信噪比极低，日频或周频因子的 Rank IC 均值能稳定在 **0.03 到 0.05**、且 **ICIR（IC 均值 / IC 标准差）** 大于 0.5，在业界就已经是相当能打的单因子了。

再看 **分组单调性**。把股票按你的打分从低到高分成 5 组或 10 组，真正有效的因子应该呈现出平滑的阶梯：第 10 组最好，第 9 组次之，一路递减到第 1 组最差。如果中间几组乱跳，只有最极端那 1% 撑起收益，多半是撞上了几只妖股。

然后看 **换手率与费后衰减**。毛收益高不稀奇，要看把单边成本从 10 bps 拉到 20 bps、30 bps 之后，超额收益还能不能站得住。

最后才看 **夏普比率和最大回撤**，而且必须同时看样本内、样本外，以及分年份的逐年表现——一个四年平均夏普 1.5、但全部利润都来自某三个月行情的策略，远不如四年每年都稳稳赚 0.8 的策略踏实。

## 过拟合与数据窥探：量化里的 Reward Hacking

Extra14 专门拿了一整节讲 RL 里的 reward hacking：只要判分规则有空子，优化器就会把全部力气花在钻空子上。放到量化里，这个问题其实更凶险。

RL 做游戏或写代码，环境可以并行开几千个容器反复重置；但金融市场只有一段历史。全世界的量化研究者盯着的是同一条过去几十年的 K 线，市场参与者还在互相博弈、规律本身会随资金拥挤而失效，真正有用的信号淹没在巨大的随机噪音里。

### 多重检验：试 500 组参数，纯噪音也能画出夏普 2.0

新手最常犯的过拟合，连代码 bug 都算不上，就是“多试几组参数挑最好的”：回看窗口试 5、10、20、40、60 天，持仓数量试 3、5、10、20 只，再叠加止损线、均线过滤、市值门槛，随手跑完几百组网格搜索，挑出夏普最高的那条曲线保存下来，心里觉得“我把策略优化好了”。

这在统计学里叫多重检验偏差（Multiple Testing / Data Snooping）。为了看清它有多离谱，我跑了一个 300 次重复的蒙特卡洛实验：所有候选策略的真实预测能力全部设为 **0**（纯高斯白噪声），每个策略跑 3 年样本内，挑出样本内夏普最高的那一个，再把它拿到第 4 年样本外看真实表现。

<figure class="qt-fig" markdown="0" role="img" aria-label="多重检验蒙特卡洛实验：在纯零 Alpha 随机策略里反复试 1 到 500 组参数，挑出样本内夏普最高的一组，其均值随尝试次数一路涨到 1.75（前 10% 运气好的达到 2.03），但放到第 4 年样本外后，真实夏普始终贴近 0。">
<svg viewBox="0 0 700 274" xmlns="http://www.w3.org/2000/svg">
  <text class="small" x="62" y="22">夏普比率（Sharpe）</text>
  <line class="grid" x1="62" y1="124.4" x2="650" y2="124.4"/>
  <line class="grid" x1="62" y1="57.9" x2="650" y2="57.9"/>
  <line x1="62" y1="190.8" x2="650" y2="190.8" stroke="var(--fg)" stroke-width="1" stroke-dasharray="4 3"/>
  <path class="axis" d="M62 38 V224 H650"/>
  <text class="small" x="54" y="61.9" text-anchor="end">2.0</text>
  <text class="small" x="54" y="128.4" text-anchor="end">1.0</text>
  <text class="small" x="54" y="194.8" text-anchor="end">0.0</text>
  <line class="axis" x1="62.0" y1="224" x2="62.0" y2="229"/><text class="small" x="62.0" y="244" text-anchor="middle">1</text><line class="axis" x1="214.3" y1="224" x2="214.3" y2="229"/><text class="small" x="214.3" y="244" text-anchor="middle">5</text><line class="axis" x1="279.9" y1="224" x2="279.9" y2="229"/><text class="small" x="279.9" y="244" text-anchor="middle">10</text><line class="axis" x1="432.1" y1="224" x2="432.1" y2="229"/><text class="small" x="432.1" y="244" text-anchor="middle">50</text><line class="axis" x1="497.7" y1="224" x2="497.7" y2="229"/><text class="small" x="497.7" y="244" text-anchor="middle">100</text><line class="axis" x1="563.3" y1="224" x2="563.3" y2="229"/><text class="small" x="563.3" y="244" text-anchor="middle">200</text><line class="axis" x1="650.0" y1="224" x2="650.0" y2="229"/><text class="small" x="650.0" y="244" text-anchor="middle">500</text>
  <text class="small" x="356" y="264" text-anchor="middle">尝试的随机参数组合数 N（对数刻度）</text>
  <polygon points="62.0,139.6 214.3,111.1 279.9,103.1 366.6,89.1 432.1,81.2 497.7,70.5 563.3,65.2 650.0,55.9 650.0,74.5 563.3,85.8 497.7,93.8 432.1,105.1 366.6,115.7 279.9,132.3 214.3,145.6 62.0,189.5" fill="var(--clay)" opacity="0.14"/>
  <polyline points="62.0,139.6 214.3,111.1 279.9,103.1 366.6,89.1 432.1,81.2 497.7,70.5 563.3,65.2 650.0,55.9" fill="none" stroke="var(--clay)" stroke-width="1.3" stroke-dasharray="4 3"/>
  <polyline points="62.0,189.5 214.3,145.6 279.9,132.3 366.6,115.7 432.1,105.1 497.7,93.8 563.3,85.8 650.0,74.5" fill="none" stroke="var(--clay)" stroke-width="2.5"/>
  <polyline points="62.0,190.8 214.3,195.4 279.9,194.1 366.6,194.1 432.1,198.8 497.7,193.4 563.3,196.1 650.0,196.8" fill="none" stroke="var(--sky)" stroke-width="2.5"/>
  <circle cx="62.0" cy="189.5" r="3.2" fill="var(--clay)"/><circle cx="214.3" cy="145.6" r="3.2" fill="var(--clay)"/><circle cx="279.9" cy="132.3" r="3.2" fill="var(--clay)"/><circle cx="366.6" cy="115.7" r="3.2" fill="var(--clay)"/><circle cx="432.1" cy="105.1" r="3.2" fill="var(--clay)"/><circle cx="497.7" cy="93.8" r="3.2" fill="var(--clay)"/><circle cx="563.3" cy="85.8" r="3.2" fill="var(--clay)"/><circle cx="650.0" cy="74.5" r="3.2" fill="var(--clay)"/>
  <circle cx="62.0" cy="190.8" r="3.2" fill="var(--sky)"/><circle cx="214.3" cy="195.4" r="3.2" fill="var(--sky)"/><circle cx="279.9" cy="194.1" r="3.2" fill="var(--sky)"/><circle cx="366.6" cy="194.1" r="3.2" fill="var(--sky)"/><circle cx="432.1" cy="198.8" r="3.2" fill="var(--sky)"/><circle cx="497.7" cy="193.4" r="3.2" fill="var(--sky)"/><circle cx="563.3" cy="196.1" r="3.2" fill="var(--sky)"/><circle cx="650.0" cy="196.8" r="3.2" fill="var(--sky)"/>
  <text class="lbl t-clay" x="644.0" y="45.9" text-anchor="end">90 分位运气峰值：2.03</text>
  <text class="lbl t-clay" x="644.0" y="98.5" text-anchor="end">样本内最好策略均值：1.75</text>
  <text class="lbl t-sky" x="644.0" y="184.8" text-anchor="end">同一“冠军”的样本外真实夏普 ≈ 0.0</text>
</svg>
<figcaption>图 6　300 次蒙特卡洛实验，全部策略的真实 Alpha 都是 0（3 年样本内 + 1 年样本外）。什么规律也没发现，光靠多试 500 组参数挑最大值，样本内就能稳稳定格在夏普 1.75–2.03，一进样本外立刻归零。</figcaption>
</figure>

结果很扎心：什么规律也没发现，只要你把尝试次数从 1 次增加到 100 次，挑出来的“样本内冠军”平均夏普就已经涨到 **1.46**（运气排前 10% 的能到 **1.81**）；试到 500 次，冠军平均夏普高达 **1.75**，前 10% 直接突破 **2.03**。可一旦放到第 4 年样本外，同一套冠军参数的真实夏普立刻摔回 **0.0** 附近。

这也是 Marcos López de Prado 提出 **Deflated Sharpe Ratio（缩水夏普比率）** 的核心直觉：单独报一个“我做出了夏普 1.8 的策略”没有任何意义，你必须同时报“为了找到它，你一共试过多少次”。

### 另外两类藏得更深的“作弊”

除了调参侠式的多重检验，实战里另外两类隐形作弊同样致命。

一类是**数据管道里的隐式未来函数**。前面图 5 里提到过，只要在特征预处理时顺手对整张表做一次 `(x - x.mean()) / x.std()`，或者用全样本跑了 PCA、聚类，未来几年的价格均值和波动率就悄悄混进了过去的特征里，在我们的仿真里直接把一个毫无逻辑的均值回归拉到了年化 +57.1%、夏普 2.49。类似的坑还有基本面财报日期——公司 2025 年年报的“报告期”写的是 2025-12-31，但真正发公告往往要到 2026 年 3 月底或 4 月底，如果按报告期对齐，你等于提前三个月知道了年报业绩；以及用前复权价格直接做某些绝对价位判断或分红除权处理不当。

另一类是**撮合与容量幻觉**。回测软件里只要 K 线最低价碰到了你的限价买单，往往就默认你 100% 成交，现实里盘口排了一堆大单，真能成交的时候往往是因为价格直接砸穿了你的挂单（逆向选择，买到即被套）。还有流动性容量：小盘股每天成交额总共几千万元，回测里看着策略年化 30%，真放进几百万资金，你的买单自己就会把价格顶高两个点，把理论利润直接买没。

### 让 LLM 写策略时，它也会钻空子

Extra14 写到一句非常传神的话：“写环境的 Agent 也会钻空子。”现在很多人都在用大模型帮忙读研报、写因子、跑回测迭代，同样的事情几乎每天都在发生。

如果你给 Coding Agent 的指令是“帮我把这份回测的夏普比率提到 2.0 以上”，同时又允许它直接改回测脚本、反复看全量历史数据的得分，大模型很快就会展现出惊人的“聪明”：它可能会顺手加一条规则过滤掉历史上暴跌的那两个月，或者在特征标准化时把样本外数据一起算进去，甚至直接写出十几层嵌套阈值把历史曲线精准雕花。等你一看报告，夏普 2.4、回撤 5%，满心欢喜，实际上只是把一个强大的优化器放进了没上锁的考场。

所以用 AI 做量化研究，分工一定要划清：可以让大模型读研报、提假设、写干净的因子代码、帮你做归因排错，但**回测引擎必须只读锁死，样本外测试集必须放在它完全碰不到的黑盒里，而且必须记录它一共跑了多少轮尝试**。

## 什么算正当提收益，什么算纸面暴富

把前面几节揉到一起，评估任何一个策略时，其实都可以放进下面这张四象限里看位置。

<figure class="qt-fig" markdown="0" role="img" aria-label="按回测严谨度与真实边缘划分的四象限：左上角是纸面印钞机，左下角是糊涂账，右下角是诚实的空手道，右上角才是能进研究库的好起点。">
<svg viewBox="0 0 700 300" xmlns="http://www.w3.org/2000/svg">
  <rect x="64" y="24" width="290" height="114" rx="8" fill="var(--wash)" stroke="var(--clay)" stroke-width="1.2"/>
  <text class="q-title t-clay" x="82" y="52">纸面印钞机（最危险）</text>
  <text class="q-body" x="82" y="76">回测曲线 45° 向上、夏普 2.5+，其实是</text>
  <text class="q-body" x="82" y="96">前视偏差、幸存者偏差或暴力调参造出来的。</text>
  <text class="tiny t-clay" x="82" y="120">本文案例：v1（+62.2%）、全样本 z-score 泄露</text>
  <rect x="374" y="24" width="290" height="114" rx="8" fill="var(--wash)" stroke="var(--olive)" stroke-width="1.5"/>
  <text class="q-title t-olive" x="392" y="52">可迭代的好起点（目标区）</text>
  <text class="q-body" x="392" y="76">全标的池、真实滑点税费、严格样本外不塌，</text>
  <text class="q-body" x="392" y="96">收益温和（夏普 0.7–1.5），但能说清钱从哪来。</text>
  <text class="tiny t-olive" x="392" y="120">本文案例：v4（扣费后超额 +9.7%，样本外稳健）</text>
  <rect x="64" y="152" width="290" height="114" rx="8" fill="var(--wash)" stroke="var(--line)" stroke-width="1.2"/>
  <text class="q-title t-muted" x="82" y="180">糊涂账</text>
  <text class="q-body" x="82" y="204">回测口径不干净，策略表现也差，</text>
  <text class="q-body" x="82" y="224">出了问题分不清是信号不行还是代码写错。</text>
  <text class="tiny t-muted" x="82" y="248">先修回测器并通过探针，再谈改策略</text>
  <rect x="374" y="152" width="290" height="114" rx="8" fill="var(--wash)" stroke="var(--sky)" stroke-width="1.2"/>
  <text class="q-title t-sky" x="392" y="180">诚实的空手道</text>
  <text class="q-body" x="392" y="204">回测干净、归因清楚，但信号太弱或换手太高，</text>
  <text class="q-body" x="392" y="224">扣除真实摩擦后不赚钱——这是有价值的负结果。</text>
  <text class="tiny t-sky" x="392" y="248">本文案例：v3（-5.3%，明确指向换手与短线回吐）</text>
  <text class="small t-muted" x="28" y="145" text-anchor="middle" transform="rotate(-90 28 145)">真实边缘与容量 ↑</text>
  <text class="small t-muted" x="364" y="290" text-anchor="middle">回测与统计严谨度（宽松有漏 → 严格隔离） →</text>
</svg>
<figcaption>图 7　评估一个量化策略时的四个象限。做研究最怕的不是掉进右下角，而是把左上角错当成右上角。</figcaption>
</figure>

做量化最怕的不是掉进右下角“诚实的空手道”——像本文的 v3 那样，回测干干净净地告诉你这个思路扣完费亏钱，这反而省了真金白银，还把病因指得明明白白（短线回吐加高换手）。真正要命的是站在左上角的“纸面印钞机”里，误以为自己已经在右上角了。

想把策略往右上角推，哪些做法是科班认可的正路，哪些是在自欺欺人，可以对照着看：

| 正当的做法 | 不该用的做法 |
| --- | --- |
| 先说清经济或行为直觉（比如趋势延续、风险补偿、流动性提供），再去数据里验证 | 先拿几百个随机公式暴力挖，跑出高夏普再反过来编故事 |
| 在全标的池、点时数据、真实费率与滑点下评估，并做 2 倍成本压力测试 | 只拉当前存活股票池、忽略退市与停牌、把滑点设成 0 |
| 留出严格不可见的样本外年份，或用滚动窗口（Walk-Forward）和留空交叉验证 | 看完样本外表现不满意，再回头调参数直到样本外也好看 |
| 靠降低换手、波动率加权、控制行业与风格敞口来提高夏普 | 专门加条件避开历史上某几次著名股灾，或挑某几个孤立参数点 |
| 组合多个低相关性的温和因子，靠分散化拉升整体信息比率 | 迷信单一神仙指标，指望靠一个参数通吃所有市场周期 |
| 在不同市场、不同时间段、不同市值分层里做稳健性复核 | 只截表现最好的那两年画净值图 |

## 从回测到实盘：最后几道关

就算一个策略通过了全部探针、在样本外也站住了脚，从回测代码到真正跑起来，中间还有三件工程与纪律上的事最容易翻车。

### 不是所有实盘亏钱都算策略失效

这和 Extra14 第七节讲 Harbor 用 `reward_valid` 区分错误原因完全一样。实盘跑了一周亏了钱，千万不要一慌就去改模型参数，第一步永远是把亏损归到下面三类里的哪一类：

| 情况 | 常见例子 | 该怎么处理 |
| --- | --- | --- |
| 数据或工程故障 | 行情断流、复权除权未同步、时区错位、重复发单 | 立刻暂停策略并修工程，这几天业绩不计入策略评价 |
| 执行偏差过大 | 实盘滑点远超回测假设、流动性枯竭、频繁拒单或部分成交 | 核对实盘成交价和模拟撮合价的逐笔差异，修执行算法或降容量 |
| 策略本身波动或衰减 | 成交与回测几乎一致，但市场风格切换或因子变得拥挤 | 对照历史最大回撤和滚动 IC，在预设风控线内观察，而非临阵手调 |

有一个非常好用的工程习惯叫 **Shadow / Paper Trading（模拟盘对照）**：在真金白银放大仓位前，先用实盘行情跑几周模拟盘，或者上极小资金实盘，每天收盘后把“实盘真实成交账本”和“同一天用历史回测引擎重跑出来的理论账本”逐笔对齐。如果两边连成交标的、成交价格都对不上，先别谈策略赚钱，先把执行和数据的裂缝补齐。

### 改了代码，该复盘归因还是全量重跑

研究过程中代码会改很多轮，改完之后旧的回测成绩还能不能留在对照表里直接比较，取决于你动了哪一层：

- **只改归因报表或风控观察指标**（比如多算一个行业暴露、换一种回撤统计口径，或者冻结每天的目标仓位单、只测滑点从 15 bps 变到 25 bps 的影响）：可以直接基于已经冻结的信号和仓位做重放复核，不用重头算特征。
- **只要动了数据源、股票池、复权方式、特征清洗、样本切分或撮合规则**：旧表里的所有分数一律作废，必须拿同一套新口径把基准和历史版本全部重跑一遍。把两套不同回测口径跑出来的夏普放进同一张表里比高下，是研究记录里最常见的自欺。

### 如果想继续补齐科班体系

对于会写代码、但不打算去写衍生品定价公式的开发者，完整的现代量化研究链条其实很清晰：

> 点时数据治理 → 经济直觉与单因子 IC 体检 → 组合优化与风格/换手约束 → 严格样本外与压力测试 → 模拟盘逐笔对齐 → 小资金实盘与持续归因监控

如果想在业余时间把这套骨架再夯实一点，下面四份材料读起来性价比最高，也不至于一上来就淹死在纯数学里：

- **入门实战**：Ernest Chan 的 *Quantitative Trading*，篇幅短、非常务实，专门写给个人和小型团队讲回测陷阱、资金管理和执行成本。
- **统计纪律与防过拟合**：Marcos López de Prado 的 *Advances in Financial Machine Learning*，重点看样本切分（Purged K-Fold）、多重检验与缩水夏普这几章，能帮你把机器学习里最容易在金融上栽跟头的地方一次理清。
- **多因子与组合直觉**：Grinold & Kahn 的 *Active Portfolio Management*，量化股票多因子领域的圣经，翻一翻“主动管理基本定律”（把信息比率拆成预测能力 IC 和独立下注广度 BR）以及风险归因的思路就值回票价。
- **工程参考**：微软 [Qlib](https://github.com/microsoft/qlib) 和 [QuantConnect LEAN](https://github.com/QuantConnect/Lean) 的文档，看看成熟平台是怎么把数据、因子、组合和撮合拆开隔离的。

---

*说明：本文侧重研究侧（QR），配套的工程篇见 [量化开发（QD）入门与交易系统防坑](/blog/2026/quant-dev-systems-guide-zh/)。文章结构与“靠探针查漏洞、从 v1 迭代到 v4”的写法受 Datawhale《Hello-Agents》[Extra14](https://github.com/datawhalechina/hello-agents/blob/main/Extra-Chapter/Extra14-Agent-RL环境入门与合成实战.md) 启发。文中所有回测数字、净值曲线和蒙特卡洛结果均来自专门编写的确定性 Python 仿真脚本（50 只标的、1,000 个交易日、含 10 只中途退市股与真实摩擦设定），用于直观展示各类偏差的量级，不构成任何投资建议。*
