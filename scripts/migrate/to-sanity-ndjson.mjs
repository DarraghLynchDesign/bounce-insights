// Converts the migrated seed data (src/data/seed/*.json) into a Sanity import file:
//   scripts/migrate/out/content.ndjson
// Rich text HTML -> Portable Text; local images -> `_sanityAsset` references that `sanity dataset import`
// uploads automatically.
//
// Usage:
//   node scripts/migrate/to-sanity-ndjson.mjs
//   cd studio && SANITY_STUDIO_PROJECT_ID=<id> npx sanity dataset import ../scripts/migrate/out/content.ndjson production
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { htmlToBlocks } from '@portabletext/block-tools';
import { compileSchema } from '@portabletext/schema';
import { ROOT } from '../port/lib.mjs';

const seed = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/seed', f), 'utf8'));
const OUT = path.join(ROOT, 'scripts/migrate/out');
fs.mkdirSync(OUT, { recursive: true });

// ---------- images
/** Local public URL -> highest-resolution file on disk -> Sanity asset reference */
function localFile(url) {
  if (!url || !url.startsWith('/assets/')) return null;
  const m = url.match(/^\/assets\/img\/(.*)-\d+w\.webp$/);
  if (m) {
    const dir = path.join(ROOT, 'public/assets/img');
    const best = fs
      .readdirSync(dir)
      .filter((f) => f.startsWith(`${m[1]}-`) && /-\d+w\.webp$/.test(f) && f.slice(m[1].length + 1).match(/^\d+w\.webp$/))
      .sort((a, b) => parseInt(b.slice(m[1].length + 1)) - parseInt(a.slice(m[1].length + 1)))[0];
    return best ? path.join(dir, best) : null;
  }
  const p = path.join(ROOT, 'public', decodeURIComponent(url));
  return fs.existsSync(p) ? p : null;
}
function image(img, extra = {}) {
  const file = localFile(img?.url);
  if (!file) return undefined;
  return { _type: 'image', _sanityAsset: `image@file://${file}`, ...(img.alt ? { alt: img.alt } : {}), ...extra };
}

