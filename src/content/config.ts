import { defineCollection, z } from 'astro:content';

const articles = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    group: z.enum(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']),
    groupName: z.string(),
    category: z.string(),
    publishedAt: z.string(),
    updatedAt: z.string(),
    primaryKeyword: z.string(),
    secondaryKeywords: z.array(z.string()).default([]),
    relatedBrands: z.array(z.string()).default([]),
    relatedTools: z.array(z.string()).default([]),
    relatedArticles: z.array(z.string()).default([]),
    relatedTerms: z.array(z.string()).default([]),
    targetChars: z.string().optional(),
    readingMinutes: z.number().optional(),
    featured: z.boolean().default(false),
    faqs: z
      .array(
        z.object({
          q: z.string(),
          a: z.string(),
        })
      )
      .optional(),
  }),
});

const dictionary = defineCollection({
  type: 'content',
  schema: z.object({
    term: z.string(),
    fullName: z.string(),
    category: z.string(),
    summary: z.string(),
    updatedAt: z.string(),
    relatedArticles: z.array(z.string()).default([]),
    relatedTerms: z.array(z.string()).default([]),
  }),
});

export const collections = {
  articles,
  dictionary,
};
