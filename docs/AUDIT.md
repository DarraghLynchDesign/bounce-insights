# Webflow site audit (December 2026)

Audit of www.bounceinsights.com as published on Webflow on 16 November 2026. The site was audited from the live HTML and through the Webflow Data API (pages, CMS, forms, custom code).

## Inventory

**65 URLs in the sitemap**, plus the Heineken case study, which is published but excluded from search (see issues):

| Template | Count | Rebuilt as |
|---|---|---|
| Static pages: home, why Bounce, clients, about, contact, business questions, app support, blog, guides | 9 | `src/pages/*.astro` |
| Legal pages | 5 | `src/pages/legal/*` |
| Blog posts | 18 | `/blog/[slug]` (Sanity) |
| Guides | 10 | `/guides/[slug]` (Sanity) |
| Insights / insight categories | 9 / 3 | `/insight/[slug]`, `/insights/[slug]` (repo content) |
| Business questions / business areas | 5 / 4 | `/business-question/[slug]`, `/business-questions/[slug]` (repo content) |
| Case studies | 2 CMS + Heineken (static) | `/case-studies/[slug]` (Sanity, block format) |

Every sitemap URL resolves on the new site: 64 are served directly and 2 old case study URLs are 301-redirected (`scripts/check-links.mjs` verifies all internal links on every build).

**Webflow CMS:** 11 collections. See `docs/CONTENT-MODEL.md` for how each maps to Sanity or repo content.

**Draft/unused Webflow pages (not migrated):** Home (Old 2024–2026), Home (Refresh May 2026), Style Guide, Bounce Insights Page Template, Password (401).

## What the Webflow runtime was doing, and what replaced it

| Webflow / custom code | Replacement |
|---|---|
| jQuery 3.5 + webflow.js (nav, dropdowns, forms, IX2 animations) | ~6 KB of site scripts (`src/scripts/site.ts`, `forms.ts`) |
| IX2 "slide in on scroll" states (20 elements) | `data-reveal` + IntersectionObserver |
| Finsweet CMS Filter, TOC, Social Share (3 scripts from jsDelivr) | Build-time TOC and share links, 15-line category filter |
| NavbarScrollBackground registered script | CSS + a few lines in `site.ts` |
| Site head/footer custom code (Consent Mode, GTM, HubSpot, CookieConsent, work-email validation) | Ported as-is into `BaseLayout.astro`, `consent.ts`, `forms.ts` |
| Newsletter → HubSpot client-side script | Same HubSpot form, via `/api/forms` |
| Book-a-demo / app-support forms → Webflow form inbox | `/api/forms` → HubSpot (**form IDs needed**) |
| Webflow image CDN (multi-MB PNG headshots + per-breakpoint copies) | Self-hosted responsive WebP (35 MB total, down from ~200 MB of originals) |

## Issues found on the live site

| # | Issue | Impact | Status in rebuild |
|---|---|---|---|
| 1 | **Heineken case study has `<meta name="robots" content="noindex">`** and is missing from the sitemap | The newest, strongest case study can't appear in Google | Indexed and in the sitemap. **Confirm this is intended.** |
| 2 | Clients page links to `/client/ bouncing-ahead-…` / `/client/ on-a-quest-…` (stray space in the slug) | Broken links from the Clients page | Fixed (now link to `/case-studies/*`) |
| 3 | The LinkedIn post embedded on the Heineken page loads a ~73 MB animated image | ~74 MB page weight, very slow on mobile | Click-to-load embed: page is ~0.5 MB |
| 4 | Contact and app-support pages run a jQuery snippet written with typographic quotes (`‘…’`) | Syntax error on every load; the script never worked | Removed |
| 5 | 8 blog posts repeat their title as an `<h1>` inside the body; contact and app-support have no `<h1>` | Weak heading structure for SEO | One H1 per page, visuals unchanged |
| 6 | Legal pages have no meta description; several posts have titles > 65 chars or descriptions > 165 chars | Truncated or auto-generated snippets in search | Flagged (content edit; easy in Sanity) |
| 7 | Heineken JSON-LD references an image that doesn't exist (`heineken-cs-0c48.jpg`, 403) | Invalid structured data | JSON-LD now generated from content |
| 8 | Team headshots served as 2–4 MB PNGs | Slow About page | Responsive WebP |
| 9 | Clients page meta description typo: "put their customers **ate** the heart" | Visible in search results | Flagged (static page copy) |
| 10 | Webflow collection roots (`/client`, `/insight`, `/insights`, `/business-question`, `/our-team`, `/post-categories`) return 404 | Dead ends for anyone trimming a URL | 301 to the relevant hub |
| 11 | A blog post marked "draft" in Webflow is live (published, then edited) | Content-state confusion | Live status now comes from publish history |
| 12 | jQuery 3.6 is loaded a second time on About; reCAPTCHA (~350 KB) on app-support | Extra JS | Removed. Optional Cloudflare Turnstile instead |

## Performance (Lighthouse, mobile, same machine)

| Page | | Perf | SEO | Total Blocking Time | Requests | Weight |
|---|---|---|---|---|---|---|
| Home | Webflow | 82 | 100 | 310 ms | 57 | 780 KiB |
| | Astro | 81 | 100 | **110 ms** | **37** | 918 KiB* |
| Heineken case study | Webflow | 85 | **69** | 320 ms | 74 | **74,419 KiB** |
| | Astro | 88 | **100** | **50 ms** | **52** | **536 KiB** |
| Blog post | Webflow | 86 | 92 | 390 ms | 47 | 576 KiB |
| | Astro | 91 | 92 | **60 ms** | **26** | 569 KiB* |

\*The Astro numbers were measured on a local server **without compression or a CDN**. HTML and CSS are sent uncompressed, which inflates weight and Largest Contentful Paint. Re-run on the Vercel preview (Brotli + edge CDN) before quoting LCP or byte weight. Blocking time and request counts are already representative: removing jQuery/webflow.js accounts for most of the gain.

## Visual parity

Every page was compared against live at 1440px and 390px by screenshot and by measuring each section's rendered height. Remaining differences are deliberate:
- **Forms:** 24px shorter, because Webflow injects its Turnstile widget below the button. It comes back once Turnstile keys are set.
- **Expert avatars:** random on Webflow; deterministic per page here.
- **Business question chat:** a message with no team member now shows on desktop too (Webflow only showed it on mobile).
- **Blog posts:** the H1s demoted inside article bodies keep their size, with ±19px of spacing on a few posts.
