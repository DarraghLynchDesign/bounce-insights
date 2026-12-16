import { SITE } from './site';
import type { Post } from './types';
import { postPath } from './format';

export const absolute = (path: string) => new URL(path, SITE.url).href;

export const organizationLd = {
  '@type': 'Organization',
  name: SITE.name,
  url: SITE.url,
  logo: absolute('/assets/wf/661ec0e12e8cd7d447aaad95_Bounce-Insights-Logo.svg'),
};

export function articleLd(post: Post) {
  return {
    '@context': 'https://schema.org',
    '@type': post.type === 'guide' ? 'Article' : 'BlogPosting',
    headline: post.title,
    description: post.summary,
    image: post.mainImage ? [absolute(post.mainImage.url)] : undefined,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt ?? post.publishedAt,
    author: post.author ? { '@type': 'Person', name: post.author.name } : organizationLd,
    publisher: organizationLd,
    mainEntityOfPage: absolute(postPath(post)),
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: absolute(it.path) })),
  };
}

/** FAQPage structured data from question and HTML-answer pairs (tags stripped for the answer text). */
export function faqLd(items: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((it) => ({
      '@type': 'Question',
      name: it.q,
      acceptedAnswer: { '@type': 'Answer', text: it.a.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() },
    })),
  };
}
