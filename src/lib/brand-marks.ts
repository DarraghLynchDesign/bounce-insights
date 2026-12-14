// The pencil-sketch icon set (drawn by src/components/new/ui/BrandMark.astro, shown at /new/icons).
// `use` is a short note on what each one is for, shown in the icon library.
export const BRAND_MARKS = [
  { name: 'bounce', title: 'Bounce', use: 'The core mark. Momentum, speed, each study building on the last' },
  { name: 'search', title: 'Search', use: 'Finding past research and what the company already knows' },
  { name: 'bars', title: 'Results', use: 'Survey results, with the answer that stands out' },
  { name: 'chat', title: 'Conversation', use: 'Talking to the research team, or to Bounce AI' },
  { name: 'survey', title: 'Survey', use: 'Writing a survey and choosing answers' },
  { name: 'audience', title: 'Audience', use: 'Respondents, consumer panels, target audiences' },
  { name: 'video', title: 'Video', use: 'Video responses and qualitative research' },
  { name: 'insight', title: 'Insight', use: 'The finding that changes a decision' },
  { name: 'spark', title: 'AI', use: 'AI analysis, summaries and automation' },
  { name: 'trend', title: 'Trend', use: 'Tracking studies and growth over time' },
  { name: 'pie', title: 'Share', use: 'Market share, segments, the split of an answer' },
  { name: 'compare', title: 'Concept test', use: 'Comparing concepts and picking a winner. Business insight: Concept testing' },
  { name: 'globe', title: 'Markets', use: 'Research in many countries and markets' },
  { name: 'clock', title: 'Time', use: 'Turnaround time and speed' },
  { name: 'quote', title: 'Verbatim', use: 'What consumers said, in their own words' },
  { name: 'stack', title: 'Insights hub', use: 'Every study stored together and built on' },
  { name: 'target', title: 'Target', use: 'Precision, the right people, objectives met' },
  { name: 'filter', title: 'Segments', use: 'Filtering and screening respondents' },
  { name: 'arrow', title: 'Arrow', use: 'Leading the eye from one line to the next' },
  // Business areas
  { name: 'megaphone', title: 'Megaphone', use: 'Business area: Advertising' },
  { name: 'bottle', title: 'Bottle', use: 'Business area: Brand' },
  { name: 'flask', title: 'Flask', use: 'Business area: Innovation' },
  { name: 'cart', title: 'Trolley', use: 'Business area: Shopper' },
  // Business insights
  { name: 'billboard', title: 'Billboard', use: 'Business insight: Ad tracking' },
  { name: 'pulse', title: 'Pulse', use: 'Business insight: Brand equity tracking' },
  { name: 'map', title: 'Position map', use: 'Business insight: Brand positioning' },
  { name: 'canvas', title: 'Creative', use: 'Business insight: Creative testing' },
  { name: 'message', title: 'Message', use: 'Business insight: Message testing' },
  { name: 'box', title: 'Pack', use: 'Business insight: Packaging testing' },
  { name: 'tag', title: 'Price tag', use: 'Business insight: Price testing' },
  { name: 'journey', title: 'Journey', use: 'Business insight: Shopper journey' },
  { name: 'thought', title: 'Thought', use: 'Business insight: Usage & attitudes' },
] as const;

export type BrandMarkName = (typeof BRAND_MARKS)[number]['name'];

/** One icon per business area (by slug) */
export const AREA_MARKS: Record<string, BrandMarkName> = {
  advertising: 'megaphone',
  brand: 'bottle',
  innovation: 'flask',
  shopper: 'cart',
};

/** One icon per business insight (by slug) */
export const INSIGHT_MARKS: Record<string, BrandMarkName> = {
  'ad-tracking': 'billboard',
  'brand-equity-tracking': 'pulse',
  'brand-positioning': 'map',
  'concept-testing': 'compare',
  'creative-testing': 'canvas',
  'message-testing': 'message',
  'packaging-testing': 'box',
  'price-testing': 'tag',
  'shopper-journey': 'journey',
  'usage-attitudes': 'thought',
};

export const markForArea = (slug?: string | null): BrandMarkName => (slug && AREA_MARKS[slug]) || 'bounce';
export const markForInsight = (slug?: string | null): BrandMarkName => (slug && INSIGHT_MARKS[slug]) || 'bounce';
/** Business questions have no icon of their own: they use their business area's. */
export const markForQuestion = (q: { businessArea?: string | null }): BrandMarkName => markForArea(q.businessArea);

/** Insight categories (testing, tracking, usage and attitudes) borrow a general icon that says what they do. */
export const CATEGORY_MARKS: Record<string, BrandMarkName> = {
  testing: 'survey',
  tracking: 'trend',
  'usage-attitudes': 'audience',
};
export const markForCategory = (slug?: string | null): BrandMarkName => (slug && CATEGORY_MARKS[slug]) || 'insight';
