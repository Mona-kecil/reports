#!/usr/bin/env node
// Proves the checker still catches every seeded mistake, and that the real reports pass.
import { spawnSync } from 'node:child_process';

const cases = [
  { args: ['--report', 't3-code', 'scripts/fixtures/bad.md'], problems: 19 },
  { args: ['--report', 't3-code', 'scripts/fixtures/pronoun.md'], problems: 1 },
  { args: ['--design', 'scripts/fixtures/bad.css'], problems: 2 },
  { args: [], problems: 0 },
];

let failed = 0;
for (const { args, problems } of cases) {
  const run = spawnSync('node', ['scripts/check.mjs', ...args], { encoding: 'utf8' });
  const found = Number((run.stderr.match(/(\d+) problem\(s\)/) ?? [0, 0])[1]);
  const ok = found === problems && (problems === 0) === (run.status === 0);
  if (!ok) failed++;
  console.log(`${ok ? 'pass' : 'FAIL'}  check ${args.join(' ') || '(all reports)'}: expected ${problems}, got ${found}`);
}
process.exit(failed ? 1 : 0);
