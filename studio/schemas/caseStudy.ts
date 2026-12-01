import { defineArrayMember, defineField, defineType } from 'sanity';

// Decorative shapes available to blocks (positioned by the site's case-study CSS)
const motif = defineField({
  name: 'motif',
  title: 'Decorative shape',
  type: 'string',
  options: { list: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] },
  description: 'Optional background shape, positioned by the design system.',
});

const blocks = [
  defineArrayMember({
    name: 'csLabel',
    title: 'Section label',
    type: 'object',
    fields: [defineField({ name: 'text', type: 'string', validation: (r) => r.required() }), defineField({ name: 'spaced', title: 'Extra space above', type: 'boolean' })],
    preview: { select: { title: 'text' }, prepare: ({ title }) => ({ title: `Label: ${title}` }) },
  }),
  defineArrayMember({
    name: 'csText',
    title: 'Text',
    type: 'object',
    fields: [defineField({ name: 'body', type: 'simpleText' }), motif],
    preview: { select: { blocks: 'body' }, prepare: ({ blocks }) => ({ title: blocks?.[0]?.children?.map((c: { text: string }) => c.text).join('') || 'Text' }) },
  }),
  defineArrayMember({
    name: 'csQuote',
    title: 'Quote card',
    type: 'object',
    fields: [
      defineField({ name: 'intro', title: 'Intro line (above quote)', type: 'string', description: 'e.g. "Mary shared an example:"' }),
      defineField({ name: 'body', title: 'Quote', type: 'simpleText', validation: (r) => r.required() }),
      defineField({ name: 'attribution', title: 'Attribution (below quote)', type: 'string' }),
      motif,
    ],
    preview: { select: { title: 'attribution', subtitle: 'intro' }, prepare: ({ title, subtitle }) => ({ title: `Quote: ${title || subtitle || ''}` }) },
  }),
  defineArrayMember({
    name: 'csChallenges',
    title: 'Challenges',
    type: 'object',
    fields: [
      defineField({
        name: 'items',
        type: 'array',
        of: [
          defineArrayMember({
            type: 'object',
            name: 'challenge',
            fields: [
              defineField({ name: 'icon', type: 'image' }),
              defineField({ name: 'title', type: 'string', validation: (r) => r.required() }),
              defineField({ name: 'quote', title: 'Client quote', type: 'text', rows: 3, description: 'Shown with a quote mark.' }),
              defineField({ name: 'text', title: 'Description', type: 'text', rows: 3, description: 'Use instead of a quote when the copy is not a client’s words.' }),
            ],
          }),
        ],
      }),
    ],
    preview: { select: { items: 'items' }, prepare: ({ items }) => ({ title: `Challenges (${items?.length ?? 0})` }) },
  }),
  defineArrayMember({
    name: 'csStoryHeading',
    title: 'Numbered story heading',
    type: 'object',
    fields: [defineField({ name: 'number', type: 'string' }), defineField({ name: 'text', type: 'string' }), motif],
    preview: { select: { n: 'number', t: 'text' }, prepare: ({ n, t }) => ({ title: `${n}. ${t}` }) },
  }),
  defineArrayMember({
    name: 'csFigure',
    title: 'Image',
    type: 'object',
    fields: [defineField({ name: 'image', type: 'imageWithAlt' }), defineField({ name: 'motifs', type: 'array', of: [{ type: 'string' }], options: { list: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] } })],
    preview: { select: { media: 'image', title: 'image.alt' } },
  }),
  defineArrayMember({
    name: 'csEmbed',
    title: 'Embed (LinkedIn post)',
    type: 'object',
    fields: [defineField({ name: 'url', title: 'Embed URL', type: 'url' }), defineField({ name: 'title', type: 'string' })],
  }),
  defineArrayMember({ name: 'csCta', title: 'Book a demo CTA', type: 'object', fields: [defineField({ name: 'note', type: 'string', hidden: true })], preview: { prepare: () => ({ title: 'Book a demo CTA' }) } }),
];

export const caseStudy = defineType({
  name: 'caseStudy',
  title: 'Case study',
  type: 'document',
  groups: [{ name: 'hero', default: true }, { name: 'body' }, { name: 'seo', title: 'SEO' }],
  fields: [
    defineField({ name: 'title', title: 'Internal title', type: 'string', validation: (r) => r.required(), group: 'hero' }),
    defineField({ name: 'slug', type: 'slug', options: { source: 'title' }, validation: (r) => r.required(), group: 'hero' }),
    defineField({ name: 'client', type: 'reference', to: [{ type: 'client' }], validation: (r) => r.required(), group: 'hero' }),
    defineField({ name: 'heading', title: 'Hero headline', type: 'text', rows: 3, description: 'Line breaks are kept.', validation: (r) => r.required(), group: 'hero' }),
    defineField({
      name: 'meta',
      title: 'Hero facts',
      type: 'array',
      of: [defineArrayMember({ type: 'object', fields: [defineField({ name: 'label', type: 'string' }), defineField({ name: 'value', type: 'text', rows: 3 })], preview: { select: { title: 'label', subtitle: 'value' } } })],
      description: 'e.g. Region / Industry / Research type',
      group: 'hero',
    }),
    defineField({ name: 'heroImage', type: 'imageWithAlt', group: 'hero' }),
    defineField({ name: 'excerpt', type: 'text', rows: 3, description: 'Teaser for cards and previews.', group: 'hero' }),
    defineField({
      name: 'sections',
      type: 'array',
      group: 'body',
      of: [
        defineArrayMember({
          name: 'csSection',
          title: 'Section',
          type: 'object',
          fields: [
            defineField({ name: 'style', type: 'string', options: { list: [{ title: 'Panel (grey card)', value: 'panel' }, { title: 'Grid background', value: 'grid' }], layout: 'radio' }, initialValue: 'panel' }),
            defineField({ name: 'gridVariant', type: 'string', options: { list: ['challenge', 'next'] }, hidden: ({ parent }) => parent?.style !== 'grid' }),
            defineField({ name: 'motifs', type: 'array', of: [{ type: 'string' }], options: { list: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] } }),
            defineField({ name: 'blocks', type: 'array', of: blocks }),
          ],
          preview: {
            select: { style: 'style', first: 'blocks.0.text' },
            prepare: ({ style, first }) => ({ title: first || 'Section', subtitle: style }),
          },
        }),
      ],
    }),
    defineField({ name: 'order', type: 'number', description: 'Lower numbers are listed first.', group: 'hero' }),
    defineField({ name: 'publishedAt', type: 'date', group: 'seo' }),
    defineField({ name: 'seo', type: 'seo', group: 'seo' }),
    defineField({ name: 'ogTitle', title: 'Social share title', type: 'string', group: 'seo' }),
  ],
  preview: { select: { title: 'title', subtitle: 'client.name', media: 'heroImage' } },
});
