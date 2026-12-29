/** Everything that belongs to the made-up company is in this file: exchange it, and the page is yours. */
import type { Rule, Talk } from '../../sections/agent-inbox/talks';
import type { Place, Trial } from '../../sections/agent-start/agent-start';
import type { AnswerPart, SourcePage } from '../../components/answer-source/answer-source';
import type { FootColumn } from '../../foundation/foot-links';
import type { HelpBook } from '../../sections/help-shelf/help-shelf';
import type { ShelfBook, ShelfGap } from '../../components/page-shelf/page-shelf';
import type { FriendShape } from '../../components/paper-friend/paper-friend';
import type { FitPlan } from '../../sections/plan-fit/cost';
import type { Question } from '../../sections/questions/questions';
import type { Quote } from '../../sections/quote-picker/quote-picker';
import type { ReportDay } from '../../components/week-report/week-report';
import type { Ability, ToolGroup } from '../../sections/works-with/works-with';
import { TO } from './addresses';

/** The colours of the pictures. */
export const PAPER = {
  sun: '#ffc83a',
  sky: '#3f6cf6',
  coral: '#ff6a4d',
  leaf: '#14a06a',
  rose: '#ff9ec4',
  grape: '#7b5cf5',
};

/** Who is who among the customers. */
export const CAST: Record<string, { shape: FriendShape; color: string }> = {
  maya: { shape: 'hill', color: PAPER.sky },
  tom: { shape: 'cat', color: PAPER.coral },
  ines: { shape: 'cloud', color: PAPER.leaf },
  sam: { shape: 'sheet', color: PAPER.rose },
  lena: { shape: 'drop', color: PAPER.grape },
  priya: { shape: 'block', color: PAPER.sun },
};

export const BRAND = {
  name: 'Askerby',
  title: 'Support that asks before it acts',
  text: 'Askerby answers your customers from your own help pages. For refunds, plan changes and anything it isn’t sure of, it asks you first.',
  start: 'Start free',
  more: 'See how it works',
  note: 'Free for 100 conversations a month. No card needed.',
  nav: [
    { label: 'Product', href: TO.product },
    { label: 'Integrations', href: TO.integrations },
    { label: 'Pricing', href: TO.pricing },
    { label: 'Help', href: TO.help },
    { label: 'Sign in', href: TO.signIn, small: true },
  ],
  signIn: 'Sign in',
};

const YOURS = {
  label: 'I’ll answer',
  doing: '',
  done: 'This one is yours',
  reply: false,
  to: 'yours',
} as const;

