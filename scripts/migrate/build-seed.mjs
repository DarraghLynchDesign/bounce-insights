// Normalises the Webflow CMS export into:
//   - src/content/<collection>/*.json  -> Astro content collections (insights, business questions, …)
//   - src/data/seed/*.json            -> fallback data for the Sanity-backed types, in the exact shape the
//                                        GROQ queries in src/lib/queries.ts return. The site renders from
//                                        these until SANITY_PROJECT_ID is set; to-sanity-ndjson.mjs imports
//                                        the same records into Sanity.
//
// Usage: node scripts/migrate/build-seed.mjs   (reads scripts/migrate/webflow-export/*.json)
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { ROOT, findAssetUrls, rewriteAssetUrlsInText, downloadAll, internalHref } from '../port/lib.mjs';

const EXPORT = path.join(ROOT, 'scripts/migrate/webflow-export');
const read = (name) => JSON.parse(fs.readFileSync(path.join(EXPORT, `${name}.json`), 'utf8')).filter((i) => !i.isArchived);
// Webflow's isDraft is true for live items that have unpublished edits; an item is live if it has ever been
// published (lastPublished) and is not archived. Verified against the live site (e.g. a "draft" post returning 200).
const unpublished = (i) => !i.lastPublished;
const assets = new Set();

// ---------- helpers ----------
const byId = (items) => Object.fromEntries(items.map((i) => [i.id, i]));

function img(field, alt) {
  if (!field?.url) return null;
  findAssetUrls(field.url).forEach((u) => assets.add(u));
  return { url: rewriteAssetUrlsInText(field.url), alt: alt ?? field.alt ?? '' };
}

/** Clean Webflow rich text: drop empty ids, rewrite assets + internal links.
 *  Webflow's empty <p>‍</p> spacer paragraphs are kept for visual parity with the live site. */
function rich(html) {
  if (!html) return '';
  findAssetUrls(html).forEach((u) => assets.add(u));
  const $ = cheerio.load(`<div id="__root">${html}</div>`, null, false);
  $('[id=""]').removeAttr('id');
  $('a[href]').each((_, a) => $(a).attr('href', internalHref($(a).attr('href'))));
  return rewriteAssetUrlsInText($('#__root').html().trim());
}

