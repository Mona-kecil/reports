---
summary: How Clef, Clef-flash, Clef-2, and Clef-omni pack state and questions into one prompt, run a prefill-only pass, and score all options jointly through JointSchemaHead.
---

Every Clef model answers up to 64 typed questions in a single forward pass with zero generated tokens. Reading the released PyTorch implementation across `Cloudflare/clef`, `Cloudflare/clef-flash`, `Cloudflare/clef-2`, and `Cloudflare/clef-omni` shows that all four share the exact same `JointSchemaHead` module. They differ in backbone architecture, hidden size, and media encoders, while the decision mechanics on top stay constant.

This chapter walks through the prompt packing, the four tensor stages inside the [joint schema head](../glossary/#joint-schema-head), how calibration and training work, and what changes between the four Clef variants.

## Packing state and schema with tracked spans

<details class="tldr">
<summary>TL;DR</summary>

Clef writes your data, every question, and every allowed option into one prompt. While tokenizing, it saves the exact start and end token positions of each question and option so the head can pull them out later.

</details>

A Clef request has three parts: a `state` (text or JSON), optional media (`images`, plus `audio` and `videos` where supported), and a `questions` map. Each question declares a `type` (`noul`, `choice`, or `score`), optional `instructions`, and `criteria` listing its allowed options.

Before touching the GPU, `encode_record` serializes the entire request into a single chat-formatted sequence. Media placeholders come first inside the user message, followed by the serialized `state`, followed by every `FIELD` block and its `ALLOWED OPTIONS`, ending with an empty `<think>\n\n</think>\n\nJOINT SCHEMA DECISIONS:` assistant cue.

```python src="https://huggingface.co/Cloudflare/clef/blob/171287b2571042abec9e7b99752aee58216b0ed0/joint_schema_model.py#L129-L139"
        for option_index, (option_id, description) in enumerate(question_options(question)):
            schema_ids.extend(_tokens(tokenizer, f"OPTION {option_index + 1}: "))
            option_start = len(schema_ids)
            semantics = {"option_id": option_id}
            if description is not None:
                semantics["description"] = description
            schema_ids.extend(_tokens(tokenizer, render(semantics)))
            option_spans.append((option_start, len(schema_ids)))
            option_ids.append(option_id)
            schema_ids.extend(_tokens(tokenizer, "\n"))
        schema_ids.extend(_tokens(tokenizer, "END FIELD\n"))
```

That span bookkeeping is the key trick. Every question produces a `question_span` `(start, end)` covering its instruction tokens and a tuple of `option_spans` covering each option's JSON semantics. If the total prompt exceeds `max_length`, `encode_record` trims only `state_ids` to fit so the media tokens and schema spans always stay intact.

## One prefill pass, zero output tokens

<details class="tldr">
<summary>TL;DR</summary>

Clef runs the Qwen backbone once to read the prompt and stops there. It never generates text tokens, though it reuses the output embedding matrix as a fast lookup table for what each option's words mean.

</details>

Inside `ClefModel.forward`, the Qwen backbone executes a [prefill-only pass](../glossary/#prefill-only-pass) with `use_cache=False`. No KV cache is allocated for decoding, and no autoregressive loop runs.

```python src="https://huggingface.co/Cloudflare/clef/blob/171287b2571042abec9e7b99752aee58216b0ed0/joint_schema_model.py#L478-L491"
        outputs = text_model(
            input_ids=batch["input_ids"],
            attention_mask=batch["attention_mask"],
            use_cache=False,
            return_dict=True,
            **media,
        )
        return self.head(
            outputs.last_hidden_state,
            batch["input_ids"],
            batch["attention_mask"],
            batch["records"],
            base_model.get_output_embeddings().weight,
        )
```

Notice the last argument passed into `self.head`, which is `base_model.get_output_embeddings().weight`. Even though Clef never runs `lm_head` to predict next tokens, it still keeps the output embedding table. Every option's token IDs are looked up in that matrix and averaged into a lexical vector that anchors the scoring head in the base language model's existing vocabulary geometry.

## Inside JointSchemaHead

<details class="tldr">
<summary>TL;DR</summary>

The head runs four steps on top of the backbone's hidden states. First each option pulls evidence from the input, then all questions attend to one another so answers stay consistent, and finally a dual scorer turns each option into a calibrated logit.

</details>

Across all four Clef models, `joint_head_config.json` uses the same head geometry. It sets internal `width` to 1,024, `routing_layers` to 2, decoder `layers` to 4, attention `heads` to 16, and `feedforward` to 4,096. Only `hidden_size` changes to match the backbone (`5120` on `clef`, `4096` on `clef-flash`, and `2048` on `clef-2` and `clef-omni`).

```text
last_hidden_state [seq_len, hidden_size]
   │
   ├──► memory = proj(hidden)                  [1, seq_len, 1024]
   ├──► global_vector = hidden[-1]             (at "JOINT SCHEMA DECISIONS:")
   ├──► question_vectors = mean(hidden[q_span])
   └──► option_queries = proj(mean(hidden[opt_span]))
                       + proj(mean(lm_head_weight[opt_ids]))
                       + proj(question_vector)
           │
           ▼
   Stage 1: 2x EvidenceRoutingLayer (options cross-attend to memory)
           │
           ▼
   Stage 2: Attention-pool routed options per question
            + base_field + global_vector + type_embedding(noul|choice|score)
           │
           ▼
   Stage 3: 4x TransformerDecoderLayer
            • self-attention across all questions (joint reasoning)
            • cross-attention back into memory
           │
           ▼
   Stage 4: logit = prior_scale * (norm(lexical) · norm(q + global))
                  + sigmoid(gate) * (joint_scale * cos(field, opt) + MLP)
```

### Stage 1: Option evidence routing

Each candidate option starts as the sum of three projected vectors: its contextual hidden state from the backbone, its lexical `lm_head` embedding, and its parent question vector. All option queries across all questions are concatenated and passed through two `EvidenceRoutingLayer` blocks, where each option cross-attends into the full projected `memory` of the prompt (state text, JSON fields, and media tokens).

```python src="https://huggingface.co/Cloudflare/clef/blob/171287b2571042abec9e7b99752aee58216b0ed0/joint_schema_model.py#L388-L403"
            option_queries = []
            for question_index, (context_vectors, lexical) in enumerate(
                zip(option_contexts, lexical_options)
            ):
                option_queries.append(
                    self.option_context_projection(context_vectors)
                    + self.option_lexical_projection(lexical)
                    + self.option_question_projection(
                        question_vectors[question_index]
                    ).unsqueeze(0)
                )
            routed_options = torch.cat(option_queries, dim=0).unsqueeze(0)
            for layer in self.evidence_layers:
                routed_options = layer(routed_options, memory)
            routed_options = routed_options[0]
            split_options = list(torch.split(routed_options, option_counts, dim=0))
```

### Stage 2 and 3: Cross-question joint reasoning

Once every option has gathered evidence, each question summarizes its own routed options via scaled dot-product attention pooling, then adds three signals: its projected `base_field`, the projected final-token `global_vector`, and a learned `type_embedding` (`0` for `noul`, `1` for `choice`, `2` for `score`).

Those field vectors then run through four `torch.nn.TransformerDecoderLayer` blocks. Because every layer performs self-attention across the sequence of questions before cross-attending back to `memory`, questions can influence one another directly. In a support triage schema, high evidence for `outage: true` propagates into the hidden state of `severity` and `team` before any logit is scored.

### Stage 4: Dual-path calibrated scoring

The final logit for each option blends a zero-shot lexical prior with a learned interaction scorer.

```python src="https://huggingface.co/Cloudflare/clef/blob/171287b2571042abec9e7b99752aee58216b0ed0/joint_schema_model.py#L433-L457"
                anchor = functional.normalize(
                    question_vectors[len(record_logits)] + global_vector,
                    dim=-1,
                )
                lexical_anchor = functional.normalize(lexical, dim=-1)
                prior_scale = self.prior_logit_scale.clamp(max=math.log(100.0)).exp()
                prior = prior_scale * torch.matmul(lexical_anchor, anchor)
                options = self.option_norm(routed)
                repeated_field = field.unsqueeze(0).expand_as(options)
                cosine = functional.cosine_similarity(repeated_field, options, dim=-1)
                features = torch.cat(
                    [
                        repeated_field,
                        options,
                        repeated_field * options,
                        torch.abs(repeated_field - options),
                    ],
                    dim=-1,
                )
                residual = self.residual_scorer(features).squeeze(-1)
                joint_scale = self.joint_logit_scale.clamp(max=math.log(100.0)).exp()
                joint = joint_scale * cosine + residual
                record_logits.append(
                    prior + torch.sigmoid(self.residual_gate) * joint
                )
```

Applying `softmax(-1)` per question yields probabilities, which `systemone_answer` formats by question type:

- **`noul`:** Returns `probabilities["true"]` rounded to four decimals as `noul`. A value near `0.5` signals uncertainty, never a medium severity level.
- **`choice`:** Returns the argmax option as `choice`, its probability as `confidence`, and the full `probabilities` map.
- **`score`:** Returns the expected index `sum(index * p_i)` as `score`, the max level probability as `confidence`, a `legend`, and per-level `probabilities`. Always inspect `probabilities` when high stakes are involved, because `(0, 1.0, 0)` and `(0.5, 0, 0.5)` both average to `1.0`.

During post-training, Cloudflare trains the head and rank-256 adapters with label-smoothed cross-entropy plus Brier loss for probability calibration, followed by [RLCD](../glossary/#rlcd) (Reinforcement Learning for Calibrated Decisions), which rewards accurate calibration and grants partial credit for near misses on ordered `score` rubrics.

## How Clef, Clef-flash, Clef-2, and Clef-omni differ

<details class="tldr">
<summary>TL;DR</summary>

All four models run the same head. Clef and Clef-flash trade accuracy against latency on dense Qwen3.x backbones, Clef-2 moves to a fast Qwen4 MoE with 32 images, and Clef-omni adds native audio and video with aligned soundtracks.

</details>

Comparing the four Hugging Face repositories (`clef`, `clef-flash`, `clef-2`, `clef-omni`) shows `joint_schema_model.py` is byte-for-byte identical between `clef` and `clef-flash`. The architectural changes live in `clef-2` and `clef-omni`.

| Variant | Backbone & active size | Notable runtime detail | Best fit |
|---|---|---|---|
| `clef` | `Qwen3.8-27B` (27B dense) | Original 27B release, SGLang `/v1/systemone` recipe available | Self-hosted SGLang deployments on H200/B200 |
| `clef-flash` | `Qwen3.5-9B` (9B dense) | 38.8 ms median latency on Decision Index; $0.038 / M input tokens | High-volume routing, guardrails, and cheap pre-filters |
| `clef-2` | `Qwen4-35B-A3B` (~3B active MoE) | Highest accuracy across Decision Index (99.4% BFCL, 97.6% MMLU, 99.8% PhishNChips); supports up to 32 images on Workers AI | Default Workers AI choice for complex text or multi-image decisions |
| `clef-omni` | `Qwen3-Omni-30B-A3B-Instruct` (~3B active MoE) | Loads thinker only (vision + audio encoders); drops `talker` and `code2wav`; evaluates each record unpadded so padding never shifts probabilities | Voice notes, call recordings, and video clips with sound |

Two implementation details in the newer models stand out in code. First, `clef-2` adds `offload_ngram_to_cpu=True` in `load_release_model` so Qwen4's per-layer n-gram embedding table stays in host RAM instead of consuming VRAM.

```python src="https://huggingface.co/Cloudflare/clef-2/blob/0fe0dd34811ce7402715d7f37ea48ae3147394df/joint_schema_model.py#L494-L505"
def _cuda_map_without_ngram(config: Any, device: torch.device) -> tuple[dict[str, str], set[str]]:
    """Omit the table from placement entirely so Transformers leaves it on CPU without dispatch hooks."""
    from transformers import Qwen4MoeForConditionalGeneration

    with torch.device("meta"):
        skeleton = Qwen4MoeForConditionalGeneration(config)
    parameters = dict(skeleton.named_parameters(remove_duplicate=False))
    cpu_weights = {name for name in parameters if name.endswith(".ple_embedding.ngram_embedding.weight")}
    if not cpu_weights:
        raise ValueError("No Qwen4 n-gram embedding weights found")
    tensor_names = parameters.keys() | dict(skeleton.named_buffers(remove_duplicate=False)).keys()
    return {name: str(device) for name in sorted(tensor_names - cpu_weights)}, cpu_weights
```

Second, `clef-omni` strips the speech decoder out of `Qwen3-Omni`, replaces `thinker.lm_head` with `Identity()` after saving its weights for lexical option scoring, and samples video at 2 frames per second with `use_audio_in_video=True` whenever every video in the request has an audio track.

```python src="https://huggingface.co/Cloudflare/clef-omni/blob/189097bdeaaaea246bd876310d4ae30f9a50415a/joint_schema_model.py#L576-L590"
    def __init__(self, thinker: Any, head: JointSchemaHead) -> None:
        super().__init__()
        self.output_embeddings = thinker.lm_head
        thinker.lm_head = torch.nn.Identity()
        self.thinker = thinker
        self.head = head

    def forward(self, batch: dict[str, Any]) -> list[list[torch.Tensor]]:
        """Score each record of a batch separately, so padding never changes a record's probabilities."""
        device = batch["input_ids"].device
        results: list[list[torch.Tensor]] = []
        for record in batch["records"]:
            results.extend(self._forward_unpadded(collate_records([record], 0, device)))
        return results
```

Because `clef-omni` prices at $0.15 per million input tokens on Workers AI, it sits right between `clef-flash` and `clef-2` in cost while removing the need to chain Whisper transcription, frame extraction, and a separate classifier.

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Verify how Clef's joint attention and score distributions behave by sending two quick requests against the Workers AI REST API or a local Worker.

</details>

1. **Test cross-question coupling on `clef-2`:** Send a request to `@cf/cloudflare/clef-2` (see [Getting started on Cloudflare Workers AI](../workers-ai/)) with `state: "Card declined three times, customer is threatening to cancel."` and two questions: `churn_risk` (`noul`) and `priority` (`score` with `["Low", "Normal", "High", "Urgent"]`). Compare the `priority` probabilities when you ask both questions together versus asking `priority` alone.
2. **Inspect bimodal `score` distributions:** Send an ambiguous state such as `"Service works for some regions and returns 502 in Europe."` with a four-level `score` rubric. Check `answers.<id>.probabilities` alongside the scalar `score` to verify whether probability mass sits on one middle level or splits across the extremes.
