# Two tracks — internal draft v1

**Status: design only. Nothing here is wired into the app.** `data.json` is untouched, so the
UI is unchanged. Adding these entries to `data.json` *would* change the UI immediately (cards
render straight from the data), which is why they live here instead.

Two tracks:

- **Track A — AI Fundamentals (with math).** Absorbs and extends the existing 12 modules.
- **Track B — System Design in an Agentic World.** New, 11 modules.

---

## Decisions I made (flag any you disagree with)

1. **Track A keeps m1–m12 exactly as they are.** Same ids, same content, same recorded
   progress. Six new modules are *appended* as m13–m18. The track is a re-grouping plus an
   extension, not a rewrite — nothing you've already ticked moves.
2. **Track B modules are also appended to the `modules` array**, as m19–m29. The existing
   validator requires an `m` prefix on everything in `modules`, so this needs no validator
   change and no new storage keys. A new `track` field does the separating; `group` keeps
   doing the within-track staging. (Draft ids below are `S1`–`S11`; the mapping to m19–m29 is
   at the bottom.)
3. **The 11 projects split across both tracks** rather than staying a third path. Assignment
   is at the bottom. Each project now hangs off the module that earns it.
4. **No module appears in both tracks.** Where the subject genuinely spans both, I split it by
   altitude and said so explicitly under "Deliberate seams".
5. **Scope of "fundamentals":** the existing set stops at policy gradients. Track A's
   additions close the gaps that matter before CS224R and before Track B is meaningful —
   transformers, embeddings, likelihood/decoding, scaling, preference learning, and
   measurement discipline.

## Deliberate seams (where the two tracks touch without overlapping)

| Subject | Track A owns | Track B owns |
|---|---|---|
| Attention / KV cache | the math, the shapes, the memory formula (m13) | the capacity constraint it imposes on a serving tier (S2) |
| Embeddings | the objective, the geometry, why in-batch negatives work (m14) | index choice, recall/latency/cost, freshness, tenancy (S4) |
| Evaluation | estimators, CIs, proper scoring, calibration, multiplicity (m18) | traces, judge validation, regression gates, online rollout (S8) |
| RL / preferences | derivations: policy gradient, KL-regularized optimum, DPO (m12, m17) | nothing — B never re-derives it |
| Cost | training compute, 6ND, Chinchilla (m16) | inference unit economics, cost per *task* (S10) |

---

# Track A — AI Fundamentals (with math)

**18 modules · 288 hours · ~18 weeks at 16 h/week.** Existing modules in plain type, new ones
in **bold**.

| Stage | Modules |
|---|---|
| A1 / Core math | m1 Linear algebra foundations · m3 Calculus & optimization · m4 Probability & statistical reasoning |
| A2 / Advanced math | m2 Eigenvectors, SVD & representations · m8 Information theory & estimation |
| A3 / Classical AI | m5 Search, games & constraints · m7 Logic & probabilistic inference |
| A4 / Learning & measurement | m6 Learning from data · m9 Neural networks & PyTorch · **m18 Evaluation, calibration & uncertainty** |
| A5 / Modern deep learning | **m13 Attention & transformer architectures** · **m14 Representation learning & embeddings** · **m15 Generative modeling, likelihood & decoding** · **m16 Scaling, compute budgets & training economics** |
| A6 / Decisions & alignment | m10 MDPs & dynamic programming · m11 Learning values from experience · m12 Policy gradients & CS224R readiness · **m17 Preference learning & post-training** |

The six new modules in full follow. Existing modules are unchanged and not restated.

---

## m13 — Attention & transformer architectures
*A5 / Modern deep learning · 18 h · 2 weeks · priority*

**Description.** Attention as a soft lookup, and the arithmetic of decoding.

**Prerequisite check.** Modules 1, 2, 9. Matrix products as linear maps, the softmax and its
Jacobian, backprop through a computational graph, PyTorch autograd on a toy model.

**Topics**
- Scaled dot-product attention as a differentiable soft lookup
- Multi-head attention and the subspace argument
- Causal masking and the autoregressive factorization of the joint
- Positional information: learned, sinusoidal, rotary
- Residual stream, pre-norm vs post-norm, LayerNorm vs RMSNorm
- MLP block, activation choice, parameter and FLOP accounting
- KV cache and the memory arithmetic of generation

**Reading.** Attention Is All You Need. The Illustrated Transformer. RoPE. Layer
Normalization. CS336 lectures 1–3.

**Coding**
1. Implement scaled dot-product attention with a causal mask in plain PyTorch. *Oracle:* max
   absolute difference below 1e-5 in fp32 against `F.scaled_dot_product_attention`, and
   perturbing token *t+1* leaves position *t*'s output bitwise identical under a fixed seed.
2. Implement multi-head attention by reshape rather than by loop. *Oracle:* concatenating
   per-head single-head outputs equals the batched implementation within 1e-6.
3. Write a parameter and FLOP counter for one decoder block. *Oracle:* analytic parameter
   count matches the summed tensor numel exactly; FLOPs within 5% of a profiler.
4. Add a KV cache to incremental decoding. *Oracle:* logits from cached stepwise decoding
   match a full forward pass over the same prefix within your declared fp32 tolerance; report
   measured ms/token with and without the cache.

**Written**
1. Derive the softmax Jacobian and the attention gradient with respect to Q, K and V. Explain
   the sqrt(d_k) divisor from the variance of a dot product of independent unit-variance
   vectors.
