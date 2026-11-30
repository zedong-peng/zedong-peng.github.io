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

I came to the question through a 17-minute Bilibili explainer, [持续学习为什么这么难](https://www.bilibili.com/video/BV1pG1FzPEPr/), which works it out from a two-parameter regression up and concludes that forgetting is the price of generalization, paid by a learner that cannot see its past. I follow its geometry for the first half of this post. Where I end up is different. Every result in it assumes that the network writes with a rule nobody trained, and I think that assumption, more than the geometry, is what continual learning has to get past.

## The missing capability

Demis Hassabis, for whom “learning is synonymous with intelligence, and always has been” ([Big Technology](https://www.bigtechnology.com/p/google-deepmind-ceo-demis-hassabis-946), January 2026), says it plainly:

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

Train a network to recognize the digits 0 to 4, then go on training it on 5 to 9. I ran this on the 8×8 digit images that come with scikit-learn, with two hidden layers of 256 units. The network learns the new digits within a few dozen steps, and its accuracy on the old ones falls from 99% to 24% in fifty steps and to 3% by the end. McCloskey and Cohen found the same collapse on arithmetic facts in 1989 and called it [catastrophic interference](https://doi.org/10.1016/S0079-7421(08)60536-8).

<figure class="cl-fig cl-narrow" role="img" aria-label="Test accuracy against training steps, 0 to 1,200. For the first 600 steps the network trains on digits 0 to 4: accuracy on them rises to 99% and accuracy on 5 to 9 stays at zero. From step 600 it trains on 5 to 9: accuracy on 5 to 9 rises to 99% within a few dozen steps, and accuracy on 0 to 4 falls to 24% by step 650 and to 3% by step 1,200. A dashed line at 97% marks the same network trained on all ten digits at once.">
<div class="panels">
<svg viewBox="0 0 470 275" xmlns="http://www.w3.org/2000/svg">
<text class="small" x="60" y="30">test accuracy</text>
<path class="axis" d="M60 50 V230 H420"/>
<path class="axis" d="M56 50 H60 M56 140 H60 M240 230 v5 M420 230 v5"/>
<text class="small" x="52" y="54" text-anchor="end">100%</text>
<text class="small" x="52" y="144" text-anchor="end">50%</text>
<text class="small" x="52" y="234" text-anchor="end">0</text>
<text class="small" x="60" y="250" text-anchor="middle">0</text>
<text class="small" x="240" y="250" text-anchor="middle">600</text>
<text class="small" x="420" y="250" text-anchor="middle">1,200</text>
<text class="small" x="240" y="270" text-anchor="middle">training steps</text>
<path class="mark" d="M240 50 V230"/>
<text class="small" x="150" y="44" text-anchor="middle">train on 0–4</text>
<text class="small" x="330" y="44" text-anchor="middle">then on 5–9</text>
<path class="guide" d="M60 54.8 H420"/>
<path class="a" d="M60.0,213.4 L63.0,80.1 L66.0,63.4 L69.0,60.2 L72.0,57.4 L75.0,57.4 L78.0,55.2 L81.0,56.4 L84.0,54.7 L87.0,54.7 L90.0,54.0 L93.0,53.6 L96.0,53.3 L99.0,53.3 L102.0,53.2 L105.0,53.4 L108.0,52.8 L111.0,52.4 L114.0,52.4 L117.0,52.1 L120.0,52.5 L123.0,52.4 L126.0,52.4 L129.0,52.0 L132.0,52.1 L135.0,51.9 L138.0,52.1 L141.0,52.0 L144.0,52.2 L147.0,52.1 L150.0,51.9 L153.0,52.1 L156.0,51.9 L159.0,51.9 L162.0,51.9 L165.0,52.0 L168.0,51.9 L171.0,52.1 L174.0,52.1 L177.0,51.8 L180.0,51.9 L183.0,51.8 L186.0,51.8 L189.0,52.0 L192.0,52.0 L195.0,51.8 L198.0,51.8 L201.0,51.7 L204.0,51.9 L207.0,51.8 L210.0,51.8 L213.0,51.5 L216.0,51.8 L219.0,51.9 L222.0,51.9 L225.0,51.4 L228.0,51.4 L231.0,51.5 L234.0,51.4 L237.0,51.4 L240.0,51.5 L243.0,100.0 L246.0,134.9 L249.0,163.1 L252.0,179.0 L255.0,186.8 L258.0,189.8 L261.0,195.7 L264.0,202.4 L267.0,205.1 L270.0,205.0 L273.0,207.6 L276.0,210.2 L279.0,211.4 L282.0,213.1 L285.0,213.3 L288.0,215.3 L291.0,215.4 L294.0,215.3 L297.0,218.4 L300.0,216.5 L303.0,219.3 L306.0,219.4 L309.0,218.7 L312.0,219.4 L315.0,220.6 L318.0,220.1 L321.0,220.9 L324.0,221.0 L327.0,221.6 L330.0,220.9 L333.0,221.4 L336.0,222.0 L339.0,223.3 L342.0,221.7 L345.0,222.4 L348.0,223.0 L351.0,222.5 L354.0,223.2 L357.0,224.0 L360.0,222.7 L363.0,223.8 L366.0,223.2 L369.0,224.0 L372.0,223.3 L375.0,223.9 L378.0,224.7 L381.0,224.3 L384.0,224.1 L387.0,224.0 L390.0,223.9 L393.0,224.4 L396.0,224.2 L399.0,223.7 L402.0,223.6 L405.0,224.6 L408.0,224.4 L411.0,224.9 L414.0,225.3 L417.0,224.2 L420.0,224.2"/>
<path class="b" d="M60.0,215.2 L63.0,230.0 L66.0,230.0 L69.0,230.0 L72.0,230.0 L75.0,230.0 L78.0,230.0 L81.0,230.0 L84.0,230.0 L87.0,230.0 L90.0,230.0 L93.0,230.0 L96.0,230.0 L99.0,230.0 L102.0,230.0 L105.0,230.0 L108.0,230.0 L111.0,230.0 L114.0,230.0 L117.0,230.0 L120.0,230.0 L123.0,230.0 L126.0,230.0 L129.0,230.0 L132.0,230.0 L135.0,230.0 L138.0,230.0 L141.0,230.0 L144.0,230.0 L147.0,230.0 L150.0,230.0 L153.0,230.0 L156.0,230.0 L159.0,230.0 L162.0,230.0 L165.0,230.0 L168.0,230.0 L171.0,230.0 L174.0,230.0 L177.0,230.0 L180.0,230.0 L183.0,230.0 L186.0,230.0 L189.0,230.0 L192.0,230.0 L195.0,230.0 L198.0,230.0 L201.0,230.0 L204.0,230.0 L207.0,230.0 L210.0,230.0 L213.0,230.0 L216.0,230.0 L219.0,230.0 L222.0,230.0 L225.0,230.0 L228.0,230.0 L231.0,230.0 L234.0,230.0 L237.0,230.0 L240.0,230.0 L243.0,108.5 L246.0,67.1 L249.0,66.4 L252.0,62.0 L255.0,60.0 L258.0,60.0 L261.0,59.4 L264.0,57.2 L267.0,58.0 L270.0,56.8 L273.0,57.1 L276.0,56.3 L279.0,56.6 L282.0,56.1 L285.0,55.3 L288.0,55.4 L291.0,55.6 L294.0,56.4 L297.0,54.8 L300.0,55.6 L303.0,54.7 L306.0,54.7 L309.0,54.5 L312.0,54.0 L315.0,54.1 L318.0,53.7 L321.0,54.0 L324.0,53.8 L327.0,54.5 L330.0,54.1 L333.0,54.0 L336.0,53.6 L339.0,53.7 L342.0,53.6 L345.0,53.6 L348.0,53.7 L351.0,53.1 L354.0,53.7 L357.0,53.7 L360.0,53.0 L363.0,54.0 L366.0,53.5 L369.0,53.6 L372.0,53.7 L375.0,53.0 L378.0,52.6 L381.0,53.0 L384.0,53.1 L387.0,53.0 L390.0,53.5 L393.0,53.1 L396.0,53.5 L399.0,53.2 L402.0,53.3 L405.0,52.7 L408.0,53.1 L411.0,53.5 L414.0,52.8 L417.0,53.3 L420.0,52.6"/>
<text class="t-a" x="150" y="73.9" text-anchor="middle">digits 0–4</text>
<text class="t-b" x="150" y="222.0" text-anchor="middle">digits 5–9</text>
<text class="t-a" x="414" y="216.2" text-anchor="end">0–4: 3%</text>
<text class="t-loss" x="414" y="72.8" text-anchor="end">all ten at once: 97%</text>
</svg>
</div>
<figcaption>One network trained on 0–4 and then on 5–9, mean of five runs. Dashed: the same network trained on all ten digits at once, for the same number of steps.</figcaption>
</figure>

The obvious explanation is that the network is full and the new data pushes the old out. But the same network trained on all ten digits at once gets 97% on both halves: there was room for both. Nor does a bigger network fix it. [Wider networks forget less](https://arxiv.org/abs/2110.11526), and the explanations their authors find, among them gradients on different tasks that are closer to orthogonal, have little to do with room.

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

Richard Sutton reads the same fact the other way round: “Generalization means to train on one thing that'll affect what you do on other things. We know deep learning is really bad at this. For example, we know that if you train on some new thing, it will often catastrophically interfere with all the old things that you knew. This is exactly bad generalization” ([Dwarkesh Podcast](https://www.dwarkesh.com/p/richard-sutton), September 2025). Both readings are about where the spread lands. A learner that chose where each update lands would have neither problem. Gradient descent does not choose: the spread is $$\Theta$$, set by the architecture and the current weights. The weights, though, are learned, and [a representation can be trained so that updates on it interfere less](https://arxiv.org/abs/1905.12588).

At initialization, a ReLU network cannot keep the spread local, because each unit fires on a half-space rather than on a bump around the inputs it was trained on. Below is one gradient step on such a network with a one-dimensional input, computed exactly. Pushed up at $$x_\text{new}$$, the output rises everywhere: at $$x = -2$$, far on the other side, by 0.30 of the rise at $$x_\text{new}$$, and beyond $$x_\text{new}$$ by more than at $$x_\text{new}$$ itself, since a ReLU's output keeps growing along its half-line. A network of local bumps, a Gaussian kernel, keeps the change near $$x_\text{new}$$, and generalizes no farther.

<figure class="cl-fig cl-narrow" role="img" aria-label="How much one gradient step at x new moves the output at every input from minus 3 to 3, divided by how much it moves the output at x new, which is 1. A lookup table moves only x new. A Gaussian kernel is a bump around x new, near zero beyond about one unit away. A ReLU network rises from 0.30 at minus 3 through 1 at x new to 2 at 3; marked on it are an old input at minus 2, moved by 0.30, and a nearby input at 1.5, moved by 1.25.">
<div class="panels">
<svg viewBox="0 0 470 275" xmlns="http://www.w3.org/2000/svg">
<text class="small" x="60" y="30">change in the output ÷ change at x<tspan dy="4" font-size="10">new</tspan></text>
<path class="axis" d="M60 50 V230 H420"/>
<path class="axis" d="M56 50 H60 M56 140 H60 M60 230 v5 M240 230 v5 M300 230 v5 M420 230 v5"/>
<text class="small" x="52" y="54" text-anchor="end">2</text>
<text class="small" x="52" y="144" text-anchor="end">1</text>
<text class="small" x="52" y="234" text-anchor="end">0</text>
<text class="small" x="60" y="250" text-anchor="middle">−3</text>
<text class="small" x="240" y="250" text-anchor="middle">0</text>
<text class="small" x="300" y="250" text-anchor="middle">x<tspan dy="4" font-size="10">new</tspan></text>
<text class="small" x="420" y="250" text-anchor="middle">3</text>
<text class="small" x="240" y="270" text-anchor="middle">input x</text>
<path class="tbl" d="M300.0 230 V140.0"/>
<path class="a" d="M60.0,230.0 L61.5,230.0 L63.0,230.0 L64.5,230.0 L66.0,230.0 L67.5,230.0 L69.0,230.0 L70.5,230.0 L72.0,230.0 L73.5,230.0 L75.0,230.0 L76.5,230.0 L78.0,230.0 L79.5,230.0 L81.0,230.0 L82.5,230.0 L84.0,230.0 L85.5,230.0 L87.0,230.0 L88.5,230.0 L90.0,230.0 L91.5,230.0 L93.0,230.0 L94.5,230.0 L96.0,230.0 L97.5,230.0 L99.0,230.0 L100.5,230.0 L102.0,230.0 L103.5,230.0 L105.0,230.0 L106.5,230.0 L108.0,230.0 L109.5,230.0 L111.0,230.0 L112.5,230.0 L114.0,230.0 L115.5,230.0 L117.0,230.0 L118.5,230.0 L120.0,230.0 L121.5,230.0 L123.0,230.0 L124.5,230.0 L126.0,230.0 L127.5,230.0 L129.0,230.0 L130.5,230.0 L132.0,230.0 L133.5,230.0 L135.0,230.0 L136.5,230.0 L138.0,230.0 L139.5,230.0 L141.0,230.0 L142.5,230.0 L144.0,230.0 L145.5,230.0 L147.0,230.0 L148.5,230.0 L150.0,230.0 L151.5,230.0 L153.0,230.0 L154.5,230.0 L156.0,230.0 L157.5,230.0 L159.0,230.0 L160.5,230.0 L162.0,230.0 L163.5,230.0 L165.0,230.0 L166.5,230.0 L168.0,230.0 L169.5,230.0 L171.0,230.0 L172.5,230.0 L174.0,230.0 L175.5,230.0 L177.0,230.0 L178.5,230.0 L180.0,230.0 L181.5,230.0 L183.0,230.0 L184.5,230.0 L186.0,230.0 L187.5,230.0 L189.0,230.0 L190.5,230.0 L192.0,230.0 L193.5,230.0 L195.0,230.0 L196.5,230.0 L198.0,230.0 L199.5,230.0 L201.0,230.0 L202.5,230.0 L204.0,230.0 L205.5,230.0 L207.0,230.0 L208.5,230.0 L210.0,230.0 L211.5,230.0 L213.0,230.0 L214.5,230.0 L216.0,230.0 L217.5,230.0 L219.0,229.9 L220.5,229.9 L222.0,229.9 L223.5,229.9 L225.0,229.8 L226.5,229.8 L228.0,229.7 L229.5,229.7 L231.0,229.6 L232.5,229.5 L234.0,229.4 L235.5,229.2 L237.0,229.0 L238.5,228.8 L240.0,228.5 L241.5,228.1 L243.0,227.7 L244.5,227.3 L246.0,226.7 L247.5,226.0 L249.0,225.3 L250.5,224.4 L252.0,223.4 L253.5,222.2 L255.0,220.9 L256.5,219.5 L258.0,217.8 L259.5,216.0 L261.0,214.0 L262.5,211.7 L264.0,209.3 L265.5,206.7 L267.0,203.8 L268.5,200.8 L270.0,197.6 L271.5,194.2 L273.0,190.6 L274.5,186.9 L276.0,183.2 L277.5,179.3 L279.0,175.4 L280.5,171.5 L282.0,167.7 L283.5,163.9 L285.0,160.3 L286.5,156.8 L288.0,153.6 L289.5,150.6 L291.0,147.9 L292.5,145.6 L294.0,143.6 L295.5,142.0 L297.0,140.9 L298.5,140.2 L300.0,140.0 L301.5,140.2 L303.0,140.9 L304.5,142.0 L306.0,143.6 L307.5,145.6 L309.0,147.9 L310.5,150.6 L312.0,153.6 L313.5,156.8 L315.0,160.3 L316.5,163.9 L318.0,167.7 L319.5,171.5 L321.0,175.4 L322.5,179.3 L324.0,183.2 L325.5,186.9 L327.0,190.6 L328.5,194.2 L330.0,197.6 L331.5,200.8 L333.0,203.8 L334.5,206.7 L336.0,209.3 L337.5,211.7 L339.0,214.0 L340.5,216.0 L342.0,217.8 L343.5,219.5 L345.0,220.9 L346.5,222.2 L348.0,223.4 L349.5,224.4 L351.0,225.3 L352.5,226.0 L354.0,226.7 L355.5,227.3 L357.0,227.7 L358.5,228.1 L360.0,228.5 L361.5,228.8 L363.0,229.0 L364.5,229.2 L366.0,229.4 L367.5,229.5 L369.0,229.6 L370.5,229.7 L372.0,229.7 L373.5,229.8 L375.0,229.8 L376.5,229.9 L378.0,229.9 L379.5,229.9 L381.0,229.9 L382.5,230.0 L384.0,230.0 L385.5,230.0 L387.0,230.0 L388.5,230.0 L390.0,230.0 L391.5,230.0 L393.0,230.0 L394.5,230.0 L396.0,230.0 L397.5,230.0 L399.0,230.0 L400.5,230.0 L402.0,230.0 L403.5,230.0 L405.0,230.0 L406.5,230.0 L408.0,230.0 L409.5,230.0 L411.0,230.0 L412.5,230.0 L414.0,230.0 L415.5,230.0 L417.0,230.0 L418.5,230.0 L420.0,230.0"/>
<path class="loss" d="M60.0,202.2 L61.5,202.3 L63.0,202.3 L64.5,202.3 L66.0,202.4 L67.5,202.4 L69.0,202.4 L70.5,202.4 L72.0,202.5 L73.5,202.5 L75.0,202.5 L76.5,202.6 L78.0,202.6 L79.5,202.6 L81.0,202.7 L82.5,202.7 L84.0,202.7 L85.5,202.7 L87.0,202.8 L88.5,202.8 L90.0,202.8 L91.5,202.8 L93.0,202.8 L94.5,202.9 L96.0,202.9 L97.5,202.9 L99.0,202.9 L100.5,202.9 L102.0,202.9 L103.5,203.0 L105.0,203.0 L106.5,203.0 L108.0,203.0 L109.5,203.0 L111.0,203.0 L112.5,203.0 L114.0,203.0 L115.5,203.0 L117.0,203.0 L118.5,203.0 L120.0,203.0 L121.5,202.9 L123.0,202.9 L124.5,202.9 L126.0,202.9 L127.5,202.9 L129.0,202.8 L130.5,202.8 L132.0,202.8 L133.5,202.8 L135.0,202.7 L136.5,202.7 L138.0,202.7 L139.5,202.6 L141.0,202.6 L142.5,202.5 L144.0,202.5 L145.5,202.4 L147.0,202.4 L148.5,202.3 L150.0,202.3 L151.5,202.2 L153.0,202.2 L154.5,202.1 L156.0,202.0 L157.5,201.9 L159.0,201.8 L160.5,201.7 L162.0,201.7 L163.5,201.6 L165.0,201.5 L166.5,201.3 L168.0,201.2 L169.5,201.1 L171.0,201.0 L172.5,200.8 L174.0,200.7 L175.5,200.5 L177.0,200.4 L178.5,200.2 L180.0,200.0 L181.5,199.8 L183.0,199.7 L184.5,199.5 L186.0,199.3 L187.5,199.1 L189.0,198.8 L190.5,198.6 L192.0,198.4 L193.5,198.1 L195.0,197.8 L196.5,197.5 L198.0,197.2 L199.5,196.9 L201.0,196.5 L202.5,196.2 L204.0,195.8 L205.5,195.5 L207.0,195.1 L208.5,194.7 L210.0,194.2 L211.5,193.8 L213.0,193.4 L214.5,192.9 L216.0,192.4 L217.5,191.9 L219.0,191.3 L220.5,190.7 L222.0,190.1 L223.5,189.5 L225.0,188.9 L226.5,188.3 L228.0,187.6 L229.5,186.9 L231.0,186.2 L232.5,185.5 L234.0,184.7 L235.5,183.9 L237.0,183.1 L238.5,182.3 L240.0,181.5 L241.5,180.6 L243.0,179.7 L244.5,178.9 L246.0,178.0 L247.5,177.0 L249.0,176.1 L250.5,175.2 L252.0,174.2 L253.5,173.3 L255.0,172.3 L256.5,171.3 L258.0,170.3 L259.5,169.3 L261.0,168.3 L262.5,167.2 L264.0,166.2 L265.5,165.1 L267.0,164.1 L268.5,163.0 L270.0,162.0 L271.5,160.9 L273.0,159.8 L274.5,158.7 L276.0,157.6 L277.5,156.6 L279.0,155.5 L280.5,154.4 L282.0,153.3 L283.5,152.2 L285.0,151.1 L286.5,150.0 L288.0,148.9 L289.5,147.8 L291.0,146.7 L292.5,145.5 L294.0,144.4 L295.5,143.3 L297.0,142.2 L298.5,141.1 L300.0,140.0 L301.5,138.9 L303.0,137.8 L304.5,136.7 L306.0,135.6 L307.5,134.5 L309.0,133.3 L310.5,132.2 L312.0,131.1 L313.5,130.0 L315.0,128.9 L316.5,127.8 L318.0,126.7 L319.5,125.5 L321.0,124.4 L322.5,123.3 L324.0,122.2 L325.5,121.1 L327.0,120.0 L328.5,118.8 L330.0,117.7 L331.5,116.6 L333.0,115.5 L334.5,114.3 L336.0,113.2 L337.5,112.1 L339.0,111.0 L340.5,109.8 L342.0,108.7 L343.5,107.6 L345.0,106.4 L346.5,105.3 L348.0,104.2 L349.5,103.0 L351.0,101.9 L352.5,100.7 L354.0,99.6 L355.5,98.5 L357.0,97.3 L358.5,96.2 L360.0,95.0 L361.5,93.9 L363.0,92.8 L364.5,91.6 L366.0,90.5 L367.5,89.3 L369.0,88.2 L370.5,87.0 L372.0,85.9 L373.5,84.7 L375.0,83.6 L376.5,82.4 L378.0,81.3 L379.5,80.1 L381.0,79.0 L382.5,77.8 L384.0,76.7 L385.5,75.5 L387.0,74.4 L388.5,73.2 L390.0,72.1 L391.5,70.9 L393.0,69.7 L394.5,68.6 L396.0,67.4 L397.5,66.3 L399.0,65.1 L400.5,63.9 L402.0,62.8 L403.5,61.6 L405.0,60.5 L406.5,59.3 L408.0,58.1 L409.5,57.0 L411.0,55.8 L412.5,54.6 L414.0,53.5 L415.5,52.3 L417.0,51.1 L418.5,50.0 L420.0,48.8"/>
<circle class="pt-loss" cx="120.0" cy="203.0" r="4.5"/>
<circle class="head-b" cx="330.0" cy="117.7" r="4.5"/>
<text class="t-loss" x="120.0" y="191.0" text-anchor="middle">an old input: 0.30</text>
<text class="t-b" x="322.0" y="105.7" text-anchor="end">a nearby input: 1.25</text>
<text class="t-loss" x="414" y="70.8" text-anchor="end">ReLU network</text>
<text class="t-a" x="330.0" y="207.5">local bumps</text>
<text class="small" x="294.0" y="134.0" text-anchor="end">lookup table</text>
</svg>
</div>
<figcaption>One exact gradient step at x<sub>new</sub> = 1 on a one-hidden-layer ReLU network 4,096 units wide at initialization, beside a Gaussian kernel of width 0.35 and a lookup table.</figcaption>
</figure>

The same holds in every direction for inputs on a sphere. In a wide one-hidden-layer ReLU network with biases drawn at the scale of the inputs, two unit-length inputs pointing in opposite directions still share a kernel of $$1/(2\pi) \approx 0.16$$ of each one's kernel with itself, and no pair shares less. An update on any input reaches every other.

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
<figcaption>How far one update spreads, against the angle between the input trained on and another.</figcaption>
</figure>

## Protecting the old task

If the old data cannot be seen again, the next best thing is to remember what the old task cares about. Near A's solution, A's loss rises as

$$
\Delta L_A \approx \tfrac{1}{2}\, \Delta\theta^\top H_A\, \Delta\theta ,
$$

where $$H_A$$ is the curvature. In a large network most eigenvalues of $$H_A$$ are close to zero ([Sagun et al.](https://arxiv.org/abs/1706.04454), [Ghorbani et al.](https://arxiv.org/abs/1901.10159)): the minimum is a long flat valley, and moving along its floor costs A nothing. [Orthogonal gradient descent](https://arxiv.org/abs/1910.07104) and [gradient projection memory](https://arxiv.org/abs/2103.09762) project each update for B onto such directions. [Elastic weight consolidation](https://arxiv.org/abs/1612.00796) (EWC) instead penalizes each move by the Fisher information, an estimate of $$H_A$$ at a minimum.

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
<figcaption>The same three levels of task A's loss, with the exact curvature and with its diagonal.</figcaption>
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
<figcaption>A schematic. Shaded: the parameters that solve tasks 1 and 2.</figcaption>
</figure>

In the regression picture this cannot happen: flat solution sets meet in one connected piece, which is why the zigzag arrives. Knoblauch et al. note that the result explains why methods that replay stored data beat methods that only regularize. [Chen, Papadimitriou and Peng](https://arxiv.org/abs/2204.10830) use communication complexity to prove that any continual learner in the PAC setting, even one free to choose its hypothesis class, needs memory that grows linearly with the number of tasks. Allowed a logarithmic number of passes over the tasks, they give a learner whose memory scales well. As with the zigzag, what makes the problem tractable is seeing the past again. Over a few tasks, then, forgetting is a matter of geometry; over many, it is a matter of capacity after all. Real task streams are not worst cases, and shared structure is what lets a learner pay less. The bounds say that a learner that pays less must be exploiting that structure.

## Loss of plasticity

A learner that never stops also wears out. [Dohare et al.](https://arxiv.org/abs/2306.13812) (Nature, 2024) trained one network on 2,000 binary ImageNet tasks in sequence. Accuracy on the new task fell from 89% on an early task to 77% on the 2,000th, about what a linear network gets. Three things change as training goes on: units die, ReLUs that no input switches on and that therefore get no gradient; the weights grow; and the representation collapses onto a few directions, its effective rank falling.

The same decline shows up in a network small enough to train on a laptop, given a harsher stream of the kind [Lyle et al.](https://arxiv.org/abs/2303.01486) use. I gave a network with two hidden layers of 128 units a sequence of tasks, each a fresh random labelling of the same 128 digit images, and 400 steps of Adam to memorize each. It memorizes the first task (98%) and the tenth (97%). By the thirtieth it gets 28%, and from the fiftieth on its second layer is dead and it gives every image the same label. Over those fifty tasks the share of units that never fire rises from 12% to 72%, the norm of the weights from 27 to 48, and the effective rank of the last hidden layer falls from 39 of 128 to 1. Shrinking the weights by 10% and adding a little noise before each task keeps it near 91%.

<figure class="cl-fig" role="img" aria-label="Two panels against task number, 1 to 120. Left, accuracy on each new task at the end of its training: with standard training it starts at 98%, holds near 97% to task 10, falls steeply between tasks 15 and 35, and stays at about 14% from task 40 on; with shrink and perturb it stays near 90% throughout. Right, the share of hidden units that never fire: with standard training it rises from 12% to 72% by task 45 and stays there; with shrink and perturb it rises to about 33% and levels off.">
<div class="panels">
<svg viewBox="0 0 345 290" xmlns="http://www.w3.org/2000/svg">
<text class="small" x="50" y="30">accuracy on each new task</text>
<path class="axis" d="M50 50 V230 H320"/>
<path class="axis" d="M46 50 H50 M46 140 H50 M185.0 230 v5 M320 230 v5"/>
<text class="small" x="42" y="54" text-anchor="end">100%</text>
<text class="small" x="42" y="144" text-anchor="end">50%</text>
<text class="small" x="42" y="234" text-anchor="end">0</text>
<text class="small" x="50" y="250" text-anchor="middle">1</text>
<text class="small" x="185.0" y="250" text-anchor="middle">60</text>
<text class="small" x="320" y="250" text-anchor="middle">120</text>
<text class="small" x="185.0" y="272" text-anchor="middle">task</text>
<path class="loss" d="M50.0,52.8 L52.3,51.4 L54.5,54.8 L56.8,55.1 L59.1,53.4 L61.3,53.1 L63.6,52.2 L65.9,51.4 L68.2,53.4 L70.4,55.6 L72.7,57.3 L75.0,54.5 L77.2,58.7 L79.5,64.1 L81.8,73.6 L84.0,73.6 L86.3,84.3 L88.6,84.9 L90.8,93.0 L93.1,91.6 L95.4,98.4 L97.6,104.8 L99.9,120.6 L102.2,124.0 L104.5,143.4 L106.7,143.7 L109.0,156.3 L111.3,154.3 L113.5,174.3 L115.8,179.4 L118.1,184.4 L120.3,184.7 L122.6,196.0 L124.9,192.6 L127.1,194.3 L129.4,195.4 L131.7,201.0 L133.9,203.6 L136.2,204.1 L138.5,198.2 L140.8,199.9 L143.0,196.0 L145.3,200.8 L147.6,203.3 L149.8,199.1 L152.1,206.7 L154.4,205.8 L156.6,202.7 L158.9,207.2 L161.2,204.1 L163.4,205.2 L165.7,205.0 L168.0,204.7 L170.3,207.5 L172.5,205.8 L174.8,205.8 L177.1,205.0 L179.3,204.7 L181.6,207.2 L183.9,203.8 L186.1,206.7 L188.4,202.7 L190.7,203.6 L192.9,206.9 L195.2,204.4 L197.5,206.1 L199.7,204.1 L202.0,204.1 L204.3,205.0 L206.6,205.0 L208.8,206.4 L211.1,205.2 L213.4,204.7 L215.6,205.2 L217.9,207.8 L220.2,205.2 L222.4,203.0 L224.7,204.4 L227.0,205.5 L229.2,204.7 L231.5,203.8 L233.8,204.7 L236.1,206.9 L238.3,208.1 L240.6,204.1 L242.9,202.4 L245.1,204.1 L247.4,204.1 L249.7,205.8 L251.9,207.2 L254.2,205.5 L256.5,203.8 L258.7,204.7 L261.0,203.0 L263.3,206.7 L265.5,205.8 L267.8,206.4 L270.1,204.1 L272.4,206.9 L274.6,205.2 L276.9,207.2 L279.2,204.1 L281.4,205.2 L283.7,206.1 L286.0,205.5 L288.2,204.7 L290.5,203.8 L292.8,202.7 L295.0,205.5 L297.3,205.5 L299.6,207.2 L301.8,203.0 L304.1,204.1 L306.4,204.4 L308.7,206.1 L310.9,205.5 L313.2,204.4 L315.5,204.4 L317.7,202.4 L320.0,206.1"/>
<path class="b" d="M50.0,52.8 L52.3,52.0 L54.5,53.9 L56.8,53.1 L59.1,54.8 L61.3,55.6 L63.6,55.1 L65.9,55.1 L68.2,57.6 L70.4,58.7 L72.7,56.5 L75.0,59.0 L77.2,55.6 L79.5,61.0 L81.8,58.4 L84.0,57.6 L86.3,64.1 L88.6,59.8 L90.8,61.0 L93.1,61.5 L95.4,62.9 L97.6,64.1 L99.9,61.8 L102.2,65.5 L104.5,64.1 L106.7,62.4 L109.0,65.2 L111.3,66.9 L113.5,68.3 L115.8,63.8 L118.1,64.6 L120.3,61.0 L122.6,68.6 L124.9,64.3 L127.1,68.3 L129.4,66.6 L131.7,67.7 L133.9,68.3 L136.2,65.8 L138.5,69.4 L140.8,67.2 L143.0,68.8 L145.3,71.7 L147.6,75.9 L149.8,75.6 L152.1,75.6 L154.4,73.9 L156.6,73.1 L158.9,68.3 L161.2,68.8 L163.4,71.7 L165.7,68.3 L168.0,67.7 L170.3,69.4 L172.5,66.3 L174.8,67.7 L177.1,71.9 L179.3,71.7 L181.6,67.7 L183.9,68.0 L186.1,67.2 L188.4,68.3 L190.7,69.4 L192.9,64.9 L195.2,69.4 L197.5,70.0 L199.7,66.0 L202.0,69.7 L204.3,70.0 L206.6,68.0 L208.8,70.5 L211.1,70.0 L213.4,64.6 L215.6,65.8 L217.9,65.5 L220.2,66.3 L222.4,67.2 L224.7,65.2 L227.0,71.4 L229.2,67.2 L231.5,66.3 L233.8,61.8 L236.1,63.8 L238.3,66.3 L240.6,67.7 L242.9,62.7 L245.1,66.9 L247.4,64.6 L249.7,59.0 L251.9,55.3 L254.2,64.9 L256.5,68.0 L258.7,61.5 L261.0,64.9 L263.3,62.1 L265.5,64.9 L267.8,60.4 L270.1,64.9 L272.4,66.3 L274.6,64.9 L276.9,68.6 L279.2,63.2 L281.4,66.6 L283.7,60.1 L286.0,66.0 L288.2,63.2 L290.5,64.9 L292.8,65.8 L295.0,68.0 L297.3,69.1 L299.6,64.3 L301.8,68.3 L304.1,67.7 L306.4,68.3 L308.7,64.1 L310.9,64.1 L313.2,71.9 L315.5,64.3 L317.7,72.2 L320.0,66.3"/>
<text class="t-loss" x="316" y="190" text-anchor="end">standard</text>
<text class="t-b" x="316" y="54" text-anchor="end">shrink and perturb</text>
</svg>
<svg viewBox="340 0 345 290" xmlns="http://www.w3.org/2000/svg">
<text class="small" x="390" y="30">hidden units that never fire</text>
<path class="axis" d="M390 50 V230 H660"/>
<path class="axis" d="M386 50 H390 M386 140 H390 M525.0 230 v5 M660 230 v5"/>
<text class="small" x="382" y="54" text-anchor="end">100%</text>
<text class="small" x="382" y="144" text-anchor="end">50%</text>
<text class="small" x="382" y="234" text-anchor="end">0</text>
<text class="small" x="390" y="250" text-anchor="middle">1</text>
<text class="small" x="525.0" y="250" text-anchor="middle">60</text>
<text class="small" x="660" y="250" text-anchor="middle">120</text>
<text class="small" x="525.0" y="272" text-anchor="middle">task</text>
<path class="loss" d="M390.0,207.8 L392.3,206.7 L394.5,200.0 L396.8,196.7 L399.1,192.9 L401.3,189.5 L403.6,187.2 L405.9,182.3 L408.2,177.0 L410.4,171.1 L412.7,169.1 L415.0,167.1 L417.2,160.4 L419.5,159.8 L421.8,157.3 L424.0,153.1 L426.3,148.6 L428.6,144.8 L430.8,141.8 L433.1,138.2 L435.4,134.0 L437.6,131.6 L439.9,128.8 L442.2,128.6 L444.5,123.4 L446.7,121.2 L449.0,118.3 L451.3,115.5 L453.5,113.1 L455.8,110.2 L458.1,109.1 L460.3,107.5 L462.6,106.0 L464.9,106.5 L467.1,106.1 L469.4,103.7 L471.7,102.9 L473.9,102.5 L476.2,101.3 L478.5,101.5 L480.8,101.0 L483.0,101.5 L485.3,101.2 L487.6,100.9 L489.8,100.5 L492.1,100.1 L494.4,99.6 L496.6,99.6 L498.9,99.6 L501.2,99.6 L503.4,99.6 L505.7,99.6 L508.0,99.6 L510.3,99.6 L512.5,99.6 L514.8,99.6 L517.1,99.6 L519.3,99.6 L521.6,99.6 L523.9,99.6 L526.1,99.6 L528.4,99.6 L530.7,99.6 L532.9,99.6 L535.2,99.6 L537.5,99.6 L539.7,99.6 L542.0,99.6 L544.3,99.6 L546.6,99.6 L548.8,99.6 L551.1,99.6 L553.4,99.6 L555.6,99.6 L557.9,99.6 L560.2,99.6 L562.4,99.6 L564.7,99.6 L567.0,99.6 L569.2,99.6 L571.5,99.6 L573.8,99.6 L576.1,99.6 L578.3,99.6 L580.6,99.6 L582.9,99.6 L585.1,99.6 L587.4,99.6 L589.7,99.6 L591.9,99.6 L594.2,99.6 L596.5,99.6 L598.7,99.6 L601.0,99.6 L603.3,99.6 L605.5,99.6 L607.8,99.6 L610.1,99.6 L612.4,99.6 L614.6,99.6 L616.9,99.6 L619.2,99.6 L621.4,99.6 L623.7,99.6 L626.0,99.6 L628.2,99.6 L630.5,99.6 L632.8,99.6 L635.0,99.6 L637.3,99.6 L639.6,99.6 L641.8,99.6 L644.1,99.6 L646.4,99.6 L648.7,99.6 L650.9,99.6 L653.2,99.6 L655.5,99.6 L657.7,99.6 L660.0,99.6"/>
<path class="b" d="M390.0,207.8 L392.3,208.5 L394.5,207.6 L396.8,206.4 L399.1,202.3 L401.3,200.5 L403.6,199.1 L405.9,197.8 L408.2,194.3 L410.4,190.9 L412.7,190.3 L415.0,189.6 L417.2,189.2 L419.5,187.7 L421.8,185.0 L424.0,184.9 L426.3,181.1 L428.6,181.9 L430.8,181.9 L433.1,180.9 L435.4,179.7 L437.6,177.5 L439.9,177.4 L442.2,176.8 L444.5,175.2 L446.7,176.6 L449.0,175.7 L451.3,173.8 L453.5,170.8 L455.8,173.0 L458.1,174.6 L460.3,175.6 L462.6,174.7 L464.9,174.0 L467.1,173.5 L469.4,172.2 L471.7,168.8 L473.9,169.5 L476.2,168.7 L478.5,168.3 L480.8,168.8 L483.0,167.4 L485.3,165.3 L487.6,167.7 L489.8,168.1 L492.1,166.2 L494.4,163.6 L496.6,164.5 L498.9,165.0 L501.2,166.3 L503.4,166.7 L505.7,167.6 L508.0,167.6 L510.3,167.8 L512.5,169.0 L514.8,169.1 L517.1,170.0 L519.3,171.8 L521.6,170.5 L523.9,170.5 L526.1,168.8 L528.4,169.0 L530.7,169.8 L532.9,169.7 L535.2,169.0 L537.5,169.7 L539.7,171.8 L542.0,171.8 L544.3,171.1 L546.6,171.4 L548.8,170.1 L551.1,168.7 L553.4,167.7 L555.6,169.0 L557.9,169.0 L560.2,170.0 L562.4,171.2 L564.7,171.4 L567.0,171.6 L569.2,172.3 L571.5,172.8 L573.8,172.9 L576.1,172.2 L578.3,172.1 L580.6,171.4 L582.9,172.6 L585.1,172.2 L587.4,172.2 L589.7,173.3 L591.9,173.6 L594.2,171.8 L596.5,171.9 L598.7,173.9 L601.0,173.6 L603.3,175.4 L605.5,174.2 L607.8,172.8 L610.1,171.6 L612.4,172.2 L614.6,172.3 L616.9,172.2 L619.2,172.1 L621.4,173.2 L623.7,172.2 L626.0,170.8 L628.2,170.9 L630.5,171.9 L632.8,172.3 L635.0,170.5 L637.3,169.8 L639.6,170.0 L641.8,170.9 L644.1,169.4 L646.4,167.8 L648.7,168.1 L650.9,169.4 L653.2,169.8 L655.5,171.6 L657.7,171.2 L660.0,169.8"/>
<text class="t-loss" x="656" y="88" text-anchor="end">standard</text>
<text class="t-b" x="656" y="192" text-anchor="end">shrink and perturb</text>
</svg>
</div>
<figcaption>A stream of random-label tasks on one small network, mean of five runs. Shrink and perturb multiplies the weights by 0.9 and adds noise at a hundredth of the initial scale before each task.</figcaption>
</figure>

In the kernel's terms this is the opposite failure. Forgetting is $$\Theta(x_\text{old}, x_\text{new})$$ being too large; loss of plasticity is $$\Theta$$ wasting away. A dead unit adds nothing to any entry of the kernel, so the same step moves every output less, and a collapsed representation leaves few directions in which outputs can move at all. The three symptoms are not the whole cause: Lyle et al. find plasticity lost in networks with no saturated units and tie it to changes in the curvature of the loss.

Random initialization is a one-time endowment: diverse units, a spread-out spectrum, gradients that flow. Ordinary training spends it and never replenishes it. The effect does not need 2,000 tasks. [Ash and Adams](https://arxiv.org/abs/1910.08475) train a network on half of a dataset and then on all of it; it reaches the same training loss as a network trained on all of it from scratch, and generalizes worse. Their fix, shrinking the weights toward zero and adding noise before the new data, is the shrink and perturb of the table below, and Dohare et al. find that it eases loss of plasticity too. Their own continual backpropagation reinitializes a small fraction of the least-used units as it goes and keeps the network learning, and [regularizing toward the initial weights](https://arxiv.org/abs/2308.11958) also works.

## Measuring forgetting

Forgetting is usually measured as the drop in accuracy on an old task after training on a new one. That number overstates what is lost. [Davari et al.](https://arxiv.org/abs/2203.13381) freeze the network after the new task and refit only a linear classifier on its features; measured that way, networks trained with no protection at all often forget little. In language models, much of the drop is lost task alignment rather than lost knowledge ([Zheng et al.](https://arxiv.org/abs/2501.13453)), and [Palit et al.](https://arxiv.org/abs/2610.08718) locate it. Fine-tuning on new facts shifts every old representation along one shared direction, hiding the old facts without scrambling them, and removing that single direction from each weight update brings them back in a pretrained model. What is lost for good is a slower erosion of individual facts. An update that knocks the readout out of line is a cheaper problem than one that destroys what is stored.

The benchmarks have a second problem. The same sequence of tasks gives opposite verdicts depending on whether the model is told at test time which task an input belongs to. [With the task given](https://arxiv.org/abs/1904.07734), penalties such as EWC do well; when the model must infer it, they fail and only replay holds up. [GDumb](https://doi.org/10.1007/978-3-030-58536-5_31), which keeps a class-balanced sample of the stream and trains a fresh network on it when asked, beat most of the methods built for those benchmarks. After the lower bounds, that is no surprise: the benchmarks rank methods by how much of the past they keep.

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
<figcaption>What a d-by-d memory returns for an item, s writes after it was stored, with random keys. A simulation with d = 64 matches the curves.</figcaption>
</figure>

## Language models today

Pretraining is continual learning with the data shuffled: a corpus written over decades, in every domain, arrives in batches that each mix all of it, the offline training of the zigzag at enormous scale. Even so, what is rare is forgotten. [Chang et al.](https://arxiv.org/abs/2406.11813) follow facts injected into a pretraining run: each exposure raises a fact's probability a little, and the gain then decays along a power law until the next exposure, which is why facts in the long tail do not stick. Deployment takes the shuffle away. What a model meets on the job arrives in order and once, and it is about one user, one codebase, one database: the stream that continual learning was always about.

A frontier model turns the same knobs, coarsely, at the level of the product. Its weights are fixed between releases, and each release is trained on old and new data together: replay, at the cost of a training run and months between updates. The public recipe for updating a pretrained model without starting over is replay too. [Ibrahim et al.](https://arxiv.org/abs/2403.08763) raise the learning rate again, decay it again and mix earlier data into the new, and match a model retrained from scratch on everything, up to 10B parameters and at a fraction of the compute. The learning rate turns out to be part of the write rule: pretraining ends with it annealed toward zero, so the finished model barely writes, and raising it again is what lets the new data overwrite the old. And replaying part of the old data is enough, rather than all of it, because the new data share structure with the old, the case the lower bounds leave open. Within a session, the context window works like the hippocampus, fast and exact and wiped at the end; memory files and notes carry a little of it across sessions.

Whether the slow weights need to learn at all is now itself in question. Dwarkesh Patel, who wrote in [June 2025](https://www.dwarkesh.com/p/timelines-june-2025) that “the lack of continual learning is a huge huge problem”, wrote in [November 2026](https://www.dwarkesh.com/p/rsi): “Previously, I thought we were bottlenecked by some crazy breakthrough that allowed models to update their own weights at the end of every session. But now I think scaling up in-context learning, so that you have sessions that are effectively many months long, will probably be enough to let a single instance learn on the job effectively.”

The lower bounds price this bet. An append-only context is the one learner they allow to forget nothing, and it pays their linear memory in full, in tokens re-read at every step. A session many months long does not fit, so something has to compact it, and whatever chooses what survives compaction is a continual learner again, under the same bounds. In my runs that chooser was the weak point: the notes still pointed at a database's price column after the prices had moved.

Writing new facts into the weights works poorly: a model stores a fact retrievably only after seeing it many times in many phrasings ([Allen-Zhu and Li](https://arxiv.org/abs/2309.14316)), facts new to the model are learned slowly in fine-tuning and then raise hallucination ([Gekhman et al.](https://arxiv.org/abs/2405.05904)), and [my own LoRA attempt](/blog/2025/failure-of-parametric-memory/) barely moved question-answering F1. Longer pretraining makes it worse. [Springer et al.](https://arxiv.org/abs/2503.19206) find that OLMo-1B pretrained on 3T tokens does over 2% worse on standard benchmarks after instruction tuning than the same model stopped at 2.3T: its weights had become more sensitive to any change, so the same update destroyed more.

The fine-tuning methods that forget less mostly turn the proximity knob. [LoRA learns less and forgets less](https://arxiv.org/abs/2405.09673) than full fine-tuning. On-policy RL forgets less than supervised fine-tuning, because among the solutions to the new task it finds one close in KL divergence to the base model ([Shenfeld, Pari and Agrawal](https://arxiv.org/abs/2509.04259)). This is EWC's curvature penalty in another form. To second order, the KL divergence between the old model and the new is $$\tfrac12 \Delta\theta^\top F \Delta\theta$$, with $$F$$ the Fisher matrix, measured on the new task's inputs and never diagonalized or written down. [Self-distillation fine-tuning](https://arxiv.org/abs/2601.19897) gets the same effect from demonstrations, with no reward: the model conditioned on a demonstration teaches the model without it. [Sparse memory fine-tuning](https://arxiv.org/abs/2510.15103) turns the orthogonality knob instead. It updates only the memory-layer slots that a new fact activates far more than pretraining data does; after learning the same new facts, NaturalQuestions F1 drops 11%, against 89% with full fine-tuning and 71% with LoRA.

## The write rule

How far a gradient step spreads is set by the kernel, and the kernel is a function of weights that can themselves be trained for it. Where that has been done, forgetting becomes manageable. Fast weights whose keys pretraining chose erase with care. [End-to-end test-time training](https://arxiv.org/abs/2512.23675) writes into the weights themselves: a Transformer with sliding-window attention keeps training on its context by next-token prediction, from an initialization meta-learned for exactly that, and at 3B parameters it scales with context length as full attention does, which Mamba 2 and Gated DeltaNet do not. Where the rule is not trained, in a fine-tuning step on a deployed model, McCloskey and Cohen's result still holds.

A write rule also has a speed. The brain's synapses face the same trade between keeping the old and taking in the new, and [Benna and Fusi](https://doi.org/10.1038/nn.4401) show what speed buys. A synapse built from coupled variables, which stores a memory in fast ones and passes it step by step to slower ones, holds a number of memories that grows almost linearly with the number of synapses, against the square root for earlier models. Language models already learn at three speeds: per token in the context or the fast weights, per session in notes, per release in the weights. What they lack is the passing on, from each speed to the next slower one, by a rule trained for it. [Nested Learning](https://arxiv.org/abs/2512.24695) is an early attempt to build such a continuum of speeds into one model.

A trained rule does not escape the lower bounds. It decides where the payment goes: which directions a write may use, what it erases, what is kept for replay. That is the part I work on, and [so far](/blog/2026/where-experience-goes/) the rules I have written by hand have failed in the same place: they decided what to keep before the experience arrived.
