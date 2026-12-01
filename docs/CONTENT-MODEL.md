# Content model

## Principle

Content the Bounce team edits regularly goes in **Sanity**. Content that rarely changes and mainly exists for SEO structure lives **in the repo** as Astro content collections. Fewer CMS types keeps the Studio simple for the team. Anything can be promoted into Sanity later without changing URLs.

## Sanity (studio/schemas)

| Type | Replaces (Webflow) | Notes |
|---|---|---|
| `teamMember` | Our Teams (40 items, 22 live) | Board / executive / advisor are independent flags (someone can be on the board *and* the exec team). `order` controls the About page grid. |
| `testimonial` | Testimonials (4) | References a `client`, so quotes appear automatically on that client's case study / industry page. |
| `client` | *(new)* | Name, logo, industry. Webflow only had a free-text "client name" on case studies. |
| `industry` | Customer Industries (2) | Kept as a document (not a dropdown) so each industry can have its own SEO page later. |
| `caseStudy` | Case Studies (2) + the hand-built Heineken page | **Block-based**, modelled on the Heineken page: hero (headline, facts, image) + sections (panel / grid) containing blocks: label, text, quote card, challenges, numbered story heading, image, LinkedIn embed, CTA. Text supports a pink **highlight** mark. |
| `post` | Blog Posts (18) + Guides (10) | One type with `type: blog | guide`; shared category, author (team member), featured flag, rich text body. |
| `postCategory` | Post Categories (11) | |

All Sanity queries are in `src/lib/queries.ts`. `src/data/seed/*.json` holds the migrated content **in the same shape the queries return**, so the site builds identically with or without Sanity.

## Repo content collections (src/content)

| Collection | Route | Items (live) |
|---|---|---|
| `insights` | `/insight/[slug]` | 9 |
| `insight-categories` | `/insights/[slug]` | 3 |
| `business-areas` | `/business-questions/[slug]` | 4 |
| `business-questions` | `/business-question/[slug]` | 5 (+7 unpublished drafts kept with `draft: true`) |

These four Webflow collections were set up as an SEO hub (business area → questions → insights). They are interlinked by slug, and the pages reproduce Webflow's related-list rules: related insights share a business area and are ordered newest-created first. They rarely change, so the repo is the simpler home for them.

## Case study URLs

All case studies live at `/case-studies/[slug]`:

| Case study | URL | Old URL (301) |
|---|---|---|
| Heineken | `/case-studies/heineken` | — |
| Pernod Ricard | `/case-studies/pernod-ricard` | `/client/on-a-quest-for-consumer-centricity-with-pernod-ricard` |
| Coca-Cola HBC | `/case-studies/coca-cola-hbc` | `/client/bouncing-ahead-coca-cola-hbcs-strategic-leap` |

Pernod Ricard and Coca-Cola HBC were rebuilt in the Heineken format using **only their original copy**, re-sectioned. Their hero images are the old social-share graphics and should be replaced with photography.
