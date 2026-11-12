# Reports

Long-form write-ups by monosodiums, published at https://reports.monosodiums.com as a small e-book site.

Each report lives in `reports/<slug>/`: a `report.json` with its title, audience, pinned sources, and table of contents, plus one Markdown file per chapter. The site is built with Astro and served as static assets by a Cloudflare Worker.

## Commands

- `npm run check` checks every report against the writing rules and pinned sources, and lints the stylesheet against the design rules.
- `npm run selftest` proves the checker still catches each seeded mistake in `scripts/fixtures/`.
- `npm run preview` builds the site and serves it on http://127.0.0.1:8787.
- `npm run verify -- <url> [--shots <dir>]` crawls a running site, checks every link and anchor, and checks the layout at phone and desktop widths.
- `npm run deploy` runs the full check, builds, and deploys to reports.monosodiums.com.

## Writing a report

`AGENTS.md` is the end-to-end procedure, written so an agent can take "write up X" and publish it. `docs/writing.md` is the writing guide every chapter follows.
