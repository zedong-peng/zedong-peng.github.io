---
layout: post
title: "量化开发（QD）入门指南：一笔订单背后，交易系统是怎么搭的"
date: 2026-12-08 09:00:00 +0800
lang: zh-CN
description: "上一篇写了研究侧的 QR 指南，这篇是配套的 QD（量化开发）篇：交易所订单簿怎么撮合，一笔订单穿过风控和状态机要过哪几道关，尾延迟为什么比均值致命，以及怎么让回测和实盘跑同一份代码。"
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

上一篇 [量化研究（QR）入门指南](/blog/2026/quant-intro-and-backtest-zh/) 讲了策略是怎么做出来的。这一篇把镜头挪到另一半战场：**QD（Quantitative Developer，量化开发工程师）**。

写过互联网后端的人刚开始看 QD，容易觉得两边差不多——不就是接个 API 收行情、跑逻辑、发下单请求、写数据库吗？真正动手写过交易系统才知道，普通后端追求的是高吞吐、可扩展、允许最终一致和偶尔抖出 20 毫秒；而在交易系统里，丢一个包重试发重单、浮点数差出 `1e-16` 导致没平仓、或者行情剧烈波动时垃圾回收卡了 10 毫秒，随便撞上一条，都能在几分钟里把策略大半年赚的超额赔进去。

这篇不堆架构名词，顺着真实市场运转的顺序讲清楚四件事：交易所内部长什么样、一笔订单穿过系统的生死细节、为什么 QD 死盯尾延迟，以及怎么消灭“回测和实盘两张皮”。

## QD 到底在造什么

如果把一家量化团队拆成三个角色，边界非常清楚：QR 负责找规律（买卖什么），普通互联网后端擅长抗高并发请求，而 QD 负责造一台**不能算错账、不能发重单、坏天气里也不卡顿的金融状态机**。

落实到日常工作，QD 往往同时扛两块活：一块在**研究侧**（给 QR 建干净的点时数据湖、加速大规模回测、让研究和实盘共用一套内核），另一块在**生产交易侧**（行情接入、订单簿、硬风控网关、订单管理 OMS、对账和低延迟执行）。

<figure class="q-fig" markdown="0" role="img" aria-label="交易系统全景：研究侧负责点时数据与策略信号，交易热路径串起行情接入、订单簿、策略内核、独立硬风控网关、OMS 状态机和交易所，底部旁路负责异步落盘、对账与熔断。">
<svg viewBox="0 0 700 292" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="d-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--muted)"/>
    </marker>
    <marker id="d-clay" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--clay)"/>
    </marker>
  </defs>
  <rect class="zone-sky" x="14" y="10" width="672" height="68" rx="9"/>
  <text class="b-title t-sky" x="28" y="34">研究侧（QR 产出策略，QD 建数据与回测底座）</text>
  <text class="b-sub" x="28" y="58">点时数据湖  →  统一回测引擎  →  冻结后的策略核心（与实盘同源）</text>
  <line x1="350" y1="78" x2="350" y2="98" stroke="var(--sky)" stroke-width="1.6" marker-end="url(#d-arr)"/>
  <rect class="zone-olive" x="14" y="104" width="672" height="100" rx="9"/>
  <text class="b-title t-olive" x="28" y="126">实盘热路径（QD 主场：零阻塞、状态严格确定）</text>
  <rect class="box" x="26" y="138" width="112" height="52" rx="6"/>
  <text class="b-title" x="82" y="160" text-anchor="middle">行情与盘口</text>
  <text class="tiny t-muted" x="82" y="178" text-anchor="middle">Feed + LOB</text>
  <line class="edge" x1="138" y1="164" x2="156" y2="164" marker-end="url(#d-arr)"/>
  <rect class="box" x="162" y="138" width="112" height="52" rx="6"/>
  <text class="b-title" x="218" y="160" text-anchor="middle">策略内核</text>
  <text class="tiny t-muted" x="218" y="178" text-anchor="middle">产出目标单</text>
  <line class="edge" x1="274" y1="164" x2="292" y2="164" marker-end="url(#d-arr)"/>
  <rect class="box card-clay" x="298" y="138" width="128" height="52" rx="6"/>
  <text class="b-title t-clay" x="362" y="160" text-anchor="middle">硬风控网关</text>
  <text class="tiny t-clay" x="362" y="178" text-anchor="middle">限额·限频·熔断</text>
  <line class="edge" x1="426" y1="164" x2="444" y2="164" marker-end="url(#d-arr)"/>
  <rect class="box" x="450" y="138" width="112" height="52" rx="6"/>
  <text class="b-title" x="506" y="160" text-anchor="middle">OMS 状态机</text>
  <text class="tiny t-muted" x="506" y="178" text-anchor="middle">幂等·账本</text>
  <line class="edge" x1="562" y1="164" x2="580" y2="164" marker-end="url(#d-arr)"/>
  <rect class="box box-wash" x="586" y="138" width="88" height="52" rx="6"/>
  <text class="b-title" x="630" y="160" text-anchor="middle">交易所</text>
  <text class="tiny t-muted" x="630" y="178" text-anchor="middle">FIX / WS</text>
  <rect class="box box-wash" x="14" y="226" width="672" height="54" rx="9"/>
  <text class="b-title" x="28" y="248">异步旁路（绝不阻塞上面那条热路径）</text>
  <text class="b-sub" x="28" y="268">WAL 持久化与事件录制（确定性回放） · 交易所定时/重启对账 · 独立监控与一键 Kill Switch</text>
  <line x1="218" y1="190" x2="218" y2="222" stroke="var(--muted)" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#d-arr)"/>
  <line x1="506" y1="190" x2="506" y2="222" stroke="var(--muted)" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#d-arr)"/>
  <line x1="362" y1="226" x2="362" y2="194" stroke="var(--clay)" stroke-width="1.5" marker-end="url(#d-clay)"/>
</svg>
<figcaption>图 1　量化系统的三层分工：研究侧找信号，实盘热路径管执行，异步旁路管持久化、对账和紧急熔断。</figcaption>
</figure>

先把几个高频术语落到工程直觉上，后面读起来会顺很多：

