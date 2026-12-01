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

export interface Quote {
  text: string;
  name?: string;
  role?: string;
}

export type CaseStudySection =
  | { _type: 'csText'; _key: string; heading?: string; bodyHtml?: string; body?: unknown; quotes?: Quote[] }
  | {
      _type: 'csChallenges';
      _key: string;
      heading: string;
      introHtml?: string;
      items: { title: string; quote?: Quote; bodyHtml?: string }[];
    }
  | {
      _type: 'csStories';
      _key: string;
      heading: string;
      introHtml?: string;
      quote?: Quote;
      stories: { title: string; bodyHtml?: string; body?: unknown; quotes?: Quote[]; image?: Image | null }[];
    }
  | { _type: 'csStats'; _key: string; heading?: string; stats: { value: string; label: string }[] }
  | { _type: 'csTestimonials'; _key: string; heading?: string; testimonials: Testimonial[] };

export interface CaseStudy {
  _id: string;
  title: string;
  /** Hero headline; supports line breaks with "\n" and <mark> for highlight */
  heading: string;
  slug: string;
  client: Client;
  summary: { heading?: string; bodyHtml?: string; body?: unknown; quotes?: Quote[] };
  heroImage: Image | null;
  sections: CaseStudySection[];
  next?: { heading: string; bodyHtml?: string; body?: unknown } | null;
  seo: Seo;
  publishedAt?: string;
  draft?: boolean;
}
