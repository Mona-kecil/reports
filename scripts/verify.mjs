#!/usr/bin/env node
// Usage: node scripts/verify.mjs <base URL> [--shots <dir>]
// Crawls every page under the base URL, checks each link and in-page anchor resolves,
// then loads key pages at phone and desktop widths in light and dark and checks for sideways scroll.
import { existsSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const base = process.argv[2]?.replace(/\/$/, '');
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
if (!base) {
  console.error('Pass a base URL, for example http://127.0.0.1:8787');
  process.exit(1);
}

const problems = [];
const seen = new Map();
const anchors = [];
const queue = ['/'];
while (queue.length) {
  const path = queue.shift();
  if (seen.has(path)) continue;
  const res = await fetch(base + path);
  const html = res.ok && (res.headers.get('content-type') ?? '').includes('html') ? await res.text() : '';
  seen.set(path, { status: res.status, html });
  for (const [, attr, meta] of html.matchAll(/(?:href|src)="([^"]+)"|content="(?=https?:|\/)([^"]+)"/g)) {
    const href = attr ?? meta;
    const url = URL.canParse(href, base + path) ? new URL(href, base + path) : null;
    if (!url) continue;
    const local = url.origin === new URL(base).origin || url.origin === 'https://reports.monosodiums.com';
    if (!local || !/^\/[^\s]*$/.test(url.pathname)) continue;
    if (url.hash) anchors.push([path, url.pathname, url.hash.slice(1)]);
    queue.push(url.pathname);
  }
}
for (const [path, { status }] of seen) if (status !== 200) problems.push(`${status} ${path}`);
for (const [from, page, id] of anchors) {
  if (!(seen.get(page)?.html ?? '').includes(`id="${id}"`)) problems.push(`missing #${id} on ${page} (linked from ${from})`);
}
const pages = [...seen].filter(([, v]) => v.html).map(([p]) => p);
console.log(`crawl: ${seen.size} URLs, ${pages.length} pages, ${anchors.length} anchor links`);

const executablePath = [process.env.CHROMIUM_PATH, '/usr/bin/chromium', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser'].find(
  (p) => p && existsSync(p),
);
if (!executablePath) problems.push('no Chromium found; set CHROMIUM_PATH to run the layout checks');
else {
  const sample = pages.filter((p) => p === '/' || /^\/[^/]+\/$/.test(p) || /\/glossary\/$/.test(p));
  const firstChapters = pages.filter((p) => /^\/[^/]+\/[^/]+\/$/.test(p) && !p.endsWith('/glossary/')).slice(0, 2);
  const browser = await chromium.launch({ executablePath });
  if (shots) mkdirSync(shots, { recursive: true });
  for (const colorScheme of ['light', 'dark']) {
    for (const [width, height] of [[390, 844], [1280, 800]]) {
      const page = await browser.newPage({ viewport: { width, height }, colorScheme });
      for (const path of [...sample, ...firstChapters]) {
        await page.goto(base + path, { waitUntil: 'networkidle' });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
        if (overflow) problems.push(`sideways scroll at ${width}px ${colorScheme}: ${path}`);
        if (shots) await page.screenshot({ path: `${shots}/${(path.replaceAll('/', '_') || '_').replace(/^_|_$/g, '') || 'library'}-${width}-${colorScheme}.png` });
      }
      await page.close();
    }
  }
  await browser.close();
  console.log(`layout: checked ${sample.length + firstChapters.length} pages at 390 and 1280 px, light and dark`);
}

console.log(problems.length ? `${problems.slice(0, 25).join('\n')}${problems.length > 25 ? `\n...and ${problems.length - 25} more` : ''}` : 'all pages load, all anchors resolve, nothing scrolls sideways');
process.exit(problems.length ? 1 : 0);
