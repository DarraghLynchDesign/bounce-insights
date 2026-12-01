// Ports static Webflow pages (raw HTML from the live site) into Astro page + section components.
//
// Usage: node scripts/port/port-pages.mjs <raw-html-dir>
//
// For every page in PAGES it:
//   - splits <main> into one component per top-level section (src/components/pages/<page>/NN-Name.astro)
//   - rewrites Webflow CDN asset URLs to /assets/wf/* and downloads the files into public/
//   - rewrites absolute bounceinsights.com links to root-relative paths
//   - strips Webflow runtime attributes and converts IX2 "hidden until scrolled" states to data-reveal
//   - keeps page-specific inline <style>/<script> (site-wide code lives in BaseLayout)
//   - writes src/pages/<route>.astro wired to BaseLayout and the page's Webflow CSS
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { ROOT, findAssetUrls, downloadAll, rewriteAssetUrlsInText } from './lib.mjs';
import { cleanFragment, serialize, pascal } from './transform.mjs';

const RAW = path.resolve(process.argv[2] || '');
if (!process.argv[2] || !fs.existsSync(RAW)) {
  console.error('Pass the directory holding raw page HTML (index.html, about-us.html, …)');
  process.exit(1);
}

// route -> { file in RAW, Webflow page id (used to find the page CSS), component folder name }
export const PAGES = [
  { route: 'index', file: 'index.html', pageId: '6605d052b6285185135a5767', name: 'home' },
  { route: 'why-choose-bounce', file: 'why-choose-bounce.html', pageId: '661ee7e37d14c8bf6a15bdac', name: 'why-choose-bounce' },
  { route: 'contact', file: 'contact.html', pageId: '6629797fd3bc2634b9882043', name: 'contact' },
  { route: 'about-us', file: 'about-us.html', pageId: '663a7d75b7df5d27192cacc3', name: 'about-us' },
  { route: 'clients', file: 'clients.html', pageId: '663bf93971adf118a709017d', name: 'clients' },
  { route: 'business-questions/index', file: 'business-questions.html', pageId: '663410cdc00fd468aa88bfb6', name: 'business-questions' },
  { route: 'app-support', file: 'app-support.html', pageId: '66a47f34e66a77a3c12a462a', name: 'app-support' },
  { route: 'blog/index', file: 'blog.html', pageId: '6678db567992a0c5935b9f9f', name: 'blog' },
  { route: 'guides/index', file: 'guides.html', pageId: '66790d5a78c3688c13b21278', name: 'guides' },
  // Heineken is converted to block data (scripts/migrate/extract-heineken.mjs) and rendered by /case-studies/[slug]
  { route: null, file: 'case-studies/heineken.html', pageId: '6af3c55f83bb0b99d925f4d1', name: 'case-study-heineken' },
  { route: 'legal/client-terms-conditions', file: 'legal/client-terms-conditions.html', pageId: '664372ef27516cbdae0d03cb', name: 'legal-client-terms' },
  { route: 'legal/privacy-policy', file: 'legal/privacy-policy.html', pageId: '6645f6f0302265200ebd0fbf', name: 'legal-privacy-policy' },
  { route: 'legal/terms-and-conditions', file: 'legal/terms-and-conditions.html', pageId: '6645f72d84bfda7dca3e018b', name: 'legal-terms-and-conditions' },
  { route: 'legal/client-privacy-policy', file: 'legal/client-privacy-policy.html', pageId: '6645f753713bc3bee80605c0', name: 'legal-client-privacy-policy' },
  { route: 'legal/services-agreement-dpa', file: 'legal/services-agreement-dpa.html', pageId: '66476f125afa9d658cbd8c7d', name: 'legal-services-agreement-dpa' },
  // 404 is hand-maintained (src/pages/404.astro): Webflow's utility page had no site chrome
  // CMS template samples: converted for reference, then hand-bound to data in src/pages/**/[slug].astro
  { route: null, file: 'blog/the-future-of-panels.html', pageId: '6663cf666d0b6221d9e0db44', name: '_template-blog-post' },
  { route: null, file: 'guides/survey-design.html', pageId: '6673de68cbae51c127413494', name: '_template-guide' },
  { route: null, file: 'insight/concept-testing.html', pageId: '6605de1a77cbfa2a3dd39792', name: '_template-insight' },
  { route: null, file: 'insights/testing.html', pageId: '66074a6c7faf2ee81afea2d5', name: '_template-insight-category' },
  { route: null, file: 'business-question/how-is-my-brand-performing-versus-competitors.html', pageId: '66083eb0f2e22996f7641275', name: '_template-business-question' },
  { route: null, file: 'business-questions/brand.html', pageId: '66083ffaf9f32d65dc158848', name: '_template-business-area' },
  { route: null, file: 'client/on-a-quest-for-consumer-centricity-with-pernod-ricard.html', pageId: '6608b6708c78bf48af91cb8c', name: '_template-case-study-legacy' },
];

