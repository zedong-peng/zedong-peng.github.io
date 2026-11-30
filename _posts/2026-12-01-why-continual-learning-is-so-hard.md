---
layout: post
title: "Why continual learning is so hard"
date: 2026-12-01 01:00:00 +0800
lang: en
description: "Forgetting is the price of generalization, paid by a learner that cannot see its past, and every way around it costs memory, free directions in parameter space, or the ability to learn. Where the write rule is itself trained, forgetting becomes manageable."
categories: better-ml
---

<style>
  .cl-fig .panels { display: flex; flex-wrap: wrap; column-gap: 24px; row-gap: 16px; }
  .cl-fig svg { flex: 1 1 280px; min-width: 0; height: auto; display: block; font-family: var(--sans); }
  .cl-fig .a { stroke: var(--sky); stroke-width: 2.5; fill: none; }
  .cl-fig .b { stroke: var(--olive); stroke-width: 2.5; fill: none; }
  .cl-fig .step { stroke: var(--muted); stroke-width: 1.5; stroke-dasharray: 5 4; fill: none; }
  .cl-fig .loss { stroke: var(--clay); stroke-width: 2.5; fill: none; }
  .cl-fig .mark { stroke: var(--muted); stroke-width: 1.2; fill: none; }
  .cl-fig .axis { stroke: var(--fg); stroke-width: 1; fill: none; }
  .cl-fig .pt { fill: var(--fg); }
  .cl-fig .pt-loss { fill: var(--clay); }
  .cl-fig .head-b { fill: var(--olive); }
  .cl-fig .valley { stroke: var(--sky); stroke-width: 1.5; fill: none; }
  .cl-fig .floor { stroke: var(--sky); stroke-width: 1.5; stroke-dasharray: 5 4; fill: none; }
  .cl-fig .bowl { stroke: var(--clay); stroke-width: 1.5; fill: none; }
  .cl-fig text { font-size: 14px; fill: var(--fg); paint-order: stroke; stroke: var(--bg); stroke-width: 5px; stroke-linejoin: round; }
  .cl-fig .small { font-size: 13px; fill: var(--muted); }
  .cl-fig .t-a { fill: var(--sky); }
  .cl-fig .t-b { fill: var(--olive); }
  .cl-fig .t-loss { fill: var(--clay); }
  .cl-fig .title { font-weight: 600; }
  .cl-fig .tbl { stroke: var(--muted); stroke-width: 2.5; fill: none; }
  .cl-fig .guide { stroke: var(--clay); stroke-width: 1.2; stroke-dasharray: 4 3; fill: none; }
  .cl-narrow svg { max-width: 470px; margin: 0 auto; }
  .cl-fig .loss.thin { stroke-width: 1.5; }
  .cl-fig .head-m { fill: var(--muted); }
  .cl-fig .isle { fill: var(--cloud); stroke: none; }
  .cl-fig .ring { stroke: var(--olive); stroke-width: 1.5; fill: none; }
</style>

A language model stops learning when its training ends. What it picks up in a conversation lives in the context window and goes when the window does; what it knows changes only with the next release. Continual learning, a model that keeps learning from its own experience after deployment, is the capability the people building these models now name most often as missing.

