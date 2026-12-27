import type { APIRoute } from 'astro';
import { renderOg } from '../../og';
import { STANDALONE } from '../../standalone/pages';
import { REPORTS, loadChapters, loadGlossary } from '../../reports';

const LIBRARY_COLOR = '#1f2733';

export async function getStaticPaths() {
  const cards = [{ path: 'index', eyebrow: 'monosodiums', title: 'Reports', note: `${REPORTS.length + STANDALONE.length} reports`, color: LIBRARY_COLOR }];
  for (const page of STANDALONE) cards.push({ path: page.slug, eyebrow: 'Report', title: page.title, note: page.cover.note, color: page.cover.color });
  for (const report of REPORTS) {
    const chapters = await loadChapters(report);
    const kicker = chapters.length === 1 ? 'Report' : `${chapters.length} chapters`;
    const base = { note: report.cover.note, color: report.cover.color };
    cards.push({ path: report.slug, eyebrow: kicker, title: report.title, ...base });
    for (const chapter of chapters) {
      const eyebrow = chapters.length === 1 ? report.title : `${report.title} · Chapter ${chapter.order}`;
      cards.push({ path: `${report.slug}/${chapter.slug}`, eyebrow, title: chapter.title, ...base });
    }
    if (await loadGlossary(report)) cards.push({ path: `${report.slug}/glossary`, eyebrow: report.title, title: 'Glossary', ...base });
  }
  return cards.map(({ path, ...card }) => ({ params: { path }, props: card }));
}

export const GET: APIRoute = async ({ props }) =>
  new Response(await renderOg(props as Parameters<typeof renderOg>[0]), { headers: { 'Content-Type': 'image/png' } });
