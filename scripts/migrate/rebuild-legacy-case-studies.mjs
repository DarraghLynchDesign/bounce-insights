// Rebuilds the two legacy Webflow case studies (Pernod Ricard, Coca-Cola HBC) in the Heineken block format.
// All copy is taken verbatim from the original CMS items (see legacy-case-studies.json); it is only
// re-sectioned into Summary / Challenge / How we helped / Achievements. Nothing new is claimed.
//
// Usage: node scripts/migrate/rebuild-legacy-case-studies.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, downloadAll } from '../port/lib.mjs';

const seed = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/seed', f), 'utf8'));
const testimonials = seed('testimonials.json');
const quoteOf = (id) => testimonials.find((t) => t._id === id);
let n = 0;
const k = () => `l${++n}`;
const p = (...paras) => paras.map((t) => `<p>${t}</p>`).join('');
const icons = {
  pie: '/assets/wf/6af3e99f78559b87f3e8b5aa_glyph-chart-pie-slice.svg',
  time: '/assets/wf/6af3e9aa78559b87f3e8bb18_glyph-hourglass.svg',
  people: '/assets/wf/6af3e9ad27bcde4f1d47413e_glyph-user-switch.svg',
};
const cta = { _type: 'csSection', _key: k(), style: 'grid', gridVariant: 'next', motifs: [], blocks: [{ _type: 'csCta', _key: k() }] };

// Legacy OG images were deleted by the image optimiser (not referenced from src); fetch again for the new entries.
await downloadAll([
  'https://cdn.prod.website-files.com/6605de19af9e43304a392b4f/6644b6fc3fdfc03275530a2f_Case%20Study%20-%20Coca%20Cola%20HBC%20Opengraph%20image.png',
  'https://uploads-ssl.webflow.com/6605de19af9e43304a392b4f/6644b7555630a01dd535d1e2_Case%20Study%20-%20Pernod%20Ricard%20Opengraph%20image.png',
]);

const stuart = quoteOf('testimonial-stuart-byrne-pernod-ricard');
const sergio = quoteOf('testimonial-coca-cola-sergio-salazzari');

