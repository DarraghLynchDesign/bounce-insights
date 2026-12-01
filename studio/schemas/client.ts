import { defineField, defineType } from 'sanity';

export const industry = defineType({
  name: 'industry',
  title: 'Industry',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'slug', type: 'slug', options: { source: 'name' }, validation: (r) => r.required() }),
    defineField({ name: 'intro', type: 'text', rows: 3, description: 'Used on the industry page (SEO).' }),
    defineField({ name: 'seo', type: 'seo' }),
  ],
});

export const client = defineType({
  name: 'client',
  title: 'Client',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'slug', type: 'slug', options: { source: 'name' }, validation: (r) => r.required() }),
    defineField({ name: 'logo', type: 'imageWithAlt', description: 'SVG or transparent PNG.' }),
    defineField({ name: 'industry', type: 'reference', to: [{ type: 'industry' }] }),
  ],
  preview: { select: { title: 'name', subtitle: 'industry.name', media: 'logo' } },
});