This post is about why it is hard. The short answer comes from a 17-minute Bilibili explainer, [持续学习为什么这么难](https://www.bilibili.com/video/BV1pG1FzPEPr/), whose geometric argument I follow: forgetting is the price of generalization, paid by a learner that cannot see its past. A gradient step that moves a network's outputs on new inputs moves them on old ones too. Avoiding that takes the old data, free directions in parameter space, which run out, or a memory that grows with every task. A network trained long enough on a changing stream also stops being able to learn.

What the video leaves out is where this points. Every one of these results assumes a write rule fixed in advance, a gradient step that spreads wherever the network's kernel happens to send it. Where the rule is itself trained, as in fast weights or test-time training, forgetting becomes manageable, though never free. That is where I think continual learning will be solved, and the last section makes the case.

## The missing capability

The people building frontier models have, over the past year and a half, named continual learning as what today's models lack. Demis Hassabis, for whom “learning is synonymous with intelligence, and always has been” ([Big Technology](https://www.bigtechnology.com/p/google-deepmind-ceo-demis-hassabis-946), January 2026), says it plainly:

> “[O]ne of the things missing from today's systems is the ability to online learn and continually learn. So we train these systems, … we post-train them, and then they're out in the world. But they don't continue to learn out in the world, like we would.”
>
> — Demis Hassabis, [Google DeepMind: The Podcast](https://www.youtube.com/watch?v=PqVbypvxDto&t=546s), December 2025

> “If you think about the term ‘AGI’, especially in the context of pre-training, you will realize that a human being is not an AGI. Yes, there is definitely a foundation of skills, but a human being lacks a huge amount of knowledge. Instead, we rely on continual learning.”
>
> — Ilya Sutskever, [Dwarkesh Podcast](https://www.dwarkesh.com/p/ilya-sutskever-2), November 2025

> “They don't have continual learning. You can't just tell them something and they'll remember it. They're cognitively lacking and it's just not working. It will take about a decade to work through all of those issues.”
>
> — Andrej Karpathy, [Dwarkesh Podcast](https://www.dwarkesh.com/p/andrej-karpathy), October 2025

They differ on how far off it is. Beside Karpathy's decade sits Dario Amodei's view that continual learning “might not be a barrier at all. I think we may just get there by pre-training generalization and RL generalization” ([Dwarkesh Podcast](https://www.dwarkesh.com/p/dario-amodei-2), February 2026). The problem itself is thirty-seven years old.

## Forgetting with room to spare

Train a network to recognize the digits 0 to 4, then go on training it on 5 to 9. It learns the new digits quickly, and its accuracy on the old ones collapses. McCloskey and Cohen found the same collapse on arithmetic facts in 1989 and called it [catastrophic interference](https://doi.org/10.1016/S0079-7421(08)60536-8). The obvious explanation is that the network is full and the new data pushes the old out. Yet forgetting persists in networks with many times more parameters than either task needs. [Wider networks forget less](https://arxiv.org/abs/2110.11526), and the explanations their authors find, among them gradients on different tasks that are closer to orthogonal, have little to do with room.

Linear regression shows why, exactly. Task A, with one training example $$(x_A, y_A)$$, is fitted with zero error by every $$\theta$$ on the hyperplane $$x_A^\top \theta = y_A$$; with two parameters, a line. Task B's solutions are another line, and the two meet at a point $$\theta^*$$ that fits both. With $$d$$ parameters and $$n_A$$ and $$n_B$$ examples, the two solution sets meet, generically, in an affine subspace of dimension $$d - n_A - n_B$$, which for an overparameterized model is huge. A parameter vector that does both tasks exists.

Now train in sequence. On a linear model, gradient descent moves along $$x_A$$, perpendicular to A's solutions, and stops at the nearest one: trained to convergence, it is an orthogonal projection. Starting from $$\theta_A$$ on A's line, training on B projects onto B's line. If $$\theta_A$$ is a distance $$\delta$$ from $$\theta^*$$ and the two lines meet at an angle $$\psi$$, the projection $$\theta_B$$ lies $$\delta \cos\psi$$ from $$\theta^*$$, and its distance from A's solutions, the forgetting (A's loss is its square, for a unit-length $$x_A$$), is

$$
\delta \cos\psi \sin\psi = \tfrac{1}{2}\, \delta \sin 2\psi .
$$

<figure class="cl-fig" role="img" aria-label="Left: in a plane of two parameters, the solutions of task A and of task B are two lines crossing at theta star at angle psi. Training on B projects theta A, on A's line, perpendicularly onto B's line at theta B; the perpendicular distance from theta B back to A's line is the forgetting. Right: the forgetting, one half delta sine two psi, plotted against psi from 0 to 90 degrees, rising from zero to a peak at 45 degrees and falling back to zero.">
<div class="panels">
<svg viewBox="0 0 345 290" xmlns="http://www.w3.org/2000/svg">
<path class="a" d="M30.5 235.2 L340.7 180.5"/>
<path class="b" d="M45.7 250.5 L210.3 15.4"/>
<path class="step" d="M296.4 188.3 L157.3 91.0"/>
<path class="loss" d="M157.3 91.0 L178.2 209.2"/>
<path class="mark" d="M169.3 210.8 L167.7 201.9 L176.6 200.3"/>
<path class="mark" d="M152.1 98.4 L159.5 103.6 L164.7 96.2"/>
<path class="mark" d="M93.5 224.1 A34 34 0 0 0 79.5 202.1"/>
<circle class="pt" cx="60" cy="230" r="4"/>
<circle class="pt" cx="296.4" cy="188.3" r="4"/>
<circle class="pt" cx="157.3" cy="91.0" r="4"/>
<text x="101" y="209">ψ</text>
<text x="68" y="251">θ*</text>
<text x="302" y="172">θ<tspan dy="4" font-size="11">A</tspan></text>
<text x="146" y="88" text-anchor="end">θ<tspan dy="4" font-size="11">B</tspan></text>
<text class="t-a" x="340" y="213" text-anchor="end">solutions of A</text>
<text class="t-b" x="218" y="30">solutions of B</text>
<text class="small" x="242" y="138">training on B</text>
<text class="t-loss" x="184" y="185">forgetting</text>
</svg>
<svg viewBox="340 0 345 290" xmlns="http://www.w3.org/2000/svg">
<text class="small" x="400" y="40">forgetting ÷ δ</text>
<path class="axis" d="M400 230 H650"/>
<path class="axis" d="M400 230 v5 M525 230 v5 M650 230 v5"/>
<path class="loss" d="M400.0,230.0 L408.3,214.3 L416.7,198.8 L425.0,183.6 L433.3,169.0 L441.7,155.0 L450.0,141.8 L458.3,129.6 L466.7,118.5 L475.0,108.6 L483.3,100.1 L491.7,93.0 L500.0,87.3 L508.3,83.3 L516.7,80.8 L525.0,80.0 L533.3,80.8 L541.7,83.3 L550.0,87.3 L558.3,93.0 L566.7,100.1 L575.0,108.6 L583.3,118.5 L591.7,129.6 L600.0,141.8 L608.3,155.0 L616.7,169.0 L625.0,183.6 L633.3,198.8 L641.7,214.3 L650.0,230.0"/>
<circle class="pt-loss" cx="525" cy="80" r="4"/>
<text class="t-loss" x="525" y="66" text-anchor="middle">½ at 45°</text>
<text class="small" x="400" y="252" text-anchor="middle">0°</text>
<text class="small" x="525" y="252" text-anchor="middle">ψ = 45°</text>
<text class="small" x="650" y="252" text-anchor="middle">90°</text>
<text class="small" x="400" y="272">tasks agree</text>
<text class="small" x="650" y="272" text-anchor="end">tasks orthogonal</text>
</svg>
</div>
<figcaption>Training on B projects θ<sub>A</sub> onto B's solutions. What is left between θ<sub>B</sub> and A's solutions is the forgetting, ½ δ sin 2ψ.</figcaption>
</figure>

Forgetting vanishes at $$\psi = 0$$, where the tasks agree, and at $$\psi = 90^\circ$$, where B's update moves $$\theta$$ along a direction A does not read. It is worst at 45°, for tasks that are similar without being the same. Deep networks behave alike: [Ramasesh, Dyer and Raghu](https://arxiv.org/abs/2007.07400) and [Lee, Goldt and Saxe](https://arxiv.org/abs/2107.04384) find that tasks of intermediate similarity forget the most, and [Evron et al.](https://arxiv.org/abs/2205.09588) and [Goldfarb et al.](https://arxiv.org/abs/2401.12617) work out the linear case in general.

The joint solution is also within reach. Alternate A, B, A, B, and $$\theta$$ zigzags toward $$\theta^*$$, its distance shrinking by $$\cos^2\psi$$ each round: the method of alternating projections, or Kaczmarz's. Ordinary offline training, which shuffles all the data together and passes over it many times, does this in small steps. Nearly aligned tasks need about $$1/\psi^2$$ rounds to reach $$\theta^*$$, but replay stops the forgetting long before that: under cyclic replay, Evron et al. bound the forgetting by a quantity that shrinks with the number of cycles, even where convergence to $$\theta^*$$ is arbitrarily slow. A stream shows each task once. In the video's words, forgetting happens because the old data can no longer be seen, not because it no longer fits. Gradient descent is greedy: it takes the shortest path for the loss in front of it.

<figure class="cl-fig" role="img" aria-label="Left: the same two solution lines as before; starting from theta A, training alternately on B and A projects back and forth, a zigzag that converges to theta star. Right: forgetting divided by delta against the angle psi after 1, 2, 4 and 8 passes over B. Each curve is lower than the last, and its peak moves from 45 degrees toward smaller angles: 30, about 21 and about 14 degrees.">
<div class="panels">
<svg viewBox="0 0 345 290" xmlns="http://www.w3.org/2000/svg">
<path class="a" d="M30.5 235.2 L340.7 180.5"/>
<path class="b" d="M45.7 250.5 L210.3 15.4"/>
<path class="step" d="M296.4 188.3 L157.3 91.0 L178.2 209.2 L108.7 160.5 L119.1 219.6 L84.3 195.2 L89.5 224.8 L72.2 212.6 L74.8 227.4"/>
<circle class="pt" cx="157.3" cy="91.0" r="2.5"/>
<circle class="pt" cx="178.2" cy="209.2" r="2.5"/>
<circle class="pt" cx="108.7" cy="160.5" r="2.5"/>
<circle class="pt" cx="119.1" cy="219.6" r="2.5"/>
<circle class="pt" cx="84.3" cy="195.2" r="2.5"/>
<circle class="pt" cx="89.5" cy="224.8" r="2.5"/>
<circle class="pt" cx="72.2" cy="212.6" r="2.5"/>
<circle class="pt" cx="74.8" cy="227.4" r="2.5"/>
<circle class="pt" cx="60" cy="230" r="4"/>
<circle class="pt" cx="296.4" cy="188.3" r="4"/>
<text x="68" y="251">θ*</text>
<text x="302" y="172">θ<tspan dy="4" font-size="11">A</tspan></text>
<text class="t-a" x="340" y="213" text-anchor="end">solutions of A</text>
<text class="t-b" x="218" y="30">solutions of B</text>
<text class="small" x="246" y="122">A, B, A, B, …</text>
</svg>
<svg viewBox="340 0 345 290" xmlns="http://www.w3.org/2000/svg">
<text class="small" x="400" y="40">forgetting ÷ δ</text>
<text class="small" x="650" y="40" text-anchor="end">after n passes over B</text>
<path class="axis" d="M400 230 H650"/>
<path class="axis" d="M400 230 v5 M525 230 v5 M650 230 v5"/>
<path class="loss" d="M400.0,230.0 L405.6,219.5 L411.1,209.1 L416.7,198.8 L422.2,188.7 L427.8,178.7 L433.3,169.0 L438.9,159.6 L444.4,150.5 L450.0,141.8 L455.6,133.6 L461.1,125.8 L466.7,118.5 L472.2,111.8 L477.8,105.6 L483.3,100.1 L488.9,95.2 L494.4,90.9 L500.0,87.3 L505.6,84.5 L511.1,82.3 L516.7,80.8 L522.2,80.1 L527.8,80.1 L533.3,80.8 L538.9,82.3 L544.4,84.5 L550.0,87.3 L555.6,90.9 L561.1,95.2 L566.7,100.1 L572.2,105.6 L577.8,111.8 L583.3,118.5 L588.9,125.8 L594.4,133.6 L600.0,141.8 L605.6,150.5 L611.1,159.6 L616.7,169.0 L622.2,178.7 L627.8,188.7 L633.3,198.8 L638.9,209.1 L644.4,219.5 L650.0,230.0"/>
<path class="loss thin" d="M400.0,230.0 L405.6,219.5 L411.1,209.2 L416.7,199.2 L422.2,189.5 L427.8,180.2 L433.3,171.6 L438.9,163.7 L444.4,156.6 L450.0,150.3 L455.6,144.9 L461.1,140.4 L466.7,137.0 L472.2,134.5 L477.8,133.1 L483.3,132.6 L488.9,133.0 L494.4,134.4 L500.0,136.6 L505.6,139.6 L511.1,143.3 L516.7,147.6 L522.2,152.4 L527.8,157.7 L533.3,163.2 L538.9,169.0 L544.4,174.8 L550.0,180.7 L555.6,186.5 L561.1,192.1 L566.7,197.5 L572.2,202.6 L577.8,207.3 L583.3,211.6 L588.9,215.4 L594.4,218.7 L600.0,221.6 L605.6,224.0 L611.1,225.9 L616.7,227.4 L622.2,228.5 L627.8,229.2 L633.3,229.7 L638.9,229.9 L644.4,230.0 L650.0,230.0"/>
<path class="loss thin" d="M400.0,230.0 L405.6,219.6 L411.1,209.4 L416.7,199.8 L422.2,191.0 L427.8,183.2 L433.3,176.6 L438.9,171.2 L444.4,167.3 L450.0,164.8 L455.6,163.6 L461.1,163.8 L466.7,165.2 L472.2,167.7 L477.8,171.1 L483.3,175.2 L488.9,179.8 L494.4,184.8 L500.0,190.0 L505.6,195.2 L511.1,200.1 L516.7,204.9 L522.2,209.2 L527.8,213.2 L533.3,216.6 L538.9,219.6 L544.4,222.1 L550.0,224.1 L555.6,225.7 L561.1,227.0 L566.7,228.0 L572.2,228.7 L577.8,229.2 L583.3,229.5 L588.9,229.7 L594.4,229.8 L600.0,229.9 L605.6,230.0 L611.1,230.0 L616.7,230.0 L622.2,230.0 L627.8,230.0 L633.3,230.0 L638.9,230.0 L644.4,230.0 L650.0,230.0"/>
<path class="loss thin" d="M400.0,230.0 L405.6,219.6 L411.1,209.8 L416.7,201.1 L422.2,193.9 L427.8,188.6 L433.3,185.2 L438.9,183.8 L444.4,184.3 L450.0,186.3 L455.6,189.6 L461.1,193.8 L466.7,198.6 L472.2,203.5 L477.8,208.2 L483.3,212.7 L488.9,216.6 L494.4,219.9 L500.0,222.7 L505.6,224.8 L511.1,226.5 L516.7,227.7 L522.2,228.5 L527.8,229.1 L533.3,229.5 L538.9,229.7 L544.4,229.8 L550.0,229.9 L555.6,230.0 L561.1,230.0 L566.7,230.0 L572.2,230.0 L577.8,230.0 L583.3,230.0 L588.9,230.0 L594.4,230.0 L600.0,230.0 L605.6,230.0 L611.1,230.0 L616.7,230.0 L622.2,230.0 L627.8,230.0 L633.3,230.0 L638.9,230.0 L644.4,230.0 L650.0,230.0"/>
<text class="t-loss" x="525.0" y="72.0" text-anchor="middle">1</text>
<text class="t-loss" x="483.3" y="124.6" text-anchor="middle">2</text>
<text class="t-loss" x="457.5" y="155.5" text-anchor="middle">4</text>
<text class="t-loss" x="440.2" y="175.8" text-anchor="middle">8</text>
<text class="small" x="400" y="252" text-anchor="middle">0°</text>
<text class="small" x="525" y="252" text-anchor="middle">ψ = 45°</text>
<text class="small" x="650" y="252" text-anchor="middle">90°</text>
<text class="small" x="400" y="272">tasks agree</text>
<text class="small" x="650" y="272" text-anchor="end">tasks orthogonal</text>
</svg>
</div>
<figcaption>Shown A and B in turn, θ zigzags to θ*. Forgetting falls at every angle with each round, and the worst case moves toward tasks that nearly agree.</figcaption>
</figure>

## The price of generalization

Why not write B's answer somewhere A never looks? A lookup table does: writing an input's answer in its own cell leaves every other cell alone, so it forgets nothing. It also says nothing about an input it has not seen.

The [neural tangent kernel](https://arxiv.org/abs/1806.07572) makes the trade explicit. For squared loss, a small gradient step on one example $$(x_\text{new}, y_\text{new})$$ changes the output on any input $$x$$, to first order in $$\eta$$, by

$$
\Delta f(x) = -\eta\, \Theta(x, x_\text{new}) \big( f(x_\text{new}) - y_\text{new} \big),
\qquad
\Theta(x, x') = \langle \nabla_\theta f(x), \nabla_\theta f(x') \rangle .
$$

A lookup table has $$\Theta(x, x') = 1$$ if $$x = x'$$ and 0 otherwise. The linear model of the last section has $$\Theta(x, x') = x^\top x'$$, which is zero exactly when the inputs are orthogonal, the case $$\psi = 90^\circ$$ in which nothing was forgotten. A network's kernel spreads, and the same formula carries the update to a test input, which is generalization, and to an old input, which is forgetting. The kernel cannot tell an input it should change from one it should leave alone. [Doan et al.](https://arxiv.org/abs/2010.04003) predict forgetting from this overlap between tasks.

Richard Sutton reads the same fact the other way round: “Generalization means to train on one thing that'll affect what you do on other things. We know deep learning is really bad at this. For example, we know that if you train on some new thing, it will often catastrophically interfere with all the old things that you knew. This is exactly bad generalization” ([Dwarkesh Podcast](https://www.dwarkesh.com/p/richard-sutton), September 2025). Both readings are about where the spread lands. A learner that chose where each update lands would have neither problem. Gradient descent does not choose: the spread is $$\Theta$$, set by the architecture and the current weights. The weights, though, are learned, and [a representation can be trained so that updates on it interfere less](https://arxiv.org/abs/1905.12588). I come back to this at the end.

At initialization, a ReLU network cannot keep the spread local, because each unit fires on a half-space rather than on a bump around the inputs it was trained on. In a wide one-hidden-layer ReLU network with biases drawn at the scale of the inputs, two unit-length inputs pointing in opposite directions still share a kernel of $$1/(2\pi) \approx 0.16$$ of each one's kernel with itself, and no pair shares less. An update on any input reaches every other.

<figure class="cl-fig cl-narrow" role="img" aria-label="How much a gradient step on one input moves the output on another, relative to itself, against the angle between the two inputs from 0 to 180 degrees. A lookup table is a spike at 0 degrees and zero elsewhere. A linear model follows cosine of the angle, from 1 down to minus 1, zero at 90 degrees. A ReLU network with biases falls from 1 to a floor of 1 over 2 pi, about 0.16, at 180 degrees.">
<div class="panels">
<svg viewBox="0 0 470 275" xmlns="http://www.w3.org/2000/svg">
<text class="small" x="60" y="30">Θ(x, x′) ÷ Θ(x′, x′)</text>
<path class="axis" d="M60 50 V230 M60 140 H420"/>
<path class="axis" d="M56 50 H60 M56 230 H60 M240 140 v5 M420 140 v5"/>
<text class="small" x="52" y="54" text-anchor="end">1</text>
<text class="small" x="52" y="144" text-anchor="end">0</text>
<text class="small" x="52" y="234" text-anchor="end">−1</text>
<text class="small" x="60" y="250" text-anchor="middle">0°</text>
<text class="small" x="240" y="250" text-anchor="middle">90°</text>
<text class="small" x="420" y="250" text-anchor="middle">180°</text>
<text class="small" x="240" y="270" text-anchor="middle">angle between the two inputs</text>
<path class="a" d="M60.0,50.0 L70.0,50.3 L80.0,51.4 L90.0,53.1 L100.0,55.4 L110.0,58.4 L120.0,62.1 L130.0,66.3 L140.0,71.1 L150.0,76.4 L160.0,82.1 L170.0,88.4 L180.0,95.0 L190.0,102.0 L200.0,109.2 L210.0,116.7 L220.0,124.4 L230.0,132.2 L240.0,140.0 L250.0,147.8 L260.0,155.6 L270.0,163.3 L280.0,170.8 L290.0,178.0 L300.0,185.0 L310.0,191.6 L320.0,197.9 L330.0,203.6 L340.0,208.9 L350.0,213.7 L360.0,217.9 L370.0,221.6 L380.0,224.6 L390.0,226.9 L400.0,228.6 L410.0,229.7 L420.0,230.0"/>
<path class="loss" d="M60.0,50.0 L70.0,51.1 L80.0,52.4 L90.0,54.1 L100.0,56.1 L110.0,58.3 L120.0,60.7 L130.0,63.4 L140.0,66.2 L150.0,69.1 L160.0,72.2 L170.0,75.3 L180.0,78.6 L190.0,81.8 L200.0,85.0 L210.0,88.3 L220.0,91.5 L230.0,94.6 L240.0,97.6 L250.0,100.5 L260.0,103.3 L270.0,106.0 L280.0,108.5 L290.0,110.9 L300.0,113.1 L310.0,115.1 L320.0,117.0 L330.0,118.6 L340.0,120.1 L350.0,121.4 L360.0,122.6 L370.0,123.5 L380.0,124.3 L390.0,124.9 L400.0,125.3 L410.0,125.6 L420.0,125.7"/>
<path class="guide" d="M60 125.7 H420"/>
<path class="tbl" d="M60 140 V50"/>
<text class="small" x="70" y="160">lookup table: 0 except at 0°</text>
<text class="t-loss" x="300" y="100" text-anchor="middle">ReLU network</text>
<text class="t-loss" x="426" y="130">1/2π</text>
<text class="t-a" x="322" y="226" text-anchor="end">linear model</text>
</svg>
</div>
<figcaption>How far one update spreads. A lookup table moves only the input it writes; a linear model leaves only orthogonal inputs alone; a ReLU network with biases moves every input by at least 1/(2π) of the step on the input it trains.</figcaption>
</figure>

## Protecting the old task

If the old data cannot be seen again, the next best thing is to remember what the old task cares about. Near A's solution, A's loss rises as

$$
\Delta L_A \approx \tfrac{1}{2}\, \Delta\theta^\top H_A\, \Delta\theta ,
$$

where $$H_A$$ is the curvature. In a large network most eigenvalues of $$H_A$$ are close to zero: the minimum is a long flat valley, and moving along its floor costs A nothing. [Orthogonal gradient descent](https://arxiv.org/abs/1910.07104) and [gradient projection memory](https://arxiv.org/abs/2103.09762) project each update for B onto such directions. [Elastic weight consolidation](https://arxiv.org/abs/1612.00796) (EWC) instead penalizes each move by the Fisher information, an estimate of $$H_A$$ at a minimum.

A model with a billion parameters has a curvature matrix with $$10^{18}$$ entries, so EWC keeps only the diagonal, how much each parameter matters on its own. That loses every valley that does not run along an axis. Take a valley that is steep along $$u = (\cos\varphi, \sin\varphi)$$ and flat across it, so that $$H = \lambda u u^\top$$. Its diagonal, $$\lambda\, \mathrm{diag}(\cos^2\varphi, \sin^2\varphi)$$, has determinant $$\tfrac14 \lambda^2 \sin^2 2\varphi$$, which is positive unless the valley runs along an axis: a closed bowl, with no flat direction left. It also softens the wall. Along $$u$$ the diagonal charges $$\lambda(\cos^4\varphi + \sin^4\varphi)$$ instead of $$\lambda$$, half as much at 45°.

<figure class="cl-fig" role="img" aria-label="Two panels of the same loss contours of task A around its solution. Left, exact curvature: the contours are parallel lines forming a valley at 35 degrees, and an arrow along the valley floor is marked free for A. Right, the diagonal approximation used by EWC: the contours are closed axis-aligned ellipses, and the same arrow now crosses them, marked penalized.">
<div class="panels">
<svg viewBox="10 0 320 300" xmlns="http://www.w3.org/2000/svg">
<defs><clipPath id="cl-left"><rect x="20" y="40" width="300" height="240"/></clipPath></defs>
<text class="title" x="170" y="24" text-anchor="middle">exact curvature</text>
<g clip-path="url(#cl-left)">
<path class="valley" d="M-86.0 247.7 L340.0 -50.6 M-71.7 268.2 L354.3 -30.1 M-57.3 288.7 L368.6 -9.6 M-28.6 329.6 L397.3 31.3 M-14.3 350.1 L411.7 51.8 M0.0 370.6 L426.0 72.3"/>
<path class="floor" d="M-43.0 309.1 L383.0 10.9"/>
</g>
<path class="b" d="M170 160 L253.5 101.5"/>
<polygon class="head-b" points="260.1,96.9 254.8,106.7 249.0,98.5"/>
<circle class="pt" cx="170" cy="160" r="4"/>
<text x="160" y="178" text-anchor="end">θ<tspan dy="4" font-size="11">A</tspan></text>
<text class="t-b" x="252" y="84" text-anchor="middle">free for A</text>
</svg>
<svg viewBox="350 0 320 300" xmlns="http://www.w3.org/2000/svg">
<defs><clipPath id="cl-right"><rect x="360" y="40" width="300" height="240"/></clipPath></defs>
<text class="title" x="510" y="24" text-anchor="middle">diagonal only (EWC)</text>
<g clip-path="url(#cl-right)">
<path class="floor" d="M297.0 309.1 L723.0 10.9" opacity="0.5"/>
<ellipse class="bowl" cx="510" cy="160" rx="43.6" ry="30.5"/>
<ellipse class="bowl" cx="510" cy="160" rx="87.2" ry="61.0"/>
<ellipse class="bowl" cx="510" cy="160" rx="130.8" ry="91.6"/>
</g>
<path class="b" d="M510 160 L593.5 101.5"/>
<polygon class="head-b" points="600.1,96.9 594.8,106.7 589.0,98.5"/>
<circle class="pt" cx="510" cy="160" r="4"/>
<text x="500" y="178" text-anchor="end">θ<tspan dy="4" font-size="11">A</tspan></text>
<text class="t-loss" x="592" y="84" text-anchor="middle">penalized</text>
</svg>
</div>
<figcaption>The same three levels of task A's loss. Exact curvature leaves a flat valley that a new task can move along; its diagonal closes the valley.</figcaption>
</figure>

Even exact curvature only delays the problem. If each task fixes $$r$$ directions, $$t$$ tasks leave $$d - t r$$ free, and once they are spent every step for a new task climbs a wall of an old one: the stability–plasticity dilemma, as a count of dimensions.

## Lower bounds

Those are limits of particular methods. Two results show that, in the worst case, every method pays. [Knoblauch, Husain and Diethe](https://arxiv.org/abs/2006.05188) prove that a continual learner that never forgets needs perfect memory of past tasks and in general solves an NP-hard problem. The video's picture of why: the parameters consistent with every task so far can form disconnected islands; when a new task rules out the island the learner is on, moving to one that still satisfies everything means solving the whole problem again, past tasks included.

<figure class="cl-fig" role="img" aria-label="A schematic in two panels. Left, after two tasks: task 1's solutions are a wide horizontal ellipse, task 2's a ring; they overlap in two separate islands, shaded, and theta sits in the left one. Right, task 3 arrives: task 3's solutions are a circle containing only the right island. A dashed arrow from theta to the nearest point of task 3 lands inside the ring's hole, on neither island. A curved arrow from theta to the right island is labelled needs tasks 1 and 2 again.">
<div class="panels">
<svg viewBox="0 0 320 300" xmlns="http://www.w3.org/2000/svg">
<text class="title" x="160" y="24" text-anchor="middle">after two tasks</text>
<defs><clipPath id="cl-isl-l"><ellipse cx="160" cy="170" rx="145" ry="30"/></clipPath></defs>
<path class="isle" fill-rule="evenodd" clip-path="url(#cl-isl-l)" d="M60 170 a100 100 0 1 0 200 0 a100 100 0 1 0 -200 0 Z M92 170 a68 68 0 1 0 136 0 a68 68 0 1 0 -136 0 Z"/>
<ellipse class="valley" cx="160" cy="170" rx="145" ry="30"/>
<circle class="ring" cx="160" cy="170" r="100"/>
<circle class="ring" cx="160" cy="170" r="68"/>
<text class="t-a" x="10" y="132">task 1</text>
<text class="t-b" x="236" y="88">task 2</text>
<circle class="pt" cx="76" cy="170" r="4"/>
<text x="76" y="192" text-anchor="middle">θ</text>
</svg>
<svg viewBox="320 0 320 300" xmlns="http://www.w3.org/2000/svg">
<text class="title" x="480" y="24" text-anchor="middle">task 3 arrives</text>
<defs><clipPath id="cl-isl-r"><ellipse cx="480" cy="170" rx="145" ry="30"/></clipPath></defs>
<path class="isle" fill-rule="evenodd" clip-path="url(#cl-isl-r)" d="M380 170 a100 100 0 1 0 200 0 a100 100 0 1 0 -200 0 Z M412 170 a68 68 0 1 0 136 0 a68 68 0 1 0 -136 0 Z"/>
<ellipse class="valley" cx="480" cy="170" rx="145" ry="30"/>
<circle class="ring" cx="480" cy="170" r="100"/>
<circle class="ring" cx="480" cy="170" r="68"/>
<text class="t-a" x="330" y="132">task 1</text>
<text class="t-b" x="556" y="88">task 2</text>
<circle class="bowl" cx="570" cy="170" r="58"/>
<text class="t-loss" x="630" y="236" text-anchor="end">task 3</text>
<path class="step" d="M396 170 H501"/>
<polygon class="head-m" points="510,170 500,165 500,175"/>
<text class="small" x="472" y="160" text-anchor="middle">nearest point of 3</text>
<path class="b" d="M400 158 Q480 -20 556 149"/>
<polygon class="head-b" points="560,158 560.5,146.8 551.3,150.9"/>
<text class="t-b" x="480" y="60" text-anchor="middle">needs tasks 1 and 2 again</text>
<circle class="pt" cx="396" cy="170" r="4"/>
<text x="396" y="192" text-anchor="middle">θ</text>
</svg>
</div>
<figcaption>A schematic. The parameters that solve tasks 1 and 2 form two islands. Task 3 keeps only the far one, and the nearest solution of task 3 lies on neither.</figcaption>
</figure>

In the regression picture this cannot happen: flat solution sets meet in one connected piece, which is why the zigzag arrives. Knoblauch et al. note that the result explains why methods that replay stored data beat methods that only regularize. [Chen, Papadimitriou and Peng](https://arxiv.org/abs/2204.10830) use communication complexity to prove that any continual learner in the PAC setting, even one free to choose its hypothesis class, needs memory that grows linearly with the number of tasks. Allowed a logarithmic number of passes over the tasks, they give a learner whose memory scales well. As with the zigzag, what makes the problem tractable is seeing the past again. Over a few tasks, then, forgetting is a matter of geometry; over many, it is a matter of capacity after all. Real task streams are not worst cases, and shared structure is what lets a learner pay less. The bounds say that a learner that pays less must be exploiting that structure.

## Loss of plasticity

A learner that never stops also wears out. [Dohare et al.](https://arxiv.org/abs/2306.13812) (Nature, 2024) trained one network on 2,000 binary ImageNet tasks in sequence. Accuracy on the new task fell from 89% on an early task to 77% on the 2,000th, about what a linear network gets. Three things change as training goes on: units die, ReLUs that no input switches on and that therefore get no gradient; the weights grow; and the representation collapses onto a few directions, its effective rank falling.

In the kernel's terms this is the opposite failure. Forgetting is $$\Theta(x_\text{old}, x_\text{new})$$ being too large; loss of plasticity is $$\Theta$$ wasting away. A dead unit adds nothing to any entry of the kernel, so the same step moves every output less, and a collapsed representation leaves few directions in which outputs can move at all. The three symptoms are not the whole cause: [Lyle et al.](https://arxiv.org/abs/2303.01486) find plasticity lost in networks with no saturated units and tie it to changes in the curvature of the loss.

Random initialization is a one-time endowment: diverse units, a spread-out spectrum, gradients that flow. Ordinary training spends it and never replenishes it. The effect does not need 2,000 tasks. [Ash and Adams](https://arxiv.org/abs/1910.08475) train a network on half of a dataset and then on all of it; it reaches the same training loss as a network trained on all of it from scratch, and generalizes worse. Their fix, shrinking the weights toward zero and adding noise before the new data, is the shrink and perturb of the table below, and Dohare et al. find that it eases loss of plasticity too. Their own continual backpropagation reinitializes a small fraction of the least-used units as it goes and keeps the network learning, and [regularizing toward the initial weights](https://arxiv.org/abs/2308.11958) also works.

## Measuring forgetting

Forgetting is usually measured as the drop in accuracy on an old task after training on a new one. That number overstates what is lost. [Davari et al.](https://arxiv.org/abs/2203.13381) freeze the network after the new task and refit only a linear classifier on its features; measured that way, networks trained with no protection at all often forget little. In language models, much of the drop is lost task alignment rather than lost knowledge ([Zheng et al.](https://arxiv.org/abs/2501.13453)), and [Palit et al.](https://arxiv.org/abs/2610.08718) locate it. Fine-tuning on new facts shifts every old representation along one shared direction, hiding the old facts without scrambling them, and removing that single direction from each weight update brings them back in a pretrained model. What is lost for good is a slower erosion of individual facts. An update that knocks the readout out of line is a cheaper problem than one that destroys what is stored.

The benchmarks have a second problem. The same sequence of tasks gives opposite verdicts depending on whether the model is told at test time which task an input belongs to. [With the task given](https://arxiv.org/abs/1904.07734), penalties such as EWC do well; when the model must infer it, they fail and only replay holds up. [GDumb](https://doi.org/10.1007/978-3-030-58536-5_31), which keeps a class-balanced sample of the stream and trains a fresh network on it when asked, beat most of the methods built for those benchmarks. Read through the lower bounds, that is no surprise: the benchmarks rank methods by how much of the past they keep.

## Four knobs

The video ends on three knobs: orthogonality, replay and regeneration. The methods above need a fourth, proximity, which covers EWC and most of what works for language models.

| Knob          | What it does                       | Examples                                                                 | Cost                         |
| ------------- | ---------------------------------- | ------------------------------------------------------------------------ | ---------------------------- |
| Orthogonality | writes where old tasks do not read | OGD, GPM, sparse memory layers, the delta rule's erase                   | free directions run out      |
| Proximity     | stays near the old function        | EWC, LoRA, distillation from the old model, on-policy RL                 | learns less                  |
| Replay        | shows the learner the past again   | experience replay, retraining on all the data, the context window        | memory grows with every task |
| Regeneration  | keeps the learner able to learn    | continual backpropagation, shrink and perturb, L2 toward the initial weights | forgets on purpose           |

The brain, on the [complementary learning systems](https://doi.org/10.1037/0033-295X.102.3.419) account of McClelland, McNaughton and O'Reilly, turns orthogonality and replay. The hippocampus learns fast, with sparse codes that barely overlap, so new memories do not interfere with each other. The neocortex learns slowly, from the hippocampus's replays interleaved with what it already knows, which gives the zigzag its many rounds. Karpathy puts the missing piece in the same place: “when I go to sleep, something magical happens where I don't think that context window stays around. There's some process of distillation into the weights of my brain. … We don't have an equivalent of that in large language models” ([Dwarkesh Podcast](https://www.dwarkesh.com/p/andrej-karpathy)). One has since been proposed, [Language Models Need Sleep](https://arxiv.org/abs/2606.03979). When I [ran a version of it](/blog/2026/where-experience-goes/) on a database that changed twice, three sleeps into LoRA weights gained 1.01 correct answers in 10 over the base model, and 4,000 words of notes gained 2.06.

Sequence models arrived at the same knobs in their fast weights. Linear attention keeps a memory matrix and writes every token into it, $$W \leftarrow W + v k^\top$$ ([Schlag, Irie and Schmidhuber](https://arxiv.org/abs/2102.11174)). It never erases. A $$d$$-dimensional memory has at most $$d$$ orthogonal keys, and reading with a key returns its own value mixed with everything written under keys at an angle to it. The delta rule first reads what the memory predicts and writes only the error:

$$
W \leftarrow W + \beta\, (v - W k)\, k^\top = W (I - \beta k k^\top) + \beta\, v k^\top .
$$

The first term erases along $$k$$ and the second writes. With $$\beta = 1$$ and a unit-length key, it is the projection from the regression picture, applied to the memory instead of the weights, and the angle between keys decides how much it disturbs other memories, as $$\psi$$ did. [DeltaNet](https://arxiv.org/abs/2406.06484) made the rule fast to train at scale; [Gated DeltaNet](https://arxiv.org/abs/2412.06464) multiplies the memory by a learned decay before each write, freeing room by forgetting on purpose; [Titans](https://arxiv.org/abs/2501.00663) updates a memory network by a gradient step on its own prediction error, which it calls surprise. The slow outer network chooses the keys, and pretraining teaches it to choose keys that keep memories apart. Inside a context window, these models learn continually, with a write rule that pretraining tuned. Softmax attention, which frontier models mostly use, takes the other route: it appends every token and erases nothing, a lookup table with a learned similarity, paid for in memory that grows with the session.

With random keys the two rules can be compared exactly. Reading an item back from an additive memory returns its value plus a little of every other value, and the mixture grows with each write: after $$N$$ writes the cosine between what comes back and what was stored is $$1/\sqrt{1 + (N-1)/d}$$, for old and new items alike. The delta rule's erase removes, on average, a fraction $$1/d$$ of every other item at each write, so an item written $$s$$ writes ago comes back with cosine $$(1 - 1/d)^s \approx e^{-s/d}$$. Neither holds more than about $$d$$ items. One spends the shortfall on everything and the other on the oldest. Random keys are the untrained case; a trained network does not draw its keys at random, and the choice of keys is where it can do better.

<figure class="cl-fig cl-narrow" role="img" aria-label="How well an item reads back from a d by d memory, as a cosine from 0 to 1, against the number of writes since it was stored, from 0 to 4d. Appending keeps every item at 1. The delta rule falls as e to the minus s over d, about 0.37 after d writes. Additive writing gives a flat line for every item whose level depends on the total number of writes: 0.71 after d writes, 0.45 after 4d, 0.24 after 16d.">
<div class="panels">
<svg viewBox="0 0 470 275" xmlns="http://www.w3.org/2000/svg">
<text class="small" x="60" y="30">how well an item reads back (cosine)</text>
<path class="axis" d="M60 50 V230 H420"/>
<path class="axis" d="M56 50 H60 M56 140 H60 M150 230 v5 M240 230 v5 M330 230 v5 M420 230 v5"/>
<text class="small" x="52" y="54" text-anchor="end">1</text>
<text class="small" x="52" y="144" text-anchor="end">0.5</text>
<text class="small" x="52" y="234" text-anchor="end">0</text>
<text class="small" x="60" y="250" text-anchor="middle">0</text>
<text class="small" x="150" y="250" text-anchor="middle">d</text>
<text class="small" x="240" y="250" text-anchor="middle">2d</text>
<text class="small" x="330" y="250" text-anchor="middle">3d</text>
<text class="small" x="420" y="250" text-anchor="middle">4d</text>
<text class="small" x="240" y="270" text-anchor="middle">writes since the item was stored</text>
<path class="tbl" d="M60 50 H420"/>
<text class="small" x="418" y="44" text-anchor="end">append: keeps every item, and grows</text>
<path class="a" d="M60 102.2 H150 M60 149.4 H420 M60 186.3 H420"/>
<text class="t-a" x="158" y="106.2">add: after d writes in all</text>
<text class="t-a" x="418" y="142.4" text-anchor="end">after 4d</text>
<text class="t-a" x="418" y="179.3" text-anchor="end">after 16d</text>
<path class="b" d="M60.0,50.0 L64.5,58.8 L69.0,67.1 L73.5,75.1 L78.0,82.6 L82.5,89.8 L87.0,96.7 L91.5,103.2 L96.0,109.3 L100.5,115.2 L105.0,120.8 L109.5,126.1 L114.0,131.2 L118.5,136.0 L123.0,140.6 L127.5,145.0 L132.0,149.1 L136.5,153.1 L141.0,156.8 L145.5,160.4 L150.0,163.8 L154.5,167.0 L159.0,170.1 L163.5,173.0 L168.0,175.8 L172.5,178.4 L177.0,180.9 L181.5,183.3 L186.0,185.6 L190.5,187.8 L195.0,189.8 L199.5,191.8 L204.0,193.7 L208.5,195.4 L213.0,197.1 L217.5,198.7 L222.0,200.2 L226.5,201.7 L231.0,203.1 L235.5,204.4 L240.0,205.6 L244.5,206.8 L249.0,208.0 L253.5,209.0 L258.0,210.1 L262.5,211.0 L267.0,212.0 L271.5,212.8 L276.0,213.7 L280.5,214.5 L285.0,215.2 L289.5,215.9 L294.0,216.6 L298.5,217.3 L303.0,217.9 L307.5,218.5 L312.0,219.1 L316.5,219.6 L321.0,220.1 L325.5,220.6 L330.0,221.0 L334.5,221.5 L339.0,221.9 L343.5,222.3 L348.0,222.7 L352.5,223.0 L357.0,223.4 L361.5,223.7 L366.0,224.0 L370.5,224.3 L375.0,224.6 L379.5,224.8 L384.0,225.1 L388.5,225.3 L393.0,225.5 L397.5,225.8 L402.0,226.0 L406.5,226.2 L411.0,226.4 L415.5,226.5 L420.0,226.7"/>
<text class="t-b" x="300" y="214">delta rule</text>
</svg>
</div>
<figcaption>What a d-by-d memory returns for an item, s writes later, with random keys. Adding blurs every item alike and more with each write; the delta rule keeps about the last d; appending keeps all of them and grows. A simulation with d = 64 matches the formulas.</figcaption>
</figure>

## Language models today

Pretraining is itself continual learning, with one difference: the data are shuffled. A corpus written over decades, in every domain, arrives in batches that each mix all of it, so every step is a small step of the zigzag toward a joint solution, and nothing is seen once and then never again. Even so, what is rare is forgotten. [Chang et al.](https://arxiv.org/abs/2406.11813) follow facts injected into a pretraining run: each exposure raises a fact's probability a little, and the gain then decays along a power law until the next exposure, which is why facts in the long tail do not stick. Deployment takes the shuffle away. What a model meets on the job arrives in order and once, and it is about one user, one codebase, one database: the stream that continual learning was always about.

A frontier model turns the same knobs, coarsely, at the level of the product. Its weights are fixed between releases, and each release is trained on old and new data together: replay, at the cost of a training run and months between updates. The public recipe for updating a pretrained model without starting over is replay too. [Ibrahim et al.](https://arxiv.org/abs/2403.08763) raise the learning rate again, decay it again and mix earlier data into the new, and match a model retrained from scratch on everything, up to 10B parameters and at a fraction of the compute. Two things in that result fit the argument here. The learning rate is part of the write rule: pretraining ends with it annealed toward zero, so the finished model barely writes, and raising it again is what lets the new data overwrite the old. And replaying part of the old data is enough, rather than all of it, because the new data share structure with the old, the case the lower bounds leave open. Within a session, the context window works like the hippocampus, fast and exact and wiped at the end; memory files and notes carry a little of it across sessions.

Whether the slow weights need to learn at all is now itself in question. Dwarkesh Patel, who wrote in [June 2025](https://www.dwarkesh.com/p/timelines-june-2025) that “the lack of continual learning is a huge huge problem”, wrote in [November 2026](https://www.dwarkesh.com/p/rsi): “Previously, I thought we were bottlenecked by some crazy breakthrough that allowed models to update their own weights at the end of every session. But now I think scaling up in-context learning, so that you have sessions that are effectively many months long, will probably be enough to let a single instance learn on the job effectively.”

The lower bounds price this bet. An append-only context is the one learner they allow to forget nothing, and it pays their linear memory in full, in tokens re-read at every step. A session many months long does not fit, so something has to compact it, and whatever chooses what survives compaction is a continual learner again, under the same bounds. In my runs that chooser was the weak point: notes that beat the weights still pointed at a database's price column after the prices had moved.

Writing new facts into the weights works poorly: a model stores a fact retrievably only after seeing it many times in many phrasings ([Allen-Zhu and Li](https://arxiv.org/abs/2309.14316)), facts new to the model are learned slowly in fine-tuning and then raise hallucination ([Gekhman et al.](https://arxiv.org/abs/2405.05904)), and [my own LoRA attempt](/blog/2025/failure-of-parametric-memory/) barely moved question-answering F1. Longer pretraining makes it worse. [Springer et al.](https://arxiv.org/abs/2503.19206) find that OLMo-1B pretrained on 3T tokens does over 2% worse on standard benchmarks after instruction tuning than the same model stopped at 2.3T: its weights had become more sensitive to any change, so the same update destroyed more.

The fine-tuning methods that forget less mostly turn the proximity knob. [LoRA learns less and forgets less](https://arxiv.org/abs/2405.09673) than full fine-tuning. On-policy RL forgets less than supervised fine-tuning, because among the solutions to the new task it finds one close in KL divergence to the base model ([Shenfeld, Pari and Agrawal](https://arxiv.org/abs/2509.04259)). Read through the curvature section, that is the same penalty: to second order, the KL divergence between the old model and the new is $$\tfrac12 \Delta\theta^\top F \Delta\theta$$, with $$F$$ the Fisher matrix, measured on the new task's inputs and never diagonalized or written down. [Self-distillation fine-tuning](https://arxiv.org/abs/2601.19897) gets the same effect from demonstrations, with no reward: the model conditioned on a demonstration teaches the model without it. [Sparse memory fine-tuning](https://arxiv.org/abs/2510.15103) turns the orthogonality knob instead. It updates only the memory-layer slots that a new fact activates far more than pretraining data does; after learning the same new facts, NaturalQuestions F1 drops 11%, against 89% with full fine-tuning and 71% with LoRA.

## The write rule

Every result above assumes a write rule fixed in advance: a gradient step whose spread is whatever the kernel happens to be. The kernel, though, is a function of the weights, and the weights can be trained for it. Where that has been done, forgetting becomes manageable. Fast weights whose keys pretraining chose erase with care. [End-to-end test-time training](https://arxiv.org/abs/2512.23675) writes into the weights themselves: a Transformer with sliding-window attention keeps training on its context by next-token prediction, from an initialization meta-learned for exactly that, and at 3B parameters it scales with context length as full attention does, which Mamba 2 and Gated DeltaNet do not. Where the rule is not trained, in a fine-tuning step on a deployed model, McCloskey and Cohen's result still holds.

A write rule also has a speed. The brain's synapses face the same trade between keeping the old and taking in the new, and [Benna and Fusi](https://doi.org/10.1038/nn.4401) show what speed buys. A synapse built from coupled variables, which stores a memory in fast ones and passes it step by step to slower ones, holds a number of memories that grows almost linearly with the number of synapses, against the square root for earlier models. Language models already learn at three speeds: per token in the context or the fast weights, per session in notes, per release in the weights. What they lack is the passing on, from each speed to the next slower one, by a rule trained for it. [Nested Learning](https://arxiv.org/abs/2512.24695) is an early attempt to build such a continuum of speeds into one model.

A trained rule does not escape the lower bounds. It decides where the payment goes: which directions a write may use, what it erases, what is kept for replay. That is the part I work on, and [so far](/blog/2026/where-experience-goes/) the rules I have written by hand have failed in the same place: they decided what to keep before the experience arrived.
