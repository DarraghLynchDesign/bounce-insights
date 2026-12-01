// Shapes returned by the GROQ queries in ./queries.ts (and mirrored by src/data/seed/*.json).

export interface Image {
  url: string;
  alt?: string;
  title?: string;
}

export interface Industry {
  _id: string;
  name: string;
  slug: string;
}

export interface Client {
  _id: string;
  name: string;
  slug: string;
  logo: Image | null;
  industry: { _id: string; slug: string; name?: string } | null;
}

export interface Testimonial {
  _id: string;
  quote: string;
  name: string;
  role: string;
  headshot: Image | null;
  client: Pick<Client, '_id' | 'name' | 'slug' | 'logo'> | null;
  isBounceStaff?: boolean;
}

export interface TeamMember {
  _id: string;
  name: string;
  slug: string;
  role: string;
  headshot: Image | null;
  linkedin: string | null;
  x: string | null;
  onExecutiveTeam: boolean;
  onBoard: boolean;
  seniorAdvisor: boolean;
  order: number;
}

export interface PostCategory {
  _id: string;
  name: string;
  slug: string;
}

export type PostType = 'blog' | 'guide';
export interface Post {
  _id: string;
  type: PostType;
  title: string;
  slug: string;
  summary: string;
  category: { name: string; slug: string } | null;
  author: { name: string; role?: string; headshot: Image | null } | null;
  mainImage: (Image & { title?: string }) | null;
  featured: boolean;
  publishedAt: string;
  updatedAt?: string;
  bodyHtml?: string;
  body?: unknown;
  seo?: Seo;
  draft?: boolean;
}

export interface Seo {
  title?: string;
  description?: string;
  ogImage?: Image | null;
  noindex?: boolean;
}

// ---------- Case studies (block-based, modelled on the Heineken page) ----------
// Rich text fields are `html` in seed data and `body` (Portable Text, with a "highlight" decorator) from Sanity.
type Rich = { html?: string; body?: unknown };

export type CsBlock = { _key: string; motif?: string } & (
  | { _type: 'csLabel'; text: string; spaced?: boolean }
  | ({ _type: 'csText' } & Rich)
  | { _type: 'csStoryHeading'; number: string; text: string }
  | { _type: 'csChallenges'; items: { _key: string; icon?: string; title: string; quote?: string; text?: string }[] }
  | ({ _type: 'csQuote'; intro?: string; attribution?: string } & Rich)
  | { _type: 'csFigure'; image: Image | null; motifs?: string[] }
  | { _type: 'csEmbed'; url: string; title?: string; kind?: string }
  | { _type: 'csCta' }
);

export interface CaseStudySection {
  _key: string;
  style: 'panel' | 'grid';
  gridVariant?: 'challenge' | 'next';
  motifs?: string[];
  blocks: CsBlock[];
}

export interface CaseStudy {
  _id: string;
  title: string;
  slug: string;
  order?: number;
  client: Client;
  /** Hero headline; "\n" = line break */
  heading: string;
  meta: { label: string; value: string }[];
  heroImage: Image | null;
  /** Short teaser used on cards (clients page, previews) */
  excerpt?: string;
  sections: CaseStudySection[];
  seo: Seo & { ogTitle?: string };
  publishedAt?: string;
  updatedAt?: string;
  draft?: boolean;
}
