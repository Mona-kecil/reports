---
summary: How a frozen 2,800-transaction benchmark and seven disciplined iterations cut Tanya Fud's D1 row reads from 15,482,153 to 12,934 (-99.92%) with exact golden output parity.
---

Fixing a performance bug once is easy to get wrong if you guess from source code and stack untested edits. To push Tanya Fud's Cloudflare D1 reads as low as possible without changing a single rupiah of output, we ran a strict hillclimb in [PR #32](https://github.com/Mona-kecil/fud/pull/32): freeze one realistic benchmark first, make one architectural change per commit, verify exact [golden parity](../glossary/#golden-parity), and revert anything that fails to move the number.

Across seven iterations (six kept and one reverted), total D1 [`rows_read`](../glossary/#rows-read) across a six-turn chat session dropped from 15,482,153 to 12,934, a 99.916% reduction (1,197x fewer rows read).

## Freezing a realistic benchmark first

<details class="tldr">
<summary>TL;DR</summary>

Before editing a single line of application code, we built a reproducible benchmark matching production's 2,800 transactions and 466 payees. Every iteration ran five times and had to match the baseline JSON outputs down to the last rupiah.

</details>

The existing unit test fixture in [tests/fixtures/ask-fixture.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/tests/fixtures/ask-fixture.ts#L1-L45) had only 64 saved payees, which masked the severity of the quadratic join. So our first commit ([commit 037fa0a](https://github.com/Mona-kecil/fud/commit/037fa0a)) built [scripts/bench-chat-reads.mjs](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/scripts/bench-chat-reads.mjs) on local Miniflare D1 with all real migrations applied and a deterministic dataset matching production: 2,800 transactions across 14 months for one primary [Owner](../glossary/#owner), 466 distinct payees (403 saved including 4 `"own"` accounts, 30 auto-guessed via keywords, and 33 uncategorized), mixed IDR debits, refunds, incoming transfers, and USD rows, plus 400 transactions for a second Owner.

The harness runs a six-turn multi-round `askAgent` workload (`chatWorkload`, 15 total `query` tool calls covering every dimension, measure, filter, and comparison mode) alongside an easy single-query contrast (`contrastToday`, asking for today's spent total) and secondary endpoints (`home`, `dashboard`, `history`). Each benchmark runs one warmup followed by five measured iterations, asserts zero errors, and compares every query output against the saved baseline golden JSON.

On the deployed baseline at [commit 8c129d9](https://github.com/Mona-kecil/fud/commit/8c129d90f6dbedf8d6787ed3c896ce7e1dd1fed3), `chatWorkload` read 15,482,153 rows (range 15,482,153 to 15,482,153, 97 queries, 3,258 ms median) and `contrastToday` read 11,451 rows.

## The seven iterations and the H4 surprise

<details class="tldr">
<summary>TL;DR</summary>

Removing the JSON join cut reads by 99.42% on the first step. Trying a covering index in step four barely moved the needle, which uncovered the second hidden cost: SQLite temp B-trees doubled every remaining scan.

</details>

Every row below reports the median of five measured runs on [scripts/bench-chat-reads.mjs](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/scripts/bench-chat-reads.mjs) with zero errors and exact golden parity (`min` equaled `max` for every `rows_read` count).

| Step | Change | `chatWorkload` rows read | Delta vs base | `contrastToday` | Queries | Wall time | Verdict |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Base | Deployed `t3/ui-ux-dashboard-polish` | 15,482,153 | 0.00% | 11,451 | 97 | 3,258 ms | baseline |
| H1 | Drop `json_each` join and duplicate totals ([commit 213a684](https://github.com/Mona-kecil/fud/commit/213a684)) | 89,222 | -99.42% | 3,242 | 82 | 1,667 ms | kept |
| H2 | Replace `effectiveCategories` with `readCategories` ([commit b62dfa7](https://github.com/Mona-kecil/fud/commit/b62dfa7)) | 47,207 | -99.70% | 441 | 67 | 1,402 ms | kept |
| H3 | Cache category resolver per `askAgent` turn ([commit 92e28b8](https://github.com/Mona-kecil/fud/commit/92e28b8)) | 43,571 | -99.72% | 441 | 58 | 1,182 ms | kept |
| H4 | Partial covering index `transactions_idr_summary` | 43,410 | -99.72% | 441 | 58 | 974 ms | reverted |
| H5 | Remove SQL `GROUP BY` and `ORDER BY` temp B-trees ([commit b5a52f8](https://github.com/Mona-kecil/fud/commit/b5a52f8)) | 24,536 | -99.84% | 423 | 58 | 1,191 ms | kept |
| H6 | Request-local transaction window cache `QuerySession` ([commit d52f61d](https://github.com/Mona-kecil/fud/commit/d52f61d)) | 13,717 | -99.91% | 423 | 49 | 1,060 ms | kept |
| H7 | `payees_own` partial index and skip full category load ([commit 0940c4c](https://github.com/Mona-kecil/fud/commit/0940c4c)) | 12,934 | -99.92% | 24 | 52 | 890 ms | kept |

**H1 through H3 cleared the obvious multipliers.** Dropping the [`json_each`](../glossary/#json-each) join and computing totals from grouped rows in TypeScript cut reads 173.5x on the first commit. Replacing `effectiveCategories` with `readCategories` eliminated 15 full scans of all 2,800 transactions (42,000 rows saved), because `createGroupSuggester` in [domain/groupSuggestion.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/domain/groupSuggestion.ts#L159-L196) depends only on `payees`, `hints`, and each individual merchant name, never on all-time transaction rows. Caching that resolver per `askAgent` turn saved another 9 reads of the 403-row `payees` table.

**H4 failed on measurement and exposed the real limiter.** At 43,571 rows read, each 1,000-transaction query was still billing 2,000 rows. Our hypothesis was that SQLite was billing 1 row for the index entry plus 1 row for the table lookup, so we tested a partial [covering index](../glossary/#covering-index) (`transactions_idr_summary`). It saved only 161 rows (the ~1% USD rows excluded by `WHERE currency = 'IDR'`), so we reverted it.

Probing `EXPLAIN QUERY PLAN` with and without `GROUP BY` explained why:

```text
GROUP BY payeeKey:               rows_read = 2000  (SEARCH + USE TEMP B-TREE FOR GROUP BY)
ORDER BY amountMinor DESC:       rows_read = 2000  (SEARCH + USE TEMP B-TREE FOR ORDER BY)
RAW SELECT (no GROUP/ORDER BY):  rows_read = 1000  (SEARCH only)
```

D1 counts an index lookup plus its main-table fetch as one row read, then bills every row stepped back out of a [temp B-tree](../glossary/#temp-b-tree) as an extra row read. We confirmed the same 2x billing rule directly on live production D1 (`v3-prod`, HKG): a zero-table `GROUP BY` over 20 rows billed `rows_read: 40`, while the same 20 rows without `GROUP BY` billed `rows_read: 20`.

## Removing temp B-trees, caching windows, and indexing own accounts

<details class="tldr">
<summary>TL;DR</summary>

Moving grouping and sorting to TypeScript cut remaining reads in half. Caching fetched date ranges within one chat turn and adding a tiny partial index for own-account transfers dropped the workload below 13,000 rows.

</details>

**H5 eliminated SQL temp B-trees.** Instead of grouping or sorting by amount in SQL, `scan()` in [worker/query.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/query.ts#L558-L565) runs a single index range scan over `(userId, occurredAt)` and computes Jakarta calendar buckets, aggregates, and sorting in TypeScript.

```ts src="https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/query.ts#L558-L565"
// Grouping, sorting, and category filtering run in TypeScript so SQLite avoids temp B-tree scans that double D1 rows_read.
function scan(p: SqlFilter, w: Window): Statement {
  const { where, params } = buildSqlWhere(p, w);
  return {
    sql: `SELECT t.payeeKey AS payee_key, t.occurredAt AS occurred_at, t.direction AS direction, t.incoming AS incoming, t.amountMinor AS amount_minor FROM transactions t WHERE ${where.join(" AND ")}`,
    params,
  };
}
```

That single change dropped `chatWorkload` from 43,571 to 24,536 rows read (-43.7% in one step) with zero schema migrations.

**H6 reused overlapping windows inside one chat turn.** In a multi-round question, DeepSeek often queries `last_12_months` by month, then `last_12_months` by category, then `this_week` by day, then `last_365_days` by hour. `createQuerySession` in [worker/query.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/query.ts#L106-L157) keeps a request-local list of already-fetched half-open `[from, to)` intervals for one verified Owner and queries D1 only for the missing gaps.

```ts src="https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/query.ts#L142-L154"
  async function ensureCovered(windows: readonly Interval[]): Promise<void> {
    const work = pending.then(async () => {
      const gaps = normalizeIntervals(windows.flatMap((w) => subtractIntervals(w, covered)));
      if (gaps.length === 0) return;
      const batches = await db.batch<Raw>(
        gaps.map((g) => db.prepare(WINDOW_SCAN_SQL).bind(owner, g.from, g.to)),
      );
      for (const { results } of batches) rows.push(...results);
      covered = normalizeIntervals([...covered, ...gaps]);
    });
    pending = work.catch(() => {});
    return work;
  }
```

Inside `askAgent` in [worker/agent.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/agent.ts#L181-L237), one `QuerySession` lives strictly for that request (never in a module singleton), and `session.invalidateCategories()` clears cached categories immediately whenever `set_category` writes a change. H6 cut `chatWorkload` from 24,536 to 13,717 rows read (-44.1%). The heaviest turn (`t6_heavy_multiround`) dropped from 6,034,917 rows read at baseline to 2,892 rows read.

**H7 stopped reading 403 payees for non-category queries.** Queries without a `category` or `transaction` dimension and without a `category` filter only need to exclude `"own"` account transfers. Because automatic guesses in `domain/groupSuggestion.ts` never assign `"own"`, adding a one-line [partial index](../glossary/#partial-index) in [migrations/0014_payees_own_index.sql](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/migrations/0014_payees_own_index.sql#L1) lets `loadOwnResolver` read only the 4 `"own"` rows instead of all 403 payees.

```sql src="https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/migrations/0014_payees_own_index.sql#L1"
CREATE INDEX payees_own ON payees(userId, name) WHERE "group" = 'own';
```

H7 dropped `contrastToday` from 423 to 24 rows read (-94.3%) and brought `chatWorkload` to 12,934 rows read (-99.916% vs baseline).

## Where we stopped and the honest tradeoffs

<details class="tldr">
<summary>TL;DR</summary>

We stopped at -99.92% instead of rewriting six SQLite triggers on the daily summary table. Holding raw window rows in Worker memory is small and simple at 2,800 rows, though rollups will matter past roughly 15,000 rows per user.

</details>

We evaluated an eighth step: adding five IDR counter columns to `ownerDailySpending`, rewriting all six maintenance triggers, and routing unfiltered date queries there. The arithmetic killed it. On turns that combine a monthly spending chart with a category breakdown (`t2_yearly_trends` and `t6_heavy_multiround`), querying `ownerDailySpending` first would add 355 daily row reads before the turn still had to scan raw `transactions` for categories. Complexity rose while total multi-turn reads increased by roughly 180 rows.

The remaining tradeoff is straightforward and documented in [PR #32](https://github.com/Mona-kecil/fud/pull/32). Pulling raw IDR rows into Worker memory for a single `askAgent` turn costs roughly 170 KB at 2,800 rows (well inside Cloudflare Workers' 128 MB isolate limit). If an Owner grows past roughly 15,000 transactions across several years, adding monthly payee rollups or daily IDR counters becomes the right next step.

## Verified in live production

<details class="tldr">
<summary>TL;DR</summary>

After merging PR #32, applying migration 0014, and deploying `fud-api`, five live Tanya Fud turns read 16,510 rows total (3,302 rows per turn, down 98.95% from the 313,784 production average and 99.77% below Turn 11).

</details>

Once [PR #32](https://github.com/Mona-kecil/fud/pull/32) squash-merged into `t3/ui-ux-dashboard-polish` ([commit 198cb56](https://github.com/Mona-kecil/fud/commit/198cb56)), we applied [migrations/0014_payees_own_index.sql](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/migrations/0014_payees_own_index.sql#L1) to production D1 (`fud`) and deployed `fud-api` (`Version ID: ef99558a-04ed-4adf-81c2-faf53b941847`). Michael ran five real spending questions against the live 2,759-transaction ledger between 12:27 and 12:33 WIB (`chatTurns` 13 through 17, producing 7, 2, 1, 3, and 8 evidence blocks, matching the query depth of the pre-fix turns).

| Production window (`apiMetrics`) | Turns | Queries | Total rows read | Rows / turn | Rows / query |
| --- | ---: | ---: | ---: | ---: | ---: |
| Before: Dec 14 19:00 WIB | 10 | 295 | 2,209,119 | 220,912 | 7,489 |
| Before: Dec 15 01:00 WIB (Turn 11) | 1 | 41 | 1,439,389 | 1,439,389 | 35,107 |
| Before: Dec 15 02:00 WIB (Turn 12) | 1 | 35 | 116,901 | 116,901 | 3,340 |
| **Before total (12 turns)** | **12** | **371** | **3,765,409** | **313,784** | **10,149** |
| **After deploy: Dec 15 12:00 WIB** | **5** | **88** | **16,510** | **3,302** | **188** |

In live production, average rows read per turn fell 98.95% (95x fewer rows than the pre-fix average, and 99.77% below Turn 11's 1.44 million-row spike). Average rows read per SQL query dropped 98.15% from 10,149 to 187.6, and SQL queries per turn dropped 43.1% from 30.9 to 17.6. All five completed turns finished under 30 seconds (one in 4 to 8 seconds, two in 8 to 15 seconds, two in 15 to 30 seconds).

The same post-deploy hour also recorded `errors = 5` on `POST /ai/chat`. Cross-checking `aiUsage` for `2026-12-15` confirmed `calls = 39`, `completed = 34`, and `failed = 5`, isolating all five errors to upstream Sumopod/DeepSeek provider failures (including one timeout past 30 seconds) rather than the new query engine.

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Run the committed benchmark script on the PR branch to reproduce the 12,934-row final result, and inspect the new `rows_read` ceiling test that prevents regressions.

</details>

1. In `Mona-kecil/fud` at commit `327cdf1`, run `node scripts/bench-chat-reads.mjs`. Confirm `chatWorkload.rowsRead.median` equals `12934`, `contrastToday.rowsRead.median` equals `24`, and `errors` equals `0`.
2. Open [tests/query.test.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/tests/query.test.ts#L1049-L1088) and temporarily add `GROUP BY t.payeeKey` back to `WINDOW_SCAN_SQL` in [worker/query.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/query.ts#L67-L68). Run `pnpm exec vitest run tests/query.test.ts` and observe the `expect(afterFirst).toBeLessThan(4000)` guard fail immediately.
