// Checks every internal link and asset reference in the built site resolves to a file or a redirect.
// Usage: npm run build && node scripts/check-links.mjs
import fs from 'node:fs';
import path from 'node:path';
import { redirects } from '../src/data/redirects.mjs';

const OUT = '.vercel/output/static';
const pages = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.html')) pages.push(p);
  }
})(OUT);

const exists = (url) => {
  const p = decodeURIComponent(url.split(/[?#]/)[0]);
  if (p === '' || p === '/') return true;
  if (redirects[p]) return true;
  if (p.startsWith('/api/')) return true;
  return [p, `${p}.html`, `${p}/index.html`].some((c) => fs.existsSync(path.join(OUT, c)) && fs.statSync(path.join(OUT, c)).isFile());
};

const broken = new Map();
for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8');
  for (const [, attr, val] of html.matchAll(/\s(href|src)="(\/[^"]*)"/g)) {
    if (val.startsWith('//')) continue;
    if (!exists(val)) broken.set(val, [...(broken.get(val) ?? []), path.relative(OUT, file)]);
  }
  for (const [, val] of html.matchAll(/srcset="([^"]+)"/g)) {
    for (const part of val.split(',')) {
      const u = part.trim().split(/\s+/)[0];
      if (u.startsWith('/') && !exists(u)) broken.set(u, [...(broken.get(u) ?? []), path.relative(OUT, file)]);
    }
  }
}
console.log(`${pages.length} pages checked`);
for (const [url, where] of broken) console.log(`BROKEN ${url}  (${[...new Set(where)].slice(0, 3).join(', ')}${where.length > 3 ? ', …' : ''})`);
process.exit(broken.size ? 1 : 0);