export const TALKS: Talk[] = [
  {
    id: 'maya',
    name: 'Maya Chen',
    topic: 'Charged twice this month',
    at: '9:41',
    text: 'Hi, my card was charged $48 twice on Tuesday. I only have one account. Can you please send one of them back?',
    found: [
      { text: 'Two payments of $48.00, four minutes apart', from: 'Stripe' },
      { text: 'Double charges are always paid back', from: 'Refund policy' },
    ],
    draft:
      'Hi Maya, you’re right, and I’m sorry. We charged you twice. I’ve sent $48.00 back to your card, and it should be there in three to five days.',
    ask: {
      rule: 'refund',
      amount: 48,
      answers: [
        { label: 'Refund $48 and reply', doing: 'Refunding $48', done: 'Refunded $48', to: 'solved' },
        YOURS,
      ],
    },
  },
  {
    id: 'tom',
    name: 'Tom Reyes',
    topic: 'Billed after I cancelled',
    at: '9:36',
    text: 'I cancelled last week and still got a bill for $19. What is that for?',
    found: [
      { text: 'Cancelled on 27 November, billed on 1 December', from: 'Stripe' },
      { text: 'Nothing was used since then', from: 'Account' },
    ],
    draft:
      'Hi Tom, that bill should not have gone out. I’ve sent the $19.00 back, and your account is closed now. Thanks for telling us.',
    ask: {
      rule: 'refund',
      amount: 19,
      answers: [
        { label: 'Refund $19 and reply', doing: 'Refunding $19', done: 'Refunded $19', to: 'solved' },
        YOURS,
      ],
    },
  },
  {
    id: 'ines',
    name: 'Inès Laurent',
    topic: 'Switch to yearly',
    at: '9:20',
    text: 'We’d like to pay by the year from now on. Is that possible in the middle of a month?',
    found: [
      { text: 'Team plan, 12 people, paid by the month', from: 'Account' },
      { text: 'Yearly is two months cheaper', from: 'Pricing page' },
    ],
    draft:
      'Hi Inès, yes, it is. I’ve moved you to yearly from today, and what is left of this month is taken off your first bill.',
    ask: {
      rule: 'plan',
      answers: [
        { label: 'Switch and reply', doing: 'Switching to yearly', done: 'Switched to yearly', to: 'solved' },
        YOURS,
      ],
    },
  },
  {
    id: 'sam',
    name: 'Sam Okoro',
    topic: 'Discount for schools?',
    at: '9:02',
    text: 'I teach at a primary school and we’d love to use this in class. Do you have a price for schools?',
    found: [{ text: 'Nothing about schools in your help pages', missing: true }],
    ask: {
      text: 'I don’t know this one. What should I tell Sam?',
      answers: [
        {
          label: 'Half price for schools',
          doing: 'Writing to Sam',
          done: 'Told Sam: half price',
          reply:
            'Hi Sam, yes, schools pay half. Write to us from your school address, and I’ll set it up for you. I hope your class likes it.',
          to: 'solved',
        },
        {
          label: 'Not yet',
          doing: 'Writing to Sam',
          done: 'Told Sam: not yet',
          reply:
            'Hi Sam, we don’t have a price for schools yet, but the free plan covers one class. I’ve noted that you asked.',
          to: 'solved',
        },
      ],
    },
  },
  {
    id: 'lena',
    name: 'Lena Fischer',
    topic: 'Adding a colleague',
    at: '8:54',
    text: 'How do I add someone to our account?',
    found: [{ text: 'Inviting people', from: 'Help page' }],
    over: {
      reply:
        'Hi Lena, open Settings, then People, and press Invite. They get an email and can start right away.',
      to: 'solved',
      note: 'Answered in 20 seconds, without you',
    },
  },
  {
    id: 'priya',
    name: 'Priya Nair',
    topic: 'My export is empty',
    at: '8:47',
    text: 'The export finishes, but the file has nothing in it. I need it for a meeting at noon.',
    found: [
      { text: 'It failed three times since 8:30', from: 'Error log' },
      { text: 'Only an engineer can fix this', missing: true },
    ],
    over: { to: 'yours', note: 'Passed to Jonas with everything above' },
  },
];

export const RULES: Rule[] = [
  {
    id: 'refund',
    label: 'Refunds',
    on: 'Pays back without asking',
    off: 'Always asks you',
    limit: { start: 20, step: 10, min: 10, max: 200 },
  },
  { id: 'plan', label: 'Plan changes', on: 'Switches without asking', off: 'Always asks you' },
];

export const TODAY = { solved: 41, alone: 38 };

/** The customers are made up too. Put your own here, with their permission. */
export const CUSTOMERS = {
  title: 'Teams that let Askerby answer',
  names: ['Paper Harbour', 'Linden & Day', 'Halfmoon Bikes', 'Mossbury', 'Oatwell', 'Tidy Post'],
};

export const START = {
  title: 'Ready before lunch',
  text: 'No training, and nothing to write first. It begins with the help pages that you have already.',
  steps: [
    {
      title: 'Let it read your help pages',
      text: 'Give it the address. It reads every page, and again whenever you change one.',
    },
    {
      title: 'Ask it what your customers ask',
      text: 'Every answer names the page it is from. When there is no page, it says so and does not guess.',
    },
    {
      title: 'Choose where it answers',
      text: 'Begin with one place, and read every reply before it goes out for as long as you like.',
    },
  ] as [Step, Step, Step],
  address: 'help.yourcompany.com',
  pages: ['Inviting people', 'Changing your plan', 'Refund policy', 'Exporting your data', 'Signing in'],
  trials: [
    {
      question: 'How do I add a colleague?',
      answer: 'Open Settings, then People, and press Invite. They get an email and can start right away.',
      from: 'Inviting people',
    },
    {
      question: 'Can I get my money back?',
      answer:
        'Yes, within 30 days of paying, whatever the reason. It goes back to the card you paid with in three to five days.',
      from: 'Refund policy',
    },
    { question: 'Do schools pay less?' },
  ] satisfies Trial[],
  places: [
    { id: 'chat', label: 'Chat on your website', text: 'Answers right there, day and night', on: true },
    { id: 'email', label: 'Email', text: 'In the inbox that you have', on: true },
    { id: 'whatsapp', label: 'WhatsApp', text: 'With your own number' },
  ] satisfies Place[],
  careful: { label: 'Show me every reply first', text: 'It writes, and you send', on: true },
};
type Step = { title: string; text: string };

