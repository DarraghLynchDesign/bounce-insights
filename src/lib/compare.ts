// Bounce compared with the three ways insight teams usually work: DIY survey tools, full-service agencies
// and AI assistants. One source for the homepage table (components/new/home/Comparison.astro), the
// /compare hub and the three /compare/{slug} pages, so a claim is changed in one place.
//
// Every claim is drawn from the current site's own copy (the "Alternatives to Bounce" section, the
// homepage frustrations, the Why Bounce FAQs and client quotes). The page copy is a draft for the Bounce
// team to check before launch.
import type { BrandMarkName } from '../components/new/ui/BrandMark.astro';

export type Mark = 'yes' | 'part' | 'no';
export type AltKey = 'diy' | 'agency' | 'ai';
export type ColKey = 'bounce' | AltKey;
export type Cell = [Mark, string];

export const COMPARE_COLS: { key: ColKey; name: string }[] = [
  { key: 'bounce', name: 'Bounce Insights' },
  { key: 'diy', name: 'DIY tools' },
  { key: 'agency', name: 'Full-service agencies' },
  { key: 'ai', name: 'AI assistants' },
];

export const COMPARE_ROWS: ({ label: string } & Record<ColKey, Cell>)[] = [
  {
    label: 'Best for',
    bounce: ['yes', 'Any business question, big or small'],
    diy: ['part', 'Simple, standardised studies'],
    agency: ['part', 'Large in-depth trackers and annual studies'],
    ai: ['part', 'Quick answers from existing data'],
  },
  {
    label: 'Speed',
    bounce: ['yes', 'Instant answers, custom studies in days'],
    diy: ['part', 'Takes a lot of your own time to run'],
    agency: ['no', 'Slow'],
    ai: ['yes', 'Instant answers'],
  },
  {
    label: 'Cost',
    bounce: ['yes', 'The cost of a tool'],
    diy: ['part', 'Low licence cost, high team resource'],
    agency: ['no', 'Expensive'],
    ai: ['yes', 'Low'],
  },
  {
    label: 'Custom research',
    bounce: ['yes', 'Designed around your question'],
    diy: ['no', 'Struggles beyond templates'],
    agency: ['yes', 'Yes'],
    ai: ['no', 'No'],
  },
  {
    label: 'Research expertise',
    bounce: ['yes', 'A dedicated research team'],
    diy: ['no', 'You do the research'],
    agency: ['yes', 'Experienced researchers'],
    ai: ['no', 'No research context'],
  },
  {
    label: 'Uses your existing research',
    bounce: ['yes', 'Yes, with traceable citations'],
    diy: ['no', 'No'],
    agency: ['no', 'No core competency in technology'],
    ai: ['yes', 'Yes, but outputs can be inaccurate or irrelevant'],
  },
];

export const MARK_LABEL: Record<Mark, string> = { yes: 'Yes', part: 'Partly', no: 'No' };

export interface Comparison {
  key: AltKey;
  slug: string;
  /** Short name, as in the table header */
  name: string;
  /** Name mid-sentence, after "Bounce vs" (keeps DIY and AI capitalised) */
  inline: string;
  /** Name in a sentence ("a full-service agency") */
  inSentence: string;
  mark: BrandMarkName;
  seoTitle: string;
  seoDescription: string;
  /** Page title; {accent} marks the highlighted phrase */
  title: string;
  accent: string;
  lead: string;
  /** One line for the hub and "other comparisons" cards */
  summary: string;
  /** Where the alternative works well, and where it falls short (the current site's own words) */
  goodFor: string;
  fallsShort: string;
  points: { mark: BrandMarkName; title: string; text: string }[];
  testimonialId: string;
  caseStudy: string;
  faqs: { q: string; a: string }[];
}

