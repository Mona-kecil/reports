import { getCollection } from 'astro:content';
import { byNewest, parseReport } from './report-schema.mjs';

export type Report = ReturnType<typeof parseReport>;

const files = import.meta.glob<unknown>('/reports/*/report.json', { eager: true, import: 'default' });
export const REPORTS: Report[] = Object.entries(files)
  .map(([path, data]) => parseReport(path.split('/')[2], data))
  .sort(byNewest);

const WORDS_PER_MINUTE = 230;
export const readingMinutes = (text = '') =>
  Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / WORDS_PER_MINUTE));

export const reportHref = (report: Report, page = '') => `/${report.slug}/${page ? `${page}/` : ''}`;

// BOOK_DRAFT=1 skips unwritten chapters so a partial report can be previewed.
export async function loadChapters(report: Report) {
  const entries = await getCollection('chapters', (e) => e.id.startsWith(`${report.slug}/chapters/`));
  return report.chapters.flatMap((plan, i) => {
    const entry = entries.find((e) => e.id === `${report.slug}/chapters/${plan.slug}`);
    if (!entry) {
      if (process.env.BOOK_DRAFT) return [];
      throw new Error(`Missing reports/${report.slug}/chapters/${plan.slug}.md`);
    }
    return [{ ...plan, order: i + 1, summary: entry.data.summary, minutes: readingMinutes(entry.body), entry }];
  });
}

export type Chapter = Awaited<ReturnType<typeof loadChapters>>[number];

export async function loadGlossary(report: Report) {
  const entries = await getCollection('glossaries');
  return entries.find((e) => e.id === `${report.slug}/glossary`);
}

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`),
  );