/** Says only what is switched on. */
export const startResult = (places: Place[], careful: boolean) => {
  if (!places.length) return 'Askerby is off. Choose where it should answer.';
  const names = places.map((one) => ({ chat: 'your website', email: 'email', whatsapp: 'WhatsApp' })[one.id]);
  const where = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  return careful
    ? `Askerby writes replies for ${where}. Nothing goes out without you.`
    : `Askerby answers on ${where}, and asks you when it isn’t sure.`;
};

export const FEATURES = {
  title: 'You can always see why',
  text: 'An agent that talks to your customers should never be a mystery to you. Try these. They all work.',
  source: {
    title: 'Every sentence has a source',
    text: 'Point at a sentence, and follow the string to its line in your help pages.',
    question: 'I want to cancel. Do I get my money back, and can I keep my files?',
    parts: [
      {
        text: 'Yes, you get your money back if you paid less than 30 days ago.',
        page: 0,
        line: 0,
      },
      { text: 'It will be on your card in three to five days.', page: 0, line: 2 },
      {
        text: 'Your files stay for 90 days after you cancel, and you can export them until then.',
        page: 1,
        line: 1,
      },
    ] satisfies AnswerPart[],
    pages: [
      {
        title: 'Refund policy',
        lines: [
          'We refund every payment within 30 days, for any reason.',
          'After 30 days, we refund what you haven’t used if something was our fault.',
          'Refunds go to the card you paid with and take three to five working days.',
        ],
      },
      {
        title: 'Closing your account',
        lines: [
          'You can cancel at any time under Settings, Billing.',
          'We keep your files for 90 days. You can sign in and export them during that time.',
          'After 90 days everything is deleted, and we can’t bring it back.',
        ],
      },
    ] satisfies [SourcePage, SourcePage],
  },
  gaps: {
    title: 'It tells you what is missing',
    text: 'Everything people ask that no page says is an empty place on your shelf. It writes the page, and you check it.',
    books: [
      { title: 'Inviting people', color: '#6f8ffb', tall: 0.86 },
      { title: 'Refunds', color: '#ffc83a', tall: 0.74 },
      { title: 'Changing plans', color: '#4fc393', tall: 0.92 },
      { title: 'Signing in', color: '#ff8a70', tall: 0.8 },
      { title: 'Your data', color: '#a08bfa', tall: 0.88 },
    ] satisfies ShelfBook[],
    between: [1, 3, 4],
    items: [
      {
        id: 'schools',
        question: 'Is there a price for schools?',
        title: 'For schools',
        color: '#fff3d6',
        people: 12,
        draft:
          'Schools and universities pay half. Write to us from your school address, and we set it up for you.',
      },
      {
        id: 'invoice',
        question: 'Can we pay by invoice?',
        title: 'Invoices',
        color: '#ffc83a',
        people: 9,
        draft:
          'Yes, on the yearly plan. Add your billing address under Settings, Billing, and choose Invoice.',
      },
      {
        id: 'offline',
        question: 'Does it work without internet?',
        title: 'Offline',
        color: '#4fc393',
        people: 4,
        draft: 'You can read and write offline. Your changes are saved when you are connected again.',
      },
    ] satisfies ShelfGap[],
  },
  languages: {
    title: 'It answers in their language',
    text: 'Customers write as they speak. Point at a bubble, and read it in yours.',
    yours: 'Hi, where is my parcel?',
    items: [
      { lang: 'es', label: 'Spanish', text: 'Hola, ¿dónde está mi paquete?' },
      { lang: 'fr', label: 'French', text: 'Bonjour, où est mon colis ?' },
      { lang: 'de', label: 'German', text: 'Hallo, wo ist mein Paket?' },
    ],
  },
  week: {
    title: 'You know how it is going',
    text: 'One sheet for every conversation. The coloured ones on top are those it asked you about.',
    reply: 21,
    days: [
      { label: 'Mon', name: 'Monday', alone: 52, shared: 9, reply: 24 },
      { label: 'Tue', name: 'Tuesday', alone: 47, shared: 6, reply: 21 },
      { label: 'Wed', name: 'Wednesday', alone: 44, shared: 8, reply: 22 },
      { label: 'Thu', name: 'Thursday', alone: 49, shared: 5, reply: 19 },
      { label: 'Fri', name: 'Friday', alone: 38, shared: 3, reply: 20 },
      { label: 'Sat', name: 'Saturday', alone: 17, shared: 1, reply: 18 },
      { label: 'Sun', name: 'Sunday', alone: 14, shared: 2, reply: 18 },
    ] satisfies ReportDay[],
  },
};

