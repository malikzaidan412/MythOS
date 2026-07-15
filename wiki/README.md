# MythOS Wiki — Theory Base

This directory is the **canonical theory base** for MythOS: the neurotemporal
processing model of the psyche and everything it defines.

Its purpose is twofold:

1. **Source of truth.** The theory currently lives in ChatGPT's memory. This wiki
   is where it gets formalized and version-controlled so it no longer depends on
   any one tool's memory.
2. **The app's knowledge base.** The Companion / session process (`P`) will
   reference these files as its grounding "wiki" — so the model reasons from the
   actual theory, not a paraphrase.

## How to use it

- One concept per markdown file; keep files focused and linkable.
- Write for the model *and* for yourself — clear definitions, plain language.
- This is intended to be indexed / retrieved by the app later, so structure and
  headings matter.

## Status

**Scaffold only.** The files below are labeled slots with `TODO` markers,
capturing the skeleton of the theory. Fill them in incrementally.

## Map

The psyche is modeled as an **input → processing → output** function, rendered
across three temporal scales. This maps onto the app state `A = { C, W, D }`:

| Stage | App name | Components | Wiki file |
|---|---|---|---|
| Input | Canon (`C`) | intuition, sensing | [input-canon.md](input-canon.md) |
| Processing | Character (`W`) | 3×3 grid (scale × function) | [processing-character.md](processing-character.md) |
| Output | Desire (`D`) | direction, relation | [output-desire.md](output-desire.md) |
| (cross-cutting) | — | Arc ⊃ Scene ⊃ Frame | [temporal-scales.md](temporal-scales.md) |

Start here: [00-overview.md](00-overview.md).