// Markers for code that is site-wide (rendered once by BaseLayout) rather than page-specific.
const SITEWIDE_MARKERS = [
  '-webkit-font-smoothing: antialiased',
  'hubspot-messages-iframe-container',
  'consent", "default"',
  'googletagmanager.com/gtm.js',
  'hsConversationsSettings',
  'initialiseSitewideCode',
  'orestbida/cookieconsent',
  '#cc-main',
  'wemail-msg',
  'SUPPORT_URL',
  'Footer-Newsletter-Form-Hubspot',
  'w-mod-',
];
// Code that is broken on the live site (e.g. jQuery written with typographic quotes) and is dropped.
const BROKEN_MARKERS = ['.form_field-select-item'];
const isSitewide = (code) => SITEWIDE_MARKERS.some((m) => code.includes(m)) || BROKEN_MARKERS.some((m) => code.includes(m));

function pageSeo($) {
  const meta = (sel) => $(sel).attr('content') || undefined;
  return {
    title: $('head > title').first().text(),
    description: meta('meta[name="description"]'),
    ogTitle: meta('meta[property="og:title"]'),
    ogDescription: meta('meta[property="og:description"]'),
    ogImage: meta('meta[property="og:image"]'),
    canonical: $('link[rel="canonical"]').attr('href'),
    noindex: $('meta[name="robots"]').attr('content')?.includes('noindex') || undefined,
  };
}

const allAssets = new Set();
const report = [];