export const TOOLS = {
  title: 'Works with what you have',
  text: 'Press the tools you use, and see what Askerby can do with them.',
  groups: [
    {
      title: 'Where people write to you',
      color: '#2f58de',
      tools: [
        { id: 'chat', name: 'Website chat', on: true },
        { id: 'gmail', name: 'Gmail', on: true },
        { id: 'whatsapp', name: 'WhatsApp' },
        { id: 'zendesk', name: 'Zendesk' },
      ],
    },
    {
      title: 'What it may look up',
      color: '#0c7a54',
      tools: [
        { id: 'stripe', name: 'Stripe', on: true },
        { id: 'shopify', name: 'Shopify' },
        { id: 'api', name: 'Your own API' },
      ],
    },
    {
      title: 'Where your team is',
      color: '#7a1c50',
      tools: [
        { id: 'slack', name: 'Slack' },
        { id: 'linear', name: 'Linear' },
        { id: 'notion', name: 'Notion' },
      ],
    },
  ] satisfies ToolGroup[],
  abilities: [
    { text: 'Answer from your help pages', with: ['chat', 'gmail', 'whatsapp', 'zendesk'] },
    { text: 'Look up a payment, and send it back when you allow it', with: ['stripe', 'shopify'] },
    { text: 'Say where a parcel is', with: ['shopify', 'api'] },
    { text: 'Ask you for approval where you are already', with: ['slack', 'gmail'] },
    { text: 'Report a fault to your engineers, with everything it found', with: ['linear', 'slack'] },
    { text: 'Write a missing help page for you', with: ['notion', 'zendesk'] },
  ] satisfies Ability[],
};

export const QUOTES = {
  title: 'From people who read every reply at first',
  items: [
    {
      text: 'For two weeks I approved every single answer. Then I noticed that I had stopped changing them.',
      name: 'Nadia Brandt',
      role: 'Head of support, Paper Harbour',
      fact: 'Seven in ten questions are solved without her team',
    },
    {
      text: 'It told a customer “I don’t know, let me ask” and then it asked me. I have worked with people who couldn’t do that.',
      name: 'Owen Farrell',
      role: 'Founder, Halfmoon Bikes',
      fact: 'One person does support for 9,000 customers',
      link: { label: 'Read their story', href: TO.story },
    },
    {
      text: 'The list of missing pages was worth it alone. We had been answering the same question about invoices for three years.',
      name: 'Mirela Costa',
      role: 'Operations, Linden & Day',
      fact: '31 new help pages in the first month',
    },
  ] satisfies Quote[],
};

export const PRICES = {
  begin: 'Start with {plan}',
  talk: 'Book a demo',
  title: 'Pay for conversations, not for seats',
  text: 'Invite everybody. A conversation counts once, however long it is, and only when Askerby answered in it.',
  amounts: [100, 500, 1000, 2500, 5000, 10000],
  amount: 1000,
  plans: [
    {
      id: 'free',
      name: 'Free',
      text: 'To find out if you like it.',
      price: 0,
      included: 100,
      features: ['Website chat and email', 'Your whole team', 'Approve every reply'],
    },
    {
      id: 'team',
      name: 'Team',
      text: 'For support that has become a job.',
      price: 48,
      included: 1000,
      extra: 0.05,
      features: ['Everything in Free', 'All tools', 'Rules and limits', 'Missing pages, written for you'],
    },
    {
      id: 'business',
      name: 'Business',
      text: 'For support that has become a department.',
      price: 198,
      included: 10000,
      extra: 0.03,
      features: ['Everything in Team', 'Different rules for each team', 'Single sign-on', 'A person to call'],
    },
  ] satisfies FitPlan[],
};

