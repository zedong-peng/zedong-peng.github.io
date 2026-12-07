---
layout: post
title: "让 Opus 5.5 训练人形机器人打乒乓球"
date: 2026-10-31 06:00:00 +0800
lang: zh-CN
description: "十月我把智元远征 A3 的乒乓球训练交给 Opus 5.5，它自己下运动员视频当数据，自己跑强化学习、改奖励，最后让两台机器人在仿真里对打。"
categories: better-ml
related_posts: false
---

<video src="{{ '/assets/video/humanoid-duo-rally.mp4' | relative_url }}" poster="{{ '/assets/img/blog/humanoid-duo-rally-poster.jpg' | relative_url }}" autoplay muted loop playsinline controls style="width:100%; border-radius:6px;"></video>

两台智元远征 A3 在 MuJoCo 里对打，用的是 Opus 5.5 训的同一个策略。

实验室这台 A3 上个月去了进博会，在展台上和观众打乒乓球。影视飓风 Tim 的[进博会视频](https://www.bilibili.com/video/BV1exWq6WEF4/)开头就是它，央视《申夜看进博》也报道过。现场的算法是交大的，我同学训的。十月我教他用 Opus 5.5，还给他看了 Anthropic 工程师 Felix Rieseberg 那篇 [How to be more ambitious](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/)，大意是别一件件小事去问，直接把要的结果交给它。他用 GPT-6 Astra 卡了很久的问题，换成 Opus 以后解决了。

我自己也开了一条线，想看看 Opus 能推多远。最后上真机的是同学的模型，所以下面的结果都在仿真里。

## 我给了它什么

团队已有的 IsaacLab 训练任务和击球模型、MuJoCo 部署仿真、一台 8 卡 4090，目标是打得准，还要像人。开训练、写评测、渲染视频自己看、记实验记录都是它自己做，我每天看一眼结果，定方向。

要像人就得有人的动作。我只说了让它自己去下运动员的视频，自己找开源模型提动作。它选了 GVHMR；B 站的搜索接口拦它，它就换 yt-dlp 下；权重从 Hugging Face 镜像下不动，它又换到 ModelScope。最后从马龙、樊振东等国手对拉的 10 段视频里提出约 7 分钟动作，拿来做风格奖励和开局姿态。

## 训练里碰到的 RL 问题

先是两个仿真器对不上。部署仿真里关节有摩擦，训练环境里没有，一个没见过摩擦的模型放过去，成功率从 98% 掉到 43%。Opus 把延迟、增益、摩擦都放进训练里随机化，再让策略看最近 6 帧自己去推断。加上 40 ms 的电机延迟，还能打中 75%。

然后是奖励的时间尺度。拍速奖励只在击球前后 0.1 秒发，一个回合才 +0.15；动作变化的惩罚每一步都扣，一个回合 −0.42。它找到的最省事的提速办法是甩手腕：快拍里有 85% 到 94% 的时候手腕顶在力矩上限，腰和腿从来没用满。奖励权重从 2 加到 10，拍速也只到 4 m/s。

我觉得最有意思的是，策略会把外面加给它的动作当成扰动抵消掉。把运动员的转体直接叠到它的动作上，200 拍要摔 30 到 186 次；把叠上去的那部分从它看到的关节读数里扣掉，摔倒降到 0 到 1 次。

远球也一样卡在别处。拍子其实能伸进端线 0.55 m，打不到是因为预警时间太短，来不及迈步，预警不到 0.4 秒的远球一个也没打到。专门加训够远球没用，往台前站近 0.15 m 反而有用。

## 让上机方便点

同学一直嫌上机麻烦，每换一个模型都要改机器人上的 C++、交叉编译、再拷过去。Opus 把每个模型打包成一个 ONNX 文件，机器人上的程序编译一次就行，以后换模型只换文件、改一行路径。

## 两台机器人对打

最后让两台 A3 用同一个策略对打，一方打出的球就是另一方的来球，上面再加一个小策略，决定每拍往哪打、打多快。一场 50 分，平均每回合 9.3 拍，最长 76 拍，没有摔倒。视频里的球又高又慢，国手对拉的拍速中位数是 3.3 m/s，机器人只有 1.6 m/s，差得还远。

## 接下来

我想让人形机器人做更多人能做的身体任务，先得有把尺子，所以搭了 [Humanoid Sports Bench](https://github.com/zedong-peng/humanoid-sports-bench)：拿 NFL Combine、美军 AFT 和 NBA 选秀体测的项目考机器人，按官方给人打分的表打分。