| QD 常用词 | 对应的工程直觉 | 干什么用的 |
| --- | --- | --- |
| LOB（限价订单簿） | 按价格排队的内存双向队列 | 交易所内部维护的实时买盘、卖盘深度表 |
| Feed Handler | 市场数据解包器 | 接交易所行情流，在本地内存里重建最新订单簿 |
| OMS（订单管理系统） | 强一致订单状态机 + 账本 | 管住每笔委托从发出、确认、部分成交到撤单的全部状态 |
| EMS（执行系统） | 拆单路由器（如 TWAP/VWAP） | 把一笔大仓位拆成小单，挑时机和通道打进市场 |
| Pre-Trade Risk & Kill Switch | 独立限流网关 + 物理断路器 | 发单前的硬性资金检查，以及一键冻结全撤的熔断开关 |
| Reconciliation（对账） | 强校验状态同步 | 把本地账本和交易所真实持仓、挂单逐笔核平 |
| Tick-to-Trade（T2T） | 热路径端到端耗时 | 从收到行情包到发出下单包的全部时间 |

## 先看懂交易所怎么撮合：订单簿与行情流

没做过交易工程之前，看 K 线很容易产生一个错觉：仿佛每只股票在任意时刻都有一个唯一的“当前价格”，你想买多少就能按这个价买到多少。

真实的电子交易所里没有“当前价格”这个单一数字，只有一本**限价订单簿（Limit Order Book，简称 LOB）**。所有还没成交的卖单按价格从低到高排在上面（Ask），所有买单按价格从高到低排在下面（Bid），同一价格按先后顺序排队（价格优先、时间优先）。

<figure class="q-fig" markdown="0" role="img" aria-label="限价订单簿（LOB）示意图：上方是按价格从低到高排队的卖盘（Ask），下方是按价格从高到低排队的买盘（Bid），中间空隙是买卖价差（Spread）。把单子挂在队列里等成交的是 Maker，跨过价差立刻吃掉对手盘的是 Taker。">
<svg viewBox="0 0 700 256" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="l-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--sky)"/>
    </marker>
    <marker id="l-clay" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--clay)"/>
    </marker>
  </defs>
  <text class="b-title" x="30" y="26">卖盘队列（Ask，谁卖得便宜谁排前面）</text>
  <text class="mono-s t-muted" x="30" y="54">100.03</text>
  <rect x="92" y="40" width="220" height="20" rx="3" fill="var(--clay)" opacity="0.22"/>
  <text class="tiny t-clay" x="320" y="54">820 股（卖三）</text>
  <text class="mono-s t-muted" x="30" y="80">100.02</text>
  <rect x="92" y="66" width="150" height="20" rx="3" fill="var(--clay)" opacity="0.34"/>
  <text class="tiny t-clay" x="250" y="80">540 股（卖二）</text>
  <text class="mono-s t-clay" x="30" y="106" font-weight="600">100.01</text>
  <rect x="92" y="92" width="96" height="20" rx="3" fill="var(--clay)" opacity="0.52"/>
  <text class="tiny t-clay" x="196" y="106" font-weight="600">310 股（卖一 Best Ask）</text>
  <line x1="26" y1="128" x2="410" y2="128" stroke="var(--line)" stroke-width="1.2" stroke-dasharray="5 3"/>
  <rect x="132" y="117" width="166" height="22" rx="11" fill="var(--wash)" stroke="var(--line)"/>
  <text class="tiny t-muted" x="215" y="132" text-anchor="middle" font-weight="600">买卖价差 Spread = 0.01</text>
  <text class="mono-s t-olive" x="30" y="160" font-weight="600">100.00</text>
  <rect x="92" y="146" width="128" height="20" rx="3" fill="var(--olive)" opacity="0.50"/>
  <text class="tiny t-olive" x="228" y="160" font-weight="600">420 股（买一 Best Bid）</text>
  <text class="mono-s t-muted" x="30" y="186">99.99</text>
  <rect x="92" y="172" width="190" height="20" rx="3" fill="var(--olive)" opacity="0.32"/>
  <text class="tiny t-olive" x="290" y="186">690 股（买二）</text>
  <text class="mono-s t-muted" x="30" y="212">99.98</text>
  <rect x="92" y="198" width="245" height="20" rx="3" fill="var(--olive)" opacity="0.20"/>
  <text class="tiny t-olive" x="345" y="212">950 股（买三）</text>
  <text class="b-title" x="30" y="242">买盘队列（Bid，谁出价高谁排前面）</text>
  <rect class="box" x="444" y="42" width="240" height="82" rx="8"/>
  <text class="b-title t-clay" x="460" y="66">Taker（主动吃单）</text>
  <text class="b-sub" x="460" y="88">直接报 100.01 买走卖一的挂单。</text>
  <text class="b-sub" x="460" y="108">立刻成交，但要付价差和较高费率。</text>
  <path d="M444,96 L336,102" fill="none" stroke="var(--clay)" stroke-width="1.6" marker-end="url(#l-clay)"/>
  <rect class="box" x="444" y="142" width="240" height="82" rx="8"/>
  <text class="b-title t-sky" x="460" y="166">Maker（被动挂单）</text>
  <text class="b-sub" x="460" y="188">报 100.00 排在买一队尾等别人砸。</text>
  <text class="b-sub" x="460" y="208">省价差甚至拿返佣，但可能排不到。</text>
  <path d="M444,162 L352,156" fill="none" stroke="var(--sky)" stroke-width="1.6" marker-end="url(#l-arr)"/>
</svg>
<figcaption>图 2　交易所撮合引擎里没有“当前价格”这个单值，只有左右两排按“价格优先、时间优先”排队的限价订单簿（LOB）。</figcaption>
</figure>

看懂这张图，交易里的很多词一下子就透了：

- **价差（Spread）**：卖一价减去买一价，也就是买盘和卖盘之间那道缝。流动性越好的大盘股，这道缝越窄；冷门小票这道缝可能宽到几个百分点。
- **Taker 和 Maker**：如果你急着成交，直接报卖一价（100.01）买走别人的挂单，你消耗了盘口流动性，叫 **Taker（吃单）**，成交快但要付出价差和较高的手续费；如果你报买一价（100.00）排在队尾等别人来卖给你，你提供了流动性，叫 **Maker（挂单）**，能省掉价差甚至拿到交易所返佣，代价是行情一路往上跑时你可能根本排不到成交。
- **冲击成本**：卖一只有 310 股，如果你非要一口气市价买 1,000 股，就会把卖一、卖二一路吃穿到卖三，真实成交均价远高于你下单前看到的 100.01。

交易所对外推送的行情数据也分三档粒度：**L1** 只告诉你买一卖一价格和数量；**L2** 告诉你买卖各前 5 档或 10 档的聚合深度；**L3（逐笔委托与逐笔成交）** 把每一笔新挂单、撤单和成交按序号发给你，QD 在本地实时拼出完整的订单簿，连自己排在队列第几位都能算出来。为了快，很多交易所把行情走 **UDP 组播**广播出去（丢包靠序号自己补），而报单和回报走可靠的 **TCP / FIX** 专用通道。