export const HELP = {
  title: 'Good questions',
  text: 'Yours isn’t here? Write it underneath. In your company, Askerby would answer it.',
  items: [
    {
      q: 'What does it do when it isn’t sure?',
      a: 'It tells the customer that it is asking somebody, and asks you. It never makes something up to fill the gap.',
    },
    {
      q: 'Can it spend our money?',
      a: 'Only if you allow it, and only up to the limit that you set. Every refund is in the list, with the reason, and a button to undo it.',
    },
    {
      q: 'Do customers know that it isn’t a person?',
      a: 'Yes. Its name is on every reply, and they can ask for a person at any time.',
    },
    {
      q: 'What happens to our data?',
      a: 'It is used to answer your customers and for nothing else. Delete your account, and it is deleted within 30 days.',
    },
  ] satisfies Question[],
  /** For the question that people write themselves. Connect it to your agent. */
  answers: [
    {
      words: ['price', 'cost', 'pay', 'free', 'much'],
      a: 'It is free for 100 conversations a month. Team is $48 for 1,000, and Business is $198 for 10,000.',
    },
    {
      words: ['language', 'spanish', 'german', 'french', 'translate'],
      a: 'It answers in the language the customer writes in, and shows it to you in yours.',
    },
    {
      words: ['cancel', 'stop', 'leave'],
      a: 'You can cancel at any time under Settings, Billing. It runs until the end of the month you paid for.',
    },
    {
      words: ['slack', 'stripe', 'shopify', 'gmail', 'zendesk', 'connect', 'integration'],
      a: 'Yes, it works with Gmail, WhatsApp, Zendesk, Stripe, Shopify, Slack, Linear and Notion, and with your own API.',
    },
    {
      words: ['long', 'start', 'setup', 'set', 'install'],
      a: 'Most of it is reading your help pages, and it does that by itself. You can try it on the same morning.',
    },
  ] as { words: string[]; a: string }[],
  unknown: 'I don’t know this one. In your company I would ask you now, and remember what you say.',
};

export const CLOSING = {
  title: 'Let it answer the next one',
  text: 'You read the reply, and you press Send. Nothing goes out without you until you say so.',
  form: {
    title: 'Start with Askerby',
    text: 'Free for 100 conversations a month.',
    button: 'Start free',
    note: 'No card needed.',
    joined: 'It works',
    done: 'This is a demo',
    after: 'Nothing was sent. Connect it to your own sign-up.',
  },
};

export const FOOT = {
  text: 'Support that asks before it acts.',
  note: 'Askerby is a made-up company. This page is a template by Piktly.',
  links: [
    {
      title: 'Product',
      items: [
        { label: 'How it works', href: TO.how },
        { label: 'What you see', href: TO.product },
        { label: 'Integrations', href: TO.integrations },
        { label: 'Pricing', href: TO.pricing },
        { label: 'A customer’s story', href: TO.story },
      ],
    },
    {
      title: 'Help',
      items: [
        { label: 'Help centre', href: TO.help },
        { label: 'Good questions', href: TO.questions },
        { label: 'Book a demo', href: TO.demo },
        { label: 'Sign in', href: TO.signIn },
        { label: 'Start free', href: TO.signUp },
      ],
    },
  ] satisfies FootColumn[],
};