for (const page of PAGES) {
  const file = path.join(RAW, page.file);
  if (!fs.existsSync(file)) {
    console.warn(`skip ${page.file} (missing)`);
    continue;
  }
  const $ = cheerio.load(fs.readFileSync(file, 'utf8'));
  const seo = pageSeo($);
  if (seo.ogImage) {
    findAssetUrls(seo.ogImage).forEach((u) => allAssets.add(u));
    seo.ogImage = rewriteAssetUrlsInText(seo.ogImage);
  }

  // Page-specific head code (inline styles/scripts that are not site-wide)
  const headCode = [];
  $('head style, head script').each((_, el) => {
    const code = $(el).html() || '';
    if (!code.trim() || $(el).attr('src') || isSitewide(code)) return;
    if ($(el).attr('type') === 'text/plain') return;
    headCode.push($(el));
  });

  // Page body: sections inside <main>, or page-wrapper children minus chrome
  let $main = $('main.main-wrapper').first();
  if (!$main.length) $main = $('.page-wrapper > .main-wrapper').first();
  if (!$main.length) $main = $('main').first();
  const $sections = $main.length
    ? $main.children()
    : $('.page-wrapper').children().not('.navbar_component, footer, .global-styles');

  // Page-specific scripts outside <main> (body-end page code)
  const tailCode = [];
  $('body > script, body > style, .page-wrapper > script, .page-wrapper > style').each((_, el) => {
    const code = $(el).html() || '';
    if (!code.trim() || $(el).attr('src') || isSitewide(code)) return;
    tailCode.push($(el));
  });

  // Pages with a route become src components; template samples (route: null) are reference material for
  // bind_seo.py / extract-heineken.mjs and live outside src.
  const dir = page.route ? path.join(ROOT, 'src/components/pages', page.name) : path.join(ROOT, 'scripts/port/samples', page.name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });

  const imports = [];
  const usages = [];
  const usedNames = new Map();
  let dynLists = 0;
  let usesGsap = false;
  let usesJquery = false;

  $sections.each((i, el) => {
    const $el = $(el);
    if (!['tag', 'script', 'style'].includes(el.type)) return;
    // Forms are replaced by shared components; keep markup but flag for the report
    const assets = cleanFragment($, $el);
    assets.forEach((u) => allAssets.add(u));
    dynLists += $el.find('.w-dyn-list').length;
    const html = serialize($, $el);
    if (/\bgsap\b/.test(html)) usesGsap = true;
    if (/\$\(|jQuery/.test($el.find('script').text())) usesJquery = true;

    const cls = ($el.attr('class') || el.tagName).split(' ')[0];
    let base = pascal(cls);
    const n = (usedNames.get(base) || 0) + 1;
    usedNames.set(base, n);
    if (n > 1) base += n;
    const compName = `${String(i + 1).padStart(2, '0')}-${base}`;
    const ident = base;
    fs.writeFileSync(
      path.join(dir, `${compName}.astro`),
      `---\n// Ported from Webflow: ${page.file} (${cls})\n---\n${html}\n`,
    );
    imports.push({ ident, compName });
    usages.push(`  <${ident} />`);
  });

  const writeCode = (list, fileName, label) => {
    if (!list.length) return false;
    const html = list
      .map(($el) => {
        cleanFragment($, $el).forEach((u) => allAssets.add(u));
        return serialize($, $el);
      })
      .join('\n');
    if (/\bgsap\b/.test(html)) usesGsap = true;
    fs.writeFileSync(path.join(dir, fileName), `---\n// ${label} from Webflow (${page.file})\n---\n${html}\n`);
    return true;
  };
  const hasHead = writeCode(headCode, 'PageHead.astro', 'Page-specific <head> code');
  const hasTail = writeCode(tailCode, 'PageScripts.astro', 'Page-specific end-of-body code');
  const extra = [hasHead, hasTail].filter(Boolean);

  report.push({ page: page.file, sections: usages.length, dynLists, usesGsap, usesJquery, pageCode: extra.length });

  if (!page.route) continue;

  const depth = page.route.split('/').length - 1;
  const up = '../'.repeat(depth + 1);
  const cssFile = fs
    .readdirSync(path.join(ROOT, 'src/styles/webflow/pages'))
    .find((f) => f.includes(page.pageId));
  const lines = [
    '---',
    `import BaseLayout from '${up}layouts/BaseLayout.astro';`,
    cssFile ? `import '${up}styles/webflow/pages/${cssFile}';` : '// (no page-specific Webflow CSS for this page)',
    ...imports.map(({ ident, compName }) => `import ${ident} from '${up}components/pages/${page.name}/${compName}.astro';`),
    hasHead ? `import PageHead from '${up}components/pages/${page.name}/PageHead.astro';` : '',
    hasTail ? `import PageScripts from '${up}components/pages/${page.name}/PageScripts.astro';` : '',
    '',
    `const seo = ${JSON.stringify(seo, null, 2)};`,
    '---',
    `<BaseLayout seo={seo}${usesGsap ? ' gsap' : ''}>`,
    hasHead ? '  <PageHead slot="head" />' : '',
    ...usages,
    hasTail ? '  <PageScripts />' : '',
    '</BaseLayout>',
    '',
  ].filter((l) => l !== '');
  const out = path.join(ROOT, 'src/pages', `${page.route}.astro`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, lines.join('\n') + '\n');
}

console.table(report);
fs.writeFileSync(path.join(ROOT, 'scripts/port/.assets-pages.json'), JSON.stringify([...allAssets], null, 1));
console.log(`Downloading ${allAssets.size} assets…`);
await downloadAll([...allAssets]);
console.log('done');
