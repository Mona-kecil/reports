---
summary: Five verified Cloudflare D1 billing rules learned from production and local probes, plus concrete unit-test and process guards so row-read explosions cannot slip back in.
---

Cloudflare D1 looks like ordinary SQLite until your billing dashboard jumps 81,000% overnight. Most SQLite intuition optimizes for wall-clock latency, not `result.meta.rows_read`. Because D1 counts every virtual-table step and every temp B-tree pass as a billed row read, idioms that look tidy in SQL can cost hundreds of times more than doing the same join or rollup in JavaScript inside your Worker.

This chapter collects the five verified D1 billing rules from the [Fud](https://github.com/Mona-kecil/fud) postmortem and the exact structural guards added in [PR #32](https://github.com/Mona-kecil/fud/pull/32) to make this class of bug fail in CI.

## Five Cloudflare D1 billing rules verified by experiment

<details class="tldr">
<summary>TL;DR</summary>

D1 bills virtual-table scans per iteration, does not auto-index materialized JSON CTEs, and bills temp B-trees as a full extra pass. Meanwhile, an index lookup plus its table fetch counts as one row, not two.

</details>

Every rule below was measured directly against Miniflare D1 and, for the virtual-table and `GROUP BY` rules, confirmed with zero-table queries on live production Cloudflare D1 (`v3-prod`, HKG).

1. **Virtual tables like `json_each` bill every stepped row.** Joining a table of `T` rows to an unindexed `json_each(?)` array of `C` elements bills `T * C` rows read. A live zero-table 10 by 10 `json_each` left join returned `meta.rows_read: 110`. Never `LEFT JOIN` a transaction scan against a `json_each` parameter list when `C` grows with user history.
2. **`AS MATERIALIZED` does not create an index.** Materializing a `json_each` CTE into a temporary table still produces `SCAN cat LEFT-JOIN` in SQLite's query planner. On our 3,380-transaction, 434-payee probe, both unmaterialized and `MATERIALIZED` CTEs billed the exact same 1,438,799 rows read for a single 12-month query.
3. **Temp B-trees for `GROUP BY` and `ORDER BY` double `rows_read`.** Whenever `EXPLAIN QUERY PLAN` shows `USE TEMP B-TREE FOR GROUP BY` or `USE TEMP B-TREE FOR ORDER BY`, SQLite reads the matching rows once from the table and reads them again out of the sorter. A live zero-table 20-row `GROUP BY` on production D1 billed 40 rows read versus 20 without `GROUP BY`. For single-tenant datasets of a few thousand rows, returning compact raw rows in index order and grouping or sorting in the Worker cuts billed D1 reads in half.
4. **An index lookup plus its main-table fetch counts as one row read.** Adding a partial covering index (`transactions_idr_summary`) on `transactions` dropped a 43,571-row workload to only 43,410 rows (-0.37%), because D1 did not double-bill the rowid lookup in the first place. Measure before adding write-amplifying covering indexes purely to reduce `rows_read`.
5. **Partial indexes shine when you only need a tiny slice of a table.** Adding [migrations/0014_payees_own_index.sql](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/migrations/0014_payees_own_index.sql#L1) (`WHERE "group" = 'own'`) cut payee reads on non-category queries from 403 rows down to 4 rows with almost zero write cost, because only `"own"` account updates touch the index.

## Encode read ceilings in unit tests, not docs

<details class="tldr">
<summary>TL;DR</summary>

Documentation and code review missed a 3.77-million-row bug across four models. Putting an explicit `rows_read` ceiling and an own-account invariant directly into Vitest makes the regression impossible to ship silently.

</details>

A test that only checks functional correctness will pass whether a query reads 24 rows or 1,439,389 rows. When tests slow down under a quadratic plan, a busy agent will split the test to beat the timeout instead of fixing the query.

To close that loop permanently, [PR #32](https://github.com/Mona-kecil/fud/pull/32) added three structural tests:

- **A D1 `rows_read` ceiling and window-reuse test** in [tests/query.test.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/tests/query.test.ts#L1049-L1088) wrapping Miniflare D1 with `meter()` from [worker/metrics.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/metrics.ts#L17-L52). It asserts that `"today"` reads fewer than 50 rows, a 12-month monthly summary reads fewer than 4,000 rows, a second overlapping query in the same `QuerySession` adds zero row reads, and passing another Owner's ID to the session fails closed.

```ts src="https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/tests/query.test.ts#L1049-L1079"
test("query stays linear in window rows and session reuses overlapping windows", async () => {
  const todayMeter = meter(db);
  await runQuery(todayMeter.database, OWNER_A, TODAY, {
    measures: ["spent"],
    filter: { period: "today" },
  });
  expect(todayMeter.stats.rowsRead).toBeLessThan(50);

  const yearMeter = meter(db);
  const session = createQuerySession(yearMeter.database, OWNER_A);
  const first = await runQuery(
    yearMeter.database,
    OWNER_A,
    TODAY,
    { measures: ["spent"], dimensions: ["month"], filter: { period: "last_12_months" } },
    session,
  );
  expect("error" in first).toBe(false);
  const afterFirst = yearMeter.stats.rowsRead;
  expect(afterFirst).toBeLessThan(4000);

  const second = await runQuery(
    yearMeter.database,
    OWNER_A,
    TODAY,
    { measures: ["spent"], dimensions: ["day"], filter: { period: "2026-10" } },
    session,
  );
  expect("error" in second).toBe(false);
  expect(yearMeter.stats.rowsRead).toBe(afterFirst);
```

- **An in-turn cache invalidation test** in [tests/ask.test.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/tests/ask.test.ts#L406-L423) confirming that if `set_category` updates a merchant mid-turn, the very next `query` call in the same `askAgent` turn sees the updated category.
- **An `"own"` auto-guess invariant test** in [tests/group-suggestion.test.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/tests/group-suggestion.test.ts#L128-L144) confirming that automatic category guesses never assign `"own"`, which is the exact assumption that makes `loadOwnResolver` safe.

```ts src="https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/tests/group-suggestion.test.ts#L128-L144"
test("automatic guesses never assign My accounts even with matching words or hints", () => {
  const saved = new Map<string, GroupId>([
    ["VAULT SAVINGS ONE", "own"],
    ["VAULT SAVINGS TWO", "own"],
  ]);
  const hints = {
    confirmed: new Set(saved.keys()),
    automatic: new Map<string, GroupId>([["VAULT SAVINGS THREE", "own"]]),
  };
  const { effective, suggestions } = resolveCategories(
    [{ counterparty: "VAULT SAVINGS THREE" }],
    saved,
    hints,
  );
  expect(effective.has("VAULT SAVINGS THREE")).toBe(false);
  expect(suggestions.has("VAULT SAVINGS THREE")).toBe(false);
});
```

## Process guards for multi-agent work

<details class="tldr">
<summary>TL;DR</summary>

Keep branches small enough to open a pull request per feature, never deploy uncommitted files, and treat any unexpected test timeout as a performance bug until proven otherwise.

</details>

Technical fixes stop one bug. Process habits stop the next ten. Four concrete rules apply directly to solo builders running multi-model AI sessions:

1. **One feature, one PR.** Never let nine database migrations and four model handoffs accumulate on a single unmerged branch. Each PR is a natural checkpoint where a fresh reviewer inspects `EXPLAIN QUERY PLAN` and diff size before anything reaches production.
2. **Never deploy a dirty worktree.** Commit first, push, and verify the exact commit SHA you deploy. Deploying 51 uncommitted files meant production ran code that did not even exist in git history until a follow-up thread committed it retroactively.
3. **Never silence a timeout by splitting a test.** When a local SQLite test on 3,000 rows exceeds five seconds, treat it as a query-plan alarm and print `rows_read` before touching the test structure.
4. **Check your own observability after shipping a new route.** Keeping `apiMetrics` with `FUD_SAMPLE_EVERY=1` during early production rollout paid for itself immediately; the missing step was running one realistic staging chat turn and reading the `rowsRead` column before deploying to production.

## Try it

<details class="tldr">
<summary>TL;DR</summary>

Add a `rows_read` budget assertion to one of your own D1 endpoints using `meter()` on Miniflare, and verify it fails when you force a temp B-tree sort.

</details>

1. Wrap your test database with `meter(db)` from [worker/metrics.ts](https://github.com/Mona-kecil/fud/blob/327cdf1dbf8eb3d4f21dc0290257b9bb9f8684da/worker/metrics.ts#L17-L52) (or sum `result.meta.rows_read` in a small D1 proxy) inside your Vitest suite for any hot endpoint in your own Cloudflare D1 project.
2. Seed a fixture with realistic secondary-table cardinality (for example, 400+ categories or tags, not 5) and assert `stats.rowsRead` stays below a tight linear multiple of the returned window size.
3. Add a temporary `ORDER BY` on an unindexed column to verify your new assertion fails with roughly 2x `rows_read`, then revert the temporary edit and commit the guard test.