/** The chat button, as the customers of Askerby see it. The answers are written down here, for server.ts. */
export const CHAT = {
  text: 'Answers at once',
  hello: 'Hi, I’m Askerby. I answer from our help pages, and I tell you when I don’t know.',
  ideas: ['How much is it?', 'Does it work with Shopify?', 'Can it spend our money?'],
  note: 'A demo. Nothing you write is sent.',
  answers: [
    {
      words: ['demo', 'demos', 'call', 'meeting', 'video'],
      wait: 'Looking at the calendar',
      text: 'Gladly. Lena shows it to you in 30 minutes, with your own questions. Choose a time that suits you.',
      links: [{ label: 'Choose a time', href: TO.demo }],
    },
    {
      words: ['price', 'cost', 'pay', 'free', 'much', 'prices', 'pricing'],
      wait: 'Reading our prices',
      text: 'It is free for 100 conversations a month. Team is $48 for 1,000, and Business is $198 for 10,000. You can change between them at any time.',
      from: 'Pricing',
      href: TO.pricing,
    },
    {
      words: ['money', 'spend', 'refund', 'refunds'],
      wait: 'Reading our help pages',
      text: 'Only if you allow it, and only up to the limit that you set. Every refund is in your list, with the reason, and a button to undo it.',
      from: 'Refunds without asking',
      href: TO.helpPage('refunds'),
    },
    {
      words: [
        'slack',
        'stripe',
        'shopify',
        'gmail',
        'zendesk',
        'whatsapp',
        'connect',
        'integration',
        'integrations',
      ],
      wait: 'Looking through our integrations',
      text: 'Yes. It works with Shopify, Stripe, Gmail, WhatsApp, Zendesk, Slack, Linear and Notion, and with your own API.',
      from: 'Integrations',
      href: TO.integrations,
    },
    {
      words: ['language', 'languages', 'spanish', 'german', 'french', 'translate'],
      wait: 'Reading our help pages',
      text: 'I answer in the language that your customer writes in, and show it to you in yours.',
      from: 'Languages',
      href: TO.helpPage('languages'),
    },
    {
      words: ['cancel', 'stop', 'leave'],
      wait: 'Reading our help pages',
      text: 'You can cancel at any time under Settings, Billing. It runs until the end of the month you paid for.',
      from: 'Cancelling',
      href: TO.helpPage('cancel'),
    },
  ],
  unknown:
    'I don’t find that in our help pages, and I don’t want to guess. Somebody from the team can tell you.',
  person: {
    name: 'Lena',
    text: 'From the team',
    hello: 'Hi, I’m Lena. I’ve read your questions, so you don’t need to write them again. What can I do?',
  },
  reply: 'Thank you. In your company, somebody from your team would answer here.',
};

/** Booking a demo. The free times come from server.ts. */
export const DEMO = {
  title: 'See it answer your questions',
  text: 'Bring three questions that your customers ask. Lena connects your help pages, and you watch Askerby answer them.',
  about: '30 minutes with Lena, by video',
  host: { name: 'Lena', zone: 'Europe/Lisbon' },
  after: 'This is a demo, so nothing was sent. In your company, the invitation would go to {email}.',
};

