import { defineField, defineType } from 'sanity';

export const teamMember = defineType({
  name: 'teamMember',
  title: 'Team member',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'slug', type: 'slug', options: { source: 'name' }, validation: (r) => r.required() }),
    defineField({ name: 'role', title: 'Job title', type: 'string' }),
    defineField({ name: 'headshot', type: 'imageWithAlt', description: 'Square (1:1) photo.' }),
    defineField({ name: 'linkedin', title: 'LinkedIn URL', type: 'url' }),
    defineField({ name: 'x', title: 'X (Twitter) URL', type: 'url' }),
    defineField({ name: 'onExecutiveTeam', title: 'On the executive team', type: 'boolean', initialValue: false }),
    defineField({ name: 'onBoard', title: 'On the board of directors', type: 'boolean', initialValue: false }),
    defineField({ name: 'seniorAdvisor', title: 'Senior advisor', type: 'boolean', initialValue: false }),
    defineField({ name: 'order', title: 'Sort order', type: 'number', description: 'Lower numbers appear first on the About page.', initialValue: 100 }),
  ],
  orderings: [{ title: 'Sort order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'name', subtitle: 'role', media: 'headshot' } },
});
