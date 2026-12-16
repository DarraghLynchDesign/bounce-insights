// Search-led headings and FAQs for the testing and tracking pages (/insight/[slug]) in the redesign.
//
// The live pages are titled with taglines ("From Idea to Innovation", "Test for the Best Creative"), so the
// search terms buyers type never appear in the page title or main heading. Search volumes checked Dec 2026
// (DataForSEO, monthly, UK / US): ad testing 390 / 1,900, concept testing 140 / 590, brand tracking
// 170 / 480, price testing 50 / 260, message testing 30 / 260. Search Console shows Bounce's pages for
// these topics at positions 30–70.
//
// The page body still comes from the content files. Bounce-specific claims here are taken from the
// current site's own copy; general answers describe the method. A draft for the Bounce team to check.
import type { FaqItem } from '../components/new/page/Faq.astro';

export interface Solution {
  slug: string;
  seoTitle: string;
  seoDescription: string;
  /** Hero title with {accent}; the accent is the search term */
  title: string;
  accent: string;
  faqs: FaqItem[];
}

const HOW_BOUNCE =
  'Bounce runs custom research in days, managed by a team of dedicated researchers, and every study feeds back into your research repository for future questions.';

export const SOLUTIONS: Solution[] = [
  {
    slug: 'creative-testing',
    seoTitle: 'Ad Testing and Creative Testing | Bounce Insights',
    seoDescription:
      'Test ads and creative with real consumers, from big ideas to finished ads. Diagnostic feedback from Bounce’s research team, with results in days.',
    title: '{accent} and creative testing',
    accent: 'Ad testing',
    faqs: [
      {
        q: 'What is ad testing?',
        a: '<p>Ad testing shows an ad, or an early idea for one, to the people it’s meant for before it runs, and measures how they respond: whether they notice it, understand it, remember the brand and want to act on it. It tells you which version to run and what to fix first.</p>',
      },
      {
        q: 'Is ad testing the same as creative testing?',
        a: '<p>Mostly. Creative testing covers the whole creative journey, from early ideas and storyboards to finished ads, while ad testing usually means testing a finished or near-finished ad. Bounce supports every step, from big ideas to finished ads.</p>',
      },
      {
        q: 'How does Bounce run ad testing?',
        a: `<p>Our testing solutions and team of experts give you diagnostic feedback that guides creative development, not just a score. ${HOW_BOUNCE}</p>`,
      },
    ],
  },
  {
    slug: 'concept-testing',
    seoTitle: 'Concept Testing for New Products and Ideas | Bounce Insights',
    seoDescription:
      'Screen early-stage ideas quickly and cost-effectively. Bounce tests each concept against your KPIs with real consumers and refines the ones worth pursuing.',
    title: '{accent} that screens ideas early',
    accent: 'Concept testing',
    faqs: [
      {
        q: 'What is concept testing?',
        a: '<p>Concept testing puts a new product, service or campaign idea in front of consumers before you invest in it, to see whether it appeals, solves a real problem and stands out from what’s already out there.</p>',
      },
      {
        q: 'When should you test a concept?',
        a: '<p>As early as you can. Testing ideas the moment they come to life lets you focus on the most promising ones and save time and budget on the rest.</p>',
      },
      {
        q: 'How does Bounce run concept testing?',
        a: `<p>We evaluate each idea against your key performance indicators, then use diagnostic consumer feedback to refine the strongest concepts. ${HOW_BOUNCE}</p>`,
      },
    ],
  },
  {
    slug: 'brand-equity-tracking',
    seoTitle: 'Brand Tracking and Brand Equity Tracking | Bounce Insights',
    seoDescription:
      'Track how your brand performs over time, weekly or annually. Bounce’s research team and technology keep your finger on the pulse of your category.',
    title: '{accent} that keeps your finger on the pulse',
    accent: 'Brand tracking',
    faqs: [
      {
        q: 'What is brand tracking?',
        a: '<p>Brand tracking measures how consumers see your brand at regular intervals, things like awareness, consideration and how you compare with competitors, so you can see whether your strategy is working and react when the market shifts.</p>',
      },
      {
        q: 'How often should you track your brand?',
        a: '<p>It depends on how fast your category moves. Some brands need a weekly check-in, others an annual reset. What matters is a regular cadence you can compare over time.</p>',
      },
      {
        q: 'How does Bounce run brand tracking?',
        a: `<p>Our experts team up with technology to set the right cadence and measures for your brand. ${HOW_BOUNCE}</p>`,
      },
    ],
  },
  {
    slug: 'price-testing',
    seoTitle: 'Price Testing and Pricing Research | Bounce Insights',
    seoDescription:
      'Find the price that balances value and profit. Bounce tests pricing with real consumers, guided by a team of researchers, with results in days.',
    title: '{accent} to get the price right',
    accent: 'Price testing',
    faqs: [
      {
        q: 'What is price testing?',
        a: '<p>Price testing asks consumers how they value a product at different price points, so you can find the price that protects both sales and margin, and see how price shapes how people see your brand.</p>',
      },
      {
        q: 'When should you run price testing?',
        a: '<p>Before a launch, a price change or a new pack size, and whenever competitors move. Price is a signal of quality and positioning, so it’s worth testing rather than guessing.</p>',
      },
      {
        q: 'How does Bounce run price testing?',
        a: `<p>Our data-driven approach and the guidance of our team help you find the middle ground between value and an attractive price. ${HOW_BOUNCE}</p>`,
      },
    ],
  },
  {
    slug: 'message-testing',
    seoTitle: 'Message Testing for Campaigns | Bounce Insights',
    seoDescription:
      'Test your messages with real consumers before a campaign goes out. See which messages people understand, remember and act on.',
    title: '{accent} for campaigns that drive action',
    accent: 'Message testing',
    faqs: [
      {
        q: 'What is message testing?',
        a: '<p>Message testing checks which claims, taglines or benefits land best with your audience before you build a campaign around them: what people understand, what they remember and what makes them act.</p>',
      },
      {
        q: 'What should a message test measure?',
        a: '<p>Typically clarity, believability, relevance and how much a message sets you apart, plus which message people would choose. The right measures depend on what the campaign needs to do.</p>',
      },
      {
        q: 'How does Bounce run message testing?',
        a: `<p>You test your messages with real consumers on the Bounce platform, with our experts helping you read the results. ${HOW_BOUNCE}</p>`,
      },
    ],
  },
];

export const solutionFor = (slug: string) => SOLUTIONS.find((s) => s.slug === slug);
