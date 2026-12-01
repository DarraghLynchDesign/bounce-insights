/** "October 14, 2026", matching Webflow's date format on the live site */
export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) : '';

export const postPath = (p: { type: 'blog' | 'guide'; slug: string }) => `/${p.type === 'guide' ? 'guides' : 'blog'}/${p.slug}`;
