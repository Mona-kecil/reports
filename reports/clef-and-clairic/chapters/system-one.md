---
summary: Why Cloudflare splits AI workloads into decision, extraction, and generative models, what each of the six Clef and Clairic models offers, and where deterministic code still wins.
---

Most production AI calls do not need a chatbot. They classify a ticket, route an invoice, check whether a screenshot shows an error, or pull three fields out of a receipt. Running a general language model for those jobs means paying for autoregressive text generation, enforcing JSON syntax on the way out, and still getting no calibrated probability for how sure the model is.

Cloudflare's [System One](../glossary/#system-one) models, **Clef** and **Clairic**, replace that chat loop with task-specific readouts on top of open-weight Qwen backbones. This chapter maps the six released models, explains how they split work from conventional language models, and compares them directly against deterministic parsers and heuristics in `Mona-kecil/fud`.

## Three jobs, three model classes

<details class="tldr">
<summary>TL;DR</summary>

Split AI pipelines into three buckets. Use Clef when the answer belongs to a fixed list, Clairic when you need typed values or forecasts from messy input, and a chat model only when you genuinely need written prose.

</details>

Cloudflare's [Decision models](https://developers.cloudflare.com/workers-ai/concepts/decision-models/) and [Extraction models](https://developers.cloudflare.com/workers-ai/concepts/extraction-models/) guides organize application AI into three distinct roles. Choosing the wrong role creates extra latency, fragile parsing, or unnecessary token spend.

| Model class | Question it answers | Output shape | Invoice example |
|---|---|---|---|
| **Decision** (`clef*`) | Which known option applies, or where does this sit on a rubric? | Calibrated probabilities per option or level, zero text tokens | Route to `auto_approve`, `manual_review`, or `reject`; score risk `0` to `2` |
| **Extraction** (`clairic*`) | What value appears here, can be computed, or is likely next? | Typed scalars, lists, `p_null`, source spans, or quantile intervals | Extract `total` and `due_date`, compute overdue days, estimate payment date |
| **Generative** (chat LLM) | What should I write for a human? | Free-form text or code | Summarize discrepancies across an invoice, purchase order, and receipt |

One boundary sits even earlier than all three. If a rule is exact and deterministic, write it in plain application code. Comparing `total > 1000` or checking whether `due_date < today` belongs in TypeScript, never in a neural network.

## The six models side by side

<details class="tldr">
<summary>TL;DR</summary>

All six models are open-weight Qwen backbones released under Apache 2.0 and hosted on Workers AI with zero output token fees. Clef handles fixed choices in four flavors, while Clairic handles open extraction and forecasting in two sizes.

</details>

Every model in the lineup is released under the Apache 2.0 license on Hugging Face and hosted on Cloudflare Workers AI with zero data retention and zero output token billing. The pricing and limits below come directly from the Cloudflare Workers AI model references and the Hugging Face model cards pinned as of December 2026.

