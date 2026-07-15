# Processing — Character (the 3×3 Grid, `W`)

> **Status: skeleton.** Grid structure captured; per-index definitions and
> indicators are `TODO` (to be migrated from ChatGPT).

**Character** is the *processing* stage. It is a 3×3 grid crossing the three
**temporal scales** with the three **processing functions**. Each cell is a
**capacity** (a psychological function) with an integration weight in `[0, 1]`.
The full grid of weights is the Character state `W`.

- `W₀` = current weights · `W*` = fully integrated (all cells → 1) · `ΔW = 1 − Wₜ`.
- Each cell's function = the standout fixation of the corresponding Enneagram type
  (Jung × Enneagram weld). The cross of scale × function is intentional — that is
  why there are nine cells, not three.

## The grid

Rows = processing function; columns = temporal scale. Cell labels are the
Enneagram-based index numbers (`I1`–`I9`).

|  | Arc | Scene | Frame |
|---|---|---|---|
| **Thinking** | I1 | I3 | I5 |
| **Feeling** | I4 | I2 | I7 |
| **Agency** | I8 | I9 | I6 |

**Neuromodulator anchors (native pairings):** dopamine = Frame + Thinking (I5);
oxytocin = Scene + Feeling (I2); serotonin = Arc + Agency (I8).

## The nine indexes

Each needs a definition and a low→high indicator (what a low vs. integrated cell
looks like in behavior — this is what the session uses to propose `ΔW`).

- **I1 — Arc · Thinking** — `TODO: definition; low→high indicator.`
- **I2 — Scene · Feeling** *(oxytocin anchor)* — `TODO.`
- **I3 — Scene · Thinking** — `TODO.`
- **I4 — Arc · Feeling** — `TODO.`
- **I5 — Frame · Thinking** *(dopamine anchor)* — `TODO.`
- **I6 — Frame · Agency** — `TODO.`
- **I7 — Frame · Feeling** — `TODO.`
- **I8 — Arc · Agency** *(serotonin anchor)* — `TODO.`
- **I9 — Scene · Agency** — `TODO.`

## TODO

- [ ] Define each of the nine indexes.
- [ ] Give a low→high behavioral indicator per index (reuse Enneagram descriptions).
- [ ] Clarify cross-cells (scale modulator ≠ function modulator): blend or tension?
- [ ] Define what "integration" means and how `Wₜ → Wₜ₊₁` is judged.
