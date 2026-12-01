// Shared helpers for porting the Webflow export into Astro.
// One-off migration tooling: kept in the repo so the port is reproducible and auditable.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ROOT = path.resolve(new URL('../..', import.meta.url).pathname);
export const PUBLIC_ASSET_DIR = path.join(ROOT, 'public/assets/wf');
export const PUBLIC_ASSET_URL = '/assets/wf';

const ASSET_HOST_RE =
  /https?:\/\/(?:cdn\.prod\.website-files\.com|uploads-ssl\.webflow\.com|assets-global\.website-files\.com|assets\.website-files\.com|global-uploads\.webflow\.com)\/[^\s"'<>,]+/g;

export function findAssetUrls(text) {
  return [...new Set((text.match(ASSET_HOST_RE) || []).map((u) => u.replace(/&amp;/g, '&')))];
}

/** Stable, readable local filename for a Webflow CDN URL. */
export function localNameFor(url) {
  const u = new URL(url);
  let base = decodeURIComponent(u.pathname.split('/').pop() || 'asset');
  // Webflow-hosted custom code files look like "<site>%2F<id>%2F<id>%2Fname.js"
  base = base.split('/').pop();
  base = base
    .normalize('NFKD')
    .replace(/[^\w.\-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-(?=\.)/g, '');
  if (base.length > 120) {
    const ext = path.extname(base);
    base = base.slice(0, 100) + '-' + crypto.createHash('md5').update(url).digest('hex').slice(0, 6) + ext;
  }
  return base;
}

export function localUrlFor(url) {
  return `${PUBLIC_ASSET_URL}/${localNameFor(url)}`;
}

export async function downloadAll(urls, { concurrency = 8, log = true } = {}) {
  fs.mkdirSync(PUBLIC_ASSET_DIR, { recursive: true });
  const queue = [...new Set(urls)];
  const failed = [];
  async function worker() {
    while (queue.length) {
      const url = queue.shift();
      const dest = path.join(PUBLIC_ASSET_DIR, localNameFor(url));
      if (fs.existsSync(dest) && fs.statSync(dest).size > 0) continue;
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
      } catch (e) {
        failed.push(`${url} (${e.message})`);
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  if (log && failed.length) console.warn(`Failed to download ${failed.length} assets:\n  ` + failed.join('\n  '));
  return failed;
}

/** Map a live-site URL (absolute or relative) to the clean root-relative path used by the Astro site. */
export function internalHref(href) {
  if (!href) return href;
  const m = href.match(/^https?:\/\/(?:www\.)?bounceinsights\.com(\/[^?#]*)?([?#].*)?$/);
  if (!m) return href;
  let p = (m[1] || '/').replace(/\/+$/, '') || '/';
  p = p.replace(/%20/g, '').replace(/\/\s+/g, '/');
  return p + (m[2] || '');
}

export function rewriteAssetUrlsInText(text) {
  return text.replace(ASSET_HOST_RE, (u) => localUrlFor(u.replace(/&amp;/g, '&')));
}
