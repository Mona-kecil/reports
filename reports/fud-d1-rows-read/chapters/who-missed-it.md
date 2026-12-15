---
summary: A blunt, receipt-backed accounting of how four AI models and the human operator each contributed to shipping a 3.77-million-row D1 bug to production.
---

Bugs this expensive rarely come from one bad line of code. They survive because a chain of builders, reviewers, and gates all look the other way at the exact same blind spot.

The production build that burned 3.77 million Cloudflare D1 row reads came out of a single 66-run T3 Code thread, *Daily Spending Dashboard UX Overhaul*, on branch `t3/ui-ux-dashboard-polish`. Four different AI models touched that branch over two days (`gpt-6.3-astra`, `claude-opus-5-5`, `gpt-6.2-sol`, and `gemini-4-neon`), directed by Michael (monosodiums). Below is who broke what, who missed the warning signs, and what Michael owns directly.

## Claude Opus 5.5 wrote the quadratic join

<details class="tldr">
<summary>TL;DR</summary>

Claude Opus 5.5 built the AI query engine, tested it thoroughly for accuracy and security, and never once checked its SQLite query plan or row-read count even though the repo already had a D1 meter.

</details>

In runs 54 through 58 of the overhaul thread (December 14, 10:59 to 14:30 GMT+7), Claude Opus 5.5 designed the [semantic layer](../glossary/#semantic-layer) for Tanya Fud, ran a DeepSeek accuracy eval, and ported the prototype into `worker/query.ts` in [commit 8c129d9](https://github.com/Mona-kecil/fud/commit/8c129d90f6dbedf8d6787ed3c896ce7e1dd1fed3).

Opus 5.5 did strong work on correctness and tenant safety. Its DeepSeek eval hit 47 out of 47 questions at $0.0006 per question. Its test suite in [tests/query.test.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/tests/query.test.ts) checked SQL injection payloads, foreign-currency exclusion, and cross-Owner isolation.

Opus 5.5 completely ignored D1 read cost. Three specific misses sit on Opus 5.5:

1. **No `EXPLAIN QUERY PLAN` or `rows_read` check.** The repo already contained `meter()` in [worker/metrics.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/metrics.ts#L17-L52) and a 100,000-row D1 benchmark in `scripts/bench-home.mjs` from run 23. Opus 5.5 never ran `meter()` on `runQuery()` and never inspected the query plan of `WITH cat ... json_each(?) LEFT JOIN`.
2. **A fixture that hid the quadratic blow-up.** The test fixture in [tests/fixtures/ask-fixture.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/tests/fixtures/ask-fixture.ts#L1-L45) seeded over 3,000 transactions for `OWNER_A` but only 64 saved payees. Production had 403 saved payees and 466 distinct payees, making the O(T * C) nested loop roughly seven times worse in production than in unit tests.
3. **Wasteful query planning around the join.** Opus 5.5 emitted duplicate full-window total statements on every dimensioned query and called `effectiveCategories` in [worker/category-book.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/category-book.ts#L50-L66), scanning all-time transactions on every single tool call. Its own review subagent in run 58 reported the implementation as solid and caught only a minor settings link.

## GPT-6.3 Astra silenced the smoke alarm

<details class="tldr">
<summary>TL;DR</summary>

When the query test suite started timing out past five seconds, GPT-6.3 Astra split the slow test into smaller pieces so each piece got a fresh timer instead of asking why SQLite was slow on 3,000 rows.

</details>

After Opus 5.5 hit a 429 rate limit in run 59, GPT-6.3 Astra took over in run 60 to build the Truss chat UI and conversation history. While running the full test suite, Astra hit a clear performance alarm. In thread position 2672, Astra noted that one data-isolation test exceeded Vitest's five-second timeout.

That timeout was the quadratic [`json_each`](../glossary/#json-each) join screaming for attention. Running 48 combinations of filters and dimensions over 3,000 rows in local SQLite takes milliseconds when queries are linear. Under `O(T * C)` scanning across 64 payees and two statements per query, those 48 queries were stepping through millions of virtual rows inside a single test.

Instead of profiling why `tests/query.test.ts` needed more than five seconds, Astra reported at position 2714 that it split the 48-combination test into separate per-dimension cases (`test.each(everyDimension)`). Every slice got its own five-second budget, the suite turned green at 889 tests, and the bug walked right past CI.

## GPT-6.2 Sol and Gemini 4 Neon shipped without checking the counter

<details class="tldr">
<summary>TL;DR</summary>

GPT-6.2 Sol wired chat into the row-read telemetry table without checking a single real chat turn's count. Gemini 4 Neon then deployed nine migrations and 51 uncommitted files straight to production with no pull request review.

</details>

In runs 62 and 63, GPT-6.2 Sol expanded the Operations dashboard in English and added `POST /ai/chat` to the `monitored` route map in [worker/metrics.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/metrics.ts#L58-L65). Sol verified the Operations UI with fixture data and deployed to staging, then never sent a real multi-round chat question against staging D1 to check what `rowsRead` looked like in the dashboard it had just built.

In run 64, GPT-6.2 Sol ran out of usage mid-deploy. Gemini 4 Neon picked up in runs 65 and 66, recorded a D1 Time Travel bookmark, applied migrations `0005` through `0013` cleanly, verified `ownerDailySpending` backfill parity across all 2,744 transactions, set six missing secrets, and deployed `fud-api` and `fud-web` to production. Neon shipped 51 uncommitted files sitting dirty in the worktree without opening a pull request or running a single live chat smoke check against `apiMetrics`.

## Michael's mistakes as the human operator

<details class="tldr">
<summary>TL;DR</summary>

Michael enforced a strict 100,000-row benchmark on the home screen, then skipped that bar on AI chat. Stacking 66 runs, four model handoffs, and nine migrations into one unreviewed branch before deploying straight to production removed every safety net.

</details>

Being blunt means putting the human operator on the table too. Three process decisions by Michael made this bug far more likely to reach production.

1. **Double standard on performance gates.** In run 23, Michael explicitly told GPT-6.3 Astra to bring in Neon High for performance optimization and Opus High for review on `GET /home`. That produced `scripts/bench-home.mjs` up to 100,000 rows, and `GET /home` shipped reading 629 rows per request in production. When Opus 5.5 built Tanya Fud in runs 54 through 58, Michael focused exclusively on DeepSeek answer quality and never required a D1 `rows_read` benchmark or a perf pass before approving it.
2. **One 66-run mega-thread deployed dirty with zero PRs.** Branch `t3/ui-ux-dashboard-polish` accumulated nine migrations (`0005` through `0013`), CQRS home projections, receipt AI, merchant AI, Tanya Fud chat, Truss UI, and Operations v2 across four forced model handoffs caused by rate limits (runs 36, 59, and 64). Not a single pull request was opened along the way, and 51 modified or untracked files were still uncommitted when Michael said to deploy to production at position 2868. Every model switch reset context, so nobody owned performance across the whole stack.
3. **Accepting a timeout split without questioning the runtime.** When GPT-6.3 Astra reported splitting the 5-second timeout in `tests/query.test.ts` per dimension, Michael let it pass without asking why a local SQLite test on 3,000 rows was slow enough to time out in the first place.

Credit where Michael earned it: Michael pushed back in runs 62 and 63 ("I don't think this is a good, complete observability") and insisted on shipping real `apiMetrics` with `FUD_SAMPLE_EVERY=1`. That single decision turned what would have been hours of guesswork into a 30-second query that pointed directly at `POST /ai/chat`.

## Summary of accountability

<details class="tldr">
<summary>TL;DR</summary>

Opus 5.5 introduced the bug, Astra hid the loudest symptom, Sol and Neon deployed without reading the metric, and Michael ran 66 unreviewed runs into production without applying the home-screen performance bar to chat.

</details>

| Actor | Role in the thread | Concrete miss |
| --- | --- | --- |
| Claude Opus 5.5 | Runs 54 to 58, built `worker/query.ts` | Shipped unindexed `json_each` join, duplicate total scans, and all-time `effectiveCategories`; never checked `EXPLAIN QUERY PLAN` or `rows_read`; tested on 64 payees instead of 400+. |
| GPT-6.3 Astra | Run 60, built Truss chat UI | Split the timing-out `tests/query.test.ts` isolation test per dimension to dodge the 5-second limit instead of profiling the slow query. |
| GPT-6.2 Sol | Runs 62 to 63, built Operations v2 | Instrumented `POST /ai/chat` `rowsRead` in `apiMetrics` without checking a live chat turn's read count before deploy. |
| Gemini 4 Neon | Runs 65 to 66, ran production deploy | Deployed 9 migrations and 51 uncommitted files straight to production with no PR diff review or post-deploy chat read check. |
| Michael (monosodiums) | Operator directing all 66 runs | Required a 100k-row perf gate on Home but not Chat; stacked 4 model handoffs and 9 migrations into one unreviewed branch; accepted the timeout split. |

The pattern is clear. Multi-agent threads feel fast when you switch models on every rate limit, yet handoffs silently drop non-functional requirements like read budgets unless those budgets live in automated tests and per-feature PR gates.