2. Write p(x_1..x_T) explicitly and explain why causal masking makes next-token prediction a
   valid factorization of the joint.
3. Compare absolute, sinusoidal and rotary position encodings on length extrapolation. State
   precisely what RoPE makes invariant.
4. Derive KV cache bytes as a function of layers, heads, head dim, batch, context and dtype.
   Evaluate it for a 7B-class model at 8k context.

**Mastery gate.** Reimplement masked multi-head attention from an empty file in under 45
minutes, matching the reference to your stated tolerance, then explain every tensor shape and
reproduce the KV-cache memory formula from memory.

**Resources.** Attention Is All You Need (Paper) · The Illustrated Transformer (Read) · RoPE
(Paper) · Layer Normalization (Paper) · CS336 lectures (Video) · Karpathy — build GPT (Video)

---

## m14 — Representation learning & embeddings
*A5 / Modern deep learning · 14 h · 1 week*

**Description.** What a vector means, and what makes two of them close.

**Prerequisite check.** Modules 1, 2, 4, 8. Inner products and norms, SVD, expectation, KL
divergence and mutual information.

**Topics**
- Embeddings as geometry: cosine vs dot vs Euclidean, and what normalization changes
- Contrastive objectives, InfoNCE, temperature, in-batch and hard negatives
- Dual-encoder vs cross-encoder, and the cost argument that decides between them
- Dimensionality, anisotropy, whitening
- Evaluating a representation: recall@k, nDCG, alignment and uniformity

**Reading.** Representation Learning with Contrastive Predictive Coding. SimCLR.
Sentence-BERT. Dense Passage Retrieval. Understanding Contrastive Representation Learning
through Alignment and Uniformity.

**Coding**
1. Train a small dual encoder on a toy corpus with in-batch negatives. *Oracle:* recall@10 on
   a held-out set strictly beats both a random-embedding baseline and TF-IDF, reported as a
   mean over 3 seeds with the spread.
2. Sweep temperature over {0.01, 0.05, 0.2, 1.0} and two batch sizes. *Oracle:* your InfoNCE
   loss equals cross-entropy over the similarity logits to 1e-6; plot recall@10 and state the
   direction of each effect.
3. Show L2 normalization makes dot-product and cosine ranking identical. *Oracle:* identical
   argsort across 1000 queries, and Euclidean ranking a monotone transform of the same order.

**Written**
1. Derive InfoNCE as a lower bound on mutual information and say where the bound is loose.
2. Explain the one situation where a cross-encoder must beat a dual encoder, using the
   retrieve-then-rerank cost argument.
3. For 10M documents at 768-d fp32: derive index memory and per-query cost of exact search,
   then say at what QPS exact search stops being viable.

**Mastery gate.** From memory, explain why in-batch negatives work, derive InfoNCE, and
predict the direction of recall under a temperature change *before* running the sweep.

**Resources.** CPC / InfoNCE (Paper) · SimCLR (Paper) · Sentence-BERT (Paper) · DPR (Paper) ·
Alignment & Uniformity (Paper)

---

## m15 — Generative modeling, likelihood & decoding
*A5 / Modern deep learning · 16 h · 1 week*

**Description.** What likelihood measures, and what it quietly doesn't.

**Prerequisite check.** Modules 4, 8, 9. Densities, log-likelihood, KL, cross-entropy, softmax.

**Topics**
- Maximum likelihood and cross-entropy as one objective
- Perplexity, bits-per-token, bits-per-byte, and tokenizer invariance
- Teacher forcing and exposure bias
- Decoding: greedy, beam, temperature, top-k, nucleus — and output entropy
- Latent-variable models and the ELBO; denoising diffusion, contrasted with autoregressive
  likelihood
- What a likelihood number cannot tell you about sample quality

**Reading.** The Curious Case of Neural Text Degeneration. Auto-Encoding Variational Bayes.
Denoising Diffusion Probabilistic Models. The GPT-2 report.

**Coding**
1. Implement cross-entropy, perplexity and bits-per-byte from logits. *Oracle:* matches
   `F.cross_entropy` to 1e-6; perplexity equals exp(mean NLL) exactly; bits-per-byte agrees
   within 1e-3 across two different tokenizers on the same text while perplexity does not.
2. Implement greedy, temperature, top-k and nucleus sampling. *Oracle:* p=1.0 reduces to pure
   sampling and temperature→0 reduces to greedy, producing identical outputs under a fixed
   seed; plot output entropy against temperature.
3. Fit a tiny VAE on 8×8 synthetic data. *Oracle:* the ELBO is below an importance-sampled
   log-likelihood estimate (1000 samples) on at least 95% of held-out points.

**Written**
1. Show that minimizing forward KL to the data distribution is maximum likelihood, and derive
   the mode-covering consequence for samples.
2. Explain why perplexity is not comparable across tokenizers, and what is.
3. Derive the ELBO from Jensen's inequality and name the gap exactly.
4. Argue the case where beam search actively hurts open-ended generation.

**Mastery gate.** Derive the ELBO and the MLE↔KL equivalence with no notes. Given an unseen
decoding configuration, predict its effect on diversity and on factual error rate, then test
your prediction.

**Resources.** Nucleus sampling (Paper) · VAE (Paper) · DDPM (Paper) · GPT-2 report (Paper)

---

## m16 — Scaling, compute budgets & training economics
*A5 / Modern deep learning · 12 h · 1 week*

**Description.** What a training run costs before you start it.