| Model (Workers AI ID) | Backbone | Active / total params | Workers AI context | Modalities on Workers AI | Workers AI input price |
|---|---|---|---|---|---|
| [`@cf/cloudflare/clef`](https://developers.cloudflare.com/workers-ai/models/clef/) | [`Qwen/Qwen3.8-27B`](https://huggingface.co/Cloudflare/clef) | 27B dense | 65,536 | Text, JSON, up to 4 images | $0.24 / M tokens |
| [`@cf/cloudflare/clef-flash`](https://developers.cloudflare.com/workers-ai/models/clef-flash/) | [`Qwen/Qwen3.5-9B`](https://huggingface.co/Cloudflare/clef-flash) | 9B dense | 24,576 | Text, JSON, up to 4 images | $0.038 / M tokens |
| [`@cf/cloudflare/clef-2`](https://developers.cloudflare.com/workers-ai/models/clef-2/) | [`Qwen/Qwen4-35B-A3B`](https://huggingface.co/Cloudflare/clef-2) | ~3B / 35B MoE | 65,536 | Text, JSON, up to 32 images | $0.24 / M tokens |
| [`@cf/cloudflare/clef-omni`](https://developers.cloudflare.com/workers-ai/models/clef-omni/) | [`Qwen/Qwen3-Omni-30B-A3B-Instruct`](https://huggingface.co/Cloudflare/clef-omni) | ~3B / 30B MoE | 64,000 | Text, JSON, 4 images, 4 audio clips, 2 videos | $0.15 / M tokens |
| [`@cf/cloudflare/clairic`](https://developers.cloudflare.com/workers-ai/models/clairic/) | [`Qwen/Qwen3.8-27B`](https://huggingface.co/Cloudflare/clairic) | 27B dense | 65,536 | Text, JSON, up to 32 images + PDF pages | $0.24 / M tokens |
| [`@cf/cloudflare/clairic-flash`](https://developers.cloudflare.com/workers-ai/models/clairic-flash/) | [`Qwen/Qwen3.5-9B`](https://huggingface.co/Cloudflare/clairic-flash) | 9B dense | 65,536 | Text, JSON, up to 32 images + PDF pages | $0.10 / M tokens |

Two operational differences stand out right away. First, `clef-2` costs the same $0.24 per million input tokens as the original `clef` while raising the Workers AI image cap from 4 images to 32 and switching to a sparse mixture-of-experts backbone. Second, `clef-flash` drops the price more than sixfold to $0.038 per million input tokens, with a shorter 24,576-token window.

Media support also differs slightly between self-hosting and Workers AI. On Hugging Face, `clef`, `clef-flash`, and `clef-2` accept video frame arrays in Python, whereas on Workers AI only `@cf/cloudflare/clef-omni` accepts `audio` and `videos` payloads. Conversely, the local Hugging Face README for `clairic` mentions a four-image default limit, while the Workers AI endpoint accepts up to 32 images and rendered PDF pages combined.

## Why skipping token generation changes latency and reliability

<details class="tldr">
<summary>TL;DR</summary>

Generating text one token at a time makes latency grow with answer size and invites formatting bugs. Reading decisions straight out of hidden states makes a 64-question call finish in one prefill pass.

</details>

A standard language model spends most of its wall-clock time in the decode phase. Reading the prompt happens in parallel across GPU cores during prefill, and then each output token requires loading all active model weights from memory again. When you ask a chat model to fill out twenty classification fields as JSON, you pay for dozens or hundreds of sequential weight reads just to print braces, keys, quotes, and option names.

Clef eliminates the decode loop entirely. It runs a [prefill-only pass](../glossary/#prefill-only-pass) over the input state and all question definitions, then runs a small [joint schema head](../glossary/#joint-schema-head) over the final hidden states to emit every option's logit simultaneously. In Cloudflare's published [Decision Index](https://huggingface.co/Cloudflare/clef) benchmark table, `clef-flash` recorded a 38.8 ms median latency and `clef` recorded 209.3 ms across multi-question decision suites. Because the model never samples free text, malformed JSON and invented option labels are structurally impossible.

Clairic takes a more nuanced route. Open-ended strings, tables, and complex numbers are hard to read from a single fixed head without dropping accuracy, so Cloudflare paired Clairic's single-pass neural head with [parallel slot decoding](../glossary/#parallel-slot-decoding). Each extraction field decodes in its own short, grammar-constrained slot sharing the cached document prefix. You still avoid a monolithic sequential JSON pass, and you still get explicit `p_null` probabilities and character spans. See [Inside Clef's joint schema head](../inside-clef/) and [Inside Clairic's hybrid extractor](../inside-clairic/) for the exact tensor paths.

## Comparing System One against Fud

<details class="tldr">
<summary>TL;DR</summary>

Fud already handles known bank emails and familiar merchants with fast, zero-cost deterministic code. Clef and Clairic only earn their keep on the long tail where Fud returns unrecognized or null.

</details>

The owner's spending tracker [`Mona-kecil/fud`](https://github.com/Mona-kecil/fud) runs on Cloudflare Workers and D1, and it already solves both halves of the Clef and Clairic problem space without calling any AI model during ingestion. Looking at its actual code shows the exact boundary between deterministic rules and System One models.

For email extraction, `fud` maintains a registry of five hand-written parsers in [`domain/parsers.ts`](https://github.com/Mona-kecil/fud/blob/14d119e47201b47d83dbb4e6a78df817204017bd/domain/parsers.ts#L36-L87). Each parser matches a sender and extracts strict integer hundredths, ISO currency codes, counterparties, and timestamps. Anything outside those five senders falls straight through to `unrecognized`.

```ts src="https://github.com/Mona-kecil/fud/blob/14d119e47201b47d83dbb4e6a78df817204017bd/domain/parsers.ts#L36-L50"
export const registry: Parser[] = [
  bcaParser,
  bcaCashParser,
  klikbcaParser,
  grabParser,
  appleParser,
];

export function parseEmail(email: EmailPayload) {
  try {
    for (const parser of registry) {
      if (!parser.matchesSender(email.from)) continue;
      const output = parser.parse(email);
      if (!output) continue;
```

For payee categorization, [`domain/groups.ts`](https://github.com/Mona-kecil/fud/blob/14d119e47201b47d83dbb4e6a78df817204017bd/domain/groups.ts#L1-L21) defines 19 fixed spending groups (`food`, `groceries`, `transport`, through `other`). When a new payee arrives, [`suggestGroup`](https://github.com/Mona-kecil/fud/blob/14d119e47201b47d83dbb4e6a78df817204017bd/domain/groupSuggestion.ts#L133-L155) votes across previously categorized payees sharing a word, then checks a 16-category Indonesian and English keyword list, and returns `null` when nothing matches.

```ts src="https://github.com/Mona-kecil/fud/blob/14d119e47201b47d83dbb4e6a78df817204017bd/domain/groupSuggestion.ts#L133-L155"
export function suggestGroup(name: string, payees: ReadonlyMap<string, GroupId>): GroupId | null {
  if (payees.has(name)) return null;
  const words = matchingWords(name);
  const votes = new Map<GroupId, number>();
  for (const [other, group] of payees) {
    if (group === "own" || ![...matchingWords(other)].some((word) => words.has(word))) continue;
    votes.set(group, (votes.get(group) ?? 0) + 1);
  }
  const ranked = [...votes].sort((a, b) => b[1] - a[1]);
  if (ranked.length > 0 && (ranked.length === 1 || ranked[0][1] > ranked[1][1]))
    return ranked[0][0];

  let suggestion: GroupId | null = null;
  let first = Infinity;
  for (const { group, pattern } of keywordPatterns) {
    const match = pattern.exec(name);
    if (match && match.index < first) {
      suggestion = group;
      first = match.index;
    }
  }
  return suggestion;
}
```

What `fud` already does well is clear. Its five email parsers are exact, unit-tested, instant, and cost nothing per email. Its word-voting and keyword matcher resolve repeat Indonesian merchants with zero network hops and zero risk of hallucinated categories. Replacing those fast paths with Workers AI calls would make `fud` slower, costlier, and less predictable.

Where Clef and Clairic fit is strictly behind those deterministic gates:

- **Fallback payee classification with `@cf/cloudflare/clef-flash`:** When `suggestGroup` returns `null` for an opaque merchant name like an Indonesian PT entity, a single `choice` question over the 19 `groups` from `domain/groups.ts` returns a ranked probability distribution. You can pre-fill a suggestion only when `confidence >= 0.8` and still leave final approval to the user.
- **Fallback receipt parsing with `@cf/cloudflare/clairic-flash`:** When `parseEmail` returns `{ status: "unrecognized" }` for a one-off airline receipt or PDF invoice from an unsupported bank, Clairic can extract `amount`, `currency`, `counterparty`, and `occurredAt` with explicit `p_null` checks so missing fields stay `null` instead of corrupting the ledger.
- **When both are overkill:** As soon as a new bank represents steady weekly volume in `fud`, writing a 150-line deterministic parser in `domain/` beats paying per-email inference forever. Use Clairic to cover the long tail and to bootstrap test fixtures while deciding whether a new parser is worth maintaining.
