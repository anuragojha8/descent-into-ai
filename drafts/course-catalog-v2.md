# Course catalog — internal draft v2

**Status: design only. `data.json` and the UI are still untouched.**

This supersedes the *grouping* in `tracks-v1.md`. The module specifications in that file are
unchanged and still the source — this file packages them into numbered courses. One new module
(m30) is specified at the bottom.

---

## Verdict: yes, with one amendment

Cohorting into courses is the right call and it fixes a real weakness. "Track A, stage A5" is
a label only you can read. "203 — Deep Generative Models, maps to CS236" is legible to anyone,
cross-checkable against a public syllabus, and gives natural cohort boundaries for a study
group. It also forces a discipline the tracks didn't: a course has prerequisites, a scope, and
a final. Modules in a stage just sit there.

**The amendment: don't adopt Stanford's actual numbers.** Own numbering (101, 202, 301) with an
explicit *"maps to CS224R"* line per course, not calling the course itself CS224R. Three
reasons:

1. **Scope honesty.** Our 202 is 58 hours. CS224R is a 10-week graduate course with staff,
   compute and a research project. If it's labelled CS224R, someone will diff it against the
   real syllabus and find it short — which is an unfair verdict on a genuinely good self-study
   course. Labelled "202, maps to CS224R," the comparison becomes the feature instead of the
   indictment.
2. **It implies an affiliation you don't have.** A public page numbered CS221 reads as
   Stanford course material.
3. **You need courses Stanford doesn't offer.** There is no Stanford course for agentic system
   design. Forcing 401 and 402 into a catalog number would mean either misattributing them or
   dropping the best-differentiated part of the whole thing.

**Two other things the numbering exposed, both worth knowing before you commit:**

- **Math can't be 101.** Your instinct was 101 = AI Principles and Techniques, which is right —
  that's CS221, and it's where the subject actually starts. But linear algebra and probability
  are its *prerequisites*, so the math becomes **100**, the course you take first. That's how
  Stanford does it too (CS221 lists CS103/CS109 as prereqs).
- **p6 (Raft) and p7 (query optimizer) have no modules behind them.** The tracks hid this; a
  catalog can't. Those two are classical distributed-systems and database work, and we never
  wrote a single teaching module for either. I've made **303** an explicit projects-only
  practicum rather than pretend otherwise. Writing modules for it is a real decision, below.

---

# The catalog

**11 courses · 2 sequences · 488 module hours · 600 project hours**

| # | Course | Modules | h | Projects | Maps to |
|---|---|---|---|---|---|
| **100** | Mathematics for Machine Learning | m1, m2, m3, m4 | 60 | — | MML Parts I–II |
| **101** | Artificial Intelligence: Principles & Techniques | m5, m7, m10 | 44 | — | CS221 |
| **102** | Machine Learning | m6, m8, m18 | 44 | — | CS229 |
| **201** | Deep Learning | m9, m13, m14 | 54 | — | CS230 + CS224N |
| **202** | Deep Reinforcement Learning | m11, m12, m17 | 58 | p8, p9 | CS224R + CS234 |
| **203** | Deep Generative Models | m15, **m30** | 36 | — | CS236 |
| **301** | Language Modeling from Scratch | m16 | 12 | p1, p11 | CS336 + CS324 |
| **302** | Machine Learning Systems Engineering | S2, S4 | 36 | p2, p3, p4, p5 | CS329S |
| **303** | Distributed Systems Practicum | *(none — see gap)* | 0 | p6, p7 | CS244B, CS245, MIT 6.5840 |
| **401** | Designing Agentic Systems | S1, S3, S5, S6 | 62 | p10 | *no equivalent* |
| **402** | Operating Agentic Systems | S7, S8, S9, S10, S11 | 82 | — | *no equivalent* |

**Sequence I — Core AI:** 100 → 101 → 102 → 201 → {202, 203}. 296 hours, 96 project hours.
**Sequence II — Systems:** 301 → 302 → {303} → 401 → 402. 192 hours, 504 project hours.

Prerequisite graph:

```
100 ─┬─ 101 ──────────────┐
     │                    ├─ 202
     └─ 102 ─ 201 ─┬──────┘
                   ├─ 203
                   └─ 301 ─ 302 ─┬─ 303
                                 └─ 401 ─ 402
```
(202 requires both 101 and 201; 203 and 301 require 201.)

---

## 100 — Mathematics for Machine Learning
*60 h · 6 weeks · no prerequisites*