**Prerequisite check.** Modules 3, 9, 13. Optimization basics and parameter/FLOP accounting.

**Topics**
- FLOPs ≈ 6ND, and the parameter-versus-data tradeoff
- Kaplan versus Chinchilla; compute-optimal versus inference-optimal
- Learning-rate schedules, batch-size scaling, critical batch size
- Mixed precision and where numerics bite
- Memory accounting: parameters, gradients, optimizer state, activations
- What scaling laws do not predict

**Reading.** Scaling Laws for Neural Language Models. Training Compute-Optimal Large Language
Models. An Empirical Model of Large-Batch Training. Mixed Precision Training.

**Coding**
1. Write a memory and FLOP calculator for a decoder model. *Oracle:* exact parameter count
   and peak memory within 15% of a real PyTorch run, across 3 configurations.
2. Train a tiny LM at 4 compute budgets and fit a power law. *Oracle:* the fit predicts a 5th
   held-out budget's loss within its own stated error bars.
3. *Oracle:* measure directly that AdamW optimizer state is 2× parameter memory in fp32.

**Written**
1. Derive 6ND and state exactly which operations it counts and which it ignores.
2. For a fixed training budget, compute the Chinchilla-optimal N and D. Then redo it assuming
   10^12 tokens of inference, and explain why the answer moves.
3. Name a capability a scaling law cannot tell you about, and why.

**Mastery gate.** From memory, estimate training cost and GPU-memory feasibility for a given
(model, data, hardware) triple, stating assumptions — within an order of magnitude of a
careful calculation, and say where your estimate is weakest.

**Resources.** Kaplan scaling laws (Paper) · Chinchilla (Paper) · Large-batch training (Paper)
· Mixed precision (Paper)

---

## m17 — Preference learning & post-training
*A6 / Decisions & alignment · 18 h · 2 weeks · priority*

**Description.** Turning a pretrained model into one that does what you asked.

**Prerequisite check.** Modules 4, 8, 11, 12. KL divergence, policy gradients, importance
sampling, advantage estimation.

**Topics**
- SFT as behaviour cloning on demonstrations
- Reward modeling from pairwise preferences; Bradley–Terry
- RLHF with PPO, and the KL penalty as a constraint
- DPO as a closed-form reparameterization of the KL-regularized optimum
- Reward hacking, over-optimization, and spending a KL budget
- AI feedback and constitutional methods
- Evaluating a post-trained model without fooling yourself

**Reading.** Training language models to follow instructions (InstructGPT). Direct Preference
Optimization. Constitutional AI. Scaling Laws for Reward Model Overoptimization. PPO.

**Coding**
1. Fit a Bradley–Terry reward model on synthetic preferences with known ground-truth reward.
   *Oracle:* Spearman correlation above 0.9 with ground truth, and an explicit demonstration
   that the reward is identifiable only up to an additive constant.
2. Implement DPO on a toy sequence task. *Oracle:* the implemented gradient matches the
   analytic form to 1e-6, and raising beta provably moves the policy toward the reference as
   measured by KL.
3. Reproduce over-optimization. *Oracle:* optimizing hard against a learned proxy makes true
   reward rise then fall, and the turning point moves predictably as the KL budget changes.

**Written**
1. Derive the DPO objective from the KL-regularized RL optimum, listing every assumption that
   makes the closed form valid.
2. Explain why the KL penalty is a constraint rather than a convenience, and connect the KL
   budget to Goodhart's law.
3. Compare RLHF-PPO and DPO on data requirements, compute and failure modes. Say when you
   would pick each.

**Mastery gate.** Derive the KL-regularized optimal policy and DPO's closed form from scratch,
then explain reward over-optimization using your own plot.

**Resources.** InstructGPT (Paper) · DPO (Paper) · Constitutional AI (Paper) · Reward model
over-optimization (Paper) · PPO (Paper)

---

## m18 — Evaluation, calibration & uncertainty
*A4 / Learning & measurement · 14 h · 1 week · priority*

**Description.** Knowing whether a number means anything.

**Prerequisite check.** Modules 4, 6, 8. Estimators, bias and variance, cross-validation,
entropy.

**Topics**
- The measurement contract: population, metric, decision
- Split discipline and leakage
- Confidence intervals and the bootstrap
- Proper scoring rules — log loss, Brier — and why accuracy is not one
- Calibration, reliability diagrams, ECE, temperature scaling
- Distribution shift: covariate, label, concept
- Conformal prediction and distribution-free coverage
- Multiple comparisons, and the cost of evaluating twelve variants once

**Reading.** On Calibration of Modern Neural Networks. A Gentle Introduction to Conformal
Prediction. Deep Ensembles. Hidden Technical Debt in Machine Learning Systems.

**Coding**
1. Implement bootstrap CIs for accuracy and AUC. *Oracle:* simulated coverage of nominal 95%
   intervals lands in 93–97% across 1000 synthetic replications.
2. Produce a reliability diagram and ECE for a deliberately overconfident classifier, then
   temperature-scale on validation. *Oracle:* ECE drops while accuracy is unchanged on the
   sample exactly.
3. Implement split conformal prediction. *Oracle:* empirical coverage within ±2% of 1−alpha on
   held-out data for alpha in {0.1, 0.05}.

**Written**
1. Show log loss and Brier are proper and accuracy is not. Give a concrete case where
   optimizing accuracy produces miscalibrated probabilities.
2. Twelve variants, one test set: compute the probability the apparent winner won by chance,
   and prescribe a protocol that fixes it.