## 一笔订单的一生：四个最容易出事故的细节

策略算好要买 500 股之后，指令从离开策略内核到真正落进账本，要穿过四个最容易把新手坑惨的关口。

### 1. 发单前：不可绕过的硬风控网关

交易系统第一条铁律：**策略代码绝对不能直接连交易所。** 每一笔订单出去之前，必须经过一个独立进程（甚至独立网关）做的 **Pre-Trade Risk Check**，把单笔最大金额、每秒最大发单频率、单标的和账户总敞口、价格偏离盘口幅度，以及自成交防范全部卡死。

量化史上最惨痛的反面教材是 2012 年的**骑士资本（Knight Capital）**：他们在部署新代码时漏更新了 8 台服务器里的 1 台，意外激活了一段废弃多年的测试标志位，开盘后系统疯了一样连发数百万笔错单，没有自动熔断兜底，**45 分钟亏掉 4.4 亿美元**，一家顶级做市商瞬间崩盘。所以真正上线前，风控网关必须带一个独立于策略的 **Kill Switch**——一旦触发高危红线，立刻锁死新单并向交易所发“撤销全部挂单”。

### 2. 发单时：整数定点数和幂等号

普通开发习惯用 `float64` 存价格和仓位，在交易系统里这是颗定时炸弹。随便做个小实验就能看到：用浮点数买 300 次 `0.1` 手，再卖 300 次 `0.1` 手平仓，理论上早该空仓了，算完残余仓位却是 **`6.38e-16`**，并不等于 `0`。如果平仓逻辑写着 `if pos != 0:`，半夜就会对着交易所死循环发无效平仓单。同时，交易所对价格有严格的最小变动单位（**Tick Size**，比如 0.01 元），用浮点乘法算出 `100.01000000000001` 会被直接拒单。正规做法是数据进门第一时间全部转成 **`int64` 整数跳数**（按分、厘或整数 tick 记账），彻底告别浮点误差。

另一个大坑是**超时重试**。你发了一笔买单，等了 2 秒没收到回包。注意：这并不代表交易所没收到——很可能交易所已经受理甚至成交了，只是回包丢在路上。如果你像写普通 HTTP 请求那样在 `except TimeoutError:` 里重发一笔新单，结果就是买进了双倍仓位。解决靠**确定性幂等号（`client_order_id`）**：每笔逻辑委托发出前就在本地生成唯一编号，超时重发必须带同一个编号，交易所按它去重，已经受理的直接返回原状态，绝不重复成交。

### 3. 收回报时：单调有限状态机（FSM）

真实交易所内部是多节点异步推消息的，回报经常**乱序**。比如你发了一笔市价单瞬间成交，结果“全部成交（`FILLED`）”的推送比“交易所已确认（`ACKED`）”早到 2 毫秒；或者剩下的半手在撤单路上成交了，先收到 `FILLED`，接着又收到一条迟到的 `CANCEL_REJECT`。

如果代码粗暴地写 `order.state = msg.state`，那条迟到的 `ACKED` 会把已成交的订单倒退回“挂单中”，本地账本瞬间多出一笔“幽灵挂单”。OMS 的核心解法是**单调有限状态机**：给每个状态编好严格递增的等级，允许向前跨级（`PENDING` 直接跳到 `FILLED`），累计成交量只取 `max(old, new)`，一旦进入终态，任何低等级的迟到消息一律忽略。

<figure class="q-fig" markdown="0" role="img" aria-label="订单单调有限状态机：状态只能从待确认、已确认、部分成交单调升向全部成交或已撤单，允许向前跨级，但拒绝任何迟到的低等级消息让状态倒退。">
<svg viewBox="0 0 700 218" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="f-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--olive)"/>
    </marker>
    <marker id="f-bad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--clay)"/>
    </marker>
  </defs>
  <rect class="box" x="14" y="68" width="110" height="50" rx="8"/>
  <text class="tiny t-muted" x="69" y="87" text-anchor="middle">RANK 0</text>
  <text class="b-title" x="69" y="106" text-anchor="middle">PENDING</text>
  <line x1="124" y1="93" x2="154" y2="93" stroke="var(--olive)" stroke-width="1.8" marker-end="url(#f-ok)"/>
  <rect class="box" x="160" y="68" width="110" height="50" rx="8"/>
  <text class="tiny t-muted" x="215" y="87" text-anchor="middle">RANK 1</text>
  <text class="b-title" x="215" y="106" text-anchor="middle">ACKED</text>
  <line x1="270" y1="93" x2="300" y2="93" stroke="var(--olive)" stroke-width="1.8" marker-end="url(#f-ok)"/>
  <rect class="box" x="306" y="68" width="124" height="50" rx="8"/>
  <text class="tiny t-muted" x="368" y="87" text-anchor="middle">RANK 2</text>
  <text class="b-title" x="368" y="106" text-anchor="middle">PARTIAL_FILL</text>
  <line x1="430" y1="93" x2="482" y2="58" stroke="var(--olive)" stroke-width="1.8" marker-end="url(#f-ok)"/>
  <line x1="430" y1="93" x2="482" y2="128" stroke="var(--muted)" stroke-width="1.6" marker-end="url(#f-ok)"/>
  <rect class="box pill-out" x="488" y="30" width="194" height="48" rx="8"/>
  <text class="tiny t-olive" x="585" y="48" text-anchor="middle">终态（不可逆）</text>
  <text class="b-title t-olive" x="585" y="67" text-anchor="middle">FILLED 全部成交</text>
  <rect class="box box-wash" x="488" y="108" width="194" height="48" rx="8"/>
  <text class="tiny t-muted" x="585" y="126" text-anchor="middle">终态（不可逆）</text>
  <text class="b-title" x="585" y="145" text-anchor="middle">CANCELED / REJECTED</text>
  <path d="M69,68 Q260,6 486,42" fill="none" stroke="var(--olive)" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#f-ok)"/>
  <text class="tiny t-olive" x="266" y="22" text-anchor="middle" font-weight="600">允许向前跨级：Fill 比 Ack 先到，直接升到 FILLED</text>
  <path d="M510,78 Q366,182 222,124" fill="none" stroke="var(--clay)" stroke-width="1.8" stroke-dasharray="5 3" marker-end="url(#f-bad)"/>
  <rect x="242" y="172" width="240" height="22" rx="4" fill="var(--bg)"/>
  <text class="tiny t-clay" x="362" y="187" text-anchor="middle" font-weight="600">× 禁止倒退：迟到的 ACK 或撤单拒单必须忽略</text>