/** Rich text -> plain paragraphs (testimonial quotes), stripping wrapping quote marks. */
function plain(html) {
  if (!html) return '';
  const $ = cheerio.load(html, null, false);
  const paras = $('p, h1, h2, h3, h4, h5, h6')
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean);
  // Some quotes were pasted one line per <p>; re-join into flowing text
  return paras
    .join(' ')
    .replace(/\s+/g, ' ')
    .replace(/^[“"]\s*/, '')
    .replace(/\s*[”"]$/, '')
    .trim();
}

function write(dir, name, data) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(data, null, 2) + '\n');
}

function writeCollection(name, records) {
  const dir = path.join(ROOT, 'src/content', name);
  fs.rmSync(dir, { recursive: true, force: true });
  for (const r of records) write(dir, r.slug, r);
}

// ---------- source data ----------
const team = read('our-team');
const testimonials = read('testimonial');
const caseStudies = read('client');
const industries = read('customers');
const insights = read('insight');
const insightCats = read('insights');
const bizQuestions = read('business-question');
const bizAreas = read('business-questions');
const blog = read('blog');
const guides = read('guides');
const postCats = read('post-categories');

const teamById = byId(team);
const insightCatById = byId(insightCats);
const bizAreaById = byId(bizAreas);
const caseById = byId(caseStudies);
const industryById = byId(industries);
const postCatById = byId(postCats);
const slugOf = (map, id) => (id && map[id] ? map[id].fieldData.slug : null);
// Legacy /client/* case studies are rebuilt under /case-studies/* (see src/data/redirects.mjs)
const CASE_SLUGS = {
  'on-a-quest-for-consumer-centricity-with-pernod-ricard': 'pernod-ricard',
  'bouncing-ahead-coca-cola-hbcs-strategic-leap': 'coca-cola-hbc',
};
const caseSlug = (id) => {
  const s = slugOf(caseById, id);
  return s ? CASE_SLUGS[s] ?? s : null;
};

// ---------- Sanity-backed seed ----------
const seedDir = path.join(ROOT, 'src/data/seed');

const seedIndustries = industries.map((i) => ({
  _id: `industry-${i.fieldData.slug}`,
  _type: 'industry',
  name: i.fieldData.name,
  slug: i.fieldData.slug,
}));

// Clients are new (Webflow only had a "client-name" text field). Logos are filled in from the site's
// logo banner / testimonial logos where they exist.
const seedClients = [
  { slug: 'heineken', name: 'Heineken Ireland', industry: 'food-and-beverage' },
  { slug: 'pernod-ricard', name: 'Pernod Ricard Irish Distillers', industry: 'food-and-beverage' },
  { slug: 'coca-cola-hbc', name: 'Coca-Cola HBC', industry: 'food-and-beverage' },
].map((c) => ({
  _id: `client-${c.slug}`,
  _type: 'client',
  name: c.name,
  slug: c.slug,
  logo: null,
  industry: { _id: `industry-${c.industry}`, slug: c.industry },
}));

const testimonialClient = {
  'maire-bounce-am-cch': 'coca-cola-hbc',
  'stuart-byrne-pernod-ricard': 'pernod-ricard',
  'cch-richard-harten': 'coca-cola-hbc',
  'coca-cola-sergio-salazzari': 'coca-cola-hbc',
};
const seedTestimonials = testimonials.map((t) => {
  const f = t.fieldData;
  const clientSlug = testimonialClient[f.slug] || null;
  const logo = img(f['company-logo']);
  const client = seedClients.find((c) => c.slug === clientSlug);
  if (client && logo && !client.logo) client.logo = logo;
  return {
    _id: `testimonial-${f.slug}`,
    _type: 'testimonial',
    quote: plain(f['testimonial-quote']),
    name: f['persons-name']?.trim(),
    role: f['persons-role-company']?.trim(),
    headshot: img(f['persons-headshot'], f['persons-name']),
    client: client ? { _id: client._id, name: client.name, slug: client.slug, logo: client.logo } : null,
    // Internal voices (Bounce staff talking about a client) are kept but flagged
    isBounceStaff: /bounce insights/i.test(f['persons-role-company'] || ''),
  };
});

// Display order of the "Our team" grid as it appears on the live About page.
const LIVE_TEAM_ORDER = [
  'Cathal Maher', 'Josh Stafford', 'Seán Candon', 'Vivek Murarka', 'Madjda Zerrouk', 'John Keating', 'Brandon Dooley',
  'Minhal Aftab', 'Charlie Butler', 'Ruzzell Widjaja', "Josie O'Brien", 'Stuart Herron', 'Fiona Kelly', "John O'Sullivan",
  'Pierce Hahn', 'Dharanipathi Rathna Kumar', 'Rónan Dowling-Cullen', 'Liz Corcoran', 'Saljith Subhash', 'Máire McCarron',
  'Shane Minogue', 'Rob Kiely',
];
const seedTeam = team
  .filter((t) => !unpublished(t))
  .map((t) => {
    const f = t.fieldData;
    const name = f.name.trim();
    const order = LIVE_TEAM_ORDER.indexOf(name);
    return {
      _id: `team-${f.slug}`,
      _type: 'teamMember',
      name,
      slug: f.slug,
      role: f.title?.trim() || '',
      headshot: img(f.headshot, name),
      linkedin: f['linkedin-profile'] || null,
      x: f['x-profile'] || null,
      onExecutiveTeam: !!f['on-executive-team'],
      onBoard: !!f['on-board-of-directors'],
      seniorAdvisor: !!f['are-they-a-senior-advisor'],
      order: order === -1 ? 999 : order,
    };
  })
  .sort((a, b) => a.order - b.order);

const seedPostCats = postCats.map((c) => ({
  _id: `postCategory-${c.fieldData.slug}`,
  _type: 'postCategory',
  name: c.fieldData.name,
  slug: c.fieldData.slug,
}));

function post(p, type) {
  const f = p.fieldData;
  const author = f['post-author'] ? teamById[f['post-author']] : null;
  const cat = postCatById[f['blog-post-category']];
  return {
    _id: `${type}-${f.slug}`,
    _type: 'post',
    type,
    title: f.name.trim(),
    slug: f.slug,
    summary: f['post-summary']?.trim() || '',
    category: cat ? { name: cat.fieldData.name, slug: cat.fieldData.slug } : null,
    author: author ? { name: author.fieldData.name.trim(), role: author.fieldData.title, headshot: img(author.fieldData.headshot) } : null,
    mainImage: f['main-image']
      ? { ...img(f['main-image'], f['main-image-seo-alt-text'] || f['main-image-seo-title']), title: f['main-image-seo-title'] || '' }
      : null,
    featured: !!f.featured,
    publishedAt: f['first-posted'],
    bodyHtml: rich(f['post-body']),
    updatedAt: p.lastPublished,
    draft: unpublished(p),
  };
}
const seedPosts = [...blog.map((p) => post(p, 'blog')), ...guides.map((p) => post(p, 'guide'))];

// Legacy case studies: kept as HTML here; the Heineken-format rebuild lives in src/data/case-studies/*.
const seedLegacyCases = caseStudies.map((c) => {
  const f = c.fieldData;
  return {
    webflowSlug: f.slug,
    title: f.name.trim(),
    clientName: f['client-name'],
    industry: slugOf(industryById, f.industry),
    headerImage: img(f['header-image']),
    bodyHtml: rich(f['case-study-content']),
    testimonials: [f['highlight-testimonial'], f['highlight-testimonial-2']]
      .filter(Boolean)
      .map((id) => `testimonial-${testimonials.find((t) => t.id === id)?.fieldData.slug}`),
  };
});

write(seedDir, 'industries', seedIndustries);
write(seedDir, 'clients', seedClients);
write(seedDir, 'testimonials', seedTestimonials);
write(seedDir, 'team', seedTeam);
write(seedDir, 'postCategories', seedPostCats);
write(seedDir, 'posts', seedPosts);
write(path.join(ROOT, 'scripts/migrate'), 'legacy-case-studies', seedLegacyCases);

// ---------- Astro content collections (repo-managed SEO pages) ----------
const testimonialRef = (id) => (id ? `testimonial-${testimonials.find((t) => t.id === id)?.fieldData.slug}` : null);
const teamRef = (id) => (id && teamById[id] ? `team-${teamById[id].fieldData.slug}` : null);
const svg = (s) => (s && /^\s*<svg[\s>]/i.test(s) ? s.trim() : null);

writeCollection(
  'insight-categories',
  insightCats.map((c) => {
    const f = c.fieldData;
    return {
      slug: f.slug,
      name: f.name,
      h1: f['h1-main-heading'],
      shortDescription: f['header-short-description-text'] || '',
      additionalDescriptionHtml: rich(f['header-additional-description']),
      headerImage: img(f['header-image']),
      insightsIntro: f['discover-individual-insights-support-text'] || null,
      businessQuestionsIntroHtml: rich(f['business-questions-for-insight-category-support-text']),
      explainerHtml: rich(f['insight-category-explainer-text']),
      cta: { heading: f['form-call-to-action-heading'], support: f['form-call-to-action-support-text'] || null },
      createdOn: c.createdOn,
      draft: unpublished(c),
    };
  }),
);

writeCollection(
  'insights',
  insights.map((c) => {
    const f = c.fieldData;
    return {
      slug: f.slug,
      name: f.name,
      h1: f['h1-main-heading'],
      shortDescription: f['header-short-description-text'] || '',
      additionalDescriptionHtml: rich(f['header-additional-description']),
      headerImage: img(f['header-image']),
      explainerHtml: rich(f['insight-explainer-text']),
      category: slugOf(insightCatById, f['insight-category']),
      businessAreas: (f['business-areas'] || []).map((id) => slugOf(bizAreaById, id)).filter(Boolean),
      stats: [1, 2, 3]
        .map((n) => ({ value: f[`insight-stat-${n}-large-number`], label: f[`insight-stat-${n}-support-text`] }))
        .filter((s) => s.value),
      relatedCaseStudy: caseSlug(f['related-case-study']),
      relatedTestimonial: testimonialRef(f['related-testimonial']),
      iconSvg: svg(f['svg-code-for-icon']),
      cta: { heading: f['form-call-to-action-heading'], support: f['form-call-to-action-support-text'] || null },
      createdOn: c.createdOn,
      draft: unpublished(c),
    };
  }),
);

writeCollection(
  'business-areas',
  bizAreas.map((c) => {
    const f = c.fieldData;
    return {
      slug: f.slug,
      name: f.name,
      h1: f['h1-main-heading'] || f.name,
      shortDescription: f['header-short-description'] || '',
      additionalDescriptionHtml: rich(f['header-additional-description']),
      headerImage: img(f['header-image']),
      explainerHtml: rich(f['business-area-explainer-text']),
      businessQuestionsIntroHtml: rich(f['business-questions-for-business-area-support-text']),
      iconSvg: svg(f['business-area-icon-svg-code']),
      cta: { heading: f['form-call-to-action-heading'], support: f['form-call-to-action-support-text'] || null },
      createdOn: c.createdOn,
      draft: unpublished(c),
    };
  }),
);

writeCollection(
  'business-questions',
  bizQuestions.map((c) => {
    const f = c.fieldData;
    return {
      slug: f.slug,
      name: f.name,
      shortDescription: f['header-short-description'] || '',
      additionalDescriptionHtml: rich(f['header-additional-description']),
      headerImage: img(f['header-image']),
      explainerHtml: rich(f['business-question-explainer-text']),
      businessArea: slugOf(bizAreaById, f['business-area']),
      insightCategory: slugOf(insightCatById, f['insights-category']),
      relatedCaseStudy: caseSlug(f['related-case-study']),
      relatedTestimonial: testimonialRef(f['related-testimonial-2']),
      iconSvg: svg(f['svg-icon-code']),
      teamMessages: [1, 2, 3]
        .map((n) => ({ person: teamRef(f[`bounce-team-message-${n}-person`]), message: f[`bounce-team-message-${n}`] || null }))
        .filter((m) => m.message),
      cta: { heading: f['form-call-to-action-heading'], support: f['form-call-to-action-heading-support-text'] || null },
      createdOn: c.createdOn,
      draft: unpublished(c),
    };
  }),
);

console.log(`Downloading ${assets.size} CMS assets…`);
await downloadAll([...assets]);
console.log('seed + content collections written');