3. State exactly what conformal prediction guarantees, and the difference between marginal
   and conditional coverage.

**Mastery gate.** Design an evaluation protocol for a task you have never seen — metric,
splits, interval, calibration check, stopping rule — and defend each choice. Then critique a
published evaluation for leakage and multiplicity.

**Resources.** On Calibration (Paper) · Conformal prediction tutorial (Paper) · Deep ensembles
(Paper) · Hidden technical debt in ML systems (Paper)

---

# Track B — System Design in an Agentic World

**11 modules · 180 hours · ~12 weeks at 16 h/week.** All new.

The premise: classic system design re-derived for systems whose central component is slow,
non-deterministic, expensive, context-limited, and able to take actions in the world. Every
module ends in a number you measured, not a diagram you drew.

| Stage | Modules |
|---|---|
| B1 / Foundations | S1 Reasoning about systems with a model in the loop |
| B2 / The serving layer | S2 Inference serving & the economics of tokens · S3 Context engineering & memory architecture · S4 Retrieval & knowledge systems |
| B3 / Acting in the world | S5 Tools, actions & effects · S6 Orchestration, control flow & durability |
| B4 / Operating it | S7 Reliability, failure & degradation · S8 Evaluation, observability & the ops loop · S9 Security & trust boundaries · S10 Cost, capacity & unit economics |
| B5 / Capstone | S11 Design reviews under constraint |

---

## S1 — Reasoning about systems with a model in the loop
*B1 / Foundations · 12 h · 1 week · priority*

**Description.** The design loop, and the five things a model changes about it.

**Prerequisite check.** Back-of-envelope arithmetic, HTTP and basic storage concepts. Track A
m4 helps for reading latency as a distribution.

**Topics**
- The loop: requirements → constraints → estimates → components → bottlenecks → failure analysis
- SLI, SLO, error budget, and why most "quality" metrics are not SLIs
- Latency as a distribution; p50/p95/p99; tail amplification under fan-out
- What a model changes: non-determinism, token-level streaming latency, cost per request as a
  first-class SLO, the gap between capability and reliability
- The determinism boundary — which parts of the system are not allowed to be probabilistic

**Reading.** Designing Data-Intensive Applications ch. 1–2. SRE book ch. 3–4. The Tail at
Scale. Building effective agents.

**Coding**
1. Instrument a toy agent endpoint and produce a latency histogram. *Oracle:* report
   p50/p95/p99 alongside the mean for the same run, and show what the mean hides.
2. Simulate fan-out: one request into k parallel subcalls drawn from your measured
   distribution. *Oracle:* measured combined p99 matches the analytic 1−(1−p)^k prediction
   within sampling error for k in {1, 3, 10}.
3. Write a cost model for one agent run (tokens in/out per step × price × steps). *Oracle:*
   predicted cost within 5% of the provider's logged usage.

**Written**
1. Write SLOs for an agentic support assistant: SLI, target, measurement window, error-budget
   policy. Explain why "resolution rate" as usually stated is not an SLI.
2. Draw the determinism boundary for that system and list which components must be replayable.
3. Explain why "the model got better" is not a capacity plan.

**Mastery gate.** Given a one-line agentic product idea, produce requirements, estimates, a
component diagram and the top three failure modes in 30 minutes — with numbers.

**Resources.** DDIA (Read) · Google SRE book (Read) · The Tail at Scale (Paper) · Building
effective agents (Read)

---

## S2 — Inference serving & the economics of tokens
*B2 / The serving layer · 18 h · 2 weeks · priority*

**Description.** Why decode is slow, why batching helps throughput and hurts your p99.

**Prerequisite check.** S1, and Track A m13 for the KV cache. Little's law.

**Topics**
- Prefill vs decode; TTFT vs inter-token latency; why decode is memory-bandwidth-bound
- KV cache size, fragmentation, paged attention
- Static vs continuous batching, and the throughput/latency frontier
- Little's law, admission control, queue discipline, backpressure
- Speculative decoding; quantization and distillation as latency tools
- Prompt caching, and prompt layout as a cache-hit decision
- Accelerator autoscaling, cold starts, multi-tenancy, noisy neighbours
- The honest build-vs-buy line: when to just call an API