</svg>
<figcaption>图 3　OMS 里的单调状态机。不管交易所回报怎么乱序，状态和累计成交量只允许单调递增，避免把已经成交的订单改回“挂单中”。</figcaption>
</figure>

### 4. 崩溃重启时：WAL 与强制对账

服务器随时可能断电、被 OOM 杀掉或者网络闪断。如果进程在有 12 笔挂单在途时 `kill -9` 重启，内存一清空，新手系统重启后以为自己空仓，顺手把 12 笔单子再买一遍，杠杆瞬间翻倍。

正规引擎会把每笔委托状态变更先写进本地追加日志（WAL），更重要的是有一套**开机冷启动协议**：重启后交易门默认锁死（禁止发新单），第一步先调交易所接口把当前的全部挂单（Open Orders）和真实持仓（Positions）拉回来，和本地记录逐笔核对（**Reconciliation**）。能对平才解锁交易；一旦发现对不上的未知仓位，宁可停机叫人排查，绝不带着糊涂账继续下单。

## 为什么 QD 死盯尾延迟，而不是平均值

聊完“不错账、不发重单”，接下来是 QD 最常被问到的话题：**低延迟（Low Latency）**。

普通后端看接口性能，习惯看平均耗时或中位数 p50；做交易的人几乎不看平均值，上来就问 **p99、p99.9 和 Max**。原因藏在市场里的**逆向选择（Adverse Selection）**：平时市场风平浪静，你慢 5 毫秒没人占你便宜；可一旦突发利空、价格在 10 毫秒里砸穿盘口，所有人都在同一毫秒疯抢着撤单，行情流量瞬间暴涨十倍。偏偏就在这最拥挤的瞬间，你代码里的垃圾回收（GC）、互斥锁排队或者同步刷盘全被引爆了——别人 50 微秒撤走了单子，你卡了 8 毫秒，稳稳把全市场最毒的砸盘筹码全接在了手里。

为了直观看到这种尖刺有多吓人，我就在自己这台 Linux 机器上跑了一组真实的 5,000 笔事件计时对比。第一组按普通后端的顺手写法：热路径里加了一把锁、用 `json.dumps` 打日志、`flush()` 并每 40 笔调一次 `os.fsync()` 落盘、开着默认 GC；第二组按 QD 的常规思路改写：单线程无锁整数循环，热路径不序列化也不碰磁盘，只把定长元组塞进预分配环形队列，交给后台线程批量写盘，同时在热循环期间暂停 GC。

<figure class="q-fig" markdown="0" role="img" aria-label="本机 5,000 笔事件实测延迟对比。同步加锁写盘热路径中位数仅 4.6 微秒，但 p99 飙到 1.77 毫秒、峰值 10.2 毫秒；改成无锁异步环形队列后，p99 降到 1.2 微秒、p99.9 仅 3.4 微秒。">
<div class="q-panels">
<svg viewBox="0 0 345 270" xmlns="http://www.w3.org/2000/svg">
  <text class="title" x="48" y="20">延迟分位数对比（对数纵轴）</text>
  <rect x="48" y="27" width="10" height="7" rx="1.5" fill="var(--clay)" opacity="0.82"/>
  <text class="tiny t-muted" x="62" y="34">同步锁 + JSON + fsync</text>
  <rect x="188" y="27" width="10" height="7" rx="1.5" fill="var(--olive)"/>
  <text class="tiny t-muted" x="202" y="34">无锁异步环形缓冲</text>
  <line class="grid" x1="48" y1="232.0" x2="330" y2="232.0"/><text class="tiny t-muted" x="43" y="235.5" text-anchor="end">0.1μs</text><line class="grid" x1="48" y1="196.2" x2="330" y2="196.2"/><text class="tiny t-muted" x="43" y="199.7" text-anchor="end">1μs</text><line class="grid" x1="48" y1="160.3" x2="330" y2="160.3"/><text class="tiny t-muted" x="43" y="163.8" text-anchor="end">10μs</text><line class="grid" x1="48" y1="124.5" x2="330" y2="124.5"/><text class="tiny t-muted" x="43" y="128.0" text-anchor="end">100μs</text><line class="grid" x1="48" y1="88.6" x2="330" y2="88.6"/><text class="tiny t-muted" x="43" y="92.1" text-anchor="end">1ms</text><line class="grid" x1="48" y1="52.8" x2="330" y2="52.8"/><text class="tiny t-muted" x="43" y="56.3" text-anchor="end">10ms</text>
  <path class="axis" d="M48 42 V232 H330"/>
  <rect x="59.2" y="172.4" width="15" height="59.6" rx="2" fill="var(--clay)" opacity="0.82"/><rect x="78.2" y="221.2" width="15" height="10.8" rx="2" fill="var(--olive)"/><text class="tiny t-muted" x="76.2" y="248" text-anchor="middle">p50</text><text class="tiny t-clay" x="66.7" y="168.4" text-anchor="middle">5</text><text class="tiny t-olive" x="85.7" y="217.2" text-anchor="middle">0.2</text><rect x="115.6" y="134.3" width="15" height="97.7" rx="2" fill="var(--clay)" opacity="0.82"/><rect x="134.6" y="221.2" width="15" height="10.8" rx="2" fill="var(--olive)"/><text class="tiny t-muted" x="132.6" y="248" text-anchor="middle">均值</text><text class="tiny t-clay" x="123.1" y="130.3" text-anchor="middle">53</text><text class="tiny t-olive" x="142.1" y="217.2" text-anchor="middle">0.2</text><rect x="172.0" y="79.7" width="15" height="152.3" rx="2" fill="var(--clay)" opacity="0.82"/><rect x="191.0" y="193.3" width="15" height="38.7" rx="2" fill="var(--olive)"/><text class="tiny t-muted" x="189.0" y="248" text-anchor="middle">p99</text><text class="tiny t-clay" x="179.5" y="75.7" text-anchor="middle">1.8ms</text><text class="tiny t-olive" x="198.5" y="189.3" text-anchor="middle">1.2</text><rect x="228.4" y="72.6" width="15" height="159.4" rx="2" fill="var(--clay)" opacity="0.82"/><rect x="247.4" y="177.1" width="15" height="54.9" rx="2" fill="var(--olive)"/><text class="tiny t-muted" x="245.4" y="248" text-anchor="middle">p99.9</text><text class="tiny t-clay" x="235.9" y="68.6" text-anchor="middle">2.8ms</text><text class="tiny t-olive" x="254.9" y="173.1" text-anchor="middle">3.4</text><rect x="284.8" y="52.4" width="15" height="179.6" rx="2" fill="var(--clay)" opacity="0.82"/><rect x="303.8" y="137.4" width="15" height="94.6" rx="2" fill="var(--olive)"/><text class="tiny t-muted" x="301.8" y="248" text-anchor="middle">max</text><text class="tiny t-clay" x="292.3" y="48.4" text-anchor="middle">10.2ms</text><text class="tiny t-olive" x="311.3" y="133.4" text-anchor="middle">44</text>
  <text class="tiny t-muted" x="189" y="264" text-anchor="middle">各分位耗时（单位：μs，超千标 ms）</text>
