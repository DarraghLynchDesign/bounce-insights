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
  { name: 'compare', title: 'Concept test', use: 'Comparing concepts, A/B tests, picking a winner' },
  { name: 'globe', title: 'Markets', use: 'Research in many countries and markets' },
  { name: 'clock', title: 'Time', use: 'Turnaround time and speed' },
  { name: 'quote', title: 'Verbatim', use: 'What consumers said, in their own words' },
  { name: 'stack', title: 'Insights hub', use: 'Every study stored together and built on' },
  { name: 'target', title: 'Target', use: 'Precision, the right people, objectives met' },
  { name: 'filter', title: 'Segments', use: 'Filtering and screening respondents' },
  { name: 'arrow', title: 'Arrow', use: 'Leading the eye from one line to the next' },
] as const;

export type BrandMarkName = (typeof BRAND_MARKS)[number]['name'];