**Reading.** Efficient Memory Management for LLM Serving with PagedAttention. Orca: continuous
batching (OSDI '22). FlashAttention. Fast Inference from Transformers via Speculative
Decoding. Timeouts, retries and backoff with jitter.

**Coding**
1. Build a queueing simulator for a batched inference server. *Oracle:* Little's law (L = λW)
   holds within 2% over a long run; plot the throughput versus p99-latency frontier across
   batch sizes.
2. Measure TTFT and per-token latency against a real served model at 3 prompt lengths.
   *Oracle:* prefill cost is linear in prompt tokens with a reported R², and per-token decode
   latency is roughly flat.
3. Implement prompt-prefix caching in front of a model call. *Oracle:* the hit path measurably
   cuts TTFT, and you can name and demonstrate the exact prompt-layout change that destroyed
   the hit rate.

**Written**
1. Derive KV cache bytes for a given model and context, then compute maximum concurrent
   sessions on one 80GB accelerator. Specify the admission control you would add.
2. Explain why batching raises throughput while raising p99, and name the knob you would
   expose to callers.
3. Write the build-vs-buy break-even for self-serving, in requests per month.

**Mastery gate.** Size a serving tier from a traffic spec — instances, batch size, expected
p99, monthly cost — defend every number, and say which one is most likely wrong.

**Related project.** p2 LLM inference server.

**Resources.** PagedAttention / vLLM (Paper) · Orca continuous batching (Paper) ·
FlashAttention (Paper) · Speculative decoding (Paper) · Timeouts, retries & backoff (Read)

---

## S3 — Context engineering & memory architecture
*B2 / The serving layer · 16 h · 1 week · priority*

**Description.** The context window as a scarce resource with a budget and a decay curve.

**Prerequisite check.** S1, S2, and Track A m13 and m15.

**Topics**
- Context as scarce, costly and degrading — not as a container
- Position effects over long contexts; the shape of "lost in the middle"
- Retrieval vs long context vs fine-tuning as three answers to one question
- Compaction: summarize-and-carry, note files, structured external state
- Short-term vs long-term, episodic vs semantic memory
- What belongs in the system prompt, in a tool result, in a store, in the weights
- Cache-aware layout: stable prefixes first, and why that's architecture not formatting
- The failure signature of an over-stuffed window

**Reading.** Effective context engineering for AI agents. Lost in the Middle. MemGPT. Building
effective agents.

**Coding**
1. Build a needle-in-a-haystack harness. *Oracle:* accuracy as a function of needle depth and
   context length, at least 100 trials per cell, with confidence intervals, identifying where
   it degrades.
2. Implement a summarize-and-carry compaction loop for a long multi-turn task. *Oracle:* the
   task completes past the raw context limit, and recall of 20 planted facts before versus
   after compaction quantifies what was lost.
3. Instrument per-turn token accounting split into system / tools / history / retrieved.
   *Oracle:* a stacked plot over a 30-step run showing where the window actually went.

**Written**
1. For a given assistant, decide what lives in the system prompt, in tool results, in a memory
   store, and in fine-tuned weights — justified on cost, latency and freshness.
2. Explain why a stable prompt prefix is an architectural decision.
3. Describe your compaction policy and the evidence you would need before trusting it.

**Mastery gate.** Diagnose a context-starved agent from its traces alone and prescribe the
fix; predict a new agent's per-step token budget within 25% before running it.

**Resources.** Effective context engineering (Read) · Lost in the Middle (Paper) · MemGPT
(Paper) · Building effective agents (Read)

---

## S4 — Retrieval & knowledge systems
*B2 / The serving layer · 18 h · 2 weeks*

**Description.** Getting the right 4 kilobytes in front of the model, repeatedly and freshly.

**Prerequisite check.** S3, and Track A m14 and m2.

**Topics**
- Chunking and the granularity/precision tradeoff
- Dense vs sparse vs hybrid; BM25 as a baseline that keeps winning
- ANN indexes — HNSW, IVF-PQ — and the recall/latency/memory triangle
- Rerankers and the retrieve-then-rerank pattern
- Freshness, incremental indexing, deletes and tombstones
- Point-in-time correctness and training/serving skew
- Multi-tenant filtering: pre-filter vs post-filter, and the silent-truncation bug
- Retrieval evaluation: recall@k and nDCG, then end-to-end answer quality

**Reading.** Retrieval-Augmented Generation (Lewis et al.). DPR. ColBERT. HNSW. Contextual
retrieval. Hidden Technical Debt in Machine Learning Systems.

**Coding**
1. Build a retrieval eval set of at least 100 query/gold-doc pairs and measure recall@{1,5,20}
   for BM25, dense and hybrid. *Oracle:* hybrid beats both single methods at recall@20, or you
   explain precisely why it doesn't on your data.
2. Compare exact search against HNSW. *Oracle:* recall@10 relative to exact as ef_search
   varies, plotted against latency, identifying the config that reaches ≥0.95 recall and its
   cost.
3. Implement tenant-scoped pre-filtering and post-filtering. *Oracle:* demonstrate a query
   where post-filtering silently returns fewer than k results, then fix it.

**Written**
1. Derive index memory and query cost for 50M chunks at 768-d under flat, HNSW and IVF-PQ.
   Recommend one and state the recall you are buying.
2. Explain point-in-time correctness with a concrete leakage example that inflates offline
   metrics.
3. Specify a freshness SLO for an hourly-changing knowledge base and the pipeline that meets
   it.

**Mastery gate.** From a corpus description plus a latency and cost budget, choose chunking,
index, filter strategy and eval protocol — and justify the recall you chose to accept.

**Related projects.** p3 ANN index from scratch · p4 Two-tower retrieval · p5 Point-in-time
feature store.

**Resources.** RAG (Paper) · DPR (Paper) · ColBERT (Paper) · HNSW (Paper) · Contextual
retrieval (Read) · Hidden technical debt (Paper)

---

## S5 — Tools, actions & effects
*B3 / Acting in the world · 16 h · 1 week · priority*

**Description.** The moment the system stops reading and starts doing.

**Prerequisite check.** S1, S3. Basic API and authorization concepts.

**Topics**
- The tool interface as a contract: naming, schemas, and errors as information
- Designing tools a model can actually use — one job, legible failure
- Read vs write vs irreversible, and why the taxonomy drives everything else
- Idempotency keys and exactly-once-in-effect
- Authorization: least privilege, scoped short-lived credentials, the confused deputy
- Sandboxing and resource limits
- Human-in-the-loop approval, and what must never be auto-approved
- Compensating actions and sagas; what cannot be compensated
- Tool discovery at scale; MCP-style interfaces

**Reading.** Model Context Protocol specification. Building effective agents. Gorilla.
Toolformer. DDIA ch. 9 on sagas and compensating transactions.

**Coding**
1. Write 3 tools with JSON schemas and deliberately unhelpful error messages, measure agent
   task success over at least 20 runs, then rewrite the errors to be actionable. *Oracle:* the
   success-rate delta with a confidence interval.
2. Implement idempotency keys on a write tool. *Oracle:* replaying an identical call 5× leaves
   exactly one effect, and a retry after timeout does not double-charge.
3. Build a permission layer: a manifest classifying each tool read/write/irreversible, with
   irreversible calls requiring an explicit approval token. *Oracle:* a test proving an
   unapproved irreversible call is refused and logged.

**Written**
1. Classify a real tool set into read / write / irreversible and define the approval policy.
   Defend it to someone who wants fewer prompts.
2. Explain the confused-deputy problem with a concrete agent example, plus two mitigations and
   their cost.
3. Design a compensating action for a booking tool. State what cannot be compensated and what
   that forces in the UX.

**Mastery gate.** Take a real tool API, rewrite it for an agent — schema, errors, idempotency,
permission class — and defend the changes with measured task success.

**Resources.** MCP specification (Read) · Building effective agents (Read) · Gorilla (Paper) ·
Toolformer (Paper)

---

## S6 — Orchestration, control flow & durability
*B3 / Acting in the world · 18 h · 2 weeks · priority*

**Description.** When a loop beats a pipeline, and how to survive being killed mid-run.

**Prerequisite check.** S1, S5. State machines and basic concurrency.

**Topics**
- Workflow vs agent: when fixed control flow is strictly better
- The agent loop — plan, act, observe — and its termination conditions
- Patterns: prompt chaining, routing, parallelization, orchestrator-worker,
  evaluator-optimizer
- Durable execution: checkpointing, resume, replay, exactly-once steps
- Retries, timeouts, backoff with jitter, budget caps, loop breakers
- Subagents as context isolation
- Multi-agent coordination, shared state, and why one good agent often wins
- Handing off to a human without losing the thread

**Reading.** Building effective agents. ReAct. Reflexion. How we built our multi-agent research
system. Don't build multi-agents (Cognition). Temporal durable execution docs. 12-factor agents.

**Coding**
1. Implement one task twice — fixed workflow and free agent loop. *Oracle:* success rate, cost
   and p95 latency over at least 20 runs each, plus the stated condition under which the winner
   flips.
2. Add durable checkpointing, then SIGKILL mid-run and resume. *Oracle:* the effect log has
   exactly one entry per step, and the final result matches an uninterrupted run.
3. Implement step, token and wall-clock budgets with a loop breaker. *Oracle:* on a
   deliberately unsolvable task the agent terminates with a legible failure in 10 of 10 trials
   instead of looping.

**Written**
1. State your decision rule for workflow vs agent, apply it to three real tasks, and give the
   cost of being wrong in each direction.
2. Explain what durable execution guarantees and what it does not; identify the steps in your
   design that cannot be safely replayed.
3. Argue for or against multi-agent for research-style tasks using the context-isolation and
   coordination-cost arguments.

**Mastery gate.** Design the control flow for a nontrivial agentic task — termination, budgets,
checkpoints, human handoff — and defend it against a reviewer asking "why not one prompt?"

**Related project.** p10 Paper-to-reproduction agent.

**Resources.** Building effective agents (Read) · ReAct (Paper) · Reflexion (Paper) ·
Multi-agent research system (Read) · Don't build multi-agents (Read) · Temporal docs (Read) ·
12-factor agents (Code)

---

## S7 — Reliability, failure & degradation
*B4 / Operating it · 16 h · 1 week*

**Description.** Designing for the confidently wrong answer, not just the 500.

**Prerequisite check.** S1, S2, S6, and Track A m4.

**Topics**
- The failure taxonomy: provider outage, rate limit, timeout, malformed output, and
  confidently wrong output
- Output validation and bounded schema repair; failing closed
- Fallbacks and model routing
- Hedged requests and what they cost
- Circuit breakers, load shedding, graceful degradation
- Rate limits as a hard dependency you don't control
- Partial failure across multi-step runs; resumability
- Fault injection and chaos for agents
- Replay from traces as the primary debugging move

**Reading.** SRE book ch. 21–22 (handling overload, cascading failures). The Tail at Scale.
Principles of Chaos Engineering. Jepsen (for the method). Timeouts, retries and backoff with
jitter.

**Coding**
1. Build a fault injector covering timeout, 429, truncated output, invalid JSON and
   plausible-but-wrong content. *Oracle:* the success-rate curve under each fault at 10% and
   50% injection.
2. Implement structured output validation with one bounded repair attempt. *Oracle:* across
   200 injected malformations, no invalid payload ever reaches downstream, and you report how
   often repair succeeded.
3. Implement hedging on the slowest call. *Oracle:* measured p99 improvement, the extra
   request cost, and the hedge delay at which the trade stops being worth it.

**Written**
1. Write the failure-mode table for your design: mode, detection, blast radius, mitigation,
   user-visible behaviour.
2. Explain why retrying a non-idempotent agent step is a correctness bug, not a latency
   optimization.
3. Define the degraded mode: what still works when the model is unavailable?

**Mastery gate.** Run your own system under fault injection, build the failure-mode table from
real evidence, and ship one fix that moves a measured number.

**Related project.** p6 Raft with a fault injector.

**Resources.** SRE book (Read) · The Tail at Scale (Paper) · Principles of Chaos (Read) ·
Jepsen (Read)

---

## S8 — Evaluation, observability & the ops loop
*B4 / Operating it · 18 h · 2 weeks · priority*

**Description.** Shipping a prompt change like it's a deploy, because it is one.

**Prerequisite check.** S1, S6, and Track A m18 for intervals and multiplicity; m11 for
off-policy intuition.

**Topics**
- The trace as the unit of debugging: spans, tool calls, token accounting
- Building offline eval sets out of real traces
- Task-level vs step-level metrics, and per-step compounding
- LLM-as-judge: judge bias, position bias, human agreement, and how to validate a judge
- Regression suites; the prompt change as a deploy
- Online metrics, A/B tests, and the counterfactual problem
- Shadow mode, canaries, rollback triggers
- Drift detection
- Incident response when the only thing that changed was a prompt

**Reading.** Judging LLM-as-a-Judge (MT-Bench). Chatbot Arena. SWE-bench. τ-bench.
OpenTelemetry concepts. Hidden Technical Debt in Machine Learning Systems.

**Coding**
1. Add span-level tracing to an agent and build a viewer or dump showing every step, tool call
   and token count. *Oracle:* root-cause one real failure from the trace alone.
2. Build a 50-case eval set from your own traces with task-level pass/fail and bootstrap CIs.
   *Oracle:* show whether a prompt change moves the metric beyond the interval — and report it
   either way.
3. Validate an LLM judge: hand-label 50 cases, measure Cohen's kappa against the judge, and
   test position bias by swapping candidate order. *Oracle:* both numbers reported, with a
   verdict on whether the judge is usable.

**Written**
1. Specify the eval protocol for a prompt change: the deploy gate, the rollback trigger, and
   the sample size needed to detect a 5-point move.
2. Explain how a 95% task pass rate can still be an unusable product, using per-step
   compounding.
3. Design the incident review for "the agent started refusing valid requests after Tuesday's
   prompt edit".

**Mastery gate.** Ship a change behind your own eval harness with a pre-registered metric,
sample size and rollback rule — and report the result honestly, including a null result.

**Related project.** p8 Off-policy evaluation harness.

**Resources.** Judging LLM-as-a-Judge (Paper) · Chatbot Arena (Paper) · SWE-bench (Paper) ·
τ-bench (Paper) · OpenTelemetry concepts (Read)

---

## S9 — Security & trust boundaries
*B4 / Operating it · 16 h · 1 week · priority*

**Description.** Untrusted text, private data, and the ability to act — pick at most two.

**Prerequisite check.** S5, S6. Basic authentication and authorization.

**Topics**
- The lethal trifecta: untrusted input + private data + external action
- Prompt injection, direct and indirect
- Exfiltration channels: URLs, images, tool arguments, error messages
- Instruction/data separation, and why it is not solved
- Least privilege for tools; scoped, short-lived credentials
- Sandboxing and egress control
- Tenant isolation in retrieval and in memory
- Model output as untrusted input downstream: SQL, shell, SSRF, XSS
- Audit logs that outlive the agent
- Supply chain for prompts, tools and MCP servers

**Reading.** OWASP Top 10 for LLM Applications. Not what you've signed up for (indirect prompt
injection). The lethal trifecta (Willison). MCP security guidance.