const pernod = {
  _id: 'caseStudy-pernod-ricard',
  _type: 'caseStudy',
  title: 'Pernod Ricard',
  slug: 'pernod-ricard',
  order: 2,
  client: {
    _id: 'client-pernod-ricard',
    name: 'Pernod Ricard Irish Distillers',
    slug: 'pernod-ricard',
    logo: { url: '/assets/wf/662781ec8b5fbbdf10786f69_Pernod-Ricard.svg', alt: 'Pernod Ricard' },
    industry: { _id: 'industry-food-and-beverage', slug: 'food-and-beverage' },
  },
  heading: 'On a Quest for\nConsumer Centricity\nwith Pernod Ricard',
  excerpt: 'In a one-year partnership, Pernod Ricard Irish Distillers spoke to 9,950 consumers with Bounce, turning real-time consumer connection into a game-changer across the business.',
  meta: [
    { label: 'Region', value: 'Ireland' },
    { label: 'Industry', value: 'FMCG, Spirits' },
    { label: 'Research type', value: 'Brand perceptions,\nCampaign research,\nPackaging research' },
  ],
  heroImage: { url: '/assets/wf/6644b7555630a01dd535d1e2_Case-Study-Pernod-Ricard-Opengraph-image.png', alt: 'Pernod Ricard and Bounce Insights case study' },
  sections: [
    {
      _type: 'csSection', _key: k(), style: 'panel', motifs: ['b', 'a'],
      blocks: [
        { _type: 'csLabel', _key: k(), text: 'Summary' },
        { _type: 'csText', _key: k(), html: p(
          'Pernod Ricard Irish Distillers (IDL) was on a mission to build a truly ‘consumer-centric’ strategy across its wide portfolio of brands.',
          'In the one-year partnership with Bounce, Pernod Ricard spoke to <span class="cs-highlight">9,950 consumers</span>, turning their work together into a game-changer across the business.',
        ) },
        { _type: 'csQuote', _key: k(), html: stuart.quote.replace('put the consumer at the heart of everything we do', '<span class="cs-highlight">put the consumer at the heart of everything we do</span>'), attribution: `${stuart.name}, ${stuart.role}` },
      ],
    },
    {
      _type: 'csSection', _key: k(), style: 'grid', gridVariant: 'challenge', motifs: [],
      blocks: [
        { _type: 'csLabel', _key: k(), text: 'The Challenge' },
        { _type: 'csText', _key: k(), html: p('How can I improve my consumer-centric strategy? With a highly engaged marketing team focusing on growing their brands, Pernod Ricard needed to make the right decisions fast.') },
        { _type: 'csChallenges', _key: k(), items: [
          { _key: k(), icon: icons.pie, title: 'Fragmented insights budgets', text: 'The lack of providers’ agility led to fragmented insights budgets and challenges in accessing consumer sentiment among target audiences.' },
          { _key: k(), icon: icons.time, title: 'Costly, time-consuming campaign measurement', text: 'Measuring campaign performance was both costly and time-consuming.' },
          { _key: k(), icon: icons.people, title: 'A short-term gap in brand momentum', text: 'While using equity trackers helped longer-term brand performance, there was a shorter-term gap in understanding the momentum of the Pernod Ricard portfolio. They wanted answers to key business questions such as: how do consumers perceive our brands? And is there a need to drive further consumer-centricity within the business?' },
        ] },
      ],
    },
    {
      _type: 'csSection', _key: k(), style: 'panel', motifs: [],
      blocks: [
        { _type: 'csLabel', _key: k(), text: 'How we helped' },
        { _type: 'csText', _key: k(), html: p(
          'Bounce was the perfect partner for Pernod Ricard; with the dedicated support of an expert Research Lead, collaborative planning with the team, and access to the monthly consumer insights report, the client was able to conduct several projects in line with their annual insights priorities.',
          'An in-person training session for the Pernod Ricard team taught them to be platform-fluent, discuss the various types of research that they use regularly, and plan for the following months ahead. With new and dynamic research techniques, Pernod Ricard started to adopt <span class="cs-highlight">fresh approaches to their campaigns</span>, which helped them in their quest for consumer centricity.',
        ) },
        { _type: 'csLabel', _key: k(), text: 'What we’ve achieved together', spaced: true },
        { _type: 'csStoryHeading', _key: k(), number: '1', text: 'Insights for Jameson, Absolut and new launches' },
        { _type: 'csText', _key: k(), html: p(
          'The research conducted for St. Patrick’s Day provided valuable insights crucial for planning future Jameson campaigns. Similarly, Pride Month research shed light on Absolut’s Pride associations, guiding strategic decisions. Plus, packaging research streamlined product launches.',
          'Having evidence-based validation at their fingertips helped Pernod Ricard IDL get the green light to dive into ambitious projects, secure bigger investments, and make the right decisions on the fly.',
        ) },
        { _type: 'csStoryHeading', _key: k(), number: '2', text: 'Real consumer feedback within 24 hours', motif: 'e' },
        { _type: 'csText', _key: k(), html: p(
          'Internally, this partnership has revolutionised how Pernod Ricard communicated, going from numbers only to offering <span class="cs-highlight">real consumer feedback within 24 hours</span>, turbocharging meetings, and guiding high-level vision down to daily decisions. This shift was key to accelerating growth and forging internal alignment.',
          'The partnership with Bounce didn’t just benefit the business regionally. Ireland’s role as a testbed market for other Pernod Ricard markets showed the global impact of this initiative, making it truly transformative.',
        ) },
      ],
    },
    cta,
  ],
  seo: {
    title: 'Pernod Ricard Case Study: Consumer Centricity | Bounce Insights',
    description: 'How Pernod Ricard Irish Distillers spoke to 9,950 consumers in a year with Bounce to build a truly consumer-centric strategy.',
    ogImage: { url: '/assets/wf/6644b7555630a01dd535d1e2_Case-Study-Pernod-Ricard-Opengraph-image.png', alt: '' },
  },
  publishedAt: '2024-05-15',
};

