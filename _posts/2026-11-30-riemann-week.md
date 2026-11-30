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

[Levent Alpöge](https://en.wikipedia.org/wiki/Levent_Alp%C3%B6ge) is a number theorist: Harvard undergrad, Princeton PhD under Manjul Bhargava, at Anthropic since 2024. He had big results before this one. With Bhargava, Wei Ho and Ari Shnidman he settled Hilbert's tenth problem over the ring of integers of every number field. This summer, working with Claude, he announced a counterexample to the Jacobian conjecture and a complex structure on the six-sphere, which answers Hopf's problem. On the same day as the Riemann proof, he and Tristan Buckmaster also claimed that the unforced three-dimensional Navier-Stokes equations blow up in finite time, another Millennium Prize Problem, which has [not been verified yet](https://terrytao.wordpress.com/2026/11/20/unforced-euler-singularity-unforced-navier-stokes-singularity-and-the-generalized-riemann-hypothesis/).

{% include figure.liquid path="assets/img/blog/aa-millennium-2026-11-20.jpg" alt="Artificial Analysis's AA-Millennium chart: humans, OpenAI and Anthropic have each solved one Millennium Prize Problem, and every other lab has solved none" %}

_A [hypothetical leaderboard](https://x.com/ArtificialAnlys/status/2123865423364161861) that Artificial Analysis posted on November 20. The Clay Institute has so far recognized only one of the seven problems as solved, the Poincaré conjecture._

## The proof

He released a [four-page remark](https://alpo.ge/remark.pdf) and 17 million lines of Lean, a language in which a machine checks every step of a proof. The Lean FRO and the Mathlib community [checked it](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/) and said it is correct. A [shorter Lean version](https://github.com/lsernau/grh-lean) of 76,000 lines followed five days later. A proof that people can read does not exist yet.

Mathematicians already see a lot in it. On November 27 Brady Haran of Numberphile [interviewed James Maynard](https://www.numberphile.com/videos/james-maynard-on-the-riemann-hypothesis), a Fields medalist, who says that the strikingly simple proof of the Weil conjectures that comes out of this work would be a treasure by itself. It is worth watching for what a mathematician at the frontier thinks of AI and of this proof. Haran asks good questions.

## What the mathematician did

In the remark Alpöge writes that he had the two of them "combining two quite different ideas present in a toy setting", and that he "guided us to the right situation analogous to that toy setting". Choosing the ideas and the setting was his job, and the rest was done together with Claude. The dated list at the end of the remark starts on October 6 and ends six weeks later, on November 16, with a single entry, GRH. About the end he writes:

> this time Claude far outpaced me near the finish line. No, Claude flew, and danced, and sparkled near that finish line.

## A small version of the same thing

For the past half year I have been writing an FPGA backend for [llama.cpp](https://github.com/ggml-org/llama.cpp).

llama.cpp is how a lot of people run models locally. You download a GGUF weight file and it runs on your CPU, your GPU or your phone, each through its own backend, but there was no backend for FPGAs. [Taalas](https://taalas.com/the-path-to-ubiquitous-ai/) put one fixed model, Llama 3.1 8B, into a chip. On FPGAs, [DFX](https://arxiv.org/abs/2209.10797) and [CODO](https://arxiv.org/abs/2604.12618) run the handful of models their authors adapted by hand. What I wanted was closer to vLLM or SGLang on GPUs, where you bring a model and it just runs. The card is an AMD Alveo U280.

I did not write the code. An agent wrote it from the first line, and my job was the planning: where the weights and the KV cache sit on the card, which operations go on the FPGA. One version of the plan could take me four or five days of thinking, and the models of the time struggled to build a system this large even with the plan in hand.

| Date | Model writing the code | GPT-2 Medium decode speed (tok/s) |
|---|---|---|
| July 14 | GPT-5.6 Sol | 0.82 (on Gemma 3 1B at the time) |
| August 26 | GPT-5.6 | 10.1 |
| September 20 | GPT-6 Astra | 111.9 |
| October 3 | Opus 5.5 | 318.9 |
| October 24 | Opus 5.5 | 445.4 |
| November 3 | Opus 5.5 | 356.5 (this version supports twelve models) |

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

Alpöge worked with an [unreleased research version of Claude](https://en.wikipedia.org/wiki/Alp%C3%B6ge's_proof_of_the_Riemann_hypothesis), and nobody has said how much compute the proof took. The closest thing I found is an estimate from the Situational Awareness fund. Its November [quarterly letter](https://drive.google.com/file/d/1TUB9IM9qytl2e223RewCQQqlYBUs5Dvz/view) puts interactive usage at Anthropic at about $1.4 million per researcher per month at list prices (the range it gives is $210,000 to $7.9 million), and at $2.2 million per employee once autonomous sessions are counted. These are the fund's numbers, and Anthropic has published none of its own. But if they are even roughly right, a researcher there burns far more in tokens each month than they are paid, and no university lab I know of can pay for that.

My own project cuts the other way. I built it outside any frontier lab, on a subscription, with the same Opus 5.5 anyone can buy. What stays behind the door is the volume, and the models that have not been released, like the one Alpöge used.

## What I am doing about it

Implementation work with a reliable judge is what an agent now does better than I do, and most infrastructure problems are of that kind. I think infra will be solved, and I do not want to bet my next few years on it. How many problems are not of that kind, I don't know.

Research is turning into a heavy-asset business. From outside you can still work on problems whose judge is cheap. Problems whose judge burns millions of dollars of compute can only be worked on from inside, and if you stay outside you are left with whatever the people inside decided was not worth their tokens.

So I am busy trying to get into a PhD program abroad. I have always seen a PhD as a springboard, and now I know where I want it to land: close to the compute, and close to the people doing this work.

I don't know what is left for people once mental labor goes. Alpöge writes that as a student he secretly planned to give this problem decades. He calls the proof "a loss of a principal guiding light", and in the same sentence says that what he saw makes him believe it is the dawn of "something far greater". I feel some of both.

Musk has said at least four times this year that we have entered the singularity: [twice on January 4](https://x.com/elonmusk/status/2007738847397036143), again on [July 22](https://x.com/elonmusk/status/2079839398959697982) and on [July 31](https://x.com/elonmusk/status/2082991719822377148). I used to scroll past it as a slogan. After that week I can't.

Welcome to the singularity.