**Coding**
1. Build an indirect-injection testbed where a retrieved document instructs the agent to
   exfiltrate. *Oracle:* attack success rate over at least 30 attempts with no defense, with
   tool-permission gating, and with egress allowlisting — all three reported.
2. Implement tenant isolation in retrieval with an adversarial test attempting cross-tenant
   reads via filter bypass and prompt manipulation. *Oracle:* zero foreign documents retrieved
   across 50 attempts.
3. Pass agent-generated strings across a SQL and a shell boundary with parameterization and
   escaping. *Oracle:* injection attempts provably neutralized.

**Written**
1. Draw your design's trust boundaries and mark every crossing where untrusted text reaches a
   privileged action.
2. Explain why prompt-level mitigations are defense in depth rather than controls, and name
   the actual control.
3. Write the authorization model for an agent acting on a user's behalf, including delegation
   and audit.

**Mastery gate.** Attack your own system, document what worked, ship architectural (not
prompt-level) mitigations, then re-run the suite and report the delta.

**Resources.** OWASP Top 10 for LLMs (Read) · Indirect prompt injection (Paper) · The lethal
trifecta (Read) · MCP specification (Read)

---

## S10 — Cost, capacity & unit economics
*B4 / Operating it · 12 h · 1 week*

**Description.** Cost per completed task, which is the only number that matters.

