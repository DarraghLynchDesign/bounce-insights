# Migration & cutover checklist

## Decisions / input needed from Bounce

- [ ] **HubSpot form IDs** for *Book a demo* and *App support* (or confirmation of how Webflow submissions currently reach HubSpot). Set `HUBSPOT_FORM_DEMO` and `HUBSPOT_FORM_SUPPORT`. Check the HubSpot property names in `src/lib/forms.ts` (`hear_about_bounce`, `business_question`, `message`, `conversion_page`) exist on those forms, or adjust them.
- [ ] **Sanity project**: create it under a Bounce-owned Sanity organisation (free plan is enough), then import the content (below).
- [ ] **Vercel project**: under Bounce's team (or an agency team with Bounce as owner) and connected to this repo.
- [ ] **Heineken case study is `noindex` on Webflow**: confirm it should be indexed (the rebuild indexes it).
- [ ] **Pernod Ricard / Coca-Cola HBC**: confirm both are still happy to be featured, and supply hero photography.
- [ ] Optional: **Cloudflare Turnstile** keys (`PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`) for spam protection on forms.

## Before DNS cutover

1. **Export Webflow's 301 redirects** (Site settings → Publishing → 301 redirects; the API doesn't expose them) and add them to `src/data/redirects.mjs`. Known so far: `/case-studies` → `/clients`.
2. **Sanity**
   ```bash
   node scripts/migrate/to-sanity-ndjson.mjs
   cd studio && npm install
   SANITY_STUDIO_PROJECT_ID=<id> npx sanity dataset import ../scripts/migrate/out/content.ndjson production
   SANITY_STUDIO_PROJECT_ID=<id> npm run deploy
   ```
   Add CORS origin for the Studio host, then set `SANITY_PROJECT_ID` on Vercel. Add a Sanity webhook → Vercel Deploy Hook (publish = rebuild).
3. **Vercel env vars** from `.env.example`.
4. **Preview QA** on the Vercel preview URL:
   - submit each form once with a test contact and confirm it lands in HubSpot;
   - check GTM Preview (Consent Mode default → update, tags firing after consent);
   - run Lighthouse;
   - run `node scripts/check-links.mjs` against the build.
5. **GTM**: if any GTM trigger relied on Webflow's form-success behaviour, switch it to the `form_submission` dataLayer event pushed by `src/scripts/forms.ts` (`form_name`: `demo`, `demo-floating`, `support`, `newsletter`).
6. **Google Search Console**: keep the existing `google-site-verification` meta (already carried over). After cutover, submit `https://www.bounceinsights.com/sitemap-index.xml`.

## Cutover

1. Add `www.bounceinsights.com` and `bounceinsights.com` to the Vercel project (apex → www redirect).
2. Lower DNS TTL a day before; switch DNS records to Vercel.
3. Set **`SITE_INDEXABLE=true`** on the Vercel production environment and redeploy. Until then every page is `noindex` and robots.txt disallows crawling.
4. Verify HTTPS, redirects (`/client/*`, `/case-studies`), forms, and analytics on the live domain.
5. Keep the Webflow site published (unconnected) for ~2 weeks as a fallback, then downgrade the Webflow plan.

## Re-running the port

The port is reproducible from fresh live HTML, which helps if Webflow changes before cutover:

```bash
# download raw HTML for every sitemap URL into $RAW (mirrors URL paths, e.g. $RAW/blog/x.html)
bash scripts/port/run-all.sh $RAW
npm run build && node scripts/check-links.mjs
```

Hand-maintained files (layout, global nav/footer, lib, `[slug]` templates, shared components) are not overwritten.
