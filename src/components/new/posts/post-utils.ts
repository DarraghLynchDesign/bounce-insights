// Helpers for the new-design blog and guide pages (src/pages/new/blog, src/pages/new/guides).
import type { Post } from '../../../lib/types';
import type { TocNode } from '../../../lib/toc';
import { postPath } from '../../../lib/format';
import { newHref } from '../../../lib/design';

/** "Oct 14, 2026" for the mono meta lines */
export const shortDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }) : '';

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Minutes to read at ~230 words a minute (at least 1) */
export const readTime = (html: string) => Math.max(1, Math.round(text(html).split(' ').filter(Boolean).length / 230));

const norm = (s: string) => text(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Some posts open with their own title as an <h1> (from Webflow). The page already shows the title, so
 * drop that heading, and the empty paragraph Webflow left after it.
 */
export function stripLeadingTitle(html: string, title: string) {
  const m = html.match(/^\s*<h[12][^>]*>([\s\S]*?)<\/h[12]>/);
  if (!m || norm(m[1]) !== norm(title)) return html;
  return html.slice(m[0].length).replace(/^\s*(<p>[\s\u200b-\u200d\ufeff]*<\/p>\s*)+/, '');
}

/** The top level of the outline (the highest heading level used), for the "On this page" list. */
export function outline(toc: TocNode[]) {
  if (!toc.length) return [];
  const top = Math.min(...toc.map((n) => n.level));
  return toc.filter((n) => n.level === top);
}

export const postHref = (p: Pick<Post, 'type' | 'slug'>) => newHref(postPath(p));

/**
 * Tidy Webflow rich text for the new design: drop the spacer paragraphs (only zero-width joiners or
 * spaces, which .n-prose can't hide with :empty) and point internal links at the new-design pages.
 */
export function cleanBody(html: string) {
  return html
    .replace(/<p>(?:\s|&nbsp;|[\u200b-\u200d\ufeff]|<\/?(?:strong|em|b|i)>)*<\/p>/g, '')
    .replace(/href="(\/[^"]*)"/g, (_, href: string) => `href="${newHref(href)}"`);
}

/**
 * The event write-ups repeat their header graphic (with a frame) after the intro, before the first
 * section heading. The page header already shows it, so drop that first picture when it comes before
 * the first <h2>-<h4>. Posts without section headings are left alone.
 */
export function dropRepeatedLeadImage(html: string) {
  const fig = html.search(/<figure\b/);
  const head = html.search(/<h[2-4]\b/);
  if (fig < 0 || head < 0 || head < fig) return html;
  const end = html.indexOf('</figure>', fig);
  if (end < 0 || !/<img\b/.test(html.slice(fig, end))) return html;
  return html.slice(0, fig) + html.slice(end + '</figure>'.length);
}