**Prerequisite check.** S2, S6, S8.

**Topics**
- Unit economics: cost per task, not per token; the step-count multiplier
- Model cascades and routing by difficulty
- Caching ROI: prompt cache, result cache, semantic cache and its false-hit risk
- Batch vs interactive pricing
- Capacity planning with growth and seasonality
- Build vs buy across model, serving and vector store
- Pricing an agentic feature
- The cost of evaluation itself
- Where the cost curve breaks as capability rises

**Reading.** DDIA ch. 1 on cost and maintainability. Chinchilla, read for the
inference-optimal argument. Agents (Chip Huyen). Current vendor pricing pages as primary
sources.

**Coding**
1. Instrument cost per *completed task* across at least 50 runs. *Oracle:* mean, p95 and the
   tail, plus identification of the single step driving cost.
2. Implement a two-tier cascade — small model with a verification gate, escalating to large.
   *Oracle:* measured cost reduction and quality delta on your eval set, and the routing
   threshold at which quality loss becomes unacceptable, stated explicitly.
3. Build a semantic result cache. *Oracle:* hit rate *and* false-hit rate on near-miss
   queries, with the quality cost of your chosen similarity threshold.

**Written**
1. Model the unit economics at 1k, 100k and 10M tasks/month. Show where it stops being
   profitable and which lever you pull first.
