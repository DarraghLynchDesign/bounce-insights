import { defineArrayMember, defineField, defineType } from 'sanity';

export const imageWithAlt = defineType({
  name: 'imageWithAlt',
  title: 'Image',
  type: 'image',
  options: { hotspot: true },
  fields: [
    defineField({ name: 'alt', title: 'Alt text', type: 'string', description: 'Describe the image for screen readers and SEO.' }),
  ],
});

export const seo = defineType({
  name: 'seo',
  title: 'SEO',
  type: 'object',
  options: { collapsible: true, collapsed: true },
  fields: [
    defineField({ name: 'title', type: 'string', description: 'Overrides the page <title>. ~60 characters.', validation: (r) => r.max(70).warning('Long titles get truncated in search results') }),
    defineField({ name: 'description', type: 'text', rows: 3, validation: (r) => r.max(170).warning('Aim for ~155 characters') }),
    defineField({ name: 'ogImage', title: 'Social share image', type: 'imageWithAlt', description: '1200×630' }),
    defineField({ name: 'noindex', title: 'Hide from search engines', type: 'boolean', initialValue: false }),
  ],
});

/** Rich text for blog posts and guides */
export const richText = defineType({
  name: 'richText',
  title: 'Rich text',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [
        { title: 'Normal', value: 'normal' },
        { title: 'H2', value: 'h2' },
        { title: 'H3', value: 'h3' },
        { title: 'H4', value: 'h4' },
        { title: 'H5', value: 'h5' },
        { title: 'H6', value: 'h6' },
        { title: 'Quote', value: 'blockquote' },
      ],
      marks: {
        decorators: [
          { title: 'Bold', value: 'strong' },
          { title: 'Italic', value: 'em' },
          { title: 'Underline', value: 'underline' },
          { title: 'Highlight', value: 'highlight' },
        ],
        annotations: [
          {
            name: 'link',
            type: 'object',
            title: 'Link',
            fields: [{ name: 'href', type: 'url', validation: (r) => r.uri({ allowRelative: true, scheme: ['http', 'https', 'mailto'] }) }],
          },
        ],
      },
    }),
    defineArrayMember({ type: 'image', options: { hotspot: true }, fields: [{ name: 'alt', title: 'Alt text', type: 'string' }, { name: 'caption', type: 'string' }] }),
    defineArrayMember({
      name: 'embed',
      title: 'Embed (HTML)',
      type: 'object',
      fields: [{ name: 'html', type: 'text', rows: 6, description: 'Iframe or embed code (e.g. Google Drive, LinkedIn).' }],
      preview: { prepare: () => ({ title: 'Embed' }) },
    }),
  ],
});

/** Short rich text used inside case study blocks: paragraphs, bold/italic, highlight, links */
export const simpleText = defineType({
  name: 'simpleText',
  title: 'Text',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [{ title: 'Normal', value: 'normal' }],
      lists: [],
      marks: {
        decorators: [
          { title: 'Bold', value: 'strong' },
          { title: 'Italic', value: 'em' },
          { title: 'Highlight (pink)', value: 'highlight' },
        ],
        annotations: [{ name: 'link', type: 'object', title: 'Link', fields: [{ name: 'href', type: 'url', validation: (r) => r.uri({ allowRelative: true }) }] }],
      },
    }),
  ],
});
