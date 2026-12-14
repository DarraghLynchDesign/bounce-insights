// Shapes the hub content (business areas, questions, insights) into the lists the new design's pages
// show. Shared by the business question, business area, insight category and insight pages under /new.
import { markForArea } from './brand-marks';
import { newHref } from './design';
import type { QuestionItem } from '../components/new/page/QuestionList.astro';

type Area = { slug: string; name: string; businessQuestionsIntroHtml?: string };
type Question = { slug: string; name: string; businessArea: string | null };

const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&rsquo;|’/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/[​-‍﻿]/g, '')
    .trim();

/** The questions written into an area's (or category's) intro copy, as plain text. */
export const introQuestions = (html = '') =>
  [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => decode(m[1])).filter((q) => q.length > 3);

const norm = (q: string) => q.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Business question rows: every live question (linked), then any question named in the given intro copy
 * that has no page yet (unlinked, "Ask us"). Labels show the business area unless `label` is false.
 */
export function questionItems(
  questions: Question[],
  areas: Area[],
  opts: { intros?: { html?: string; area?: string | null }[]; label?: boolean } = {},
): QuestionItem[] {
  const areaName = new Map(areas.map((a) => [a.slug, a.name]));
  const live: QuestionItem[] = questions.map((q) => ({
    question: q.name,
    href: newHref(`/business-question/${q.slug}`),
    label: opts.label === false ? undefined : areaName.get(q.businessArea ?? '') ?? undefined,
    mark: markForArea(q.businessArea),
  }));
  const seen = new Set(questions.map((q) => norm(q.name)));
  const extra: QuestionItem[] = [];
  for (const { html, area } of opts.intros ?? [])
    for (const q of introQuestions(html)) {
      if (seen.has(norm(q))) continue;
      seen.add(norm(q));
      extra.push({
        question: q,
        mark: markForArea(area),
        label: opts.label === false || !area ? undefined : areaName.get(area),
      });
    }
  return [...live, ...extra];
}

/** A hub page title with its last word picked out for the highlighter: "Make Your Ad the {accent}". */
export function accentLast(h1: string) {
  const words = h1.trim().split(/\s+/);
  const accent = words.pop() ?? '';
  return { title: words.length ? `${words.join(' ')} {accent}` : '{accent}', accent };
}
