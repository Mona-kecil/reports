#!/usr/bin/env node
// Usage:
//   node scripts/check.mjs                         every report, plus the design lint
//   node scripts/check.mjs reports/<slug>          one report
//   node scripts/check.mjs reports/<slug>/chapters/<file>.md ...
//   node scripts/check.mjs --report <slug> <file>  check a file outside reports/ against <slug>'s sources
//   --complete                                     also require every planned chapter to exist
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readReports } from '../src/report-schema.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const reportsDir = join(root, 'reports');
const reports = new Map(readReports(reportsDir).map((r) => [r.slug, r]));
const plainFenceLangs = new Set(['sh', 'bash', 'shell', 'console', 'text', 'txt']);
const ghCachePath = join(root, '.cache/gh.json');
const ghCache = existsSync(ghCachePath) ? JSON.parse(readFileSync(ghCachePath, 'utf8')) : {};

const argv = process.argv.slice(2);
const complete = argv.includes('--complete');
const forcedReport = argv.includes('--report') ? argv[argv.indexOf('--report') + 1] : null;
const paths = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--report').map((p) => resolve(p));

const errors = [];
const fail = (file, line, msg) => {
  errors.push(`${relative(root, file)}:${line}: ${msg}`);
};

// Which files to check, each paired with the report it belongs to.
const targets = [];
const addReport = (slug) => {
  const dir = join(reportsDir, slug);
  const chapterDir = join(dir, 'chapters');
  if (existsSync(chapterDir))
    for (const f of readdirSync(chapterDir).filter((f) => f.endsWith('.md'))) targets.push({ file: join(chapterDir, f), slug });
  if (existsSync(join(dir, 'glossary.md'))) targets.push({ file: join(dir, 'glossary.md'), slug });
  if (complete) {
    for (const c of reports.get(slug).chapters)
      if (!existsSync(join(chapterDir, `${c.slug}.md`))) fail(join(chapterDir, `${c.slug}.md`), 0, 'planned chapter missing');
  }
};
const slugOf = (file) => {
  const rel = relative(reportsDir, file);
  return rel.startsWith('..') ? null : rel.split('/')[0];
};
if (paths.length === 0) for (const slug of reports.keys()) addReport(slug);
for (const p of paths.filter((p) => !p.endsWith('.css'))) {
  if (!existsSync(p)) fail(p, 0, 'file not found');
  else if (statSync(p).isDirectory()) addReport(slugOf(join(p, 'x')) ?? '');
  else targets.push({ file: p, slug: forcedReport ?? slugOf(p) });
}

const expandHome = (p) => p.replace(/^~/, homedir());
const git = (dir, args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64e6 });
const tryGit = (dir, args) => {
  try {
    return git(dir, args);
  } catch {
    return null;
  }
};
const ghIssueExists = (repo, n) => {
  const key = `${repo}#${n}`;
  if (!(key in ghCache)) {
    try {
      execFileSync('gh', ['api', `repos/${repo}/issues/${n}`, '--jq', '.number'], { stdio: 'ignore' });
      ghCache[key] = true;
    } catch {
      ghCache[key] = false;
    }
  }
  return ghCache[key];
};
const slugify = (s) => s.toLowerCase().trim().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');

