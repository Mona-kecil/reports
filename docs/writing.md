# Writing a report

Every chapter in `reports/` follows this guide. `node scripts/check.mjs` enforces the mechanical parts. The rest is on the writer.

## The reader

Each `report.json` names its reader in `audience`. Write for that person. Readers open chapters in whatever order they like, so every chapter must stand on its own:

- Never write "as we saw earlier" or assume another chapter was read.
- Define a term on first use, or link it to the report's glossary as `[thread](../glossary/#thread)`. A glossary anchor is its heading in lowercase, with spaces turned into hyphens and punctuation dropped.
- Point to another chapter as further reading with `../<chapter-slug>/`, but the chapter must make sense without it.

## Evidence

1. Every claim about code, history, or people comes from a file, commit, issue, or PR you read in this session. Never invent a path, function name, number, quote, person, or date.
2. Link what you cite, pinned to the commit in the report's `sources`, as in `https://github.com/<owner>/<repo>/blob/<sha>/<path>#L10-L24`. Use `/tree/` for folders. PRs, issues, and commits use `/pull/<n>`, `/issues/<n>`, and `/commit/<sha>`. A `blob` or `tree` link to a repo that is not in `sources` fails the check, so add the repo first.
3. When you infer intent, say so in the sentence ("This suggests", "Likely because"). When a source states the reason, quote or link it.
4. When you report a number you computed, say how you computed it, such as which dates and which command. Recount before you publish.
5. Name a person only when the source shows it was them, such as a commit author, a PR author, or a signed note. Refer to people by name or as "they". Do not guess anyone's pronouns.

## Quoting code

Fence quoted code with a `src` attribute holding a pinned blob URL, narrowed to a line range:

````md
```ts src="https://github.com/<owner>/<repo>/blob/<sha>/src/example.ts#L10-L24"
export const Example = ...
// ...
```
````

- Every non-blank line must appear verbatim (after trimming indentation) inside that range. Drop lines with a lone `// ...` or `# ...` line.
- Keep each snippet under 25 lines. Quote the part that teaches, then explain it in prose.
- The page shows the `src` as a caption link, so you do not need a separate "From X:" line.
- A fence without `src` is allowed only for `sh`, `bash`, `shell`, `console`, `text`, or `txt`. Never use one to show code that looks like it came from a repo.

## Chapter shape

A chapter lives at `reports/<slug>/chapters/<chapter-slug>.md`. Its title and position come from `report.json`, so the frontmatter holds only a summary:

```md
---
summary: One plain sentence, at most 220 characters, that says what the chapter teaches.
---

One or two short paragraphs that say what this chapter covers and why it matters to the reader.

## A section heading

<details class="tldr">
<summary>TL;DR</summary>

One to three plain sentences, at most 70 words.

</details>

Section body.
```

- Aim for 1,800 to 3,500 words and 4 to 7 `##` sections in a multi-chapter book. A one-chapter report can be shorter. Use `###` inside a section when it helps. Only `##` needs a TL;DR.
- When the report compares a subject with the owner's projects, give that comparison its own `##` section with links into their code. Be specific and fair. Say what their code already does well, what the subject does that they don't, and when the subject's approach would be overkill for them. No flattery, no scolding.
- End a teaching chapter with `## Try it`, giving 1 to 3 exercises. Each names the files to touch, the change to make, and how to tell it worked.
- Tables and short lists are fine where they help. Prefer prose for explanation.

## The TL;DR

Every `##` section opens with the exact `<details class="tldr">` block above, blank lines included, so Markdown renders inside it. The TL;DR restates the section the way one person tells another over lunch. No jargon, no file paths, no hedging. It gives the point; it does not tease it.

## Voice

- Talk to the reader as "you". Short declarative sentences, one thought each.
- No em dashes or en dashes anywhere in prose; the checker fails on them. No colon as a mid-sentence connector. A colon before a list is fine.
- No hype words such as crucial, robust, seamless, leverage, delve, powerful, elegant, or game-changer.
- No mannered devices such as "not X, but Y" framing, scare quotes around invented labels, or stock phrases like "worth noting".
- Plain over clever. If the reader would need to look a word up, explain it or link the glossary.

## The glossary

`reports/<slug>/glossary.md` has a `title` in its frontmatter and one `###` heading per term, each followed by a definition of one to three sentences. Keep a heading's exact text once chapters link to it, since the anchor comes from the text.