The vector spaces, derivatives and distributions that everything after this assumes. Taken
first and referred back to constantly.

**Modules.** m1 Linear algebra foundations · m2 Eigenvectors, SVD & representations ·
m3 Calculus & optimization · m4 Probability & statistical reasoning

**Final.** The four module gates, taken consecutively in one sitting.

**Maps to.** Deisenroth, *Mathematics for Machine Learning*, Parts I–II (the whole book's
first half). Stanford has no single equivalent — the material is spread across Math 51, CS109
and EE364A.

---

## 101 — Artificial Intelligence: Principles and Techniques
*44 h · 4 weeks · prereq 100*

Search, games, constraints, logic and sequential decisions — the classical core, which is
still the vocabulary modern systems are described in.

**Modules.** m5 Search, games & constraints · m7 Logic & probabilistic inference · m10 MDPs &
dynamic programming

**Final.** Solve a new MDP by hand and by code, and model one real problem as a CSP and again
as a search problem, arguing which formulation is better.

**Maps to.** [CS221](https://stanford-cs221.github.io/) — a close match. CS221 additionally
covers a machine-learning unit, which lives in 102 here.

---

## 102 — Machine Learning
*44 h · 4 weeks · prereq 100*

Fitting models to data, and the measurement discipline that tells you whether the fit means
anything. The second half is the part most self-study curricula skip.

**Modules.** m6 Learning from data · m8 Information theory & estimation · m18 Evaluation,
calibration & uncertainty

**Final.** Design and defend a complete evaluation protocol for an unseen task — metric,
splits, intervals, calibration check, stopping rule — then critique a published evaluation for
leakage and multiplicity.

**Maps to.** [CS229](https://cs229.stanford.edu/), plus the estimation half of CS109.

---

## 201 — Deep Learning
*54 h · 5 weeks · prereq 102*

From a hand-written backward pass to a working transformer, including the arithmetic of
decoding.

**Modules.** m9 Neural networks & PyTorch · m13 Attention & transformer architectures ·
m14 Representation learning & embeddings

**Final.** Reimplement masked multi-head attention from an empty file in under 45 minutes,
matching a reference to a stated tolerance, then reproduce the KV-cache memory formula from
memory.

**Maps to.** [CS230](https://cs230.stanford.edu/) for the foundations and
[CS224N](https://web.stanford.edu/class/cs224n/) for the architecture half.

---

## 202 — Deep Reinforcement Learning
*58 h · 6 weeks · prereq 101, 201 · projects p8, p9*

Learning to act from experience, through to the preference-learning methods that actually
produce the assistants you use.

**Modules.** m11 Learning values from experience · m12 Policy gradients & CS224R readiness ·
m17 Preference learning & post-training

**Projects.** p8 Off-policy evaluation harness · p9 AlphaZero-lite

**Final.** Derive the policy gradient theorem and the KL-regularized optimal policy from
scratch, then explain reward over-optimization from your own plot.

**Maps to.** [CS224R](https://cs224r.stanford.edu/) directly;
[CS234](https://web.stanford.edu/class/cs234/) for the tabular foundations (which 101 partly
covers).

---

## 203 — Deep Generative Models
*36 h · 4 weeks · prereq 201*

What it means to model a distribution rather than a function, and the four families of answer.

**Modules.** m15 Generative modeling, likelihood & decoding · **m30 Latent-variable, flow &
score-based models** *(new — specified below)*

**Final.** Given an unseen generative task, pick a model family and justify it on the
likelihood/sample-quality/sampling-cost tradeoff; derive the ELBO and the score-matching
objective without notes.

**Maps to.** [CS236](https://deepgenerativemodels.github.io/) — our version is lighter on
GANs and energy-based models, which the module calls out explicitly.

---

## 301 — Language Modeling from Scratch
*12 module hours + 132 project hours · 7 weeks · prereq 201 · projects p1, p11*

A project course. You build the tokenizer, the model and the training pipeline, and you cost
the run before you start it.

**Modules.** m16 Scaling, compute budgets & training economics

**Projects.** p1 Distributed training miniature · p11 LLM from scratch

**Final.** p11's own gate: match logits and gradients to a trusted reference within declared
tolerances before claiming anything about loss.

**Maps to.** [CS336](https://stanford-cs336.github.io/spring2025/) closely — it is also a
build-it course. [CS324](https://stanford-cs324.github.io/winter2022/) for the survey angle.

---

## 302 — Machine Learning Systems Engineering
*36 module hours + 192 project hours · 8 weeks · prereq 301 · projects p2, p3, p4, p5*

Serving and retrieval as engineering problems with latency, recall and cost budgets.

**Modules.** S2 Inference serving & the economics of tokens · S4 Retrieval & knowledge systems

**Projects.** p2 LLM inference server · p3 ANN index from scratch · p4 Two-tower retrieval ·
p5 Point-in-time feature store

**Final.** Size a serving tier and a retrieval tier from a traffic spec — instances, batch
size, index, expected p99, monthly cost — and defend every number.

**Maps to.** [CS329S](https://stanford-cs329s.github.io/).

---

## 303 — Distributed Systems Practicum
*0 module hours + 120 project hours · 10 weeks · prereq 302 · projects p6, p7*

**Projects only — this is the gap.** Consensus and query planning, learned by building them.

**Projects.** p6 Raft with a fault injector · p7 Cost-based query optimizer

**Final.** p6's gate: survive the fault injector with linearizability intact.

**Maps to.** [CS244B](https://www.scs.stanford.edu/20sp-cs244b/),
[CS245](https://web.stanford.edu/class/cs245/), [MIT 6.5840](https://pdos.csail.mit.edu/6.824/).

> **Known gap.** There are no teaching modules behind these two projects — no consensus,
> replication, linearizability, transaction or query-planning modules exist anywhere in the
> curriculum. Three options: (a) leave it a practicum and lean on the MIT 6.5840 labs as the
> reading, (b) write 2–3 modules, roughly 40 h, or (c) drop p6/p7 as out of scope. I'd write
> the modules — the Raft project is otherwise the one place you'd be building without having
> derived anything first, which breaks the pattern every other course follows.

---

## 401 — Designing Agentic Systems
*62 h · 6 weeks · prereq 302 · project p10*

Classic system design re-derived for a component that is slow, non-deterministic, expensive,
context-limited, and able to act in the world.

**Modules.** S1 Reasoning about systems with a model in the loop · S3 Context engineering &
memory architecture · S5 Tools, actions & effects · S6 Orchestration, control flow & durability

**Projects.** p10 Paper-to-reproduction agent

**Final.** Given a one-line agentic product idea, produce requirements, estimates, a component
diagram, the control flow and the top three failure modes in 30 minutes, with numbers.

**Maps to.** **No Stanford equivalent.** [CS329S](https://stanford-cs329s.github.io/) is the
nearest in spirit but predates the agent literature. The primary sources are Anthropic's
engineering writing, the MCP specification and the orchestration papers listed per module.
This is the part of the catalog with no academic analogue — which is the argument for it
existing.

---

## 402 — Operating Agentic Systems
*82 h · 8 weeks · prereq 401*

Everything that happens after it works once: reliability, evaluation, security, cost, and
defending the design out loud.

**Modules.** S7 Reliability, failure & degradation · S8 Evaluation, observability & the ops
loop · S9 Security & trust boundaries · S10 Cost, capacity & unit economics · S11 Design
reviews under constraint

**Final.** S11's capstone: a 45-minute live design and defense with no notes, producing
numbers, a failure table and trust boundaries — with no load-bearing assumption a reviewer can
name that you haven't.

**Maps to.** **No Stanford equivalent.** SRE-book and chaos-engineering material covers the
reliability half; nothing academic covers agent-specific evaluation, injection defense or unit
economics.

---

# New module required by 203

## m30 — Latent-variable, flow & score-based models
*203 / Deep Generative Models · 20 h · 2 weeks*

**Description.** The three ways to model a distribution you can't write down.

**Prerequisite check.** Modules 3, 4, 8, 9, 15. Change of variables and the Jacobian
determinant, KL divergence, the ELBO, basic SDE intuition is *not* assumed.

**Topics**
- The generative trilemma: sample quality, mode coverage, sampling speed — pick two
- Normalizing flows: change of variables, invertible architectures, exact likelihood at the
  cost of expressiveness
- VAEs revisited: amortized inference, posterior collapse, the reconstruction/KL balance
- Energy-based models and why the partition function ruins everything
- Score matching, denoising score matching, and Langevin sampling
- Diffusion as a hierarchy of denoisers; the variance-preserving/variance-exploding view;
  flow matching as the modern simplification
- GANs in one sitting: the minimax objective, mode collapse, and why they lost
- Evaluating generative models: FID and Inception Score, and the published cases where both
  mislead

**Reading.** NICE and RealNVP. Deep Unsupervised Learning using Nonequilibrium
Thermodynamics. Generative Modeling by Estimating Gradients of the Data Distribution.
Score-Based Generative Modeling through SDEs. Flow Matching for Generative Modeling. How to
Train Your Energy-Based Models. Are GANs Created Equal? A Note on the Inception Score.

**Coding**
1. Implement a 2-D normalizing flow with exact log-likelihood. *Oracle:* the analytic
   log-determinant matches `torch.autograd.functional.jacobian`'s log-determinant to 1e-5 on
   100 random points, and sampling then inverting returns the input to 1e-6.
2. Implement denoising score matching on a 2-D mixture and sample with annealed Langevin
   dynamics. *Oracle:* the learned score matches the analytic score of the known mixture to a
   mean cosine similarity above 0.95 outside the low-density tails, and sampled mode weights
   are within 5% of the true mixture weights.
3. Train a small DDPM on 8×8 synthetic data and ablate the number of sampling steps.
   *Oracle:* report sample quality against wall-clock for {10, 50, 200, 1000} steps, and state
   where the quality/cost curve flattens.
4. Compute FID between two samples drawn from the *same* distribution. *Oracle:* show FID is
   non-zero and varies measurably with sample size (n = 100, 1000, 10000), demonstrating that
   small-sample FID comparisons are not meaningful.

**Written**
1. Derive the change-of-variables formula and explain exactly what invertibility costs you in
   architecture.
2. Show that denoising score matching and the diffusion training objective are the same thing
   up to weighting.
3. State the generative trilemma precisely and place autoregressive models, VAEs, flows,
   diffusion and GANs on it. Defend each placement.
4. Explain why the partition function makes maximum-likelihood training of an energy-based
   model intractable, and what score matching does about it.

**Mastery gate.** Derive the ELBO, the change-of-variables formula and the score-matching
objective in one sitting with no notes. Given an unseen generative task with a stated latency
budget, pick a family and defend it on the trilemma.

**Resources.** NICE (Paper) · RealNVP (Paper) · Nonequilibrium thermodynamics (Paper) · NCSN
(Paper) · Score-based SDEs (Paper) · Flow matching (Paper) · Energy-based models (Paper) ·
GANs (Paper) · Are GANs Created Equal? (Paper) · Inception Score critique (Paper) ·
[CS236](https://deepgenerativemodels.github.io/) (Video)

---

# Revised wiring notes

Everything in `tracks-v1.md` still holds, with these changes:

1. **Ids unchanged, still append-only.** m13–m18 as before, S1→m19 … S11→m29, and the new
   m30. Nothing existing is renumbered. Recorded progress is untouched.
2. **`track` becomes `course`.** One string per entry, the course number as a string
   (`"100"`, `"202"`, `"401"`). It replaces the planned `track` field rather than joining it —
   two grouping fields is one too many.
3. **Add `sequence`** (`"core-ai"` / `"systems"`) for the top-level split, since the hundreds
   digit alone doesn't separate 203 from 301 cleanly.
4. **`group` is now redundant** for modules in a course. Either drop it or repurpose it as the
   within-course week label.
5. **Courses need their own records.** A new top-level `courses` array: number, title,
   description, prereq numbers, module ids, project ids, the final, and the maps-to text plus
   syllabus URL. The validator should check that every module and project id referenced by a
   course exists, and that no id is claimed by two courses.
6. **`num` becomes position within the course** (1–4), with the course number carrying the
   ordering. 303 having zero modules must not break the renderer.
7. **`data.json` keeps its filename.** Still the network-first exception. Any `app.*.js`,
   `style.*.css` or `sw.js` change still needs a new content hash and a cache-name bump.
8. **Totals after wiring:** 11 courses, 30 modules, 11 projects, 488 module hours, 600 project
   hours.

# Open questions

- **303.** Write the distributed-systems modules (~40 h, my recommendation), keep it a
  projects-only practicum, or cut p6/p7?
- **Sequencing against 1 Nov 2026.** 100 → 202 is the CS224R path: 260 module hours plus p8
  and p9, about 20 weeks at 16 h/week. The Systems sequence is a separate 11 months. They
  can't both be "before November" — worth deciding whether Sequence II is 2027 work.
- **Is 100 really a course or a reference?** It's the one course you'll dip back into rather
  than complete linearly. The tracker may want to treat it differently — no start date, no
  pace, just gates.
- **Cohorts implies other people.** If this is going to be shared as a reference, 401/402's
  per-module API spend becomes something you'd want to state up front for anyone following
  along.