</svg>
<svg viewBox="0 0 345 270" xmlns="http://www.w3.org/2000/svg">
  <text class="title" x="48" y="20">5,000 笔行情下的延迟尖刺</text>
  <line class="grid" x1="48" y1="232.0" x2="330" y2="232.0"/><text class="tiny t-muted" x="43" y="235.5" text-anchor="end">0.1μs</text><line class="grid" x1="48" y1="196.2" x2="330" y2="196.2"/><text class="tiny t-muted" x="43" y="199.7" text-anchor="end">1μs</text><line class="grid" x1="48" y1="160.3" x2="330" y2="160.3"/><text class="tiny t-muted" x="43" y="163.8" text-anchor="end">10μs</text><line class="grid" x1="48" y1="124.5" x2="330" y2="124.5"/><text class="tiny t-muted" x="43" y="128.0" text-anchor="end">100μs</text><line class="grid" x1="48" y1="88.6" x2="330" y2="88.6"/><text class="tiny t-muted" x="43" y="92.1" text-anchor="end">1ms</text><line class="grid" x1="48" y1="52.8" x2="330" y2="52.8"/><text class="tiny t-muted" x="43" y="56.3" text-anchor="end">10ms</text>
  <path class="axis" d="M48 42 V232 H330"/>
  <path d="M48.0,76.2 L49.1,157.6 L50.3,84.0 L51.4,159.2 L52.5,84.6 L53.7,172.4 L54.8,84.9 L55.9,173.4 L57.1,84.7 L58.2,163.0 L59.3,85.8 L60.5,162.3 L61.6,85.4 L62.7,173.1 L63.9,84.9 L65.0,163.8 L66.1,85.3 L67.3,163.4 L68.4,84.3 L69.5,162.8 L70.7,84.9 L71.8,173.1 L72.9,85.6 L74.0,172.4 L75.2,85.2 L76.3,163.8 L77.4,81.5 L78.6,164.2 L79.7,84.4 L80.8,173.1 L82.0,85.7 L83.1,172.1 L84.2,84.8 L85.4,134.2 L86.5,84.5 L87.6,160.0 L88.8,84.9 L89.9,164.8 L91.0,84.1 L92.2,166.8 L93.3,82.3 L94.4,139.8 L95.6,81.8 L96.7,143.0 L97.8,78.4 L99.0,161.3 L100.1,81.0 L101.2,159.1 L102.4,76.0 L103.5,153.6 L104.6,82.5 L105.8,153.7 L106.9,76.0 L108.0,161.9 L109.2,76.6 L110.3,148.0 L111.4,77.5 L112.6,152.9 L113.7,79.2 L114.8,159.5 L116.0,72.1 L117.1,126.8 L118.2,78.4 L119.3,159.1 L120.5,79.8 L121.6,158.5 L122.7,80.3 L123.9,160.0 L125.0,80.5 L126.1,173.8 L127.3,82.0 L128.4,161.6 L129.5,81.7 L130.7,160.3 L131.8,80.3 L132.9,158.8 L134.1,81.1 L135.2,173.4 L136.3,79.7 L137.5,168.0 L138.6,80.2 L139.7,159.0 L140.9,80.6 L142.0,171.4 L143.1,80.1 L144.3,165.0 L145.4,52.4 L146.5,166.8 L147.7,71.2 L148.8,149.9 L149.9,76.7 L151.1,162.8 L152.2,76.2 L153.3,167.0 L154.5,75.9 L155.6,163.0 L156.7,79.3 L157.9,150.9 L159.0,75.6 L160.1,172.7 L161.3,79.4 L162.4,162.1 L163.5,76.9 L164.7,167.7 L165.8,79.3 L166.9,158.4 L168.0,79.7 L169.2,151.9 L170.3,78.9 L171.4,170.5 L172.6,80.4 L173.7,153.8 L174.8,78.7 L176.0,157.3 L177.1,78.7 L178.2,143.7 L179.4,75.7 L180.5,162.5 L181.6,77.6 L182.8,141.4 L183.9,78.6 L185.0,156.2 L186.2,75.9 L187.3,173.4 L188.4,80.2 L189.6,166.3 L190.7,80.5 L191.8,155.2 L193.0,79.7 L194.1,124.0 L195.2,77.8 L196.4,173.4 L197.5,79.0 L198.6,167.7 L199.8,80.5 L200.9,159.2 L202.0,72.6 L203.2,151.9 L204.3,75.0 L205.4,163.4 L206.6,79.7 L207.7,169.3 L208.8,79.2 L210.0,160.1 L211.1,74.0 L212.2,157.3 L213.3,77.5 L214.5,173.1 L215.6,78.7 L216.7,159.1 L217.9,76.9 L219.0,157.7 L220.1,68.7 L221.3,170.2 L222.4,78.9 L223.5,135.9 L224.7,75.6 L225.8,159.8 L226.9,76.3 L228.1,157.3 L229.2,79.5 L230.3,171.1 L231.5,80.1 L232.6,170.8 L233.7,79.2 L234.9,157.9 L236.0,72.8 L237.1,159.1 L238.3,80.6 L239.4,170.5 L240.5,79.8 L241.7,170.8 L242.8,81.2 L243.9,169.3 L245.1,81.2 L246.2,157.6 L247.3,79.3 L248.5,165.4 L249.6,79.8 L250.7,162.5 L251.9,75.7 L253.0,158.8 L254.1,79.2 L255.3,152.1 L256.4,80.2 L257.5,164.8 L258.7,78.3 L259.8,160.9 L260.9,79.4 L262.0,153.3 L263.2,78.8 L264.3,154.3 L265.4,75.2 L266.6,173.4 L267.7,80.7 L268.8,169.1 L270.0,79.8 L271.1,156.8 L272.2,78.3 L273.4,158.8 L274.5,81.3 L275.6,172.7 L276.8,81.3 L277.9,165.0 L279.0,80.9 L280.2,159.8 L281.3,81.4 L282.4,155.4 L283.6,81.6 L284.7,173.4 L285.8,82.7 L287.0,147.1 L288.1,80.0 L289.2,159.4 L290.4,82.1 L291.5,159.8 L292.6,81.7 L293.8,173.8 L294.9,82.3 L296.0,162.7 L297.2,80.3 L298.3,161.6 L299.4,81.9 L300.6,171.7 L301.7,82.0 L302.8,173.1 L304.0,83.0 L305.1,166.3 L306.2,82.7 L307.3,161.9 L308.5,82.5 L309.6,172.4 L310.7,83.1 L311.9,173.4 L313.0,82.7 L314.1,162.7 L315.3,82.9 L316.4,163.8 L317.5,83.1 L318.7,169.9 L319.8,82.2 L320.9,168.5 L322.1,82.3 L323.2,159.7 L324.3,82.0 L325.5,162.1 L326.6,82.6 L327.7,172.7 L328.9,82.5 L330.0,168.5" fill="none" stroke="var(--clay)" stroke-width="1.3" opacity="0.85"/>
  <path d="M48.0,172.7 L49.1,164.2 L50.3,187.9 L51.4,221.2 L52.5,193.3 L53.7,221.2 L54.8,221.2 L55.9,190.9 L57.1,214.9 L58.2,193.3 L59.3,221.2 L60.5,214.9 L61.6,192.1 L62.7,221.2 L63.9,192.1 L65.0,221.2 L66.1,221.2 L67.3,187.0 L68.4,221.2 L69.5,193.3 L70.7,188.8 L71.8,221.2 L72.9,193.3 L74.0,221.2 L75.2,193.3 L76.3,221.2 L77.4,221.2 L78.6,193.3 L79.7,221.2 L80.8,221.2 L82.0,193.3 L83.1,221.2 L84.2,193.3 L85.4,193.3 L86.5,221.2 L87.6,193.3 L88.8,214.9 L89.9,192.1 L91.0,221.2 L92.2,193.3 L93.3,193.3 L94.4,221.2 L95.6,194.7 L96.7,221.2 L97.8,221.2 L99.0,193.3 L100.1,194.7 L101.2,190.9 L102.4,221.2 L103.5,210.4 L104.6,194.7 L105.8,221.2 L106.9,177.1 L108.0,194.7 L109.2,221.2 L110.3,192.1 L111.4,214.9 L112.6,221.2 L113.7,193.3 L114.8,221.2 L116.0,194.7 L117.1,221.2 L118.2,214.9 L119.3,190.9 L120.5,221.2 L121.6,193.3 L122.7,221.2 L123.9,221.2 L125.0,194.7 L126.1,221.2 L127.3,185.4 L128.4,192.1 L129.5,214.9 L130.7,194.7 L131.8,221.2 L132.9,194.7 L134.1,221.2 L135.2,221.2 L136.3,193.3 L137.5,214.9 L138.6,221.2 L139.7,194.7 L140.9,214.9 L142.0,193.3 L143.1,194.7 L144.3,221.2 L145.4,194.7 L146.5,221.2 L147.7,177.6 L148.8,221.2 L149.9,196.2 L151.1,193.3 L152.2,221.2 L153.3,193.3 L154.5,221.2 L155.6,214.9 L156.7,194.7 L157.9,187.9 L159.0,137.4 L160.1,196.2 L161.3,210.4 L162.4,193.3 L163.5,221.2 L164.7,176.2 L165.8,189.8 L166.9,221.2 L168.0,193.3 L169.2,206.9 L170.3,221.2 L171.4,188.8 L172.6,221.2 L173.7,190.9 L174.8,221.2 L176.0,221.2 L177.1,190.9 L178.2,221.2 L179.4,194.7 L180.5,221.2 L181.6,221.2 L182.8,193.3 L183.9,221.2 L185.0,194.7 L186.2,190.9 L187.3,221.2 L188.4,194.7 L189.6,221.2 L190.7,194.7 L191.8,221.2 L193.0,221.2 L194.1,193.3 L195.2,221.2 L196.4,221.2 L197.5,194.7 L198.6,221.2 L199.8,194.7 L200.9,194.7 L202.0,221.2 L203.2,194.7 L204.3,221.2 L205.4,192.1 L206.6,221.2 L207.7,190.9 L208.8,196.2 L210.0,221.2 L211.1,194.7 L212.2,214.9 L213.3,221.2 L214.5,194.7 L215.6,194.7 L216.7,193.3 L217.9,221.2 L219.0,221.2 L220.1,194.7 L221.3,221.2 L222.4,194.7 L223.5,182.5 L224.7,221.2 L225.8,194.7 L226.9,221.2 L228.1,221.2 L229.2,194.7 L230.3,221.2 L231.5,194.7 L232.6,221.2 L233.7,214.9 L234.9,194.7 L236.0,221.2 L237.1,194.7 L238.3,221.2 L239.4,221.2 L240.5,194.7 L241.7,221.2 L242.8,194.7 L243.9,190.9 L245.1,221.2 L246.2,194.7 L247.3,221.2 L248.5,194.7 L249.6,221.2 L250.7,221.2 L251.9,192.1 L253.0,221.2 L254.1,221.2 L255.3,193.3 L256.4,221.2 L257.5,194.7 L258.7,194.7 L259.8,221.2 L260.9,194.7 L262.0,221.2 L263.2,193.3 L264.3,221.2 L265.4,194.7 L266.6,194.7 L267.7,221.2 L268.8,194.7 L270.0,221.2 L271.1,221.2 L272.2,194.7 L273.4,186.2 L274.5,194.7 L275.6,221.2 L276.8,221.2 L277.9,193.3 L279.0,214.9 L280.2,194.7 L281.3,194.7 L282.4,221.2 L283.6,194.7 L284.7,221.2 L285.8,221.2 L287.0,183.9 L288.1,221.2 L289.2,194.7 L290.4,221.2 L291.5,221.2 L292.6,194.7 L293.8,221.2 L294.9,194.7 L296.0,221.2 L297.2,221.2 L298.3,194.7 L299.4,214.9 L300.6,194.7 L301.7,194.7 L302.8,221.2 L304.0,194.7 L305.1,221.2 L306.2,193.3 L307.3,221.2 L308.5,221.2 L309.6,194.7 L310.7,221.2 L311.9,221.2 L313.0,196.2 L314.1,214.9 L315.3,196.2 L316.4,196.2 L317.5,221.2 L318.7,196.2 L319.8,221.2 L320.9,196.2 L322.1,221.2 L323.2,196.2 L324.3,196.2 L325.5,221.2 L326.6,190.9 L327.7,221.2 L328.9,196.2 L330.0,184.6" fill="none" stroke="var(--olive)" stroke-width="1.6"/>
  <text class="tiny t-clay" x="324" y="54" text-anchor="end" font-weight="600">同步 fsync 尖刺：最高 10.2 ms</text>
  <text class="tiny t-olive" x="324" y="172" text-anchor="end" font-weight="600">异步热路径：p99.9 仅 3.4 μs</text>
  <text class="tiny t-muted" x="48" y="248" text-anchor="middle">第 1 笔</text>
  <text class="tiny t-muted" x="189" y="248" text-anchor="middle">第 2,500 笔</text>
  <text class="tiny t-muted" x="330" y="248" text-anchor="end">第 5,000 笔</text>
  <text class="tiny t-muted" x="189" y="264" text-anchor="middle">每 20 笔取一次峰值（每 40 笔触发同步刷盘）</text>
