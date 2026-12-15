---
title: Glossary
---

### Covering index

A database index that holds every column a query needs, so SQLite can answer the query from the index alone without reading the main table row.

### Golden parity

Checking that an optimized version of a query engine produces byte-for-byte identical JSON outputs to the unoptimized baseline across every test case.

### JSON each

SQLite's built-in `json_each` table-valued virtual function. It unpacks a JSON array or object into one virtual row per element during query execution.

### Nested-loop join

A join strategy where SQLite scans an inner table or virtual table from start to finish once for every row emitted by the outer table, creating O(N * M) work when the inner side has no index.

### Owner

One signed-in person in Fud, derived from a verified WorkOS token. Every private read and write in D1 is scoped to one Owner's `userId`.

### Partial index

A SQLite index with a `WHERE` clause that stores entries only for rows matching that condition, keeping the index small and limiting write cost to matching rows.

### Rows read

The `rows_read` counter Cloudflare D1 reports in `result.meta.rows_read` and uses for D1 billing. It counts every table row, virtual-table row, and temp B-tree row stepped during statement execution.

### Semantic layer

A structured query interface that lets an AI model ask for measures, dimensions, and filters as JSON rather than raw SQL, so the server enforces tenant isolation and business rules.

### Temp B-tree

A temporary sorted structure SQLite builds in memory or temp storage to satisfy a `GROUP BY` or `ORDER BY` that does not match an existing index order. Cloudflare D1 bills the rows read back out of it.