/** The story of one customer. They are made up, and so are their numbers: put a real one here, with their permission. */
export const STORY = {
  whose: 'Halfmoon Bikes',
  back: { label: 'All of Askerby', href: TO.home },
  title: 'One person, 9,000 customers, and home by five',
  text: 'Halfmoon Bikes builds bikes to order. Owen Farrell answers every customer, and for a year that left him no time to build one.',
  ride: 'Ask Owen to ride a round',
  facts: [
    { label: 'Makes', text: 'Bikes to order' },
    { label: 'Team', text: '6 people, 1 in support' },
    { label: 'Customers', text: '9,000 in 11 countries' },
    { label: 'Connected', text: 'Website chat, Gmail, Shopify' },
    { label: 'Pays', text: '$88 for 1,800 conversations' },
  ],
  owen: { shape: 'block', color: PAPER.coral } satisfies { shape: FriendShape; color: string },
  /** What the picture shows, step by step: how much is left in the evening, when he goes home, how far the bike is. */
  days: [
    { when: 'January', left: 36, home: 22, built: 0 },
    { when: 'February', left: 21, home: 19.5, built: 1 },
    { when: 'March', left: 9, home: 18.25, built: 2 },
    { when: 'June', left: 3, home: 17, built: 3 },
  ] satisfies { when: string; left: number; home: number; built: 0 | 1 | 2 | 3 }[],
  steps: {
    january: {
      title: 'Sixty questions a day',
      text: 'Where is my bike? Which tube fits? Can I still change the colour? About sixty messages came in every day, and one person answered them.',
      more: 'On most evenings, 36 were still open when Owen went home at ten. The frame for his own bike lay beside his desk.',
      quote: 'I own a bike company, and I hadn’t built a bike in a year.',
    },
    february: {
      title: 'Two weeks of reading every reply',
      text: 'Owen gave Askerby his 40 help pages and switched on one thing: show me every reply first. It wrote, he read, and he pressed Send.',
      more: 'In the first week he changed one reply in five. In the second week it was one in twenty, and most of those were commas.',
    },
    march: {
      title: 'The day it didn’t know',
      text: 'What convinced him was a question that no page answered.',
      asked: 'Does the child seat fit the small frame?',
      said: 'I don’t know this one, and I don’t want to guess. I’m asking Owen, and I’ll write to you today.',
      more: 'Owen answered it once: yes, with the short bracket. When somebody else asked the next morning, Askerby knew. Since then it answers alone, and asks him about every refund over $50.',
    },
    june: {
      title: 'Home at five',
      text: 'Two in three questions are now solved before Owen sees them. The others come with the order, the history and a draft.',
      more: 'Three are left over on a normal evening, and they can wait until the morning. He builds two bikes a week, and rides one of them home.',
      quote: 'My customers get an answer in two minutes. I get my evenings.',
    },
  },
  numbers: {
    title: 'What was cut, from January to June',
    text: 'Hold on to a strip, and you see how long it was.',
    note: 'Halfmoon Bikes is made up, and so are these numbers.',
    items: [
      {
        label: 'Until the first reply',
        before: { value: 540, text: '9 hours' },
        now: { value: 2, text: '2 minutes' },
        piece: '8 hours 58 minutes less to wait',
        rule: 9,
      },
      {
        label: 'Support, for Owen, each day',
        before: { value: 300, text: '5 hours' },
        now: { value: 45, text: '45 minutes' },
        piece: '4 hours 15 minutes for bikes',
        rule: 5,
      },
      {
        label: 'Left over in the evening',
        before: { value: 36, text: '36 questions' },
        now: { value: 3, text: '3 questions' },
        piece: '33 people who have their answer',
        rule: 36,
      },
    ],
  },
  closing: {
    title: 'What would you do with four hours?',
    text: 'Begin as Owen did: read every reply, and press Send yourself for as long as you like.',
  },
};

const page = (id: string, title: string, also: string, ...text: (string | string[])[]) => ({
  id,
  title,
  also,
  text,
  href: TO.helpPage(id),
});

