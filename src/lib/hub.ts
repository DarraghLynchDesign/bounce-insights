// Lookups shared by the SEO hub pages (insights, insight categories, business questions, business areas).
import { getCollection } from 'astro:content';
import { getTeam, getTestimonialById } from './cms';

const live = <T extends { data: { draft?: boolean } }>(e: T) => !e.data.draft;
const newestFirst = (a: { createdOn?: string }, b: { createdOn?: string }) =>
  (b.createdOn ?? '').localeCompare(a.createdOn ?? '');

export const getInsights = async () => (await getCollection('insights', live)).map((e) => e.data).sort(newestFirst);
export const getInsightCategories = async () => (await getCollection('insight-categories', live)).map((e) => e.data);
export const getBusinessQuestions = async () =>
  (await getCollection('business-questions', live)).map((e) => e.data).sort(newestFirst);
export const getBusinessAreas = async () => {
  const order = ['innovation', 'advertising', 'shopper', 'brand'];
  return (await getCollection('business-areas', live)).map((e) => e.data).sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
};

/** Three team avatars for the "Talk to us" CTA card. Webflow shuffled these; we pick a stable
 *  per-page selection (seeded by slug) so builds are deterministic but pages still vary. */
export async function getExperts(seed = '') {
  const team = (await getTeam()).filter((m) => m.headshot?.url && !(m.onBoard && !m.onExecutiveTeam));
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const picks: typeof team = [];
  const pool = [...team];
  while (picks.length < 3 && pool.length) {
    h = (h * 1103515245 + 12345) >>> 0;
    picks.push(pool.splice(h % pool.length, 1)[0]);
  }
  return picks;
}

export { getTestimonialById };
