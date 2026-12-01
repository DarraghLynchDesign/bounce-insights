// Data access for CMS-managed content (Sanity).
//
// When SANITY_PROJECT_ID is set, content is fetched from Sanity at build time with the GROQ queries in
// ./queries.ts. Otherwise the site renders from src/data/seed/*.json: the migrated Webflow content, stored
// in exactly the shape those queries return. That keeps the site buildable before Sanity is provisioned.
import { createClient, type SanityClient } from '@sanity/client';
import { toHTML } from '@portabletext/to-html';
import * as Q from './queries';
import type { CaseStudy, Client, Image, Industry, Post, PostCategory, PostType, TeamMember, Testimonial } from './types';

import seedTeam from '../data/seed/team.json';
import seedTestimonials from '../data/seed/testimonials.json';
import seedClients from '../data/seed/clients.json';
import seedIndustries from '../data/seed/industries.json';
import seedPosts from '../data/seed/posts.json';
import seedPostCategories from '../data/seed/postCategories.json';
import seedCaseStudies from '../data/seed/caseStudies.json';

const projectId = import.meta.env.SANITY_PROJECT_ID;
const dataset = import.meta.env.SANITY_DATASET || 'production';

let client: SanityClient | null = null;
export const usingSanity = Boolean(projectId);
function sanity() {
  if (!projectId) return null;
  client ??= createClient({
    projectId,
    dataset,
    apiVersion: '2026-11-01',
    useCdn: false,
    token: import.meta.env.SANITY_READ_TOKEN,
    perspective: 'published',
  });
  return client;
}

async function fetchOr<T>(query: string, params: Record<string, unknown>, fallback: () => T): Promise<T> {
  const c = sanity();
  return c ? c.fetch<T>(query, params) : fallback();
}

const isLive = (p: { draft?: boolean }) => !p.draft;
const byDateDesc = (a: Post, b: Post) => +new Date(b.publishedAt) - +new Date(a.publishedAt);

export const getTeam = () => fetchOr<TeamMember[]>(Q.team, {}, () => seedTeam as TeamMember[]);
export const getTestimonials = () => fetchOr<Testimonial[]>(Q.testimonials, {}, () => seedTestimonials as Testimonial[]);
export const getClients = () => fetchOr<Client[]>(Q.clients, {}, () => seedClients as Client[]);
export const getIndustries = () => fetchOr<Industry[]>(Q.industries, {}, () => seedIndustries as Industry[]);
export const getPostCategories = () =>
  fetchOr<PostCategory[]>(Q.postCategories, {}, () =>
    [...(seedPostCategories as PostCategory[])].sort((a, b) => a.name.localeCompare(b.name)),
  );

export const getPosts = (type: PostType) =>
  fetchOr<Post[]>(Q.posts, { type }, () =>
    (seedPosts as Post[]).filter((p) => p.type === type && isLive(p)).sort(byDateDesc),
  );

export const getCaseStudies = () =>
  fetchOr<CaseStudy[]>(Q.caseStudies, {}, () => (seedCaseStudies as unknown as CaseStudy[]).filter(isLive));

export async function getTestimonialsFor(clientSlug: string) {
  return (await getTestimonials()).filter((t) => t.client?.slug === clientSlug);
}

export async function getTestimonialById(id: string | null | undefined) {
  if (!id) return null;
  return (await getTestimonials()).find((t) => t._id === id) ?? null;
}

/** Block rich text (case study blocks): seed carries `html`, Sanity carries Portable Text `body`.
 *  `inline` unwraps the single paragraph (quote text is rendered inside an existing <p>). */
export function html(value: { html?: string; body?: unknown }, inline = false): string {
  let out = value.body ? toHTML(value.body as Parameters<typeof toHTML>[0], { components: ptComponents }) : value.html ?? '';
  if (inline) out = out.replace(/^<p>([\s\S]*)<\/p>$/, '$1').replace(/<\/p>\s*<p>/g, '<br><br>');
  return out;
}

/** Rich text: seed records carry HTML, Sanity records carry Portable Text. */
export function richText(value: { bodyHtml?: string; body?: unknown } | undefined | null): string {
  if (!value) return '';
  if (value.body) return toHTML(value.body as Parameters<typeof toHTML>[0], { components: ptComponents });
  return value.bodyHtml ?? '';
}

const ptComponents = {
  marks: {
    highlight: ({ children }: { children: string }) => `<span class="cs-highlight">${children}</span>`,
  },
  types: {
    image: ({ value }: { value: Image & { caption?: string } }) =>
      `<figure class="w-richtext-figure-type-image w-richtext-align-fullwidth"><div><img src="${imageUrl(value, 1600)}" alt="${escapeAttr(value.alt ?? '')}" loading="lazy"></div>${value.caption ? `<figcaption>${value.caption}</figcaption>` : ''}</figure>`,
    embed: ({ value }: { value: { html: string } }) => `<div class="w-embed">${value.html}</div>`,
  },
};

function escapeAttr(s: string) {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

/** Resolve an image to a URL at a given width (Sanity CDN transforms; local seed images are pre-sized). */
export function imageUrl(img: Image | null | undefined, width = 1600): string {
  if (!img?.url) return '';
  if (img.url.startsWith('https://cdn.sanity.io/')) {
    const u = new URL(img.url);
    u.searchParams.set('w', String(width));
    u.searchParams.set('auto', 'format');
    u.searchParams.set('fit', 'max');
    return u.toString();
  }
  // Local seed images: /assets/img/<name>-<w>w.webp, pick the closest variant at or above `width`
  return img.url;
}