export const COMPARISONS: Comparison[] = [
  {
    key: 'agency',
    slug: 'market-research-agencies',
    name: 'Full-service agencies',
    inline: 'full-service agencies',
    inSentence: 'a full-service agency',
    mark: 'audience',
    seoTitle: 'Bounce vs Market Research Agencies',
    seoDescription:
      'A self-serve alternative to a market research agency: custom research designed around your question, a dedicated research team, and results in days at the cost of a tool.',
    title: 'An alternative to a {accent}',
    accent: 'market research agency',
    lead: 'Agencies bring experienced researchers, but custom work takes weeks and costs accordingly. Bounce gives you research designed around your question and a dedicated research team, with results in days at the cost of a tool.',
    summary: 'Agency-grade research design, without the wait or the agency price.',
    goodFor: 'Best in class for large, in-depth trackers or annual studies, as they bring a wealth of expertise via experienced researchers.',
    fallsShort: 'Slow and expensive, as they have no core competency in technology.',
    points: [
      {
        mark: 'clock',
        title: 'Days, not weeks',
        text: 'Custom research takes two to three weeks, minimum, the traditional way. With Bounce, custom studies come back in days.',
      },
      {
        mark: 'chat',
        title: 'The researchers come with it',
        text: 'A dedicated research team designs each study with you, and tells you when a brief could be tighter or a question should be reframed.',
      },
      {
        mark: 'stack',
        title: 'Starts from what you already know',
        text: 'Bounce answers from your existing research first, with traceable citations, so new studies only fill the gaps.',
      },
    ],
    testimonialId: 'testimonial-coca-cola-sergio-salazzari',
    caseStudy: 'coca-cola-hbc',
    faqs: [
      {
        q: 'Is self-serve market research software mature enough to replace agencies entirely?',
        a: '<p>Software on its own still leaves you to design the study, find the right consumers and read the results. That is why Bounce pairs its platform with a dedicated research team: you get the speed and cost of a tool with the research design and support an agency provides. For very large, in-depth trackers and annual studies, an agency can still be the right fit.</p>',
      },
      {
        q: 'What is a self-serve alternative to a market research agency?',
        a: '<p>A platform where you can run custom research yourself, quickly and at a lower cost. Bounce goes a step further: our in-house research team guides you from your initial business question to the answers you need, from research design and survey scripting to project management.</p>',
      },
      {
        q: 'How fast is Bounce compared with an agency?',
        a: '<p>Custom research typically takes two to three weeks with a traditional approach. With Bounce, you run custom research in days, and questions your existing research already answers come back instantly.</p>',
      },
      {
        q: 'How much does Bounce cost compared with an agency?',
        a: '<p>Bounce is priced like a tool rather than an agency project. Talk to the team about the research you have planned and we will put a quote together.</p>',
      },
    ],
  },
  {
    key: 'diy',
    slug: 'diy-survey-tools',
    name: 'DIY tools',
    inline: 'DIY survey tools',
    inSentence: 'a DIY survey tool',
    mark: 'survey',
    seoTitle: 'Bounce vs DIY Survey Tools',
    seoDescription:
      'When a DIY survey tool isn’t enough: Bounce designs custom research around your question, with a research team to run it and insight, not just data, at the end.',
    title: 'For when a DIY survey tool {accent}',
    accent: 'isn’t enough',
    lead: 'Survey tools are quick for standard studies, but custom research lands on your team to design, run and analyse. Bounce designs the study around your question and a research team sees it through, so you get insight, not just data.',
    summary: 'Custom research without your team doing all of the work.',
    goodFor: 'Great for simple, standardised studies, as they have helpful templates and easy-to-use tooling.',
    fallsShort: 'Struggle to handle custom research and take a lot of time and resource to run.',
    points: [
      {
        mark: 'target',
        title: 'Built around your question',
        text: 'Every study is designed to answer your business question, not squeezed into a template.',
      },
      {
        mark: 'audience',
        title: 'Respondent-first data',
        text: 'Data collection is tailored to consumers, for higher-quality engagement and answers you can stand behind.',
      },
      {
        mark: 'insight',
        title: 'Insight, not just data',
        text: 'Results arrive as answers you can walk into a meeting and defend, with the research team on hand to dig deeper.',
      },
    ],
    testimonialId: 'testimonial-cch-richard-harten',
    caseStudy: 'coca-cola-hbc',
    faqs: [
      {
        q: 'What is the difference between Bounce and a DIY survey tool?',
        a: '<p>A survey tool gives you the software and leaves the research to you. With Bounce you get insights, not data: studies designed around your business question, a research team that runs them with you, and results you can act on.</p>',
      },
      {
        q: 'Do I need research experience to use Bounce?',
        a: '<p>No. Our in-house research team guides you through every stage, from your initial business question to the answers you need, and helps you get the most out of your results dashboard.</p>',
      },
      {
        q: 'Can Bounce run standard studies too?',
        a: '<p>Yes. From ad tracking to packaging tests and shopper insights, Bounce can work with you on any aspect of your research, whether it is a quick check or a custom project.</p>',
      },
    ],
  },
  {
    key: 'ai',
    slug: 'ai-research-assistants',
    name: 'AI assistants',
    inline: 'AI assistants',
    inSentence: 'an AI assistant',
    mark: 'spark',
    seoTitle: 'Bounce vs AI Research Assistants',
    seoDescription:
      'AI built for market research: Bounce answers from your own research with traceable citations, runs new research with real consumers, and comes with a research team.',
    title: 'AI answers you can {accent}',
    accent: 'trace and defend',
    lead: 'General AI assistants are quick, but they have no research context, and the answers can be inaccurate or irrelevant. Bounce’s AI is built for market research: it answers from your own research with citations, and runs new research with real consumers when the answer isn’t there.',
    summary: 'AI built for research, with sources for every answer and real consumers behind them.',
    goodFor: 'Useful for accessing existing data and instantly synthesising results.',
    fallsShort: 'No research context, often resulting in inaccurate or irrelevant outputs.',
    points: [
      {
        mark: 'search',
        title: 'Every answer has a source',
        text: 'Ask a question and Bounce answers from your organisation’s research, with traceable citations back to each study.',
      },
      {
        mark: 'flask',
        title: 'Gaps go to real consumers',
        text: 'When your research doesn’t hold the answer, Bounce finds the gap and runs a new study to fill it.',
      },
      {
        mark: 'chat',
        title: 'A human brain when you need one',
        text: 'Alongside the AI you get an expert team of research consultants, here to help whenever you need them.',
      },
    ],
    testimonialId: 'testimonial-stuart-byrne-pernod-ricard',
    caseStudy: 'pernod-ricard',
    faqs: [
      {
        q: 'Why can’t I just ask ChatGPT?',
        a: '<p>General assistants have no research context. Bounce’s AI has been developed with a dedicated purpose: to understand the market research industry and the research your organisation already owns. On top of that, you get an expert team of research consultants.</p>',
      },
      {
        q: 'Where do Bounce’s AI answers come from?',
        a: '<p>From your existing research and the studies you run on Bounce, with citations so you can trace every answer back to its source. When the answer isn’t there, Bounce helps you run new research with consumers to fill the gap.</p>',
      },
      {
        q: 'Is my data secure?',
        a: '<p>Bounce is ISO 27001 certified. Talk to the team about how your research is stored and who can access it.</p>',
      },
    ],
  },
];

export const comparisonBySlug = (slug: string) => COMPARISONS.find((c) => c.slug === slug);
