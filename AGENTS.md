# Reports

This repo builds and publishes https://reports.monosodiums.com, a small e-book site of long-form write-ups by Michael (monosodiums). Each write-up is a report: one folder under `reports/`, rendered as a book with a library card, a contents page, chapters, and an optional glossary.

When the owner asks you to "write up", "research", "make a report on", or "explain" something for this site, this file is the whole procedure. Follow it end to end, and publish unless the owner says not to.

## The owner's standing preferences

- Work mostly on your own. Spawn subagents only when the owner asks; they cost tokens the owner notices. If a report is large, write it yourself chapter by chapter.
- Decide and proceed. The owner reviews the result, not each step.
- Every `##` section gets a collapsed TL;DR in plain, jargon-free words.
- Every claim about code is pinned to a commit and checked by `npm run check`.
- Readers may open chapters in any order, so each chapter stands alone.
- The owner's own projects live in `~/github/<name>` (GitHub `Mona-kecil/<name>`). Compare against them when the topic invites it.

## Make a report

1. **Name it.** Pick a short slug, lowercase words joined by hyphens. It becomes the URL: `/<slug>/`.
2. **Pin your sources.** For every repository you will cite, get a local clone with full history and record its commit. Use `git clone --filter=blob:none <url> ~/src-cache/<name>` for repos you do not own, and the existing `~/github/<name>` for the owner's. Use the full 40-character SHA of the commit you read.
3. **Write `reports/<slug>/report.json`.** `src/report-schema.mjs` defines and validates it. Copy `reports/t3-code/report.json` as the template:
   - `title`, `summary` (one sentence, at most 220 characters), `date` (YYYY-MM-DD).
   - `audience`: who reads it. Write every chapter for that reader.
   - `cover`: a flat background `color` and a short `note`, such as the main source and commit.
   - `sources`: one entry per cited repo, with `repo` (owner/name), `sha`, and `local` path.
   - `parts` and `chapters`: the table of contents. Chapter order is array order. A one-part report hides part headings, and a one-chapter report reads as a single article.
4. **Write the chapters** as `reports/<slug>/chapters/<chapter-slug>.md`, following `docs/writing.md`. Add `reports/<slug>/glossary.md` if the report has many terms.
5. **Check each chapter as you go** with `node scripts/check.mjs reports/<slug>/chapters/<file>.md`. Fix every message. The checker knows the house rules: pinned links that resolve, quoted code that matches its source, a TL;DR after every `##`, no long dashes, and no guessed pronouns.
6. **Preview and verify.** Run `npm run preview` in the background. It builds and serves the site on http://127.0.0.1:8787. Then run `npm run verify -- http://127.0.0.1:8787 --shots /tmp/report-shots`. Look at the screenshots yourself before you publish.
7. **Publish** with `npm run deploy`. It runs the full check and the checker's self-test, builds, and deploys the Worker `monosodiums-reports` to reports.monosodiums.com.
8. **Verify live** with `npm run verify -- https://reports.monosodiums.com`, then commit and push.
9. **Report back** with the live URL of the report and anything you could not verify.

## Freestyle pages

Not every write-up has to be a book. When the owner asks for a freestyle page, build it as its own `src/pages/<slug>/index.astro` with its own styles, and add an entry to `src/standalone/pages.ts` so the library and the Open Graph image pick it up. `docs/writing.md` does not apply to these pages. The numbers must still be real, and the repo is public, so never name the owner's private repositories. `src/pages/wielding/` is the first one.

## Traps this repo has already hit

- **Run wrangler only through the npm scripts, from this folder.** Running `wrangler` from your home directory creates `~/.wrangler`, which wrangler then treats as its config folder, so it stops finding the owner's login and says "You are not authenticated". If that happens, check the folder's contents are only logs and caches from your session, then delete `~/.wrangler`.
- **Restart the preview after every build.** `wrangler dev` reads the asset list once at startup and serves 404 for files built later. `npm run preview` builds first and starts a fresh server, so stop the old one and run it again. Stop only the PID you started, or the owner of port 8787 after you confirm its working directory is this repo.
- **Do not guess pronouns.** Refer to people by name or as "they". The checker flags he, him, his, she, her, and hers outside quotes.
- **Quote only what you read.** Code fences carry `src="<pinned blob URL>#Lx-Ly"`, and every line must exist in that range. Recount line numbers with `grep -n` before citing.
- **Recheck numbers you did not compute.** Rerun counts and dates with git or `gh` before they go in a chapter, and say how you measured them.

## Design rules

The site is a professional e-book reader set in Plus Jakarta Sans, with light, sepia, and dark themes. Keep it plain and readable.

- No gradients, glows, or accent stripes on rounded or filled boxes. `npm run check` enforces this on `src/styles/`.
- Use the existing tokens in `src/styles/app.css`. Do not add one-off colors outside them.
- Every page must work at 390 px wide with no sideways scrolling. `npm run verify` checks this.
- Links inside report prose open in a new tab. App navigation does not.
- Each page gets an Open Graph image from `src/pages/og/[...path].png.ts`. A new report needs no extra work for this.

## Layout

- `reports/<slug>/` holds the report itself: `report.json`, `chapters/*.md`, and an optional `glossary.md`.
- `src/report-schema.mjs` is the one schema for `report.json`, shared by the site and the checker.
- `src/reports.ts` loads the reports, chapters, and glossaries for the pages.
- `src/pages/` has the library (`index.astro`), the report home, chapter, and glossary routes under `[report]/`, and the OG images under `og/`.
- `src/markdown.mjs` makes prose links open in a new tab and wraps code blocks with their source caption.
- `src/scripts/app.ts` runs the reader: settings, the contents drawer, reading progress, resume, and code wrapping.
- `scripts/check.mjs` is the gate, `scripts/selftest.mjs` proves the gate still catches the seeded mistakes in `scripts/fixtures/`, and `scripts/verify.mjs` crawls and screenshots a running site.
