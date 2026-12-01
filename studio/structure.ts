import type { StructureResolver } from 'sanity/structure';

// Desk layout ordered by how often each type is edited: team & testimonials first.
export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      S.documentTypeListItem('teamMember').title('Team'),
      S.documentTypeListItem('testimonial').title('Testimonials'),
      S.divider(),
      S.documentTypeListItem('caseStudy').title('Case studies'),
      S.documentTypeListItem('client').title('Clients'),
      S.documentTypeListItem('industry').title('Industries'),
      S.divider(),
      S.listItem()
        .title('Blog posts')
        .child(S.documentList().title('Blog posts').filter('_type == "post" && type == "blog"').defaultOrdering([{ field: 'publishedAt', direction: 'desc' }])),
      S.listItem()
        .title('Guides')
        .child(S.documentList().title('Guides').filter('_type == "post" && type == "guide"').defaultOrdering([{ field: 'publishedAt', direction: 'desc' }])),
      S.documentTypeListItem('postCategory').title('Post categories'),
    ]);
