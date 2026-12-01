// Table of contents: gives rich-text headings stable ids and returns a nested outline.
// Replaces Finsweet's TOC attribute script (built at compile time instead of in the browser).
import * as cheerio from 'cheerio';

export interface TocNode {
  id: string;
  text: string;
  level: number;
  children: TocNode[];
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80) || 'section';

export function withToc(html: string, levels = [2, 3, 4, 5, 6]) {
  const $ = cheerio.load(`<div id="__toc">${html}</div>`, null, false);
  // Only the page title should be an <h1>: demote H1s inside rich text (keeping their look) for SEO
  $('h1').each((_, el) => {
    el.tagName = 'h2';
    $(el).addClass('heading-style-h1');
  });
  const used = new Set<string>();
  const root: TocNode = { id: '', text: '', level: 1, children: [] };
  const stack: TocNode[] = [root];
  $(levels.map((l) => `h${l}`).join(',')).each((_, el) => {
    const $el = $(el);
    const text = $el.text().replace(/‍/g, '').trim();
    if (!text) return;
    let id = $el.attr('id') || slugify(text);
    while (used.has(id)) id += '-1';
    used.add(id);
    $el.attr('id', id);
    const level = Number((el as { tagName: string }).tagName.slice(1));
    const node: TocNode = { id, text, level, children: [] };
    while (stack.length > 1 && stack.at(-1)!.level >= level) stack.pop();
    stack.at(-1)!.children.push(node);
    stack.push(node);
  });
  return { html: $('#__toc').html() ?? html, toc: root.children };
}
