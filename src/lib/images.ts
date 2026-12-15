// Responsive image helpers for CMS-driven images.
//  - Local (migrated) images live in public/assets/img as <name>-<width>w.webp variants.
//  - Sanity images are resized on the fly by the Sanity CDN.
import fs from 'node:fs';
import path from 'node:path';

const SANITY_WIDTHS = [400, 800, 1200, 1600, 2000];
let localIndex: Map<string, number[]> | null = null;

function index() {
  if (localIndex) return localIndex;
  localIndex = new Map();
  const dir = path.join(process.cwd(), 'public/assets/img');
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir)) {
      const m = f.match(/^(.*)-(\d+)w\.webp$/);
      if (!m) continue;
      const list = localIndex.get(m[1]) ?? [];
      list.push(Number(m[2]));
      localIndex.set(m[1], list);
    }
    for (const list of localIndex.values()) list.sort((a, b) => a - b);
  }
  return localIndex;
}

/** srcset string for an image URL, or undefined when there is nothing to choose between. */
export function srcset(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('https://cdn.sanity.io/')) {
    return SANITY_WIDTHS.map((w) => {
      const u = new URL(url);
      u.searchParams.set('w', String(w));
      u.searchParams.set('auto', 'format');
      return `${u} ${w}w`;
    }).join(', ');
  }
  const m = url.match(/^\/assets\/img\/(.*)-\d+w\.webp$/);
  if (!m) return undefined;
  const widths = index().get(m[1]);
  if (!widths || widths.length < 2) return undefined;
  return widths.map((w) => `/assets/img/${m[1]}-${w}w.webp ${w}w`).join(', ');
}

/** URL of the smallest variant at least `minWidth` wide (the largest if none is), for places that draw
 *  an image at a fixed size and so have no use for a srcset (e.g. the spiral of team headshots). */
export function sizedSrc(url: string, minWidth: number): string {
  if (url.startsWith('https://cdn.sanity.io/')) {
    const u = new URL(url);
    u.searchParams.set('w', String(minWidth));
    u.searchParams.set('auto', 'format');
    return u.toString();
  }
  const m = url.match(/^\/assets\/img\/(.*)-\d+w\.webp$/);
  const widths = m && index().get(m[1]);
  if (!m || !widths?.length) return url;
  const w = widths.find((v) => v >= minWidth) ?? widths.at(-1);
  return `/assets/img/${m[1]}-${w}w.webp`;
}

/** Natural width of a local optimised image (its largest variant), used as the <img width> so layout
 *  matches Webflow (which sized these images by intrinsic width) while srcset/sizes stay economical. */
export function intrinsicWidth(url: string | null | undefined): number | undefined {
  const m = url?.match(/^\/assets\/img\/(.*)-\d+w\.webp$/);
  if (!m) return undefined;
  return index().get(m[1])?.at(-1);
}
