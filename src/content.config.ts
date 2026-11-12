import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const chapters = defineCollection({
  loader: glob({ pattern: '*/chapters/*.md', base: './reports' }),
  schema: z.object({ summary: z.string().max(220) }),
});

const glossaries = defineCollection({
  loader: glob({ pattern: '*/glossary.md', base: './reports' }),
  schema: z.object({ title: z.string() }),
});

export const collections = { chapters, glossaries };