</svg>
</div>
<figcaption>图 4　同一台 Linux 机器上实测 5,000 笔事件的热路径延迟。同步写盘的平均值才 53 μs，看均值以为很快，其实每隔几十笔就炸出 2–10 ms 的红刺；把 I/O、锁和 GC 请出热路径后，毛刺立刻压平。</figcaption>
</figure>

这组本机实测数字很有冲击力：第一组看**中位数才 4.6 μs，均值也才 53 μs**，盯着均值看还以为写得挺快；可一旦拉出高分位，**p99 直接炸到 1.77 毫秒，最高单次尖刺 10.2 毫秒**（比中位数慢了超过两千倍）。把锁、JSON 和磁盘刷写赶出热路径之后，同一台机器、同一批事件，**p99 压到了 1.2 μs，p99.9 只有 3.4 μs**。

不过，并不是所有量化团队都需要去写汇编和买硬件。延迟每往下压一个数量级，工程复杂度和花钱的速度都成倍往上翻。把交易系统的延迟按档位摊开，其实一眼就能看清自己该停在哪一层：

<figure class="q-fig" markdown="0" role="img" aria-label="交易系统延迟阶梯：毫秒级用 Python 异步即可；百微秒级用 C++ 或 Rust 无锁队列和零堆分配；十微秒级上 CPU 绑核、大页内存和内核旁路；亚微秒级上 FPGA 与托管机房。">
<svg viewBox="0 0 700 232" xmlns="http://www.w3.org/2000/svg">
  <rect class="box card-sky" x="14" y="14" width="672" height="44" rx="7"/>
  <text class="b-title t-sky" x="30" y="41">1–50 ms · 中低频</text>
  <text class="b-sub" x="186" y="41">Python + asyncio · 正确性、幂等、风控与对账优先（多数团队的甜点区）</text>
  <rect class="box card-olive" x="14" y="68" width="672" height="44" rx="7"/>
  <text class="b-title t-olive" x="30" y="95">50–500 μs · 中高频</text>
  <text class="b-sub" x="186" y="95">C++ / Rust · 单线程无锁事件循环、环形队列异步落盘、热路径零堆分配</text>
  <rect class="box" x="14" y="122" width="672" height="44" rx="7"/>
  <text class="b-title" x="30" y="149">5–50 μs · 高频做市</text>
  <text class="b-sub" x="186" y="149">CPU 绑核（isolcpus）· 大页锁内存 · 缓存行对齐 · 内核旁路网卡（Solarflare/DPDK）</text>
  <rect class="box card-clay" x="14" y="176" width="672" height="44" rx="7"/>
  <text class="b-title t-clay" x="30" y="203">&lt; 1 μs · 超高频</text>
  <text class="b-sub" x="186" y="203">FPGA 硬件流水线直连交易所机房托管（Co-location）· 门电路直接解码发单</text>
