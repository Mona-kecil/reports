import { defineConfig } from 'astro/config';
import { codeBlockTransformer, rehypeLinksInNewTab } from './src/markdown.mjs';

export default defineConfig({
  site: 'https://reports.monosodiums.com',
  trailingSlash: 'always',
  markdown: {
    rehypePlugins: [rehypeLinksInNewTab],
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
      transformers: [codeBlockTransformer()],
    },
  },
});
