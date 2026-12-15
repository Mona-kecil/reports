---
summary: Step-by-step setup to call Clef, Clef-flash, Clef-2, Clef-omni, Clairic, and Clairic-flash on Cloudflare Workers AI with env.AI.run, REST curl, media limits, and safe response checks.
---

Running Clef and Clairic on Cloudflare Workers AI requires no GPU provisioning, no SGLang cluster, and no API key management inside your Worker. You declare an `AI` binding, call `env.AI.run()` with one of the six `@cf/cloudflare/*` model IDs, and handle typed JSON responses directly in TypeScript.

This chapter walks through creating a Worker with an `AI` binding, calling Clef and Clairic from both Workers and `curl`, staying within media and token limits, and wiring safe application guardrails around probabilities and [p_null](../glossary/#null-probability).

## Scaffold a Worker and add the AI binding

<details class="tldr">
<summary>TL;DR</summary>

Create a Worker with the Cloudflare CLI or Wrangler, add an AI binding, and remember that local dev runs Workers AI on Cloudflare's network and bills your account.

</details>

Cloudflare's [Workers Bindings quickstart](https://developers.cloudflare.com/workers-ai/get-started/workers-wrangler/) supports both the newer Cloudflare CLI (`cf`) and Wrangler. Pick whichever matches your repository.

```sh
# Option 1: Cloudflare CLI (recommended for new projects)
cf init systemone-demo
cd systemone-demo

# Option 2: Wrangler / create-cloudflare
npm create cloudflare@latest -- systemone-demo
cd systemone-demo
```

Attach a [Workers AI binding](../glossary/#workers-ai-binding) to expose `env.AI` inside your Worker handler. In a Wrangler project, add the `ai` block to `wrangler.jsonc`.

```jsonc src="https://developers.cloudflare.com/workers-ai/get-started/workers-wrangler/"
{
	"ai": {
		"binding": "AI"
	}
}
```

In a `cf` project, declare `bindings.ai` inside `cloudflare.config.ts`.

```ts src="https://developers.cloudflare.com/workers-ai/get-started/workers-wrangler/"
import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
worker: {
	name: "hello-ai",
	entrypoint,
	// Set this to today's date
	compatibilityDate: "2026-12-15",
	env: {
		AI: bindings.ai({ dev: { remote: true } }),
	},
},
});
```

Two practical rules apply during local development:

- **Local dev hits Cloudflare's GPUs.** Workers AI has no local CPU simulator. Both `cf dev` and `npx wrangler dev` proxy `env.AI.run()` to Cloudflare's network and incur normal account usage charges.
- **Deploy with one command.** Authenticate once (`cf auth login` or `npx wrangler login`) and publish with `cf deploy` or `npx wrangler deploy`.

## Calling Clef decision models on Workers AI

<details class="tldr">
<summary>TL;DR</summary>

Call env.AI.run with a Clef model ID, a state, and 1 to 64 typed questions. Always include the matching model selector inside the request body as well.

</details>

All four Clef models share the same request contract on Workers AI. One requirement in the [Clef 2 model reference](https://developers.cloudflare.com/workers-ai/models/clef-2/) is easy to miss. You must pass the `model` selector **inside the payload** (`"clef"`, `"clef-flash"`, `"clef-2"`, or `"clef-omni"`) in addition to the `@cf/cloudflare/*` first argument to `env.AI.run()`.

```ts src="https://developers.cloudflare.com/workers-ai/models/clef-2/"
export interface Env {
	AI: Ai;
}

export default {
	async fetch(request, env): Promise<Response> {
		const response = await env.AI.run("@cf/cloudflare/clef-2", {
			model: "clef-2",
			state: "Checkout has been failing for every customer for the last hour.",
			questions: {
				urgent: {
					type: "noul",
					instructions: "Is this support request urgent?",
				},
				team: {
					type: "choice",
					instructions: "Which team should handle this request?",
					criteria: {
						billing: "Payments, invoices, and refunds",
						technical: "Outages, errors, and configuration",
						sales: "Plans and upgrades",
					},
				},
				severity: {
					type: "score",
					instructions: "How severe is the customer impact?",
					criteria: ["No impact", "Minor", "Major", "Critical"],
				},
			},
		});

		return Response.json(response);
	},
} satisfies ExportedHandler<Env>;
```

To test the exact same schema from outside Cloudflare without deploying a Worker, call the Workers AI REST API with an API token carrying Workers AI Read/Write permissions.

```sh
curl "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/ai/run/@cf/cloudflare/clef-flash" \
  -X POST \
  -H "Authorization: Bearer $CLOUDFLARE_AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "clef-flash",
    "state": "Checkout has been failing for every customer for the last hour.",
    "questions": {
      "urgent": { "type": "noul", "instructions": "Is this support request urgent?" },
      "team": {
        "type": "choice",
        "instructions": "Which team should handle this request?",
        "criteria": {
          "billing": "Payments, invoices, and refunds",
          "technical": "Outages, errors, and configuration",
          "sales": "Plans and upgrades"
        }
      },
      "severity": {
        "type": "score",
        "instructions": "How severe is the customer impact?",
        "criteria": ["No impact", "Minor", "Major", "Critical"]
      }
    }
  }'
```

Switching between the four Clef models requires changing only the model ID and the `model` selector string:

- Use `@cf/cloudflare/clef-flash` (`model: "clef-flash"`, $0.038 / M input tokens, 24,576 context) for fast, high-volume triage and pre-filters.
- Use `@cf/cloudflare/clef-2` (`model: "clef-2"`, $0.24 / M input tokens, 65,536 context, up to 32 images) as the default choice for harder text or multi-image decisions.
- Use `@cf/cloudflare/clef-omni` (`model: "clef-omni"`, $0.15 / M input tokens, 64,000 context) whenever the state includes `audio` or `videos`.

## Calling Clairic extraction models on Workers AI

<details class="tldr">
<summary>TL;DR</summary>

Send a state plus a fields map to Clairic or Clairic-flash to extract spans, compute dates and totals, detect missing values with p_null, and generate bounded estimates or forecasts in one call.

</details>

Clairic uses `fields` instead of `questions`. Each field declares a type (`text`, `number`, `date`, `time`, `datetime`, `duration`, `boolean`, `enum`, `object`, `list`, `compute`, `estimate`, or `forecast`) plus optional constraints like `decimals`, `unit`, `min`, `max`, `step`, `source_only`, or `knowledge`.

```ts src="https://developers.cloudflare.com/workers-ai/models/clairic/"
export interface Env {
	AI: Ai;
}

export default {
	async fetch(request, env): Promise<Response> {
		const response = await env.AI.run("@cf/cloudflare/clairic", {
			model: "clairic",
			state: "Invoice INV-2291 from Northwind Supply, issued 2026-09-02, net 30. 4 pallets at $250.00 each, shipping $80.00. Contact: Dana Ruiz, Priya Shah.",
			fields: {
				invoice_number: { type: "text" },
				due_date: {
					type: "date",
					instructions: "Issue date plus the net payment days",
				},
				total: {
					type: "number",
					decimals: 2,
					unit: "USD",
					instructions: "Amount due including shipping",
				},
				contacts: { type: "list", items: "text" },
				po_number: { type: "text", instructions: "Purchase order number" },
				days_to_pay: {
					type: "estimate",
					min: 0,
					max: 120,
					step: 1,
					instructions: "Days after issue until this invoice is paid",
				},
			},
		});

		return Response.json(response);
	},
} satisfies ExportedHandler<Env>;
```

The response returned by [Cloudflare's Clairic reference](https://developers.cloudflare.com/workers-ai/models/clairic/) shows all four output shapes side by side: grounded text spans, computed numbers and dates, a clean `null` when a field is absent (`po_number` with `p_null: 1`), and an `estimate` distribution with `median`, `p10`, `p90`, and tail probabilities.

```json src="https://developers.cloudflare.com/workers-ai/models/clairic/"
{
  "model": "clairic",
  "answers": {
    "invoice_number": {"type": "text", "p_null": 3.8e-10, "span": [8, 16], "guess": "INV-2291", "confidence": 1, "value": "INV-2291"},
    "due_date": {"type": "date", "p_null": 1.9e-08, "guess": "2026-10-02", "confidence": 0.9999, "value": "2026-10-02"},
    "total": {"type": "number", "p_null": 2.3e-08, "guess": 1080, "confidence": 0.9999, "value": 1080},
    "contacts": {"type": "list", "value": ["Dana Ruiz", "Priya Shah"], "spans": [[120, 129], [131, 141]], "confidence": 0.9999},
    "po_number": {"type": "text", "p_null": 1, "span": [8, 16], "guess": "INV-2291", "confidence": 0.9995, "value": null},
    "days_to_pay": {"type": "estimate", "value": 30, "mean": 29.535, "median": 30, "p10": 21, "p90": 38, "p_below": 5.9e-06, "p_above": 1.2e-05}
  },
  "truncated": false,
  "usage": {"state_tokens": 61, "image_tokens": 0, "schema_tokens": 472, "input_tokens": 655, "output_tokens": 0, "passes": 3}
}
```

Pass `model: "clairic-flash"` to `@cf/cloudflare/clairic-flash` to drop input pricing from $0.24 to $0.10 per million tokens. Set `reference_date: "2026-12-15"` whenever documents contain relative dates like `"next Friday"` or `"Nov 4"` without a year, and pass `options: { include_quantiles: true }` when you want the full 99-percentile distribution for `estimate` or `forecast` fields.

## Media payloads, token budgets, and limits

<details class="tldr">
<summary>TL;DR</summary>

Never pass remote media URLs. Embed images, audio, videos, and PDFs as base64, respect each model's size cap, and resize large photos before sending them to Clairic.

</details>

Every Clef and Clairic Workers AI endpoint rejects remote media URLs for security and determinism. Convert uploaded files or R2 objects to embedded base64 data URLs (`data:image/png;base64,...`, `data:application/pdf;base64,...`) inside your Worker before calling `env.AI.run()`.

| Model | Images | Audio / video | PDFs | Media token billing |
|---|---|---|---|---|
| `clef` / `clef-flash` | Up to 4 (4 MiB & 16 MP each, 8 MiB decoded; 13 MiB body) | Not supported on Workers AI | Not supported | Images capped at ~1 MP / 1,024 tokens each (`32x32` patches + 3 markers) |
| `clef-2` | Up to 32 (16 MiB total decoded) | Not supported on Workers AI | Not supported | Same 1,024-token cap per image |
| `clef-omni` | Up to 4 (4 MiB & 16 MP each, 8 MiB decoded) | Up to 4 audio clips (8 MiB, 300s) and 2 videos (16 MiB, 60s; 16 MiB combined) | Not supported | Audio ~780 tok/min; video up to ~15,400 tok/min (+ ~780 tok/min with sound) |
| `clairic` / `clairic-flash` | Up to 32 images + PDF pages combined (4 MiB each; 16 MiB body) | Not supported | Up to 32 (unencrypted PDFs, 4 MiB each) | **No downscaling** on large images (`32x32` patches + 2 markers), billed once per pass (`usage.passes`) |

Watch two edge cases when budgeting requests:

- **Truncation differs between Clef and Clairic.** If a Clef request exceeds the context window and the questions plus media still fit, Clef truncates the text `state`. Clairic never truncates `state`; any single prompt exceeding 65,273 input tokens is rejected with an error, and `truncated: true` in a Clairic response instead flags an incomplete or invalid generated answer.
- **Media order and video soundtracks.** In `clef-omni`, a video's audio track is heard alongside its 2 fps frames only when every video in that request has an audio track. Mix silent clips and clips with sound in separate calls if soundtrack cues matter.

## Safe production patterns in Worker code

<details class="tldr">
<summary>TL;DR</summary>

Typed output guarantees shape, never truth. Gate automated actions on calibrated thresholds, inspect full score distributions, and chain Clairic, Clef, and a chat model in sequence only when each step earns its cost.

</details>

A schema-constrained response eliminates JSON parse crashes, yet the model can still pick the wrong category or misread a blurred receipt. Apply four rules before connecting System One answers to database writes or external webhooks:

1. **Threshold on your own labeled cohort.** Calibration holds across a dataset, not as a guarantee on a single row. Pick acceptance thresholds (`p_null < 0.1`, `confidence >= 0.85`, or `noul >= 0.9`) against a small labeled eval set from your own traffic, and send borderline cases (`noul` between `0.3` and `0.7`) to a human review queue.
2. **Check `probabilities` on `score` questions.** Never trigger an automated escalation solely on `answers.severity.score >= 1.5` without checking whether probability mass is concentrated or split across opposite ends of the rubric.
3. **Never multiply probabilities across questions blindly.** Because Clef's joint schema head runs self-attention across all questions in a request, two questions in the same call are not statistically independent. Combine them through explicit business rules or a dedicated joint question rather than `p(A) * p(B)`.
4. **Compose the three tiers cleanly.** Run Clairic first to extract structured facts from raw documents or images, pass those clean facts plus your policy text into Clef to pick the routing action, and call a generative model only when a human needs a written reply or explanation.

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Stand up a minimal Workers AI endpoint that extracts fields from an invoice with Clairic-flash, routes it with Clef-flash, and refuses to auto-approve uncertain rows.

</details>

1. **Run your first Workers AI call locally:** Create a starter Worker with `cf init systemone-demo` (or `npm create cloudflare@latest -- systemone-demo`), add the `AI` binding shown above, paste the `@cf/cloudflare/clef-2` handler into `src/index.ts`, run `cf dev` (or `npx wrangler dev`), and hit the local URL with `curl` to confirm `answers.urgent`, `answers.team`, and `answers.severity` return JSON with `usage.output_tokens: 0`.
2. **Chain Clairic-flash into Clef-flash:** In `src/index.ts`, call `@cf/cloudflare/clairic-flash` first on a pasted invoice string to extract `total`, `due_date`, and `po_number`. Pass the extracted values (plus `po_number.p_null`) as `state` into `@cf/cloudflare/clef-flash` with a `choice` question (`auto_approve`, `manual_review`, `reject`). Add a deterministic TypeScript guard that forces `manual_review` whenever `po_number.value === null` or `routing.confidence < 0.85`, then verify both a complete invoice and a missing-PO invoice hit the expected branch.