const cch = {
  _id: 'caseStudy-coca-cola-hbc',
  _type: 'caseStudy',
  title: 'Coca-Cola HBC',
  slug: 'coca-cola-hbc',
  order: 3,
  client: {
    _id: 'client-coca-cola-hbc',
    name: 'Coca-Cola HBC',
    slug: 'coca-cola-hbc',
    logo: { url: '/assets/wf/6632bbf32af7cff159503981_Coca-Cola-HBC.svg', alt: 'Coca-Cola HBC' },
    industry: { _id: 'industry-food-and-beverage', slug: 'food-and-beverage' },
  },
  heading: 'Bouncing Ahead:\nCoca-Cola HBC’s\nStrategic Leap',
  excerpt: 'Since 2021, Bounce has helped Coca-Cola HBC become an insights-driven organisation, with consumers at the front of their decision-making.',
  meta: [
    { label: 'Region', value: 'Ireland' },
    { label: 'Industry', value: 'FMCG, Soft drinks' },
    { label: 'Research type', value: 'Consumer behaviour tracking,\nPackaging & flavour evaluation,\nNPD' },
  ],
  heroImage: { url: '/assets/wf/6644b6fc3fdfc03275530a2f_Case-Study-Coca-Cola-HBC-Opengraph-image.png', alt: 'Coca-Cola HBC and Bounce Insights case study' },
  sections: [
    {
      _type: 'csSection', _key: k(), style: 'panel', motifs: ['b', 'a'],
      blocks: [
        { _type: 'csLabel', _key: k(), text: 'Summary' },
        { _type: 'csText', _key: k(), html: p(
          'We have been working with Coca-Cola HBC (CCH) since 2021, helping them become an insights-driven organisation; with consumers at the front of their decision-making.',
          'Working with Bounce has transformed Coca-Cola HBC’s approach to consumer insights. Quick access to actionable feedback through ad-hoc surveys has <span class="cs-highlight">boosted research volume and decision-making confidence</span>, enabling CCH to provide customer-specific insights and making a step-change in customer-centricity.',
        ) },
        { _type: 'csQuote', _key: k(), html: 'In a fast-paced industry, the turnaround speed of survey concept to results delivery allows for our strategic questions to be answered quickly. Coupled with a very supportive and knowledgeable team who make a real effort to understand our business needs in detail, <span class="cs-highlight">Bounce has firmly established itself as one of our most trusted and important research partners</span>, and one we look forward to collaborating further with in future.', attribution: 'Richard Harten, Category Insights Manager, Coca-Cola HBC' },
      ],
    },
    {
      _type: 'csSection', _key: k(), style: 'grid', gridVariant: 'challenge', motifs: [],
      blocks: [
        { _type: 'csLabel', _key: k(), text: 'The Challenge' },
        { _type: 'csText', _key: k(), html: p('As the market bounced back from COVID-19 restrictions, CCH found itself racing to keep up with rapidly shifting consumer behaviours. The main challenge? Getting regular insights straight from the audience they cared about, to drive innovation and make effective decisions.') },
        { _type: 'csChallenges', _key: k(), items: [
          { _key: k(), icon: icons.pie, title: 'Lacking insights into the “why”', text: 'Despite having plenty of sales data, they struggled to understand why people were making certain choices and missed having direct connections with their target audience.' },
          { _key: k(), icon: icons.people, title: 'Limited access to local consumers', text: 'This lack of insight into the ‘why’ behind consumer actions, and limited access to local consumers, made it tough to make quick, and successful decisions.' },
          { _key: k(), icon: icons.time, title: 'Research reserved for big budgets', text: 'Market research was mainly reserved for big projects with big budgets, slowing down CCH’s ability to adapt to changing consumer needs.' },
        ] },
      ],
    },
    {
      _type: 'csSection', _key: k(), style: 'panel', motifs: [],
      blocks: [
        { _type: 'csLabel', _key: k(), text: 'How we helped' },
        { _type: 'csText', _key: k(), html: p(
          'CCH got more than just the run-of-the-mill respondents. Our team of experts built a bespoke community that enabled CCH to ask <span class="cs-highlight">the right questions to the right people at the right time</span>. They honed in on niche groups like energy drink enthusiasts, tackling smaller projects and diving deep into unanswered questions.',
          'With our support, CCH’s internal team focused on actionable insights, from double-checking consumer responses to gathering feedback on freshly launched products.',
        ) },
        { _type: 'csQuote', _key: k(), html: sergio.quote, attribution: `${sergio.name}, ${sergio.role}`, motif: 'c' },
        { _type: 'csLabel', _key: k(), text: 'What we’ve achieved together', spaced: true },
        { _type: 'csStoryHeading', _key: k(), number: '1', text: 'Launching a premium sparkling soft drink with confidence' },
        { _type: 'csText', _key: k(), html: p(
          'The strategic dips that CCH completed were often focused on New Product Development (NPD). For example, before launching a premium sparkling soft drink, CCH probed consumers about everything from flavour preferences to shelf placement. All of these questions were tested with the Bounce platform and the support of the research team, allowing them to enter the market confidently.',
          'They were also able to follow up post-launch to gauge consumer feedback, make sense of sales data, and identify areas for improvement.',
        ) },
        { _type: 'csStoryHeading', _key: k(), number: '2', text: 'Becoming truly consumer-centric', motif: 'e' },
        { _type: 'csText', _key: k(), html: p(
          'Working with Bounce has led to initiatives such as the creation of an internal cross-functional team to investigate mixer strategy, from occasion to pricing.',
          'CCH is staying ahead of market trends leveraging Bounce for different forms of tracking, monitoring consumer perceptions and reactions, and gaining regular insights across channels to support a holistic view of the market and optimise their innovation strategies. Beyond NPD, CCH continues to leverage Bounce for strategic projects across various product categories.',
        ) },
      ],
    },
    cta,
  ],
  seo: {
    title: 'Coca-Cola HBC Case Study: Becoming Consumer-Centric | Bounce Insights',
    description: 'How Coca-Cola HBC uses Bounce for agile NPD research, tracking and expert research support to become truly consumer-centric.',
    ogImage: { url: '/assets/wf/6644b6fc3fdfc03275530a2f_Case-Study-Coca-Cola-HBC-Opengraph-image.png', alt: '' },
  },
  publishedAt: '2024-05-16',
};

const out = path.join(ROOT, 'src/data/seed/caseStudies.json');
const all = JSON.parse(fs.readFileSync(out, 'utf8')).filter((c) => ![pernod._id, cch._id].includes(c._id));
fs.writeFileSync(out, JSON.stringify([...all, pernod, cch].sort((a, b) => (a.order ?? 99) - (b.order ?? 99)), null, 2) + '\n');
console.log('wrote', all.length + 2, 'case studies');