/** The help centre. Every book has a few pages, and every page an address of its own. */
export const SUPPORT = {
  title: 'What would you like to know?',
  text: 'Write it the way you would say it. We look in every page.',
  back: { label: 'All help pages', href: TO.help },
  most: ['reading', 'approve', 'refunds', 'count', 'invite', 'unsure'],
  none: 'We don’t guess, so here is somebody who knows.',
  ask: 'Ask a person',
  helped: 'That helped',
  thanks: 'Glad to hear it',
  not: 'Not quite',
  books: [
    {
      id: 'begin',
      title: 'Beginning',
      color: '#ffc83a',
      tall: 0.84,
      pages: [
        page(
          'reading',
          'Let Askerby read your help pages',
          'start setup install import website knowledge',
          'Askerby answers from the pages you have already. It reads all of them, and again whenever you change one.',
          [
            'Open Settings, then Pages.',
            'Write the address of your help centre and press Read.',
            'Look through the list, and switch off what customers should not see.',
          ],
          'Fifty pages take about two minutes. You can go on working while it reads.',
        ),
        page(
          'channels',
          'Choose where it answers',
          'whatsapp gmail email widget website shopify',
          'Begin with one place. You can add the others when you like what you read.',
          [
            'Open Settings, then Places.',
            'Switch on the chat on your website, email or WhatsApp.',
            'For the chat, copy one line into your website. For email, sign in to Gmail or Zendesk.',
          ],
        ),
        page(
          'invite',
          'Invite your team',
          'colleague people user seat member add',
          'Everybody can come, on every plan. You pay for conversations, not for seats.',
          [
            'Open Settings, then People.',
            'Press Invite and write their addresses.',
            'Choose if they may only read, also reply, or change the rules.',
          ],
        ),
      ],
    },
    {
      id: 'replies',
      title: 'Its replies',
      color: '#8fb0ff',
      tall: 0.96,
      pages: [
        page(
          'approve',
          'Read every reply before it goes out',
          'check careful review send draft',
          'A new account always begins this way: Askerby writes, and you press Send.',
          [
            'Open a conversation that needs you.',
            'Change the reply if you want to. Askerby remembers how you said it.',
            'Press Send, or leave it and write your own.',
          ],
          'When you trust it, open Rules and switch off “Show me every reply first”.',
        ),
        page(
          'unsure',
          'What happens when it isn’t sure',
          'guess wrong mistake hallucinate invent',
          'It tells the customer that it is asking somebody, and asks you. It never makes something up to fill the gap.',
          'Your answer is remembered. When three people have asked the same thing, it suggests a new help page.',
        ),
        page(
          'languages',
          'Answer in other languages',
          'spanish german french translate translation',
          'Askerby answers in the language that the customer writes in, and shows it to you in yours.',
          'Your help pages can stay in one language. If a page exists in several, it reads the one that fits.',
        ),
      ],
    },
    {
      id: 'rules',
      title: 'Rules and refunds',
      color: '#ff8a70',
      tall: 0.88,
      pages: [
        page(
          'refunds',
          'Refunds without asking you',
          'money back pay return limit stripe',
          'At first, every refund waits for you. You can let Askerby pay back small amounts by itself.',
          [
            'Open Rules, then Refunds.',
            'Choose “Pays back without asking”.',
            'Set the limit. It begins at $20 and goes up to $200.',
          ],
          'Anything above the limit still waits for you.',
        ),
        page(
          'undo',
          'Undo something it did',
          'wrong mistake back revert stop',
          'Everything Askerby does is in the list, with the reason, and a button to undo it.',
          [
            'Open Done.',
            'Find the refund or the plan change.',
            'Press Undo. A refund can be stopped until the bank has taken it, usually for an hour.',
          ],
        ),
      ],
    },
    {
      id: 'billing',
      title: 'Your bill',
      color: '#5fcb9d',
      tall: 0.8,
      pages: [
        page(
          'count',
          'What counts as a conversation',
          'price cost pricing pay count free',
          'A conversation counts once, however long it is, and only when Askerby answered in it. What your team answers alone is free.',
          'Free has 100 a month, Team 1,000 and Business 10,000. After that, one more costs $0.05 on Team and $0.03 on Business. On Free, Askerby waits until the next month.',
        ),
        page(
          'plan',
          'Change your plan',
          'upgrade downgrade switch business team',
          'You can change at any time.',
          [
            'Open Settings, then Billing.',
            'Choose the other plan. You see what you pay today before you agree.',
            'A larger plan begins at once, a smaller one with the next month.',
          ],
        ),
        page(
          'cancel',
          'Cancel your plan',
          'stop leave end subscription quit',
          'Open Settings, then Billing, and press Cancel. It runs until the end of the month you paid for.',
          'Your conversations stay, and you go back to Free. Nobody calls you to change your mind.',
        ),
      ],
    },
    {
      id: 'account',
      title: 'Account and data',
      color: '#b3a4ff',
      tall: 0.92,
      pages: [
        page(
          'signing',
          'When you can’t sign in',
          'login password code locked mail forgot',
          'Most of the time it is another address than the one you think.',
          [
            'Press “Forgot your password?” on the sign-in page.',
            'Write your address. If we know it, a code is there within a minute.',
            'No mail? Look in Spam, then try your other address.',
          ],
        ),
        page(
          'sso',
          'Sign in with your company',
          'sso saml okta single sign-on google microsoft',
          'On Business, your team can use the sign-in of your company, and needs no other password.',
          [
            'Open Settings, then Sign-in.',
            'Copy the two addresses to whoever looks after your accounts.',
            'Try it yourself, and only then switch it on for everybody.',
          ],
        ),
        page(
          'data',
          'What happens to your data',
          'privacy gdpr delete export security',
          'It is used to answer your customers, and for nothing else.',
          'You can export all of it under Settings, Data. Delete your account, and it is deleted within 30 days.',
        ),
      ],
    },
  ] satisfies HelpBook[],
};

/** Signing in, signing up, and a new password. */
export const DOOR = {
  company: 'Use your company’s sign-in',
  refused: 'That password doesn’t fit. Try again, or get a new one.',
  wrongCode: 'That isn’t the code. Look again?',
  open: 'See Askerby',
  note: 'A demo: nothing is sent or kept. Any password with 8 characters opens the door, and so does any code except 000000.',
};
