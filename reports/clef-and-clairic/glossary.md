---
title: Glossary
---

### System One

Cloudflare's umbrella name for fast, non-conversational models that turn an input state and a schema into typed probabilities or extracted fields. Clef and Clairic are the two open-weight families in this line.

### Joint schema head

The lightweight transformer module placed on top of a Qwen backbone in every Clef model. It routes evidence from the input state to each candidate option, lets questions attend to one another, and emits one logit per option in a single forward pass.

### Noul

The binary yes/no question type in the Clef and SystemOne API. A `noul` question returns a probability between `0` and `1` that the proposition is true rather than a hard boolean.

### Prefill-only pass

A single forward pass over the prompt tokens with no autoregressive decoding loop afterward. Because no output tokens are sampled, latency depends on input size rather than answer length, and Workers AI bills zero output tokens.

### RLCD

Reinforcement Learning for Calibrated Decisions, Cloudflare's post-training stage for Clef models. Alongside Brier loss, it aligns output probabilities with empirical accuracy and awards partial credit for close guesses on ordered `score` rubrics.

### Null probability

Also called `p_null`, the probability that Clairic assigns to a requested field being absent or undetermined by the input state. In the parallel autoregressive path, Clairic reads this directly by probing the log-probability of the `null` token at step zero.

### Parallel slot decoding

Clairic's serving pattern for open-ended extraction fields such as strings, numbers, enums, and objects. Each requested field runs as its own short generation slot sharing the cached document prefix, so all fields advance concurrently in one batch instead of waiting in a single serialized JSON blob.

### xgrammar

The grammar-constrained decoding library Clairic uses in its Transformers runtime to enforce JSON Schema rules on generated slots. It masks disallowed tokens at every decoding step so outputs conform to the requested type, enum, or pattern.

### Source span

A pair of `[start, end]` character offsets pointing into the input `state` string where an extracted text answer appears. Clairic returns a span when the text matches uniquely in the source and `null` when evidence is ambiguous or image-only.

### Workers AI binding

The `AI` resource declared in `wrangler.jsonc` or `cloudflare.config.ts` that exposes `env.AI.run()` inside a Cloudflare Worker. It invokes Cloudflare-hosted models without managing API keys in your Worker code.
