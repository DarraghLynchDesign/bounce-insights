// Converts the hand-built Heineken case study page (ported from Webflow) into block-based caseStudy data,
// so every case study renders from the same template. Output is merged into src/data/seed/caseStudies.json.
//
// Usage: node scripts/migrate/extract-heineken.mjs
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { ROOT } from '../port/lib.mjs';

const dir = path.join(ROOT, 'src/components/pages/case-study-heineken');
const files = fs.readdirSync(dir).filter((f) => /^\d\d-/.test(f)).sort();
const html = files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8').split('---\n').slice(2).join('---\n')).join('\n');
const $ = cheerio.load(html, null, false);

let key = 0;
const k = () => `b${++key}`;
const motifOf = ($el) => {
  const m = $el.children('img.cs-motif').attr('class')?.match(/is-([a-z])/);
  return m ? m[1] : undefined;
};
const imgOf = ($img) => ($img.length ? { url: $img.attr('src'), alt: $img.attr('alt') || '' } : null);
const inner = ($el) => $el.html().trim();

// ---------- hero
const $hero = $('section.cs-hero');
const heading = $hero.find('h1').html().split(/<br\s*\/?>/).map((s) => s.trim()).join('\n');
const meta = $hero
  .find('.cs-hero-meta > div')
  .map((_, d) => ({
    label: $(d).find('.cs-hero-meta_label').text().trim(),
    value: $(d).find('.cs-hero-meta_value').html().split(/<br\s*\/?>/).map((s) => s.trim()).join('\n'),
  }))
  .get();

// ---------- sections -> blocks
function quoteBlock($card) {
  const $q = $card.find('.cs-quote').first();
  const $headings = $card.find('.cs-card_heading');
  const before = $headings.filter((_, h) => !$(h).hasClass('is-attribution')).first().text().trim() || undefined;
  const after = $headings.filter('.is-attribution').first().text().trim() || undefined;
  return { _type: 'csQuote', _key: k(), html: inner($q.find('.cs-quote_text')), intro: before, attribution: after, motif: motifOf($card) };
}

function proseBlocks($prose) {
  const out = [];
  $prose.children().each((_, el) => {
    const $el = $(el);
    if ($el.hasClass('cs-line') || $el.hasClass('cs-motif')) return;
    if ($el.hasClass('cs-label-row')) out.push({ _type: 'csLabel', _key: k(), text: $el.text().trim(), spaced: $el.hasClass('is-spaced') || undefined });
    else if ($el.is('p.cs-text')) {
      const last = out.at(-1);
      if (last?._type === 'csText') last.html += `<p>${inner($el)}</p>`;
      else out.push({ _type: 'csText', _key: k(), html: `<p>${inner($el)}</p>` });
    } else if ($el.is('h3.cs-subheading')) {
      out.push({ _type: 'csStoryHeading', _key: k(), number: $el.find('.cs-number').text().trim(), text: $el.clone().children('.cs-number').remove().end().text().trim() });
    } else if ($el.hasClass('cs-challenge')) {
      const last = out.at(-1);
      const item = {
        _key: k(),
        icon: $el.find('img.cs-challenge_icon').attr('src'),
        title: $el.find('.cs-challenge_title').text().trim(),
        quote: inner($el.find('.cs-quote_text')),
      };
      if (last?._type === 'csChallenges') last.items.push(item);
      else out.push({ _type: 'csChallenges', _key: k(), items: [item] });
    } else console.warn('unhandled prose child', $el.attr('class'));
  });
  const motif = motifOf($prose);
  if (motif && out[0]) out[0].motif = motif;
  return out;
}

const sections = [];
$('section.cs-panel, section.cs-section').each((_, sec) => {
  const $sec = $(sec);
  const variant = $sec.find('> .cs-grid').attr('class')?.match(/is-(\w+)/)?.[1];
  const blocks = [];
  $sec.find('.cs-content').children().each((_, el) => {
    const $el = $(el);
    if ($el.hasClass('cs-prose')) blocks.push(...proseBlocks($el));
    else if ($el.hasClass('cs-card')) blocks.push(quoteBlock($el));
    else if ($el.hasClass('cs-figure')) blocks.push({ _type: 'csFigure', _key: k(), image: imgOf($el.find('.cs-figure_image img')), motifs: $el.children('img.cs-motif').map((_, m) => $(m).attr('class').match(/is-([a-z])/)[1]).get() });
    else if ($el.hasClass('cs2-embed')) blocks.push({ _type: 'csEmbed', _key: k(), url: $el.find('iframe').attr('src'), title: $el.find('iframe').attr('title'), kind: 'linkedin' });
    else if ($el.hasClass('cs-cta')) blocks.push({ _type: 'csCta', _key: k() });
    else console.warn('unhandled block', $el.attr('class'));
  });
  sections.push({
    _type: 'csSection',
    _key: k(),
    style: $sec.hasClass('cs-panel') ? 'panel' : 'grid',
    gridVariant: variant,
    motifs: $sec.children('img.cs-motif').map((_, m) => $(m).attr('class').match(/is-([a-z])/)[1]).get(),
    blocks,
  });
});

const heineken = {
  _id: 'caseStudy-heineken',
  _type: 'caseStudy',
  title: 'Heineken',
  slug: 'heineken',
  order: 1,
  client: { _id: 'client-heineken', name: 'Heineken Ireland', slug: 'heineken', logo: imgOf($hero.find('.cs2-logo img')), industry: { _id: 'industry-food-and-beverage', slug: 'food-and-beverage' } },
  heading,
  meta,
  heroImage: imgOf($hero.find('img.cs-image.is-hero')),
  sections,
  seo: {
    title: 'Heineken Case Study: Agile Insights in Days | Bounce Insights',
    description: 'How Heineken Ireland gets expert-led consumer insights in days with Bounce, from launching GREENLIGHT to testing new RTD pack designs.',
    ogTitle: 'What You Know vs. What You Need: Why Heineken Chose Bounce',
    ogImage: { url: '/assets/wf/6af62c55caee8416ed3572c8_Case-Study-Heineken-Opengraph-Image.jpg', alt: '' },
  },
  publishedAt: '2026-11-11',
};

const out = path.join(ROOT, 'src/data/seed/caseStudies.json');
const existing = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')).filter((c) => c._id !== heineken._id) : [];
fs.writeFileSync(out, JSON.stringify([heineken, ...existing], null, 2) + '\n');
console.log(`heineken: ${sections.length} sections, ${sections.reduce((n, s) => n + s.blocks.length, 0)} blocks`);