// Resolves a GitHub URL to a pinned file reference, or reports why the link is not acceptable.
function resolveGithub(url, report, file, line) {
  const m = url.match(/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)(?:\/(.*))?$/);
  if (!m) return null;
  const [, repo, rest = ''] = m;
  const source = report.sources.find((s) => s.repo.toLowerCase() === repo.toLowerCase());
  const pinned = rest.match(/^(blob|tree)\/([^/]+)\/([^#?]+?)\/?(?:#L(\d+)(?:-L(\d+))?)?$/);
  if (!source) {
    if (pinned) fail(file, line, `${repo} is not in this report's sources; add it to report.json with a pinned SHA: ${url}`);
    return null;
  }
  const dir = expandHome(source.local);
  if (pinned) {
    if (pinned[2] !== source.sha) return fail(file, line, `${repo} link must pin ${source.sha}: ${url}`);
    return { dir, sha: source.sha, kind: pinned[1], path: decodeURIComponent(pinned[3]), from: pinned[4], to: pinned[5] };
  }
  let r;
  if ((r = rest.match(/^commit\/([0-9a-f]{7,40})$/))) {
    if (tryGit(dir, ['cat-file', '-t', `${r[1]}^{commit}`]) === null) fail(file, line, `commit not in ${repo}: ${url}`);
    return null;
  }
  if ((r = rest.match(/^(?:pull|issues)\/(\d+)(?:\/files|\/commits)?(?:#.*)?$/))) {
    if (!ghIssueExists(repo, r[1])) fail(file, line, `no PR or issue #${r[1]} in ${repo}: ${url}`);
    return null;
  }
  if (rest === '' || /^(pulls|issues|commits\/[\w.-]+)\/?$/.test(rest)) return null;
  fail(file, line, `${repo} link is not pinned or not recognized: ${url}`);
  return null;
}

function checkPinned(ref, url, file, line) {
  const type = tryGit(ref.dir, ['cat-file', '-t', `${ref.sha}:${ref.path}`])?.trim();
  if (!type) return fail(file, line, `path does not exist at pinned SHA: ${url}`);
  if (ref.kind === 'blob' && type !== 'blob') return fail(file, line, `blob link points at a ${type}: ${url}`);
  if (ref.kind === 'tree' && type !== 'tree') return fail(file, line, `tree link points at a ${type}: ${url}`);
  if (ref.from) {
    const lines = git(ref.dir, ['cat-file', '-p', `${ref.sha}:${ref.path}`]).split('\n').length;
    const to = Number(ref.to ?? ref.from);
    if (Number(ref.from) > to || to > lines) fail(file, line, `line range L${ref.from}-L${to} outside ${lines}-line file: ${url}`);
  }
}

function checkFile({ file, slug }) {
  const report = reports.get(slug);
  if (!report) return fail(file, 0, `no report "${slug}"; pass --report <slug> for files outside reports/`);
  const isGlossary = basename(file) === 'glossary.md';
  const chapterSlugs = new Set(report.chapters.map((c) => c.slug));
  const glossaryPath = join(reportsDir, slug, 'glossary.md');
  const glossaryAnchors = existsSync(glossaryPath)
    ? new Set(readFileSync(glossaryPath, 'utf8').split('\n').filter((l) => /^#{2,4} /.test(l)).map((l) => slugify(l.replace(/^#+ /, ''))))
    : null;
  const text = readFileSync(file, 'utf8');
  const lines = text.split('\n');

  const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) fail(file, 1, 'missing frontmatter');
  else if (isGlossary && !/^title: .+/m.test(fm[1])) fail(file, 1, 'glossary frontmatter needs title');
  else if (!isGlossary) {
    const s = fm[1].match(/^summary: (.+)$/m);
    if (!s) fail(file, 1, 'frontmatter needs summary');
    else if (s[1].replace(/^["']|["']$/g, '').length > 220) fail(file, 1, 'summary over 220 characters');
    if (slugOf(file) && !chapterSlugs.has(basename(file, '.md'))) fail(file, 1, `file name is not a chapter slug in report.json: ${basename(file)}`);
  }

  const checkLink = (url, n) => {
    if (url.startsWith('https://github.com/')) {
      const ref = resolveGithub(url, report, file, n);
      if (ref) checkPinned(ref, url, file, n);
      return;
    }
    const internal = url.match(/^\.\.\/([^/#]+)\/(?:#(.+))?$/);
    if (internal) {
      const [, target, anchor] = internal;
      if (target === 'glossary') {
        if (!glossaryAnchors) fail(file, n, 'this report has no glossary.md');
        else if (anchor && !glossaryAnchors.has(anchor)) fail(file, n, `glossary has no heading for #${anchor}`);
      } else if (!chapterSlugs.has(target)) fail(file, n, `no chapter with slug "${target}"`);
      return;
    }
    if (url.startsWith('#') || /^https?:\/\//.test(url) || url.startsWith('mailto:')) return;
    fail(file, n, `unrecognized link form "${url}"; use ../<slug>/ for chapters or a full URL`);
  };

  const checkQuote = (fence) => {
    if (!fence.src) return;
    const ref = resolveGithub(fence.src, report, file, fence.start);
    if (!ref) return;
    if (ref.kind !== 'blob') return fail(file, fence.start, `code src must be a blob URL: ${fence.src}`);
    checkPinned(ref, fence.src, file, fence.start);
    const source = tryGit(ref.dir, ['cat-file', '-p', `${ref.sha}:${ref.path}`]);
    if (source == null) return;
    let srcLines = source.split('\n');
    if (ref.from) srcLines = srcLines.slice(Number(ref.from) - 1, Number(ref.to ?? ref.from));
    const have = new Set(srcLines.map((s) => s.trim()));
    const elision = /^(\/\/|#|\/\*|<!--|--|\{\/\*)?\s*(\.\.\.|…)\s*(\*\/|-->|\*\/\})?$/;
    fence.body.forEach((b, idx) => {
      const t = b.trim();
      if (t === '' || elision.test(t)) return;
      if (!have.has(t)) fail(file, fence.start + 1 + idx, `quoted line not found ${ref.from ? `in L${ref.from}-L${ref.to ?? ref.from} of` : 'in'} ${ref.path}: ${t.slice(0, 80)}`);
    });
  };

  let fence = null;
  for (let i = 0; i < lines.length; i++) {
    const n = i + 1;
    const l = lines[i];
    const fenceMatch = l.match(/^(\s*)(`{3,}|~{3,})(.*)$/);
    if (fenceMatch) {
      if (!fence) {
        const info = fenceMatch[3].trim();
        const lang = info.split(/\s+/)[0] ?? '';
        const src = info.match(/src="([^"]+)"/)?.[1];
        fence = { marker: fenceMatch[2], lang, src, start: n, body: [] };
        if (!src && !plainFenceLangs.has(lang)) fail(file, n, `code block needs src="<pinned GitHub blob URL>" or a plain language (${[...plainFenceLangs].join(', ')}); got "${lang}"`);
        continue;
      }
      if (fenceMatch[2].startsWith(fence.marker[0]) && fenceMatch[2].length >= fence.marker.length && fenceMatch[3].trim() === '') {
        checkQuote(fence);
        fence = null;
        continue;
      }
    }
    if (fence) {
      fence.body.push(l);
      continue;
    }

    if (/[—–]/.test(l)) fail(file, n, 'long dash in prose; rewrite as two sentences or use a comma');
    const unquoted = l.replace(/"[^"]*"|“[^”]*”|`[^`]*`/g, '');
    const pronoun = unquoted.match(/\b(he|him|his|she|her|hers)\b/i);
    if (pronoun) fail(file, n, `gendered pronoun "${pronoun[1]}" outside a quote; use the person's name or "they"`);

    if (/^## /.test(l) && !isGlossary) {
      let j = i + 1;
      while (j < lines.length && lines[j].trim() === '') j++;
      if (lines[j]?.trim() !== '<details class="tldr">') {
        fail(file, n, `h2 "${l.slice(3)}" must be followed by <details class="tldr">`);
        continue;
      }
      let k = j + 1;
      while (k < lines.length && lines[k].trim() === '') k++;
      if (lines[k]?.trim() !== '<summary>TL;DR</summary>') fail(file, k + 1, 'TL;DR <details> must open with <summary>TL;DR</summary>');
      let e = k + 1;
      const body = [];
      while (e < lines.length && lines[e].trim() !== '</details>' && !/^#{1,6} /.test(lines[e])) body.push(lines[e++]);
      if (lines[e]?.trim() !== '</details>') fail(file, j + 1, 'TL;DR <details> not closed with </details> before the next heading');
      const words = body.join(' ').split(/\s+/).filter(Boolean).length;
      if (words === 0) fail(file, j + 1, 'TL;DR is empty');
      if (words > 70) fail(file, j + 1, `TL;DR is ${words} words; keep it under 70`);
      if (!body.some((b) => b.trim() === '') || body[0]?.trim() !== '') fail(file, j + 1, 'TL;DR text needs a blank line after <summary> so Markdown renders inside <details>');
    }

    for (const [, url] of l.matchAll(/\]\((\S+?)\)/g)) checkLink(url, n);
    for (const [url] of l.matchAll(/(?<!\]\()https:\/\/github\.com\/[^\s)>"]+/g)) checkLink(url, n);
  }
  if (fence) fail(file, fence.start, 'code block never closed');
  if (!isGlossary && !lines.some((l) => /^## /.test(l))) fail(file, 1, 'chapter has no h2 sections');
}

// Design lint: the looks the design guide bans, caught in the stylesheet itself.
function checkDesign(cssFile) {
  const css = readFileSync(cssFile, 'utf8');
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const [, selector, body] = m;
    const line = css.slice(0, m.index).split('\n').length;
    if (/gradient\(/.test(body)) fail(cssFile, line, `${selector.trim()} uses a gradient; use a flat token color`);
    const stripe = body.match(/border-(left|right)(?:-width)?\s*:\s*(\d+(?:\.\d+)?)px/);
    if (stripe && Number(stripe[2]) > 1 && /border-radius|background/.test(body))
      fail(cssFile, line, `${selector.trim()} draws a ${stripe[2]}px ${stripe[1]} stripe on a filled or rounded box; drop the stripe`);
  }
}

for (const target of targets) checkFile(target);
const runDesign = paths.length === 0 || argv.includes('--design');
const styleFiles = argv.includes('--design')
  ? paths.filter((p) => p.endsWith('.css'))
  : readdirSync(join(root, 'src/styles')).filter((f) => f.endsWith('.css')).map((f) => join(root, 'src/styles', f));
if (runDesign) for (const f of styleFiles) checkDesign(f);

mkdirSync(dirname(ghCachePath), { recursive: true });
writeFileSync(ghCachePath, JSON.stringify(ghCache, null, 1));

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} problem(s).`);
  process.exit(1);
}
console.log(`ok: ${targets.length} file(s)${runDesign ? ` and ${styleFiles.length} stylesheet(s)` : ''} pass${complete ? ', every planned chapter exists' : ''}.`);
