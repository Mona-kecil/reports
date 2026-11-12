import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'astro/zod';

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use lowercase words joined by hyphens');

export const ReportSchema = z
  .object({
    title: z.string().min(1),
    summary: z.string().min(1).max(220),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'use YYYY-MM-DD'),
    audience: z.string().min(1),
    cover: z.object({ color: z.string().regex(/^#[0-9a-fA-F]{6}$/), note: z.string().min(1) }),
    sources: z.array(
      z.object({
        repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/, 'use owner/name'),
        sha: z.string().regex(/^[0-9a-f]{40}$/, 'use the full 40-character commit SHA'),
        local: z.string().min(1),
      }),
    ),
    parts: z.array(z.string().min(1)).min(1),
    chapters: z.array(z.object({ slug, part: z.string(), title: z.string().min(1) })).min(1),
  })
  .superRefine((report, ctx) => {
    const seen = new Set();
    report.chapters.forEach((chapter, i) => {
      if (!report.parts.includes(chapter.part))
        ctx.addIssue({ code: 'custom', path: ['chapters', i, 'part'], message: `"${chapter.part}" is not in parts` });
      if (chapter.slug === 'glossary')
        ctx.addIssue({ code: 'custom', path: ['chapters', i, 'slug'], message: '"glossary" is reserved for glossary.md' });
      if (seen.has(chapter.slug))
        ctx.addIssue({ code: 'custom', path: ['chapters', i, 'slug'], message: `duplicate slug "${chapter.slug}"` });
      seen.add(chapter.slug);
    });
  });

export function parseReport(slug, data) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error(`reports/${slug}: folder name must be lowercase words joined by hyphens`);
  const parsed = ReportSchema.safeParse(data);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`reports/${slug}/report.json is invalid:\n${issues}`);
  }
  return { slug, ...parsed.data };
}

export const byNewest = (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug);

export function readReports(reportsDir) {
  return readdirSync(reportsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(reportsDir, d.name, 'report.json')))
    .map((d) => parseReport(d.name, JSON.parse(readFileSync(join(reportsDir, d.name, 'report.json'), 'utf8'))))
    .sort(byNewest);
}