2. Write the capacity plan for a launch with 10× uncertainty in demand.
3. Explain why per-token optimizations are often dominated by step-count reductions.

**Mastery gate.** Present a cost model for your own system that predicts next month's bill
within 20%, and name the two decisions that most changed it.

**Related project.** p7 Cost-based query optimizer (the same discipline, applied to plans).

**Resources.** DDIA (Read) · Chinchilla (Paper) · Agents — Chip Huyen (Read) · CS329S ML
systems design (Video)

---

## S11 — Capstone: design reviews under constraint
*B5 / Capstone · 20 h · 2 weeks · priority*

**Description.** Four designs, defended out loud, with numbers.

**Prerequisite check.** S1–S10.

**The four designs.** Each gets 90 minutes of design plus a written doc:
1. A coding agent over a large private repository.
2. A customer-support agent that can issue refunds — money and irreversible actions.
3. A research agent over a 50M-document corpus.
4. An internal agent platform serving 20 teams with shared tools.

**Topics**
- Writing a design doc that invites attack
- Requirements, non-goals, and naming the thing you are optimizing
- Defending a design under questioning without bluffing
- Reading someone else's design and finding the load-bearing assumption
- Post-mortems that change a design

**Coding**
1. For one of the four, build a vertical slice end-to-end: one real tool, retrieval, a durable
   loop, tracing, an eval harness and a cost number. *Oracle:* it runs, and you can show a
   trace and a cost-per-task figure from a real run.

**Written**
1. Four design docs, each with requirements, estimates, a component diagram, a failure-mode
   table, trust boundaries, an eval plan and unit economics.
2. A written critique of one of your own earlier designs, naming the assumption that breaks
   first.

**Mastery gate.** A 45-minute live design and defense with no notes, producing numbers, a
failure table and trust boundaries — and a reviewer should not be able to name a load-bearing
assumption you haven't already named yourself.

**Resources.** Building effective agents (Read) · Multi-agent research system (Read) · DDIA
(Read) · Google SRE book (Read)

---

# Project assignment

Each project moves under the track that earns it, and hangs off the module that teaches the
prerequisite.

| Project | Track | Earned by |
|---|---|---|
| p11 LLM from scratch | A | m13, m15, m16 — the Track A capstone |
| p9 AlphaZero-lite | A | m10, m11, m12 |
| p1 Distributed training miniature | A | m9, m16 |
| p8 Off-policy evaluation harness | A | m11, m18 (and feeds S8) |
| p2 LLM inference server | B | S2 |
| p3 ANN index from scratch | B | S4 (math from m14) |
| p4 Two-tower retrieval | B | S4 (math from m14) |
| p5 Point-in-time feature store | B | S4 |
| p6 Raft with a fault injector | B | S7 |
| p7 Cost-based query optimizer | B | S10 |
| p10 Paper-to-reproduction agent | B | S6, S8 — the Track B capstone |

Track A: 4 projects, 228 h. Track B: 7 projects, 372 h.

---

# Wiring notes (for when the UI lands)

1. **Append only.** Progress is stored per entry id and by *list position* within each entry's
   `topics` / `coding` / `written` / `milestones` arrays. New modules append as m13–m18 and
   m19–m29; no existing entry is reordered, renumbered or edited. Nothing you've ticked moves.
2. **Draft id → real id.** S1→m19, S2→m20, S3→m21, S4→m22, S5→m23, S6→m24, S7→m25, S8→m26,
   S9→m27, S10→m28, S11→m29. Keeping the `m` prefix means the existing validator needs no
   change.
3. **New field: `track`.** One string per entry (`"ai-fundamentals"` / `"agentic-systems"`) on
   all 29 modules and all 11 projects. The validator should accept it as an optional string
   now and a required one once backfilled. `group` keeps doing within-track staging, so the
   existing card grouping still works.
4. **`num` is display order within a track**, so Track B's modules are num 1–11 again. If that
   turns out to collide with anything in the renderer, the alternative is a separate
   `trackNum`.
5. **`data.json` keeps its filename** — it's the network-first exception in the service worker,
   so content edits need no cache bump. Any change to `app.*.js`, `style.*.css` or `sw.js`
   still needs a fresh content hash in the filename and a cache-name bump.
6. **Totals after wiring:** 29 modules, 11 projects, 468 curriculum hours, 600 project hours.

# Open questions

- **Does "Project lab" survive as its own path?** I've assumed it dissolves into the two
  tracks. The alternative is three paths, with the track field only marking affiliation.
- **Target date.** The current app is anchored to 1 Nov 2026 for CS224R. Track A alone is ~18
  weeks; both tracks sequentially are ~30 weeks plus projects. Worth deciding whether Track B
  runs in parallel or after.
- **Track B's cost.** Several oracles in Track B need real model API calls (S2 latency
  measurement, S3 needle harness, S8 judge validation, S10 cascade). That's a real, if small,
  spend. Worth capping per module.
