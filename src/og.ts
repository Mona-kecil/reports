import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';

const require = createRequire(import.meta.url);
const font = (weight: number) =>
  readFileSync(require.resolve(`@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-${weight}-normal.woff`));
const fonts = [500, 700, 800].map((weight) => ({ name: 'Jakarta', data: font(weight), weight: weight as 500 | 700 | 800, style: 'normal' as const }));

export const OG_SIZE = { width: 1200, height: 630 };

type Card = { eyebrow: string; title: string; note: string; color: string };

const div = (style: Record<string, unknown>, children: unknown) => ({ type: 'div', props: { style, children } });

export async function renderOg({ eyebrow, title, note, color }: Card) {
  const titleSize = title.length > 60 ? 60 : title.length > 36 ? 72 : 88;
  const svg = await satori(
    div({ ...OG_SIZE, display: 'flex', position: 'relative', background: color, color: '#f5f6f8', fontFamily: 'Jakarta' }, [
      div({ position: 'absolute', left: 0, top: 0, width: 18, height: OG_SIZE.height, background: 'rgba(0,0,0,0.22)' }, ''),
      div({ position: 'absolute', top: 72, right: 88, bottom: 64, left: 112, display: 'flex', flexDirection: 'column' }, [
        div({ fontSize: 26, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.72 }, eyebrow),
        div({ marginTop: 'auto', fontSize: titleSize, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em' }, title),
        div(
          {
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: 40,
            paddingTop: 22,
            borderTop: '2px solid rgba(255,255,255,0.3)',
            fontSize: 26,
            fontWeight: 500,
            opacity: 0.85,
          },
          [div({}, note), div({}, 'reports.monosodiums.com')],
        ),
      ]),
    ]) as never,
    { ...OG_SIZE, fonts },
  );
  return new Resvg(svg, { fitTo: { mode: 'width', value: OG_SIZE.width } }).render().asPng();
}
