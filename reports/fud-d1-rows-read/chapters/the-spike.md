---
summary: How twelve AI spending chat turns on a 2,759-transaction database burned 3.77 million Cloudflare D1 row reads through an unindexed json_each join, duplicate total queries, and full-history category scans.
---

On December 14, 2026, Michael opened the Cloudflare D1 Overview dashboard for [Fud](https://github.com/Mona-kecil/fud) and saw a single user burn 2M row reads in 24 hours across a 4.35 MB database with only 2,759 transactions. Fud's own telemetry table told a harsher story. Twelve turns of the new AI spending assistant, Tanya Fud, had actually read 3,765,409 rows, with one single question reading 1,439,389 rows.

This chapter walks through the exact production telemetry, explains why the Cloudflare dashboard and Fud's own counters disagreed, and traces the three multiplying bugs in SQLite query execution that turned a three-thousand-row ledger into millions of billed reads.

## Reading the real numbers from production

<details class="tldr">
<summary>TL;DR</summary>

One user's chat feature caused 99.2% of all measured database reads. Twelve chat questions read 3.77 million rows, while every other screen combined read only 31,000 rows.

</details>

Fud runs on Cloudflare Workers and Cloudflare D1, with one [Owner](../glossary/#owner) per private spending record. When the dashboard overhaul shipped to production at 18:35 GMT+7 on December 14, 2026 in [commit 8c129d9](https://github.com/Mona-kecil/fud/commit/8c129d90f6dbedf8d6787ed3c896ce7e1dd1fed3), it included an internal observability table called `apiMetrics`. Every sampled API request wraps the D1 binding in `meter()` inside [worker/metrics.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/metrics.ts#L17-L52) and sums `result.meta.rows_read` per statement. Because production ran with `FUD_SAMPLE_EVERY=1`, all 12 chat turns were recorded.

Querying `apiMetrics` and table counts directly against production D1 via `wrangler d1 execute fud --env production --remote` gave the exact database shape: 1 Owner, 2,759 rows in `transactions`, 466 distinct `payeeKey` values, 403 rows in `payees`, 3,842 rows in `inboundEmails`, 794 rows in `ownerDailySpending`, and 12 rows in `chatTurns`. The endpoint breakdown isolated the culprit immediately.

| Endpoint | Samples | Queries | Rows read | Rows per request |
| --- | ---: | ---: | ---: | ---: |
| `POST /ai/chat` | 12 | 371 | 3,765,409 | 313,784 |
| `GET /home` | 24 | 198 | 15,106 | 629 |
| `GET /dashboard` | 8 | 64 | 14,710 | 1,839 |
| `GET /history` | 2 | 6 | 976 | 488 |
| `GET /ai/chats` | 10 | 10 | 88 | 9 |
| `GET /gmail` | 66 | 66 | 66 | 1 |
| `GET /home` unchanged check | 25 | 25 | 25 | 1 |

`POST /ai/chat` accounted for 99.2% of all measured API row reads. The hourly buckets in `apiMetrics` showed three bursts: 2,209,119 rows read across 10 turns between 19:45 and 19:57 GMT+7, 1,439,389 rows read in 1 single turn (41 D1 queries) at 01:01 GMT+7, and 116,901 rows read in 1 turn (35 D1 queries) at 02:25 GMT+7. Background jobs (`maintenance` 100 runs, `gmail` 25 runs, `merchant` 6 runs, `alert` 1 run, `homeChecks` 8 runs with 0 repairs) explained the steady heartbeat in D1's query count chart, not the millions of rows read.

## Why D1 Overview said 2M while apiMetrics said 3.77M

<details class="tldr">
<summary>TL;DR</summary>

Fud's own counter sums exact per-statement reads from every query and is not double-counting. Cloudflare's dashboard card showed 2M because its sampled analytics had captured the 19:45 burst of 2.21M rows but lagged or undersampled the single 1.44M outlier at 01:01.

</details>

Whenever two counters disagree by 1.8x, you check your own instrumentation before trusting either number. The first suspect was `meter()` in [worker/metrics.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/metrics.ts#L17-L52).

```ts src="https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/metrics.ts#L17-L25"
export function meter(db: D1Database) {
  const stats = { queries: 0, rowsRead: 0, rowsWritten: 0 };
  const original = new WeakMap<D1PreparedStatement, D1PreparedStatement>();
  function count<T>(result: D1Result<T>) {
    stats.queries++;
    stats.rowsRead += result.meta.rows_read;
    stats.rowsWritten += result.meta.rows_written;
    return result;
  }
```

If `db.batch([...])` returned cumulative `rows_read` on each element of the batch array, summing them would multiply the count. A direct multi-statement check against production D1 (`SELECT COUNT(*) FROM homeChecks; SELECT COUNT(*) FROM apiMetrics; SELECT COUNT(*) FROM homeChecks;`) returned `rows_read` values of 8, 37, and 8. Each element reports its own statement only. In addition, `GET /home` measured 629 rows per request in production and 641 rows on a local Miniflare mirror, confirming `meter()` records exact D1 metadata.

Comparing the timestamps against the Cloudflare D1 Overview sparkline explains the gap. All 10 turns at 19:45 landed in one burst totaling 2,209,119 rows read, which appeared as one tall peak on the sparkline. The single 01:01 turn of 1,439,389 rows appeared only as a small bump near the right edge of the sparkline. That suggests Cloudflare's Overview analytics lagged or undersampled the single-request outlier, while `apiMetrics` captured every row D1 actually stepped.

## Bug 1: the unindexed json_each nested-loop join

<details class="tldr">
<summary>TL;DR</summary>

The AI query engine passed all 403 categories into SQL as a JSON array and left-joined every transaction to it. Because SQLite had no index on the JSON rows, it scanned all 403 categories once per transaction, and D1 billed every virtual row visited.

</details>

Tanya Fud exposes a [semantic layer](../glossary/#semantic-layer) in `worker/query.ts` so DeepSeek sends a JSON query specification rather than raw SQL. In the deployed version at [commit 8c129d9](https://github.com/Mona-kecil/fud/commit/8c129d90f6dbedf8d6787ed3c896ce7e1dd1fed3), the query translator wanted SQLite to know each merchant's effective category, including both saved rows in `payees` and automatic guesses computed in JavaScript. To pass those categories into SQL, it bound a JSON array of `[payeeKey, group]` pairs and built a CTE with [`json_each`](../glossary/#json-each): `WITH cat(key, grp) AS (SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?))` followed by `FROM transactions t LEFT JOIN cat ON cat.key = t.payeeKey`.

Running `EXPLAIN QUERY PLAN` against production D1 revealed why that single join blew up billing:

```text
SEARCH t USING INDEX transactions_mcp_page (userId=? AND occurredAt>? AND occurredAt<?)
SCAN json_each VIRTUAL TABLE INDEX 1: LEFT-JOIN
USE TEMP B-TREE FOR GROUP BY
```

SQLite had no index on `cat.key`, so it executed a [nested-loop join](../glossary/#nested-loop-join). For every transaction row `t` matching the date range, SQLite scanned all ~403 elements of the JSON array from start to finish. On a 12-month query over 2,759 transactions, one statement walked roughly 2,759 times 403, over 1.1 million virtual rows.

A zero-table query on live production D1 (`v3-prod`, HKG) proved that Cloudflare D1 bills virtual-table iterations in [`rows_read`](../glossary/#rows-read):

```sh
wrangler d1 execute fud --env production --remote --json --command "
WITH a AS (SELECT value FROM json_each('[1,2,3,4,5,6,7,8,9,10]')),
     b AS (SELECT value FROM json_each('[1,2,3,4,5,6,7,8,9,10]'))
SELECT COUNT(*) AS n FROM a LEFT JOIN b ON a.value = b.value;
"
```

That query touched zero database tables and returned `meta.rows_read: 110` (10 outer rows plus 10 times 10 inner scans). Even adding `AS MATERIALIZED` to the `cat` CTE in SQLite failed to fix the real query on local Miniflare D1: SQLite materialized `cat` into a temp table, declined to build an automatic index on it, and still scanned all 434 rows per transaction for an identical 1,438,799 rows read on a single 12-month statement.

## Bug 2 and Bug 3: duplicate totals and full-history scans

<details class="tldr">
<summary>TL;DR</summary>

Two extra design choices multiplied the damage. Every grouped query ran a second full scan just to compute the grand total, and every tool call scanned the user's entire transaction history to rebuild the category map.

</details>

The quadratic join sat inside two outer multipliers in [commit 8c129d9](https://github.com/Mona-kecil/fud/commit/8c129d90f6dbedf8d6787ed3c896ce7e1dd1fed3).

First, `planQuery` emitted separate ungrouped SQL statements for the grand total whenever a query had any dimension. A `last_12_months` query grouped by month ran two full quadratic scans (2.88 million rows read locally). Adding `compare: "previous_period"` ran four statements: current grouped, previous grouped, current total, and previous total. Even `dimension: "transaction"` ran two full scans, one for the listing and one for the total.

Second, every single `query` tool call invoked `effectiveCategories` in [worker/category-book.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/category-book.ts#L50-L66).

```ts src="https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/category-book.ts#L50-L59"
export async function effectiveCategories(db: D1Database, userId: string) {
  const [book, names] = await Promise.all([
    readCategories(db, userId),
    db
      .prepare(
        "SELECT payeeKey, COUNT(*) AS count FROM transactions WHERE userId = ? GROUP BY payeeKey",
      )
      .bind(userId)
      .all<{ payeeKey: string; count: number }>(),
  ]);
```

That query scanned every transaction the Owner had ever recorded, even if the user only asked about `"today"`. Inside `askAgent`, DeepSeek can run up to 6 rounds of tool calls per turn. At 01:01 GMT+7, one question fired 41 D1 queries, repeatedly scanning all-time transactions and multiplying the `json_each` join to 1,439,389 billed rows in one user message.

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Run the zero-table join test against a local or remote D1 database, then run the Fud benchmark script to see per-turn row read counts firsthand.

</details>

1. Run the 10 by 10 `json_each` left join command from this chapter against any local D1 database via `wrangler d1 execute <db> --local --json --command ...` and confirm `meta.rows_read` equals `110`.
2. Check out commit `8c129d9` of `Mona-kecil/fud` in a scratch worktree, copy [scripts/bench-chat-reads.mjs](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/scripts/bench-chat-reads.mjs), and run `node scripts/bench-chat-reads.mjs`. Confirm that a 6-turn session over 2,800 transactions reads 15,482,153 rows, and that the `t6_heavy_multiround` turn alone reads 6,034,917 rows.
