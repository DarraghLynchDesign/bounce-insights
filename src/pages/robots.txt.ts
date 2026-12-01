// robots.txt: blocks crawlers on every deployment except the real site (SITE_INDEXABLE=true on the
// production domain at cutover), so vercel.app previews never compete with bounceinsights.com in search.
import type { APIRoute } from 'astro';

export const GET: APIRoute = () => {
  const indexable = import.meta.env.SITE_INDEXABLE === 'true';
  const body = indexable
    ? 'User-agent: *\nAllow: /\n\nSitemap: https://www.bounceinsights.com/sitemap-index.xml\n'
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain' } });
};