</svg>
<figcaption>图 5　延迟每往下压一个数量级，工程复杂度和硬件成本就翻一倍。选哪一层只取决于你的策略赚什么钱，不取决于技术酷不酷。</figcaption>
</figure>

如果你的策略是日频、小时频甚至分钟级多因子，老老实实待在第一层（毫秒级）把正确性、幂等、风控和研究效率做扎实，性价比最高；只有策略真的靠盘口队列、做市或者跨所套利吃饭，监控也实打实证明速度卡住了利润，才需要一层层往下卷 C++ 无锁队列、CPU 绑核、内核旁路甚至 FPGA。

## QD 的另一半工作：研究基建与“回测—实盘同源”

很多外行以为 QD 天天都在优化微秒级下单，其实在中低频和多因子机构里，QD 一半以上的价值在**研究基建**——包括管好 TB 级的点时行情与复权数据、让 QR 几分钟跑完几千个因子的并行回测，以及消灭业内最头疼的病：**Research–Production Skew（回测和实盘两张皮）**。

小团队早期最常踩这种坑：QR 在 Jupyter Notebook 里用 Pandas 跑完回测，拿着夏普 1.8 的报告交给 QD；QD 再用 C++ 或 Java 照着文档从头重写一遍实盘代码。结果两边用的数据源不一样、缺失值填充方式不一样、连四舍五入还是截断都不一样。上线跑两周亏了钱，QR 怀疑实盘写错了，QD 怀疑因子样本外失效了，对着两套代码扯皮，谁也说不清。

成熟团队的解法叫**单核同源 + 确定性回放（Deterministic Replay）**。

