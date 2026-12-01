// Quick technical SEO report over the built site: title/description length, H1 count, canonical, JSON-LD, alt text.
// Usage: npm run build && node scripts/seo-audit.mjs [--md]
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const OUT = '.vercel/output/static';
const rows = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === 'index.html' || (e.name.endsWith('.html') && !p.includes('/_astro/'))) {
      const $ = cheerio.load(fs.readFileSync(p, 'utf8'));
      const route = '/' + path.relative(OUT, p).replace(/(\/)?index\.html$/, '').replace(/\.html$/, '');
      const title = $('head > title').text();
      const desc = $('meta[name="description"]').attr('content') || '';
      const imgs = $('main img');
      rows.push({
        route,
        title: title.length,
        desc: desc.length,
        h1: $('h1').length,
        canonical: $('link[rel=canonical]').attr('href') ? 'y' : 'n',
        jsonld: $('script[type="application/ld+json"]').length,
        noAlt: imgs.filter((_, i) => $(i).attr('alt') === undefined).length,
        issues: [
          !title && 'no title',
          title.length > 65 && 'long title',
          !desc && 'no description',
          desc.length > 165 && 'long description',
          $('h1').length !== 1 && `${$('h1').length} h1`,
        ].filter(Boolean).join(', '),
      });
    }
  }
})(OUT);
rows.sort((a, b) => a.route.localeCompare(b.route));
if (process.argv.includes('--md')) {
  console.log('| Route | Title | Desc | H1 | JSON-LD | Issues |\n|---|---|---|---|---|---|');
  for (const r of rows) console.log(`| ${r.route} | ${r.title} | ${r.desc} | ${r.h1} | ${r.jsonld} | ${r.issues || '—'} |`);
} else console.table(rows);
