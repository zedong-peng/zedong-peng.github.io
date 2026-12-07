---
layout: post
title: "动物园怪谈：大二用 Unity 做的规则怪谈 VR 游戏"
date: 2021-12-23 20:00:00 +0800
lang: zh-CN
description: "大二上学期交大 CS085《VR/AR 设计与开发实践》课程大作业：和队友用 Unity、MRTK 和 Fungus 做了一款基于规则类怪谈设定的微恐怖 VR 剧情游戏。"
categories: life
related_posts: false
---

<video src="{{ '/assets/video/vr-zoo-tales-demo.mp4' | relative_url }}" poster="{{ '/assets/img/blog/vr-zoo-tales-poster.jpg' | relative_url }}" autoplay muted loop playsinline controls style="width:100%; border-radius:6px;"></video>

《动物园怪谈》的实机巡游演示（点开声音可以听原版 BGM 和动物音效）。

大二上学期在交大选了《VR/AR 设计与开发实践》（CS085），平时练习做过 Roll A Ball 和坦克大战，最后大作业要求分组做一个完整的 VR 项目。当时网上正好流行 A 岛一篇叫《××市动物园规则》的规则类怪谈，我们四个觉得把它搬进第一人称 VR 场景挺有意思，就用 Unity 做出了这款微恐怖剧情探索游戏。

源码和当时提交的 Windows 可执行包已经整理放到了 [zedong-peng/vr-zoo-tales](https://github.com/zedong-peng/vr-zoo-tales)。

## 玩法和设定

游戏背景很简单：你是一名普通市民，买票走进新开业的动物园。进门时导游会让你收好手册——右下角可以随时点开《游客守则（上/下）》和一张手绘园区地图。

守则有 15 条，前几句看着像普通游园须知，往下读却越来越不对劲：路边逃跑的兔子不能靠近也不能摸、饮料店不卖「兔子血」、大象不是白色的、本园没有海洋馆、狮子园只有四头白狮子、如果在兔子园听到笑声要撕下地图虚线握在手里直到离园。

{% include figure.liquid path="assets/img/blog/vr-zoo-tales-rules.jpg" alt="游戏内右下角呼出的游客守则界面" caption="入口处点开右下角按钮查看《动物园园区游客守则》。" %}

内部设定了理智值（SAN，初始 100%）和污染状态两套判定：

- 违反守则或直面异常会掉 SAN，归零后精神崩溃，游戏结束；
- 如果已经被「它」污染，就算提前选择结束游览离开动物园，也只是把污染源放进了外界，同样算失败；
- 只有遵守规则、避开污染并安全走完全程才算活下来。

## 场景与实现

整个项目跑在 Unity `2020.3.19f1c2` 上，VR 交互接了 OpenXR / Windows Mixed Reality 和 MRTK 2.x，主场景都在 `Assets/Scenes/SampleScene.unity` 里。为了做出压抑一点的微恐怖氛围，场景里开了比较浓的指数雾（`fogDensity = 0.15`），配上阴沉的低云天空盒和诡异背景音乐——刚走进去只能看清前方十来米，大象、亭子和路人都是从灰雾里一点点浮出来的。

园区里的事件触发和分支对话用的是 Fungus。我们在各个展区放了隐藏的触发块，玩家走到附近就会弹出打字机对话和选项菜单：

- **路边逃跑的兔子**：触发规则第 1 条，选择报告工作人员还是「rua 一下可爱的兔子」；
- **猿猴园与纪念品商店**：猿猴区里混进了兔子、出现异常岔路；商店的蓝衣售货员旁边摆着一瓶标着「兔子血」的饮料；
- **大象园与兔子园**：浓雾里站着两头白色大象；兔子园会放出诡异笑声，并弹出带倒计时进度条的限时选项，催着你按规则撕下地图虚线离开；
- **狮子园与隐藏海洋馆**：围栏后四头白狮子决定最终的驱逐或清除判定；走到地图未标注的角落，还能撞见不该存在的海洋馆，留了一个下一章《海洋馆》的预告。

{% include figure.liquid path="assets/img/blog/vr-zoo-tales-rabbit.jpg" alt="浓雾草地上遇到逃跑的兔子并弹出分支选项" caption="在入口后的草地上碰到逃跑的兔子，Fungus 弹出分支抉择。" %}

{% include figure.liquid path="assets/img/blog/vr-zoo-tales-lions.jpg" alt="浓雾围栏后的四头白狮子与规则第 11 条提示" caption="狮子园：规则第 11 条写着「本园只有四头白狮子」。" %}

{% include figure.liquid path="assets/img/blog/vr-zoo-tales-aquarium.jpg" alt="地图上未标注的隐藏海洋馆建筑与对话提示" caption="地图上根本没有的海洋馆——立刻离开拨打紧急电话，还是进去看看？" %}

除了主线触发器，园区里还放了不少挂着 `randomwalk.cs` 的游客、蓝衣员工和黑衣员工在雾里随机巡游，配了 Fungus 自带的存档菜单方便随时重来。

## 分工与源码

这是我们四个一起赶出来的课程作业（分工同[课程答辩 PPT](https://github.com/zedong-peng/vr-zoo-tales/blob/main/docs/presentation-%E5%8A%A8%E7%89%A9%E5%9B%AD%E6%80%AA%E8%B0%88.pptx)）：

- **任羽**（策划）：玩法剧情设计与报告撰写
- **彭则栋**（策划 / 程序 / 美工）：场景建模与游戏逻辑实现
- **彭湛轩**（程序 / 美工）：人物与动物运动控制
- **向彦**（美工）：贴图制作

源码见 [GitHub 仓库](https://github.com/zedong-peng/vr-zoo-tales)（保留了课程原版逻辑，只清掉了 Unity 缓存和无关示例包），Windows 64 位可执行包和高清实机演示视频在 [Releases v2.1](https://github.com/zedong-peng/vr-zoo-tales/releases/tag/v2.1)。有 Unity `2020.3.19f1c2` 的话，打开主场景进 Play Mode 也能用 MRTK 自带的 Input Simulation（`WASD` + 鼠标右键）在没有 VR 头显的情况下逛完整个园区。

---

*补记：当年结课答辩是现场实机演示，没留下录屏。这篇文章的演示视频和截图都是后来整理归档时，直接运行 2021 年底提交的原版 Windows 构建录制的；发布日期按当时结课提交的时间记作 2021 年 12 月 23 日。*