<figure class="q-fig" markdown="0" role="img" aria-label="研究与实盘代码的两种架构：左边是双轨分裂，QR 写 Pandas、QD 抄 C++，导致处处漂移；右边是单核同源，同一份策略内核同时接历史回放和实盘网关，实盘录下的事件流可直接灌回本地逐笔复现。">
<svg viewBox="0 0 700 228" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="r-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M1,1.5 L8.5,5 L1,8.5 z" fill="var(--olive)"/>
    </marker>
  </defs>
  <rect class="zone-clay" x="14" y="14" width="322" height="200" rx="10"/>
  <text class="c-title t-clay" x="30" y="40">双轨分裂（天天对不上账）</text>
  <rect class="pill" x="30" y="56" width="134" height="42" rx="6"/>
  <text class="b-sub" x="97" y="81" text-anchor="middle" font-weight="600">QR 回测（Pandas）</text>
  <rect class="pill" x="186" y="56" width="134" height="42" rx="6"/>
  <text class="b-sub" x="253" y="81" text-anchor="middle" font-weight="600">QD 实盘（C++）</text>
  <line x1="164" y1="77" x2="186" y2="77" stroke="var(--clay)" stroke-width="1.5" stroke-dasharray="3 2"/>
  <text class="b-sub t-clay" x="30" y="132">· 数据源、复权和缺失值处理各自一套</text>
  <text class="b-sub t-clay" x="30" y="158">· 实盘亏钱后分不清是信号坏了还是抄错了</text>
  <text class="b-sub t-muted" x="30" y="186">· 每次改策略都要人工翻译两遍</text>
  <rect class="zone-olive" x="364" y="14" width="322" height="200" rx="10"/>
  <text class="c-title t-olive" x="380" y="40">单核同源 + 确定性回放</text>
  <rect class="pill-out" x="424" y="56" width="202" height="38" rx="6"/>
  <text class="b-sub t-olive" x="525" y="79" text-anchor="middle" font-weight="600">唯一一份策略核心（无系统时钟）</text>
  <line x1="472" y1="94" x2="448" y2="116" stroke="var(--olive)" stroke-width="1.6" marker-end="url(#r-ok)"/>
  <line x1="578" y1="94" x2="602" y2="116" stroke="var(--olive)" stroke-width="1.6" marker-end="url(#r-ok)"/>
  <rect class="pill" x="380" y="120" width="136" height="38" rx="6"/>
  <text class="b-sub" x="448" y="143" text-anchor="middle">历史事件回放器</text>
  <rect class="pill" x="534" y="120" width="136" height="38" rx="6"/>
  <text class="b-sub" x="602" y="143" text-anchor="middle">交易所实盘网关</text>
  <rect class="pill" x="380" y="170" width="290" height="30" rx="6"/>
  <text class="tiny t-olive" x="525" y="189" text-anchor="middle" font-weight="600">实盘 Event Log 灌回左路：逐笔复现 0 差异</text>
</svg>
<figcaption>图 6　消灭回测与实盘偏差的根本办法，不是把文档写得更细，而是让回测和实盘跑字节完全一致的同一份策略内核。</figcaption>
</figure>

核心设计其实非常干净：
- **策略内核不直接碰外部世界**：策略代码里禁止直接调 `datetime.now()` 拿系统时钟，禁止调未设种子的随机数，也不直接发网络请求。时间从框架注入的虚拟时钟拿，行情从统一回调进，下单只吐标准指令对象。底座接上历史数据回放器就是回测，接上交易所网关就是实盘，**跑的是完全同一份代码**。
- **全量录制 Event Log**：实盘跑着的时候，旁路把收到的每一条原始行情和回报按顺序录进日志文件。收盘后把昨天的 Event Log 直接灌回本地回放器重跑一遍，如果吐出来的每笔订单时间、价格、数量和实盘分毫不差，就证明系统 100% 确定；哪天业绩偏离了预期，几分钟就能把问题精准切分到“滑点吃掉了”还是“信号本身失效了”。

顺便提一句现在用 AI（Coding Agent）写交易系统时的几个常见雷区。大模型写常规后端顺手极了，但很容易在交易代码里无意识埋进四颗雷：给 HTTP 下单顺手加自动重试却没带幂等 `client_order_id`；随手用 `float` 算仓位并写 `== 0` 判空；在行情回调里直接 `logger.info(json.dumps(...))` 拖垮尾延迟；以及用宽泛的 `try ... except: pass` 把交易所报错吞掉继续发单。拿 AI 提效完全可以，但发单路径、风控门禁和重启对账这几处，必须用自动化的故障注入测试（断网、丢包、乱序、强杀、乌龙指）卡死，绝不能只靠肉眼扫两眼就上线。

## 上线值班与入门路线

系统真挂上资金跑起来后，QD 的日常就多了一项硬功夫：**冷静分流线上异常**。最忌讳的是看到报错二话不说直接重启进程——很多小网络抖动，就是被一通盲目重启搞成了在途单重复下单。平时把报警按源头分成三类处置，心里就不会慌：

| 线上异常 | 典型现象 | 第一时间该做什么 |
| --- | --- | --- |
| 行情源脏数据 | 买一价高于卖一价（盘口倒挂）、时间戳倒退、超过心跳阈值断流 | 立刻切备用源或暂停发新单，绝不拿脏价格算信号 |
| 交易所或网络故障 | 下单延迟突然暴涨、批量超时、网关断连、交易所维护 | 触发熔断撤单（或依赖交易所断线自动撤单），查清在途单再重连 |
| 本地账本偏差 | 本地持仓和交易所返回对不上、风控计数异常、进程 OOM | 立刻拉下 Kill Switch 锁死新单，保留日志现场，人工对平再恢复 |

改完线上代码什么时候能直接发、什么时候必须重走全套校验，也有一条很简单的边界：只动旁路监控、告警文案或离线报表，走正常发布即可；**只要动了行情解析、订单簿、OMS 状态机、风控规则或策略核心**，必须先拿近期实盘 Event Log 跑通确定性回放，核对逐笔输出变化在预期内，再过一遍模拟盘小步上线。

QD 的底层能力其实和扎实的系统工程高度重合，并不要求先去啃金融定价公式。想顺着把这套内功补全，下面四份材料非常扎实：

- **分布式状态与容错底子**：Martin Kleppmann 的 *Designing Data-Intensive Applications*（DDIA），把事件日志、幂等、复制和状态机吃透，OMS 与对账设计一眼就通。
- **性能与尾延迟排查**：Brendan Gregg 的 *Systems Performance*，加上 Ulrich Drepper 的长文 *What Every Programmer Should Know About Memory*，专门治“看不懂为什么 p99 会突然抖一下”。
- **量化低延迟公开课**：Carl Cook 在 CppCon 的演讲 *When a Microsecond Is an Eternity*，不到一小时，把高频 C++ 热路径里的缓存、分支预测、日志剥离讲得极透。
- **直接看成熟开源架构**：翻一翻 [NautilusTrader](https://github.com/nautechsystems/nautilus_trader) 的架构文档（看现代 Rust + Python 怎么把回测和实盘做成单核同源），以及 [LMAX Disruptor](https://github.com/LMAX-Exchange/disruptor) 的白皮书（看交易所级别的低延迟无锁环形队列怎么设计）。

---

*说明：本文是 [量化研究（QR）入门指南](/blog/2026/quant-intro-and-backtest-zh/) 的配套工程篇，写作表达参考了 Datawhale《Hello-Agents》[Extra14](https://github.com/datawhalechina/hello-agents/blob/main/Extra-Chapter/Extra14-Agent-RL环境入门与合成实战.md) 的简洁风格。图 4 中的延迟分位数与尖刺轨迹来自同一台 Linux 机器上 5,000 笔事件的真实计时。本文仅作系统工程科普，不构成投资建议。*
