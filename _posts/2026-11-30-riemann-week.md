---
layout: post
title: "The week the Riemann hypothesis was proved: notes from an ordinary CS grad student"
date: 2026-11-30 22:00:00 +0800
lang: en
description: "On November 20 Levent Alpöge said he and Claude had proved the Riemann hypothesis, in 17 million lines of Lean that nobody understands yet. It felt familiar from writing an FPGA backend with AI."
categories: life
---

On the evening of November 20 I was scrolling X and the same news kept coming up: Levent Alpöge, a mathematician at Anthropic, said that he and Claude had proved the Riemann hypothesis.

I assumed it would be like October, when OpenAI [dumped hundreds of AI-written proofs](https://en.wikipedia.org/wiki/OpenAI_bulk_release_of_mathematical_papers) on GitHub and some of them turned out to have errors. Then I looked up who he is, and thought that this time it might really be proved.

## Who is Alpöge

<figure class="rw-fig" role="img" aria-label="Timeline of Levent Alpöge's work. 2020: Princeton PhD under Manjul Bhargava, after Harvard. 2024: Joins Anthropic. 2025: Hilbert's tenth problem over rings of integers. Jul to Aug 2026: Jacobian conjecture, Hopf's problem and three other results. Nov 20: Riemann hypothesis, checked in Lean. Nov 20: Navier-Stokes blow-up claimed, not yet verified.">
<style>
.rw-fig svg { width: 100%; height: auto; display: block; color: var(--fg); font-family: var(--sans); font-size: 13px; }
.rw-fig text { fill: currentColor; }
.rw-fig .muted { fill: var(--muted); }
.rw-fig .axis { stroke: var(--line); stroke-width: 1; fill: none; }
.rw-fig .rule { stroke: var(--muted); stroke-width: 1; stroke-dasharray: 3 4; fill: none; }
.rw-fig .path { stroke: var(--cloud); stroke-width: 2; fill: none; }
.rw-fig .gpt { fill: var(--olive); }
.rw-fig .opus { fill: var(--clay); }
.rw-fig .dot { stroke: var(--bg); stroke-width: 2; }
.rw-fig .track { fill: var(--wash); }
.rw-fig .end { text-anchor: end; }
.rw-fig .mid { text-anchor: middle; }
</style>
<svg viewBox="0 0 720 194" xmlns="http://www.w3.org/2000/svg">
<image href="{{ '/assets/img/blog/levent-alpoge-pointing-at-claude.jpg' | relative_url }}" x="566" y="8" width="140" height="140" preserveAspectRatio="xMidYMid slice" clip-path="inset(0 round 6px)"/>
<line class="axis" x1="150" y1="22" x2="150" y2="152"/>
<text class="muted end" x="134" y="26">2020</text><circle class="gpt dot" cx="150" cy="22" r="6"/><text x="170" y="26">Princeton PhD under Manjul Bhargava, after Harvard</text>
<text class="muted end" x="134" y="52">2024</text><circle class="gpt dot" cx="150" cy="48" r="6"/><text x="170" y="52">Joins Anthropic</text>
<text class="muted end" x="134" y="78">2025</text><circle class="gpt dot" cx="150" cy="74" r="6"/><text x="170" y="78">Hilbert's tenth problem over rings of integers</text>
<text class="muted end" x="134" y="104">Jul to Aug 2026</text><circle class="opus dot" cx="150" cy="100" r="6"/><text x="170" y="104">Jacobian conjecture, Hopf's problem and three other results</text>
<text class="muted end" x="134" y="130">Nov 20</text><circle class="opus dot" cx="150" cy="126" r="6"/><text x="170" y="130">Riemann hypothesis, checked in Lean</text>
<text class="muted end" x="134" y="156">Nov 20</text><circle class="opus dot" cx="150" cy="152" r="6"/><text x="170" y="156">Navier-Stokes blow-up claimed, not yet verified</text>
<circle class="gpt" cx="150" cy="180" r="5"/><text class="muted" x="162" y="184">before working with AI</text><circle class="opus" cx="340" cy="180" r="5"/><text class="muted" x="352" y="184">with Claude</text>
</svg>
</figure>

_Dates from [Wikipedia](https://en.wikipedia.org/wiki/Levent_Alp%C3%B6ge). The Navier-Stokes claim is [Tao's post](https://terrytao.wordpress.com/2026/11/20/unforced-euler-singularity-unforced-navier-stokes-singularity-and-the-generalized-riemann-hypothesis/) of the same day. The photo is a frame from a video about him that I saw on Bilibili. Its maker put the Claude logo over the portrait on the wall, and I could not find the original._

{% include figure.liquid path="assets/img/blog/aa-millennium-2026-11-20.jpg" alt="Artificial Analysis's AA-Millennium chart: humans, OpenAI and Anthropic have each solved one Millennium Prize Problem, and every other lab has solved none" %}

_A [hypothetical leaderboard](https://x.com/ArtificialAnlys/status/2123865423364161861) that Artificial Analysis posted on November 20. The Clay Institute has so far recognized only one of the seven problems as solved, the Poincaré conjecture._

## The proof

He released a [four-page remark](https://alpo.ge/remark.pdf) and 17 million lines of Lean, a language in which a machine checks every step of a proof. The Lean FRO and the Mathlib community [checked it](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/) and said it is correct. A [shorter Lean version](https://github.com/lsernau/grh-lean) of 76,000 lines followed five days later. A proof that people can read does not exist yet.

<figure class="rw-fig" role="img" aria-label="Timeline of the week. November 20: the remark, the Lean proof and the Navier-Stokes claim. November 21: the Lean FRO and Mathlib confirm the proof. November 24: Terence Tao opens a Polymath project. November 25: the 76,000-line version. November 27: the Numberphile interview.">
<svg viewBox="0 0 720 150" xmlns="http://www.w3.org/2000/svg">
<line class="axis" x1="40" y1="78" x2="680" y2="78"/>
<g class="muted mid">
<text x="60" y="100">Nov 20</text><text x="146" y="100">Nov 21</text><text x="403" y="100">Nov 24</text><text x="489" y="100">Nov 25</text><text x="660" y="100">Nov 27</text>
</g>
<circle class="opus dot" cx="60" cy="78" r="6"/><circle class="opus dot" cx="146" cy="78" r="6"/><circle class="opus dot" cx="403" cy="78" r="6"/><circle class="opus dot" cx="489" cy="78" r="6"/><circle class="opus dot" cx="660" cy="78" r="6"/>
<text x="40" y="38">Remark and Lean proof released</text>
<text x="40" y="56">Navier-Stokes claim, same day</text>
<text x="146" y="122" class="mid">Lean FRO and Mathlib</text>
<text x="146" y="140" class="mid">confirm the proof</text>
<text x="403" y="56" class="mid">Tao opens a Polymath project</text>
<text x="489" y="122" class="mid">76,000-line version</text>
<text x="680" y="56" class="end">Numberphile interview</text>
</svg>
</figure>

Mathematicians already see a lot in it. On November 27 Brady Haran of Numberphile [interviewed James Maynard](https://www.numberphile.com/videos/james-maynard-on-the-riemann-hypothesis), a Fields medalist, who says that the strikingly simple proof of the Weil conjectures that comes out of this work would be a treasure by itself. It is worth watching for what a mathematician at the frontier thinks of AI and of this proof. Haran asks good questions.

## What the mathematician did

In the remark Alpöge writes that he had the two of them "combining two quite different ideas present in a toy setting", and that he "guided us to the right situation analogous to that toy setting". Choosing the ideas and the setting was his job, and the rest was done together with Claude. The dated list at the end of the remark starts on October 6 and ends six weeks later, on November 16, with a single entry, GRH. About the end he writes:

> this time Claude far outpaced me near the finish line. No, Claude flew, and danced, and sparkled near that finish line.

## A small version of the same thing

For the past half year I have been writing an FPGA backend for [llama.cpp](https://github.com/ggml-org/llama.cpp).

llama.cpp is how a lot of people run models locally. You download a GGUF weight file and it runs on your CPU, your GPU or your phone, each through its own backend, but there was no backend for FPGAs. [Taalas](https://taalas.com/the-path-to-ubiquitous-ai/) put one fixed model, Llama 3.1 8B, into a chip. On FPGAs, [DFX](https://arxiv.org/abs/2209.10797) and [CODO](https://arxiv.org/abs/2604.12618) run the handful of models their authors adapted by hand. What I wanted was closer to vLLM or SGLang on GPUs, where you bring a model and it just runs. The card is an AMD Alveo U280.

I did not write the code. An agent wrote it from the first line, and my job was the planning: where the weights and the KV cache sit on the card, which operations go on the FPGA. One version of the plan could take me four or five days of thinking, and the models of the time struggled to build a system this large even with the plan in hand.

<figure class="rw-fig" role="img" aria-label="Decode speed of the FPGA backend on a log scale, July to November 2026. With GPT-5.6 Sol on July 14: 0.82 tokens per second, on Gemma 3 1B. With GPT-5.6 on August 26: 10.1. With GPT-6 Astra on September 20: 111.9. With Opus 5.5: 318.9 on October 3, 445.4 on October 24, and 356.5 on November 3 in the version that supports twelve models.">
<svg viewBox="0 0 720 350" xmlns="http://www.w3.org/2000/svg">
<g class="axis"><line x1="70" y1="275.4" x2="690" y2="275.4"/><line x1="70" y1="193.6" x2="690" y2="193.6"/><line x1="70" y1="111.8" x2="690" y2="111.8"/><line x1="70" y1="30" x2="690" y2="30"/></g>
<g class="muted end"><text x="60" y="279.4">1</text><text x="60" y="197.6">10</text><text x="60" y="115.8">100</text><text x="60" y="34">1,000</text></g>
<g class="muted mid"><text x="70" y="326">Jul 14</text><text x="162" y="326">Aug</text><text x="320" y="326">Sep</text><text x="473" y="326">Oct</text><text x="631" y="326">Nov</text></g>
<text class="muted" x="70" y="16">GPT-2 Medium decode speed, tok/s (log scale)</text>
<line class="rule" x1="442" y1="30" x2="442" y2="300"/>
<text class="muted end" x="434" y="48">Opus 5.5 takes over</text>
<polyline class="path" points="70,282.4 289,193.2 417,107.8 483,70.6 590,58.7 641,66.6"/>
<circle class="gpt dot" cx="70" cy="282.4" r="6"><title>July 14, GPT-5.6 Sol: 0.82 tok/s on Gemma 3 1B</title></circle>
<circle class="gpt dot" cx="289" cy="193.2" r="6"><title>August 26, GPT-5.6: 10.1 tok/s</title></circle>
<circle class="gpt dot" cx="417" cy="107.8" r="6"><title>September 20, GPT-6 Astra: 111.9 tok/s</title></circle>
<circle class="opus dot" cx="483" cy="70.6" r="6"><title>October 3, Opus 5.5: 318.9 tok/s</title></circle>
<circle class="opus dot" cx="590" cy="58.7" r="6"><title>October 24, Opus 5.5: 445.4 tok/s</title></circle>
<circle class="opus dot" cx="641" cy="66.6" r="6"><title>November 3, Opus 5.5: 356.5 tok/s, twelve models</title></circle>
<text x="84" y="268">0.82</text><text class="muted" x="84" y="252">GPT-5.6 Sol, on Gemma 3 1B</text>
<text x="301" y="214">10.1</text><text class="muted" x="301" y="230">GPT-5.6</text>
<text class="end" x="405" y="88">111.9</text><text class="muted end" x="405" y="104">GPT-6 Astra</text>
<text class="mid" x="483" y="56">318.9</text>
<text class="mid" x="590" y="44">445.4</text>
<text class="mid" x="641" y="90">356.5</text><text class="muted mid" x="641" y="106">twelve models</text>
<circle class="gpt" cx="76" cy="46" r="5"/><text x="88" y="50">GPT-5.6 and GPT-6 Astra</text>
<circle class="opus" cx="76" cy="66" r="5"/><text x="88" y="70">Opus 5.5</text>
</svg>
</figure>

_Before October 14 each stage was measured its own way, so those rows compare only roughly. Since then every number comes from llama.cpp's own `llama-bench`._

## Handing it to Opus 5.5

[Opus 5.5](https://www.anthropic.com/news/claude-opus-5-5) came out on September 22 and I handed the project over a few days later. For me, superintelligence stopped being an abstract word around then. The model was smart and easy to talk to, and working with it was a pleasure. Theo drew a chart that matches my impression.

{% include figure.liquid path="assets/img/blog/theo-capability-coherency-2026-11-20.jpg" alt="Theo's sketch with capability on the vertical axis and coherency on the horizontal: Fable 5.2 and Opus 5.5 sit at the top right, and GPT-6.2 Astra is high on capability and low on coherency" %}

_A chart [Theo](https://x.com/theo) posted on X on November 20._

The first thing it did was delete code, from about 40,000 lines down to about 17,000. Until then I had written a plan and handed it over one small component at a time. Now I gave it a single end-to-end goal: make decoding faster by using as much of the card's memory bandwidth as possible. The U280's HBM delivers [460 GB/s](https://docs.amd.com/r/en-US/ds963-u280/Alveo-Product-Details), and quantized GPT-2 Medium has to read about 244 MB of weights for every token, so at 111.9 tok/s we were using about 6% of what the card could give. A month later it was at 445.4.

I only had to step in once. The goal measured speed at a short context, the agent converged on it quickly, and then I discovered that the design fell apart when the context got long. So I rewrote the goal: support each model's native context length as far as possible, and be as fast as possible under that. The limit went from 1,024 tokens to whatever the model was trained for, up to 131,072.

The version I settled on, from November 3, is slower on GPT-2 Medium than the October peak, at 356.5 tok/s or 19% of the bandwidth, but it runs twelve models in four families. For the same model the DFX paper reports 185 and CODO 232, on different hardware, quantization and timing, so take the comparison loosely. A CUDA backend on an RTX 4090 does 939.9, so the GPU still wins.

I spent October reading what it had written and working through the formulas. Alpöge writes that at some point Claude "began to leave me in awe". I know that feeling, because there are designs in there that I would not have come up with. The code and the design will be public later.

## Why both worked

Both had a judge that cannot be fooled.

For the proof the judge is Lean. For me it was two tools that ship with llama.cpp: `llama-bench` measures speed, and `llama-perplexity` measures how far the output drifts from the CPU backend's, so speed cannot be bought with wrong arithmetic. With both in place I could let the agent optimize round after round without watching it.

What is left for the person is choosing the problem, building the first thing a judge can be attached to, and deciding what the judge should score. And then understanding the result. Thurston's essay ["On Proof and Progress in Mathematics"](https://arxiv.org/abs/math/9404236) argues that what mathematicians produce is human understanding, and by that standard the Riemann hypothesis is proved but the work is not done. Terence Tao has already opened a [Polymath project](https://terrytao.wordpress.com/2026/11/24/g-r-h-polymath/) to read the proof. My backend was simple enough that a month of reading got me there. With something much more complex I doubt I could keep up.

Every problem solved this way has had its judge inside a computer. A factory's problems are judged in the physical world, and I expect those to wait for embodied AI.

## The price

Alpöge worked with an [unreleased research version of Claude](https://en.wikipedia.org/wiki/Alp%C3%B6ge's_proof_of_the_Riemann_hypothesis), and nobody has said how much compute the proof took. The closest thing I found is an estimate from the Situational Awareness fund. Its November [quarterly letter](https://drive.google.com/file/d/1TUB9IM9qytl2e223RewCQQqlYBUs5Dvz/view) puts interactive usage at Anthropic at about $1.4 million per researcher per month at list prices, and at $2.2 million per employee once autonomous sessions are counted.

{% include figure.liquid path="assets/img/blog/salp-ai-spend-per-researcher-2026-11.jpg" alt="Situational Awareness LP's chart of estimated AI spend per person per month on a log scale, January to November 2026: Anthropic all usage per employee reaches $2.2 million, Anthropic interactive use per researcher $1.4 million, OpenAI interactive use per researcher $380,000" %}

_From the Situational Awareness LP letter, page 19. These are the fund's estimates, and Anthropic has published none of its own._

If they are even roughly right, a researcher there burns far more in tokens each month than they are paid, and no university lab I know of can pay for that.

My own project cuts the other way. I built it outside any frontier lab, on a subscription, with the same Opus 5.5 anyone can buy. What stays behind the door is the volume, and the models that have not been released, like the one Alpöge used.

## What I am doing about it

Implementation work with a reliable judge is what an agent now does better than I do, and most infrastructure problems are of that kind. I think infra will be solved, and I do not want to bet my next few years on it. How many problems are not of that kind, I don't know.

Research is turning into a heavy-asset business. From outside you can still work on problems whose judge is cheap. Problems whose judge burns millions of dollars of compute can only be worked on from inside, and if you stay outside you are left with whatever the people inside decided was not worth their tokens.

So I am busy trying to get into a PhD program abroad. I have always seen a PhD as a springboard, and now I know where I want it to land: close to the compute, and close to the people doing this work.

I don't know what is left for people once mental labor goes. Alpöge writes that as a student he secretly planned to give this problem decades. He calls the proof "a loss of a principal guiding light", and in the same sentence says that what he saw makes him believe it is the dawn of "something far greater". I feel some of both.

Musk has said at least four times this year that we have entered the singularity: [twice on January 4](https://x.com/elonmusk/status/2007738847397036143), again on [July 22](https://x.com/elonmusk/status/2079839398959697982) and on [July 31](https://x.com/elonmusk/status/2082991719822377148). I used to scroll past it as a slogan. After that week I can't.

Welcome to the singularity.
