import { defineField, defineType } from 'sanity';

export const testimonial = defineType({
  name: 'testimonial',
  title: 'Testimonial',
  type: 'document',
  fields: [
    defineField({ name: 'quote', type: 'text', rows: 5, description: 'Without surrounding quote marks.', validation: (r) => r.required() }),
    defineField({ name: 'name', title: 'Person', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'role', title: 'Role & company', type: 'string' }),
    defineField({ name: 'headshot', type: 'imageWithAlt' }),
    defineField({
      name: 'client',
      type: 'reference',
      to: [{ type: 'client' }],
      description: 'Links the quote to a client so it appears on their case study and industry page.',
    }),
    defineField({ name: 'isBounceStaff', title: 'Said by a Bounce team member', type: 'boolean', initialValue: false }),
  ],
  preview: { select: { title: 'name', subtitle: 'quote', media: 'headshot' } },
});
