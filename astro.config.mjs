// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';
import { redirects } from './src/data/redirects.mjs';

export default defineConfig({
  site: 'https://www.bounceinsights.com',
  // Pages are static by default; only API routes that opt out with `prerender = false` run as functions.
  output: 'static',
  adapter: vercel({
    webAnalytics: { enabled: false },
  }),
  trailingSlash: 'never',
  build: {
    format: 'file',
  },
  redirects,
  integrations: [
    sitemap({
      // /new/* is the redesign preview (noindex, compared via the header switcher)
      filter: (page) => !/\/(404|thank-you)$/.test(page) && !/\/new(\/|$)/.test(new URL(page).pathname),
    }),
  ],
  prefetch: {
    prefetchAll: false,
    defaultStrategy: 'hover',
  },
});
