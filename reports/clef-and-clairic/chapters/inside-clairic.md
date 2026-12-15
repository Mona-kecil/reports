---
summary: How Clairic and Clairic-flash pair parallel grammar-constrained slot decoding with a single-pass neural head for lexical numbers, pointers, and 256-bin estimates and forecasts.
---

Clef works when every candidate answer is known ahead of time. Extraction does not have that luxury. An invoice number, a line-item table, a currency total, or a 30-day demand forecast cannot be listed in an enum before the model sees the document.

Cloudflare originally previewed Clairic around single-pass neural readouts, then evolved `Cloudflare/clairic` (27B, `Qwen3.8-27B`) and `Cloudflare/clairic-flash` (9B, `Qwen3.5-9B`) into a **hybrid two-path runtime**. Inspecting `clairic_runtime/` on Hugging Face reveals how both engines run concurrently over the same Qwen backbone, how Clairic computes [p_null](../glossary/#null-probability) and [source spans](../glossary/#source-span), and why `usage.passes` matters when you budget image and PDF workloads.

## Two engines running concurrently on one backbone

<details class="tldr">
<summary>TL;DR</summary>

Clairic splits every request into two parallel paths. Open-ended fields decode in short, grammar-constrained slots running side by side, while typed calculations, dates, estimates, and forecasts run through a single-pass neural head.

</details>

When a request arrives at `ClairicFlashModel.predict_async` (inherited by `Clairic27BModel`), the runtime partitions the requested `fields` into two buckets and dispatches them together inside `asyncio.gather`.

```python src="https://huggingface.co/Cloudflare/clairic/blob/2c161be5cc71bacd6605b99a8c07547e58cfa434/clairic_runtime/backend.py#L1397-L1411"
            work = [asyncio.create_task(self._ar(record, task, eos)) for task in tasks]
            if item is not None:
                work.append(
                    asyncio.create_task(
                        self._typed(request, item, record.get("_media_payload"))
                    )
                )
            outputs: list[Any] = await asyncio.wait_for(
                asyncio.gather(*work), timeout=max(0, deadline - loop.time())
            )
            predictions: dict[str, dict[str, Any]] = (
                outputs[-1] if item is not None else {}
            )
            for name, value in outputs[: len(tasks)]:
                predictions[name] = value
```

The split follows field semantics directly:

| Field types | Execution path | Response metadata |
|---|---|---|
| `text`, `number`, `boolean`, `enum`, `object`, `source_only` fields, and `list` items | **Path A:** Parallel constrained AR slots (`ar.py`, `text_ar.py`) | `value`, `valid`, `complete`, `confidence`, `p_null`, `span` (or `spans`), `decoder` |
| `date`, `time`, `datetime`, `duration`, `compute` | **Path B:** Single-pass `ClairicHead` (`model.py`, `readout.py`) | `value`, `guess`, `confidence`, `p_null` |
| `estimate`, `forecast` | **Path B:** Single-pass `ClairicHead` 256-bin distributional head | `value`, `mean`, `median`, `p10`, `p90`, `p_below`, `p_above`, optional 99 quantiles |

```text
Request (state + images/PDFs + fields)
   │
   ├──► Path A: Parallel Constrained Slots (text, number, boolean, enum, object, lists)
   │      • Shared cached document/image prefix (_ar_prefix)
   │      • One short slot per field, batched concurrently at temperature=0
   │      • xgrammar JSON Schema logits mask per slot
   │      • Step-0 logprob probe on "null" -> p_null + full-sequence confidence
   │      • Grounding back to state char spans + null/identifier/sum repair passes
   │
   └──► Path B: Single-Pass ClairicHead (compute, date/time/duration, estimate, forecast)
          • 2-layer TransformerDecoderLayer evidence router (route_width=1024)
          • Linear null head -> p_null
          • Bilinear span pointer + BIO tagger + number_pointer copy head
          • Lexical factored readout (sign + exponent + 12 digits; Y/M/D; H/M/S)
          • 256-bin histogram + offsets + overflow + lexical blend -> CDF quantiles
```

Both paths share the same underlying Qwen weights (`Qwen3.8-27B` or `Qwen3.5-9B`). The difference is strictly how answers are read out of the backbone.

## Path A: Parallel constrained slots and step-zero p_null

<details class="tldr">
<summary>TL;DR</summary>

Instead of generating one big JSON blob sequentially, Clairic turns each extraction field into its own tiny prompt sharing the cached document prefix. Grammar masks lock every token to valid JSON, and probing the null token on step zero yields p_null for free.

</details>

Standard structured-output prompting asks a model to write one JSON object containing every field in order. Field 12 waits for fields 1 through 11 to finish decoding, and one early formatting slip can cascade through the rest of the object.

Clairic replaces that with [parallel slot decoding](../glossary/#parallel-slot-decoding). In `ar.py`, every `text`, `number`, `boolean`, `enum`, `object`, and expanded list element gets its own minimal JSON Schema and short field instruction. All slots share the same document and image prefix (`_ar_prefix`) in the KV cache, advance concurrently as one batch at `temperature=0`, and stop at `<|im_end|>`.

```python src="https://huggingface.co/Cloudflare/clairic/blob/2c161be5cc71bacd6605b99a8c07547e58cfa434/clairic_runtime/text_ar.py#L29-L69"
    false_id = self.tokenizer.convert_tokens_to_ids("false") if row_gates else None
    score_ids = [self.tokenizer.convert_tokens_to_ids("null")]
    if false_id is not None:
        score_ids.append(false_id)
    results = await text_list_completion.generate(
        self.engine,
        record,
        tasks,
        eos,
        self.tokenizer,
        # ...
        return_logprob=True,
        logprob_start_len=-1,
        token_ids_logprob=score_ids,
        sampling_params=[
            {
                "temperature": 0,
                "max_new_tokens": image_rows.output_limit(
                    record, name, len(ids), self.settings.max_length
                )
                if image_rows.is_inventory(record["fields"][name])
                else record.get("_ar_max_output_tokens", MAX_OUTPUT_TOKENS),
                "stop_token_ids": [eos],
                **(
                    record["_ar_constraints"][name]
                    if name in record.get("_ar_constraints", {})
                    else {"json_schema": json.dumps(ar.schema(record["fields"][name]))}
                ),
                "skip_special_tokens": False,
            }
            for (name, ids, _) in tasks
        ],
    )
```

Three engineering details make this path dependable in production:

1. **Grammar constraints via [xgrammar](../glossary/#xgrammar):** Each slot's `json_schema` masks illegal tokens at every step, enforcing string length bounds, regex patterns, numeric min/max, integer constraints, and enum membership.
2. **Independent `p_null` measurement:** By passing `token_ids_logprob=[id("null")]`, the runtime records the probability assigned to `null` at the first output position alongside the full-sequence log-probability (`confidence`). Even when the model emits a value, you still see how strongly it considered abstaining.
3. **Grounding and targeted repair:** After decoding, `grounding` maps extracted text back to exact `[start, end]` character offsets in `state` (emitting `null` spans for ambiguous or image-only matches), `printed_numbers` normalizes US versus European decimal/thousands conventions, and `RECOVER_NULLS` retries suspected false-null scalars with a stricter literal-copy prompt.

## Path B: Single-pass ClairicHead

<details class="tldr">
<summary>TL;DR</summary>

For dates, computed numbers, estimates, and forecasts, Clairic skips decoding altogether. A specialized neural head routes document evidence into each field and reads out digits, pointer spans, or 256-bin probability histograms in one pass.

</details>

Inside `clairic_runtime/model.py`, `ClairicHead` reads directly from the backbone's final hidden states. Its configuration (`clair_head_config.json`) is shared across `clairic` and `clairic-flash` (`bins=256`, `pointer_width=256`, `route_width=1024`, `route_layers=2`, `route_heads=8`, `slot_rank=32`, `readout="lexical"`), changing only `hidden_size` (`5120` versus `4096`).

First, `route()` projects every field's query position plus a learned `kind_embedding` into width `1024` and runs two `TransformerDecoderLayer` blocks attending over all document token hidden states. A learned gate (`sigmoid(route_gate)`) adds the routed evidence back into the field state. From that enriched state, four specialized heads fire in parallel:

- **Null probability (`self.null`):** A single linear projection produces the `p_null` logit for every field.
- **Span pointers, BIO taggers, and `number_pointer`:** Bilinear start/end pointer attention (`span_query @ span_key`, width `256`) scores candidate text spans up to `MAX_SPAN=64` tokens with a learned `length_bias` and `span_trim` boundary refiner. A separate BIO tagger (`O`, `B`, `I`) handles list spans, and `copy_query`/`copy_gate` lets numeric fields copy literal printed numerals straight from the source.
- **Lexical factored digit, date, and time heads:** Rather than treating numbers as a giant regression output, `ClairicHead` decomposes every number into **sign (2 classes)**, **exponent (-12 to +15)**, **12 mantissa digits (0 to 9)**, and optional 3-digit `number_groups` (1,000 classes). Dates decompose into 4 year digits, 12 months, and 31 days; times decompose into 24 hours, 60 minutes, and 60 seconds. Each digit, month, and sign slot starts from cosine similarity against the backbone's own `output_embeddings` for `"0"`..`"9"`, month words, and signs, refined by low-rank slot matrices (`slot_rank=32`) and routed residuals.

```python src="https://huggingface.co/Cloudflare/clairic/blob/2c161be5cc71bacd6605b99a8c07547e58cfa434/clairic_runtime/model.py#L1247-L1273"
    def typed_logits(
        self, raw: torch.Tensor, routed: torch.Tensor
    ) -> tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
        count = raw.shape[0]
        scale = self.lexical_scale.clamp(max=math.log(100.0)).exp()
        unit = functional.normalize(raw, dim=-1)
        down = self.slot_down(raw).view(count, DIGIT_SLOTS + 2, self.slot_rank)
        digit_prior = (
            unit @ functional.normalize(self.digit_rows, dim=-1).t()
        ).unsqueeze(1)
        month_prior = unit @ functional.normalize(self.month_rows, dim=-1).t()
        sign_prior = unit @ functional.normalize(self.sign_rows, dim=-1).t()
        residual = torch.sigmoid(self.residual_gate) * self.slot_residual(routed)
        (digit_residual, month_residual, sign_residual) = residual.split(
            (DIGIT_SLOTS * 10, 12, 2), dim=-1
        )
        return (
            scale[0] * digit_prior
            + torch.einsum("nsr,srd->nsd", down[:, :DIGIT_SLOTS], self.slot_up)
            + digit_residual.view(count, DIGIT_SLOTS, 10),
            scale[1] * month_prior
            + down[:, DIGIT_SLOTS] @ self.month_up
            + month_residual,
            scale[2] * sign_prior
            + down[:, DIGIT_SLOTS + 1] @ self.sign_up
            + sign_residual,
        )
```

- **256-bin `estimate` and `forecast` distributions:** For uncertain quantities bounded by `[min, max]`, `ClairicHead` predicts logits over **256 bins** (`self.bins`), within-bin sub-offsets (`self.offset`), and out-of-range tail probabilities (`self.overflow`, giving `p_below` and `p_above`). When `estimate_lexical` is enabled (true on both released models), it also projects a temperature-scaled lexical numeric distribution onto those same 256 bin edges and blends the two via `estimate_gate`.

```python src="https://huggingface.co/Cloudflare/clairic/blob/2c161be5cc71bacd6605b99a8c07547e58cfa434/clairic_runtime/model.py#L1489-L1513"
            if views["estimate_rows"].shape[0]:
                estimate_rows = views["estimate_rows"]
                estimate_states = field_states[estimate_rows]
                output["estimate"] = self.bins(estimate_states)
                output["estimate_offset"] = self.offset(estimate_states)
                output["estimate_overflow"] = self.overflow(estimate_states)
                if self.estimate_lexical:
                    number_logits = self.typed_outputs(
                        field_raw[estimate_rows],
                        estimate_states,
                        field_routed[estimate_rows],
                    )["number"]
                    output["estimate_number_raw"] = apply_prefix(
                        number_logits, views, "estimate"
                    )
                    output["estimate_number"] = apply_prefix(
                        temper_number(
                            number_logits, self.estimate_spread(estimate_states)
                        ),
                        views,
                        "estimate",
                    )
                    output["estimate_gate"] = self.estimate_gate(
                        estimate_states
                    ).squeeze(-1)
```

Integrating the resulting discrete CDF yields `mean`, `median`, `p10`, `p90`, and (when `options.include_quantiles` is `true`) all 99 percentiles. A `forecast` field repeats this exact mechanism across up to 64 future horizon steps.

## Passes, image scaling, and billing traps

<details class="tldr">
<summary>TL;DR</summary>

Clairic charges zero for output tokens, yet two billing details can still surprise you. Each text field runs in its own pass that re-bills the full state and images, and Clairic never downscales large images the way Clef does.

</details>

Reading the [Cloudflare Workers AI Clairic reference](https://developers.cloudflare.com/workers-ai/models/clairic/) alongside the runtime reveals three practical rules that directly affect cost and latency:

1. **Watch `usage.passes`:** On Workers AI, Clairic answers each `text` field in its own pass while grouping other fields into shared passes (splitting further if they exceed the context window). Every pass includes the full `state` and every attached image or PDF page, and bills their input tokens once per pass. Asking for 10 separate `text` fields on a 10-page PDF multiplies your input token bill across those passes. Combine related attributes into an `object` field or use typed fields (`date`, `number`, `enum`, `boolean`) when you do not need separate `text` spans.
2. **Downscale images before sending them to Clairic:** Clef caps every image at roughly 1 megapixel (1,024 tokens). Clairic **does not scale down larger images**. It rounds each side to a multiple of 32 pixels and charges `(width / 32) * (height / 32) + 2` tokens. A raw 4032x3024 phone photo turns into roughly 12,000 tokens per image, repeated on every pass. Resize receipts and scanned pages to legible dimensions (for example 1024 to 1536 px on the long edge) before encoding them to base64.
3. **Never assume `value: null` means the field broke, or vice versa:** Inspect `p_null`, `confidence`, and `truncated`. On Clairic, `truncated: true` means a generated scalar or list was invalid or incomplete, not that the input was clipped (Clairic rejects oversized prompts over 65,273 tokens rather than silently truncating input).

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Send one multi-field invoice request to Clairic on Workers AI and inspect how generated fields, typed fields, missing fields, and estimates report different metadata.

</details>

1. **Compare Path A and Path B metadata in one response:** Call `@cf/cloudflare/clairic-flash` with the invoice example in [Getting started on Cloudflare Workers AI](../workers-ai/) (`invoice_number` as `text`, `due_date` as `date`, `po_number` as a missing `text` field, and `days_to_pay` as `estimate`). Verify that `po_number` returns `value: null` with `p_null` near `1.0`, while `days_to_pay` returns `median`, `p10`, and `p90`.
2. **Measure `usage.passes`:** Add three more `text` fields to the same request and compare `usage.passes` and `usage.input_tokens` before and after. Then group those three text fields inside one `object` field and check the token count again.
