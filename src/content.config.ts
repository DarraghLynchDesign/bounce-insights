// Repo-managed content: the insight / business-question SEO hub pages.
// These rarely change, so they live as JSON in git rather than in Sanity (see docs/CONTENT-MODEL.md).
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const image = z.object({ url: z.string(), alt: z.string().optional().default('') }).nullable();
const cta = z.object({ heading: z.string(), support: z.string().nullable() });

const insightCategories = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/insight-categories' }),
  schema: z.object({
    slug: z.string(),
    name: z.string(),
    h1: z.string(),
    shortDescription: z.string(),
    additionalDescriptionHtml: z.string(),
    headerImage: image,
    insightsIntro: z.string().nullable(),
    businessQuestionsIntroHtml: z.string(),
    explainerHtml: z.string(),
    cta,
    createdOn: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const insights = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/insights' }),
  schema: z.object({
    slug: z.string(),
    name: z.string(),
    h1: z.string(),
    shortDescription: z.string(),
    additionalDescriptionHtml: z.string(),
    headerImage: image,
    explainerHtml: z.string(),
    category: z.string().nullable(),
    businessAreas: z.array(z.string()),
    stats: z.array(z.object({ value: z.string(), label: z.string().nullable().optional() })),
    relatedCaseStudy: z.string().nullable(),
    relatedTestimonial: z.string().nullable(),
    iconSvg: z.string().nullable(),
    cta,
    createdOn: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const businessAreas = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/business-areas' }),
  schema: z.object({
    slug: z.string(),
    name: z.string(),
    h1: z.string(),
    shortDescription: z.string(),
    additionalDescriptionHtml: z.string(),
    headerImage: image,
    explainerHtml: z.string(),
    businessQuestionsIntroHtml: z.string(),
    iconSvg: z.string().nullable(),
    cta,
    createdOn: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const businessQuestions = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/business-questions' }),
  schema: z.object({
    slug: z.string(),
    name: z.string(),
    shortDescription: z.string(),
    additionalDescriptionHtml: z.string(),
    headerImage: image,
    explainerHtml: z.string(),
    businessArea: z.string().nullable(),
    insightCategory: z.string().nullable(),
    relatedCaseStudy: z.string().nullable(),
    relatedTestimonial: z.string().nullable(),
    iconSvg: z.string().nullable(),
    teamMessages: z.array(z.object({ person: z.string().nullable(), message: z.string() })),
    cta,
    createdOn: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = {
  'insight-categories': insightCategories,
  insights,
  'business-areas': businessAreas,
  'business-questions': businessQuestions,
};
