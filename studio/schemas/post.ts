import { defineField, defineType } from 'sanity';

export const postCategory = defineType({
  name: 'postCategory',
  title: 'Post category',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'slug', type: 'slug', options: { source: 'name' }, validation: (r) => r.required() }),
  ],
});

export const post = defineType({
  name: 'post',
  title: 'Post',
  type: 'document',
  groups: [{ name: 'content', default: true }, { name: 'meta' }, { name: 'seo', title: 'SEO' }],
  fields: [
    defineField({
      name: 'type',
      type: 'string',
      options: { list: [{ title: 'Blog post', value: 'blog' }, { title: 'Guide', value: 'guide' }], layout: 'radio' },
      initialValue: 'blog',
      validation: (r) => r.required(),
      group: 'meta',
    }),
    defineField({ name: 'title', type: 'string', validation: (r) => r.required(), group: 'content' }),
    defineField({ name: 'slug', type: 'slug', options: { source: 'title' }, validation: (r) => r.required(), group: 'content' }),
    defineField({ name: 'summary', type: 'text', rows: 3, description: 'Shown on cards and used as the meta description.', validation: (r) => r.required(), group: 'content' }),
    defineField({ name: 'mainImage', type: 'image', options: { hotspot: true }, fields: [{ name: 'alt', title: 'Alt text', type: 'string' }, { name: 'title', type: 'string' }], group: 'content' }),
    defineField({ name: 'body', type: 'richText', group: 'content' }),
    defineField({ name: 'category', type: 'reference', to: [{ type: 'postCategory' }], group: 'meta' }),
    defineField({ name: 'author', type: 'reference', to: [{ type: 'teamMember' }], description: 'Leave empty to show "Bounce Insights".', group: 'meta' }),
    defineField({ name: 'featured', type: 'boolean', initialValue: false, group: 'meta' }),
    defineField({ name: 'publishedAt', title: 'First posted', type: 'datetime', validation: (r) => r.required(), group: 'meta' }),
    defineField({ name: 'updatedAt', title: 'Last updated', type: 'datetime', group: 'meta' }),
    defineField({ name: 'seo', type: 'seo', group: 'seo' }),
  ],
  orderings: [{ title: 'Newest', name: 'newest', by: [{ field: 'publishedAt', direction: 'desc' }] }],
  preview: { select: { title: 'title', subtitle: 'type', media: 'mainImage' } },
});