// ---------- rich text
const ptSchema = compileSchema({
  styles: ['normal', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote'].map((name) => ({ name })),
  lists: [{ name: 'bullet' }, { name: 'number' }],
  decorators: ['strong', 'em', 'underline', 'highlight'].map((name) => ({ name })),
  annotations: [{ name: 'link', fields: [{ name: 'href', type: 'string' }] }],
  blockObjects: [
    { name: 'image', fields: [{ name: 'alt', type: 'string' }, { name: 'caption', type: 'string' }] },
    { name: 'embed', fields: [{ name: 'html', type: 'string' }] },
  ],
});

const rules = [
  // Pink highlight used on case studies
  {
    deserialize(el, next) {
      if (el.tagName?.toLowerCase() !== 'span' || !el.classList?.contains('cs-highlight')) return undefined;
      return { _type: '__decorator', name: 'highlight', children: next(el.childNodes) };
    },
  },
  // Webflow rich-text figures / bare images
  {
    deserialize(el) {
      const tag = el.tagName?.toLowerCase();
      if (tag !== 'figure' && tag !== 'img') return undefined;
      const img = tag === 'img' ? el : el.querySelector('img');
      if (img) {
        const asset = image({ url: img.getAttribute('src'), alt: img.getAttribute('alt') || '' });
        const caption = el.querySelector?.('figcaption')?.textContent?.trim();
        if (asset) return { ...asset, ...(caption ? { caption } : {}) };
      }
      const iframe = el.querySelector?.('iframe');
      if (iframe) return { _type: 'embed', html: iframe.outerHTML };
      return undefined;
    },
  },
  // Embeds (iframes inside .w-embed / w-richtext-figure-type-video)
  {
    deserialize(el) {
      const tag = el.tagName?.toLowerCase();
      if (tag === 'iframe') return { _type: 'embed', html: el.outerHTML };
      if (tag === 'div' && el.classList?.contains('w-embed')) return { _type: 'embed', html: el.innerHTML.trim() };
      return undefined;
    },
  },
];

const toPT = (html) =>
  html
    ? htmlToBlocks(html, ptSchema, { parseHtml: (h) => new JSDOM(h).window.document, rules })
        // Webflow's empty spacer paragraphs carry no content in Portable Text
        .filter((b) => !(b._type === 'block' && b.children.every((c) => !c.text || !c.text.replace(/[‍\s]/g, ''))))
    : undefined;

const ref = (_ref) => (_ref ? { _type: 'reference', _ref } : undefined);
const slug = (current) => ({ _type: 'slug', current });
const clean = (o) => JSON.parse(JSON.stringify(o)); // drop undefined

// ---------- documents
const docs = [];

for (const i of seed('industries.json')) docs.push({ _id: i._id, _type: 'industry', name: i.name, slug: slug(i.slug) });

for (const c of seed('clients.json')) {
  // Case study seed data has the best logos; prefer them
  const cs = seed('caseStudies.json').find((s) => s.client.slug === c.slug);
  docs.push({ _id: c._id, _type: 'client', name: c.name, slug: slug(c.slug), logo: image(cs?.client.logo ?? c.logo), industry: ref(c.industry?._id) });
}

for (const t of seed('testimonials.json'))
  docs.push({ _id: t._id, _type: 'testimonial', quote: t.quote, name: t.name, role: t.role, headshot: image(t.headshot), client: ref(t.client?._id), isBounceStaff: t.isBounceStaff });

for (const m of seed('team.json'))
  docs.push({
    _id: m._id,
    _type: 'teamMember',
    name: m.name,
    slug: slug(m.slug),
    role: m.role,
    headshot: image(m.headshot),
    linkedin: m.linkedin ?? undefined,
    x: m.x ?? undefined,
    onExecutiveTeam: m.onExecutiveTeam,
    onBoard: m.onBoard,
    seniorAdvisor: m.seniorAdvisor,
    order: m.order,
  });

for (const c of seed('postCategories.json')) docs.push({ _id: c._id, _type: 'postCategory', name: c.name, slug: slug(c.slug) });

const team = seed('team.json');
for (const p of seed('posts.json')) {
  const author = p.author ? team.find((m) => m.name === p.author.name) : null;
  docs.push({
    _id: p._id,
    _type: 'post',
    type: p.type,
    title: p.title,
    slug: slug(p.slug),
    summary: p.summary,
    mainImage: p.mainImage ? image(p.mainImage, p.mainImage.title ? { title: p.mainImage.title } : {}) : undefined,
    body: toPT(p.bodyHtml),
    category: ref(p.category ? `postCategory-${p.category.slug}` : null),
    author: ref(author?._id),
    featured: p.featured,
    publishedAt: p.publishedAt,
    updatedAt: p.updatedAt,
  });
}

for (const s of seed('caseStudies.json')) {
  docs.push({
    _id: s._id,
    _type: 'caseStudy',
    title: s.title,
    slug: slug(s.slug),
    order: s.order,
    client: ref(s.client._id),
    heading: s.heading,
    meta: s.meta.map((m, i) => ({ _key: `m${i}`, ...m })),
    heroImage: image(s.heroImage),
    excerpt: s.excerpt,
    publishedAt: s.publishedAt,
    ogTitle: s.seo?.ogTitle,
    seo: { _type: 'seo', title: s.seo?.title, description: s.seo?.description, ogImage: image(s.seo?.ogImage) },
    sections: s.sections.map((sec) => ({
      _type: 'csSection',
      _key: sec._key,
      style: sec.style,
      gridVariant: sec.gridVariant,
      motifs: sec.motifs,
      blocks: sec.blocks.map((b) => {
        const { html, image: img, items, ...rest } = b;
        const out = { ...rest };
        if (b._type === 'csText' || b._type === 'csQuote') out.body = toPT(b._type === 'csQuote' ? `<p>${html}</p>` : html);
        if (b._type === 'csFigure') out.image = image(img);
        if (b._type === 'csChallenges')
          out.items = items.map((it) => ({ _key: it._key, _type: 'challenge', title: it.title, quote: it.quote?.replace(/<[^>]+>/g, ''), text: it.text, icon: it.icon ? image({ url: it.icon }) : undefined }));
        return out;
      }),
    })),
  });
}

const out = path.join(OUT, 'content.ndjson');
fs.writeFileSync(out, docs.map((d) => JSON.stringify(clean(d))).join('\n') + '\n');
const counts = docs.reduce((a, d) => ((a[d._type] = (a[d._type] ?? 0) + 1), a), {});
console.log(`wrote ${docs.length} documents to ${path.relative(ROOT, out)}`, counts);
