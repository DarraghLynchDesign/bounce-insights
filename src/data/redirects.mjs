// Permanent redirects (301). Keep every URL that has ever been live on bounceinsights.com resolving.
//
// TODO before DNS cutover: export Webflow's own redirect table (Site settings → Publishing → 301 redirects)
// and append it here. The Webflow API does not expose it, so only redirects observed on the live site are listed.
/** @type {Record<string, { status: 301; destination: string }>} */
export const redirects = {
  // Observed on the live site
  '/case-studies': { status: 301, destination: '/clients' },
  // The Google Business Profile "Book" button links here (Search Console shows ~10.5k impressions of
  // /book-a-call/?rwg_token=…), so it must keep landing on the contact page after cutover.
  '/book-a-call': { status: 301, destination: '/contact' },

  // Legacy CMS case studies -> unified /case-studies/[slug] format
  '/client/on-a-quest-for-consumer-centricity-with-pernod-ricard': { status: 301, destination: '/case-studies/pernod-ricard' },
  '/client/bouncing-ahead-coca-cola-hbcs-strategic-leap': { status: 301, destination: '/case-studies/coca-cola-hbc' },

  // Webflow CMS template collection roots that never had index pages
  '/client': { status: 301, destination: '/clients' },
  '/insight': { status: 301, destination: '/business-questions' },
  '/insights': { status: 301, destination: '/business-questions' },
  '/business-question': { status: 301, destination: '/business-questions' },
  '/our-team': { status: 301, destination: '/about-us' },
  '/post-categories': { status: 301, destination: '/blog' },
};
