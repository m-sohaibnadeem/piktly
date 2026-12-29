import { ActionButton } from '../src/components/action-button/action-button';
import { AIChat, type AIChatProps } from '../src/sections/ai-chat/ai-chat';
import { CallFullStop } from '../src/sections/call-full-stop/call-full-stop';
import { CallLamp } from '../src/sections/call-lamp/call-lamp';
import { CallTicket } from '../src/sections/call-ticket/call-ticket';
import { Changelog } from '../src/sections/changelog/changelog';
import { Checkout, CheckoutError, type CheckoutProps } from '../src/sections/checkout/checkout';
import { Closing } from '../src/sections/closing/closing';
import { Dashboard, type DashboardNumber } from '../src/sections/dashboard/dashboard';
import { FeatureGrid } from '../src/sections/feature-grid/feature-grid';
import { FooterDots } from '../src/sections/footer-dots/footer-dots';
import { FooterLine } from '../src/sections/footer-line/footer-line';
import { FooterWritten } from '../src/sections/footer-written/footer-written';
import { HoldToDelete } from '../src/components/hold-to-delete/hold-to-delete';
import { inside } from './inside';
import { LandingBirds } from '../src/templates/landing-birds/landing-birds';
import { LandingClouds } from '../src/templates/landing-clouds/landing-clouds';
import { LandingGlass } from '../src/templates/landing-glass/landing-glass';
import { LandingMap } from '../src/templates/landing-map/landing-map';
import { LandingNight } from '../src/templates/landing-night/landing-night';
import { LandingPage, LandingSection } from '../src/sections/landing-page/landing-page';
import { LandingRain } from '../src/templates/landing-rain/landing-rain';
import { LandingSand } from '../src/templates/landing-sand/landing-sand';
import { LandingSea } from '../src/templates/landing-sea/landing-sea';
import { LandingSunrise } from '../src/templates/landing-sunrise/landing-sunrise';
import { LandingTown } from '../src/templates/landing-town/landing-town';
import { LandingWood } from '../src/templates/landing-wood/landing-wood';
import { releases } from '../src/templates/landing-wood/releases';
import { FEATURES } from './more-demos';
import { SALES } from './more-demos';
import { Notifications, notify } from '../src/components/notifications/notifications';
import { OpeningMap } from '../src/sections/opening-map/opening-map';
import { PasswordField } from '../src/components/password/password';
import { Questions } from '../src/sections/questions/questions';
import { type ReactNode, useRef, useState } from 'react';
import { SettingsPage } from '../src/sections/settings-page/settings-page';
import { SignIn } from '../src/sections/sign-in/sign-in';
import { Table } from '../src/components/table/table';
import { TeamPage, type Member } from '../src/sections/team-page/team-page';
import { UsageMeter } from '../src/components/usage-meter/usage-meter';
import { woodSound } from './wood-sound';

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((r, no) => {
    const t = setTimeout(r, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      no(signal.reason);
    });
  });
type Said = {
  steps?: [string, string, 'search' | 'page'][];
  from?: { id: string; title: string; url: string; note: string }[];
  text: string;
  next?: string[];
};
const RAINY = 'What can I do on a rainy Sunday?';
const COOK = 'What should I cook tonight?';
const SMELL = 'Why does rain smell so good?';
const KIDS = 'And with two children?';
const SHORT = 'I only have half an hour';
const SAID: Record<string, Said> = {
  [RAINY]: {
    steps: [
      ['Looking at the weather', 'Rain until about five', 'search'],
      ['Searching near you', 'Found 4 places', 'search'],
      ['Reading 4 pages', 'Read the two that fit', 'page'],
    ],
    from: [
      {
        id: '1',
        title: 'The old tram hall',
        url: 'https://example.com/tram-hall',
        note: 'Open on Sundays from ten to six.',
      },
      {
        id: '2',
        title: 'Bookshops with chairs',
        url: 'https://example.com/bookshops',
        note: 'The one by the bridge serves soup.',
      },
    ],
    text: `Let it rain. It stops around **five**, so keep the walk for the end.

1. The old tram hall. It is dry, half empty, and you may ring the bells [1].
2. A long lunch at the bookshop by the bridge. They serve soup between the shelves [2].
3. The walk home along the river, when everything still shines.

Take one umbrella for two. It is slower, and that is the point.`,
    next: [KIDS, COOK, SMELL],
  },
  [KIDS]: {
    text: 'Then start with the bells and stay there. Children need about **two hours** and one biscuit each. Skip the bookshop, buy a loaf of bread, and feed the ducks: they are the only ones who don’t mind the weather.',
    next: [COOK, SMELL],
  },
  [COOK]: {
    text: `Something that looks after itself. **Bean soup**, forty minutes, one pot.

1. Fry an onion and two carrots until they smell sweet.
2. Add a tin of white beans, a tin of tomatoes, and water to cover.
3. Leave it alone for half an hour, then salt, lemon and good oil.

It tastes better tomorrow, so make twice as much.`,
    next: [SHORT, RAINY],
  },
  [SHORT]: {
    text: 'Eggs, then. Fry leftover rice until it is crisp, push it to the side, and break **two eggs** into the gap. Soy sauce, something green, done in twelve minutes.',
    next: [RAINY, SMELL],
  },
  [SMELL]: {
    text: 'It is mostly the ground that smells, not the rain. Bacteria in dry soil make a substance called **geosmin**, and the first drops throw it into the air in tiny bubbles. We notice it in very small amounts, much smaller than most other smells.',
    next: [RAINY, COOK],
  },
};
const ask: AIChatProps['ask'] = async function* (text, { signal, step, sources, next }) {
  const a = SAID[text] ?? {
    text: 'This is only a demo, so I know the answer to a few questions and yours is not one of them. In your project the answer comes from **your own model**, word by word.',
    next: [RAINY, COOK, SMELL],
  };
  await wait(1500, signal);
  for (const [now, then, shape] of a.steps ?? []) {
    step(now, then, shape);
    await wait(1500, signal);
  }
  if (a.from) sources(a.from);
  if (a.next) next(a.next);
  for (const w of a.text.split(/(?<=\s)/)) {
    yield w;
    await wait(28 + Math.random() * 30, signal);
  }
};
export const CHAT: AIChatProps = {
  ask,
  ideas: [RAINY, COOK, SMELL],
  models: [
    { id: 'fast', name: 'Fast', note: 'For quick questions' },
    { id: 'deep', name: 'Deep', note: 'For hard ones' },
  ],
  onFeedback: () => wait(700),
};
export function ChatBlock() {
  return (
    <main className="block chat">
      <AIChat {...CHAT} />
    </main>
  );
}

export function SignInBlock() {
  const [round, set] = useState(0);
  return (
    <main className="full block">
      <SignIn
        key={round}
        onEmail={() => wait(900)}
        onCode={async (code, _to, signal) => {
          await wait(900, signal);
          if (code !== '482913') throw new Error('That code isn’t right');
        }}
        onDone={() => setTimeout(() => set((r) => r + 1), 1600)}
        others={
          <button type="button" className="pkm-pill">
            Use a passkey
          </button>
        }
        note={<>New here? The same mail makes your account. Here the code is 482913.</>}
      />
    </main>
  );
}

const NEWS = ['new features', 'tips', 'offers', 'other people’s work'];
export function SettingsBlock() {
  const [name, setName] = useState('Mara Lind');
  const [aged, setAged] = useState('eight months old');
  const slow = () => wait(700);
  return (
    <main className="block">
      <SettingsPage
        text="Press what is underlined."
        sections={[
          {
            id: 'you',
            label: 'You',
            says: [
              'My name is ',
              {
                kind: 'text',
                id: 'name',
                label: 'Name',
                value: name,
                check: (v) => (v ? undefined : 'Everybody has a name. What is yours?'),
                onChange: async (v) => {
                  await slow();
                  setName(v);
                },
              },
              '. Write to me in ',
              {
                kind: 'pick',
                id: 'lang',
                label: 'Language',
                value: 'English',
                options: ['Deutsch', 'English', 'Français', 'Português', 'Türkçe'],
                onChange: slow,
              },
              ', and ',
              {
                kind: 'flip',
                id: 'here',
                label: 'Show when I am here',
                value: true,
                on: 'show',
                off: 'don’t show',
                onChange: slow,
              },
              ' other people when I am here.',
            ],
          },
          {
            id: 'mail',
            label: 'Mail',
            says: [
              'Send me a summary ',
              {
                kind: 'pick',
                id: 'sum',
                label: 'Summary',
                value: 'every Monday',
                options: ['every morning', 'every Monday', 'once a month', 'never'],
                onChange: slow,
              },
              ', and tell me about mentions ',
              {
                kind: 'pick',
                id: 'at',
                label: 'Mentions',
                value: 'at once',
                options: ['at once', 'once a day', 'never'],
              },
              '. I like to hear about ',
              {
                kind: 'some',
                id: 'news',
                label: 'Tell me about',
                value: ['new features', 'tips'],
                options: NEWS,
              },
              ', but not after ',
              {
                kind: 'amount',
                id: 'late',
                label: 'Quiet from',
                value: 8,
                min: 5,
                max: 11,
                unit: 'in the evening',
              },
              '.',
            ],
          },
          {
            id: 'safe',
            label: 'Safety',
            says: [
              'My password is ',
              {
                kind: 'open',
                id: 'pass',
                label: 'Password',
                says: aged,
                panel: (close) => (
                  <form onSubmit={(e) => e.preventDefault()} style={{ display: 'grid', gap: 16 }}>
                    <PasswordField label="New password" fresh />
                    <ActionButton
                      onPress={async () => {
                        await wait(1000);
                        setTimeout(() => {
                          setAged('brand new');
                          close();
                        }, 900);
                      }}
                      done="Changed"
                      busy="Changing"
                    >
                      Change password
                    </ActionButton>
                  </form>
                ),
              },
              '. ',
              {
                kind: 'flip',
                id: 'code',
                label: 'Ask for a code on new devices',
                value: false,
                on: 'Ask',
                off: 'Don’t ask',
                onChange: () =>
                  wait(900).then(() => {
                    throw new Error('Give us your phone number first. The code has to go somewhere.');
                  }),
              },
              ' for a code on new devices, and sign me out after ',
              {
                kind: 'amount',
                id: 'out',
                label: 'Sign out after',
                value: 30,
                min: 1,
                max: 90,
                unit: (n) => (n === 1 ? 'day' : 'days'),
              },
              '.',
            ],
          },
          {
            id: 'end',
            label: 'Leaving',
            says: [
              'When I am done here, ',
              {
                kind: 'open',
                id: 'del',
                label: 'Account',
                says: 'delete everything',
                danger: true,
                panel: (
                  <div style={{ margin: '0 -12px 0 -16px' }}>
                    <HoldToDelete
                      name="Your account"
                      note="12 projects, 3 people"
                      onDelete={() => wait(900)}
                      onUndo={() => wait(500)}
                    />
                  </div>
                ),
              },
              '. It can be undone for 30 days.',
            ],
          },
        ]}
      />
    </main>
  );
}

const STAFF: Member[] = [
  {
    id: 'a',
    name: 'Mara Lind',
    email: 'mara@otter.studio',
    role: 'Owner',
    me: true,
    here: true,
    since: 'May 2021',
    look: { hair: 'bun', glasses: true, wear: 'roll' },
  },
  {
    id: 'b',
    name: 'Aldo Ferri',
    email: 'aldo@otter.studio',
    role: 'Admin',
    since: 'January 2022',
    look: { hair: 'side', moustache: true, wear: 'collar', cloth: 'lines' },
  },
  {
    id: 'c',
    name: 'Zoe Park',
    email: 'zoe@otter.studio',
    role: 'Admin',
    here: true,
    since: 'August 2023',
    look: { hair: 'bob', wear: 'round', cloth: 'ink' },
  },
  {
    id: 'd',
    name: 'Ben Okoro',
    email: 'ben@otter.studio',
    role: 'Can edit',
    here: true,
    since: 'February 2024',
    look: { hair: 'round', beard: true, wear: 'hood' },
  },
  {
    id: 'e',
    name: 'Ines Duarte',
    email: 'ines@otter.studio',
    role: 'Can edit',
    since: 'March 2025',
    look: { hair: 'curls', wear: 'open', cloth: 'lines' },
  },
  {
    id: 'f',
    name: 'Tomasz Wrona',
    email: 'tomasz@otter.studio',
    role: 'Can edit',
    since: 'June 2025',
    look: { hair: 'none', beard: true, glasses: true, wear: 'round' },
  },
  {
    id: 'g',
    name: 'Noor Haddad',
    email: 'noor@otter.studio',
    role: 'Can edit',
    here: true,
    since: 'June 2025',
    look: { hair: 'scarf', wear: 'round' },
  },
  {
    id: 'h',
    name: 'Pia Sund',
    email: 'pia@otter.studio',
    role: 'Can view',
    since: 'July 2026',
    look: { hair: 'tail', wear: 'collar', cloth: 'ink' },
  },
  {
    id: 'i',
    name: 'Leo Brandt',
    email: 'leo@otter.studio',
    role: 'Can view',
    waiting: true,
    look: { hair: 'cap', wear: 'hood' },
  },
];
export function TeamBlock() {
  const [members, set] = useState(STAFF);
  const n = useRef(0);
  return (
    <main className="block">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        <Notifications />
      </div>
      <TeamPage
        members={members}
        roles={['Owner', 'Admin', 'Can edit', 'Can view']}
        onInvite={async (mails, role) => {
          await wait(900);
          set((m) => [
            ...m,
            ...mails.map((email) => ({
              id: `n${n.current++}`,
              name: email
                .split('@')[0]
                .replace(/[._]/g, ' ')
                .replace(/\b\w/g, (c) => c.toUpperCase()),
              email,
              role,
              waiting: true,
            })),
          ]);
        }}
        onRole={async (id, role) => {
          set((m) => m.map((x) => (x.id === id ? { ...x, role } : x)));
        }}
        onRemove={async (ids) => {
          set((m) => m.filter((x) => !ids.includes(x.id)));
        }}
        onUndo={(out) => {
          set((m) => [...m, ...out]);
        }}
        onAgain={async (m) => {
          await wait(500);
          notify.done(`Sent to ${m.email}`);
        }}
      />
    </main>
  );
}

const line = (a: number, up: number, bend: number, digits = 0) =>
  SALES.map((r) => ({
    ...r,
    points: r.points.map((p, i) => ({
      label: p.label,
      value: +(a + (up * i) / r.points.length + bend * Math.sin(i * 1.1 + a)).toFixed(digits),
      before: +(a * 0.92 + (up * 0.6 * i) / r.points.length + bend * Math.sin(i * 1.1 + a + 2)).toFixed(
        digits,
      ),
    })),
  }));
const SHOP = [
  { id: 'sales', label: 'Sales', sign: '$', ranges: SALES },
  { id: 'orders', label: 'Orders', ranges: line(38, 14, 6) },
  {
    id: 'wait',
    label: 'Time to answer',
    unit: 'min',
    less: true,
    decimals: 1,
    mean: true,
    ranges: line(6, -2, 1, 1),
  },
  { id: 'back', label: 'Came back', unit: '%', mean: true, ranges: line(40, 2, 3) },
] satisfies DashboardNumber[];
export function DashboardBlock() {
  return (
    <main className="full block">
      <Dashboard
        title="Good morning, Mara"
        text="Everything is where you left it."
        end={<Notifications />}
        numbers={SHOP}
      >
        <section>
          <h2>Last orders</h2>
          <Table
            label="Last orders"
            rows={[
              { id: 'a', what: 'Linen shirt', who: 'Zoe Park', sum: 84 },
              { id: 'b', what: 'Clay mug', who: 'Ben Okoro', sum: 26 },
              { id: 'c', what: 'Wool throw', who: 'Ines Duarte', sum: 140 },
              { id: 'd', what: 'Oak tray', who: 'Kai Moreno', sum: 58 },
            ]}
            columns={[
              { id: 'what', label: 'What' },
              { id: 'who', label: 'Who' },
              { id: 'sum', label: 'Sum', end: true, amount: true, render: (r) => `$${r.sum}` },
            ]}
          />
        </section>
        <section>
          <h2>Your plan</h2>
          <UsageMeter
            view="panel"
            plan="Pro plan"
            more={{ label: 'Get more', onClick: () => notify('We will write to you') }}
            limits={[
              {
                id: 'm',
                label: 'This month',
                used: 1240,
                limit: 3000,
                unit: 'orders',
                parts: [
                  { label: 'Shop', used: 820 },
                  { label: 'Market', used: 300 },
                  { label: 'Phone', used: 120 },
                ],
              },
            ]}
          />
        </section>
      </Dashboard>
    </main>
  );
}

const FOOT = [
  {
    title: 'Otter',
    items: [
      { label: 'What it does', href: '#what' },
      { label: 'Prices', href: '#price' },
      { label: 'Start free', href: '#price' },
    ],
  },
  {
    title: 'Help',
    items: [
      { label: 'First steps', href: '#top' },
      { label: 'Write to us', href: '#top' },
      { label: 'Is it up?', href: '#top' },
    ],
  },
  {
    title: 'Fine print',
    items: [
      { label: 'Privacy', href: '#top' },
      { label: 'Terms', href: '#top' },
    ],
  },
];
const CLOSING = {
  title: 'Your first booking could be today',
  text: 'Set it up in an afternoon. Leave whenever you like, and take everything with you.',
  name: 'Otter',
  links: FOOT,
  note: 'Otter is made up, to show how it looks.',
};
export function ClosingBlock() {
  const [n, set] = useState(0);
  return (
    <main className="full block" onClickCapture={inside}>
      <Closing key={n} {...CLOSING}>
        <button type="button" className="pkm-pill" data-strong>
          Start free
        </button>
        <button type="button" className="pkm-pill" onClick={() => set((x) => x + 1)}>
          Play it again
        </button>
      </Closing>
    </main>
  );
}
/** The frame by itself: an opening, one section, and the last word. */
export function LandingBlock() {
  return (
    <div className="landing" onClickCapture={inside}>
      <LandingPage
        nav={{
          logo: <a href="#top">Yours</a>,
          items: [
            { label: 'A section', href: '#one' },
            { label: 'Another', href: '#two' },
          ],
        }}
        opening={
          <OpeningMap
            title={'Your opening\nstands here'}
            text="And under it, only the sections that you put there."
          />
        }
        closing={<Closing title="And here is the end" name="Yours" links={CLOSING.links} />}
      >
        <LandingSection id="one" title="A section has a title" text="And whatever you put in it.">
          <FeatureGrid items={FEATURES.slice(0, 3)} />
        </LandingSection>
        <LandingSection id="two" title="This one is slim" text="For things that are read." layout="slim">
          <Questions
            items={[
              { q: 'What else can it be?', a: 'Beside its title, or on a white sheet.' },
              { q: 'Is anything loaded that I don’t use?', a: 'No.' },
            ]}
          />
        </LandingSection>
      </LandingPage>
    </div>
  );
}
export function SunriseBlock() {
  return (
    <div className="landing" onClickCapture={inside}>
      <LandingSunrise onChoose={() => wait(1200)} />
    </div>
  );
}
export function BirdsBlock() {
  const code = async (c: string, _to: string, signal: AbortSignal) => {
    await wait(900, signal);
    if (c !== '482913') throw new Error('That code isn’t right');
  };
  return (
    <div className="landing" onClickCapture={inside}>
      <LandingBirds
        onEmail={() => wait(900)}
        onCode={code}
        note="Wren is made up. Here the code is 482913."
      />
    </div>
  );
}
export function RainBlock() {
  return (
    <div className="landing" onClickCapture={inside}>
      <LandingRain ask={ask} models={CHAT.models} onFeedback={() => wait(700)} />
    </div>
  );
}
export function NightBlock() {
  return (
    <div className="landing" onClickCapture={inside}>
      <LandingNight numbers={SHOP} />
    </div>
  );
}

const CREW: Member[] = [
  {
    id: 'a',
    name: 'Jonna Falk',
    email: 'jonna@hillock.app',
    role: 'Leads',
    me: true,
    here: true,
    since: 'May 2026',
    look: { hair: 'short', wear: 'hood', cloth: 'lines' },
  },
  {
    id: 'b',
    name: 'Runa Dahl',
    email: 'runa@hillock.app',
    role: 'Draws the way',
    here: true,
    since: 'May 2026',
    look: { hair: 'cap', wear: 'roll' },
  },
  {
    id: 'c',
    name: 'Emeka Obi',
    email: 'emeka@hillock.app',
    role: 'Draws the way',
    since: 'June 2026',
    look: { hair: 'round', glasses: true, wear: 'collar', cloth: 'ink' },
  },
  {
    id: 'd',
    name: 'Lotte Vos',
    email: 'lotte@hillock.app',
    role: 'Walks along',
    here: true,
    since: 'June 2026',
    look: { hair: 'tail', wear: 'open', cloth: 'lines' },
  },
  {
    id: 'e',
    name: 'Sami Aalto',
    email: 'sami@hillock.app',
    role: 'Walks along',
    since: 'August 2026',
    look: { hair: 'none', beard: true, wear: 'round' },
  },
  {
    id: 'f',
    name: 'Ida Moreau',
    email: 'ida@hillock.app',
    role: 'Walks along',
    waiting: true,
    look: { hair: 'curls', wear: 'round' },
  },
];
export function MapBlock() {
  const [crew, set] = useState(CREW);
  const n = useRef(0);
  return (
    <div className="landing" onClickCapture={inside}>
      <LandingMap
        members={crew}
        onInvite={async (mails, role) => {
          await wait(900);
          set((m) => [
            ...m,
            ...mails.map((email) => ({
              id: `n${n.current++}`,
              name: email
                .split('@')[0]
                .replace(/[._]/g, ' ')
                .replace(/\b\w/g, (c) => c.toUpperCase()),
              email,
              role,
              waiting: true,
            })),
          ]);
        }}
        onRole={(id, role) => {
          set((m) => m.map((x) => (x.id === id ? { ...x, role } : x)));
        }}
        onRemove={(ids) => {
          set((m) => m.filter((x) => !ids.includes(x.id)));
        }}
        onUndo={(out) => {
          set((m) => [...m, ...out]);
        }}
      />
    </div>
  );
}

const LOAVES: CheckoutProps = {
  shop: 'Crumb & Son',
  items: [
    { id: 'rye', name: 'Dark rye', note: 'Baked on Tuesday', price: 7.5, count: 1 },
    { id: 'bun', name: 'Cardamom bun', note: 'Still warm at eight', price: 3.2, count: 3 },
    { id: 'jam', name: 'Plum jam', note: 'From the tree behind', price: 6, count: 1 },
  ],
  ways: [
    { id: 'collect', name: 'I’ll collect it', note: 'Miller’s Lane 4', place: 'Miller’s Lane 4' },
    { id: 'bring', name: 'Bring it to me', note: 'By bike', price: 3.5, address: true },
  ],
  times: ['Tomorrow, 8:00', 'Tomorrow, 10:00', 'Saturday, 9:00'],
  onCode: async (code) => {
    await wait(600);
    if (code.toLowerCase() !== 'warm') throw new Error('We don’t know that one. Try WARM.');
    return { off: 3.2, name: 'A bun on us' };
  },
  onPay: async (order) => {
    await wait(2100);
    if (order.card?.number.endsWith('0002')) throw new CheckoutError('Your bank said no', 'number');
    return {
      number: '1042',
      title: order.way === 'bring' ? 'We’re on our way' : 'See you at the counter',
      text: `${order.when}. We’ll keep it warm.`,
    };
  },
};
export function CheckoutBlock() {
  return (
    <main className="block">
      <Checkout {...LOAVES} />
      <p className="fine" style={{ marginTop: 32 }}>
        Nothing is sold here. Pay with 4242 4242 4242 4242. The card 4000 0000 0000 0002 is refused.
      </p>
    </main>
  );
}
export function SeaBlock() {
  return (
    <div className="landing" onClickCapture={inside}>
      <LandingSea onSave={() => wait(500)} />
    </div>
  );
}
export function TownBlock() {
  return (
    <div className="landing" onClickCapture={inside}>
      <LandingTown
        onPay={LOAVES.onPay}
        onCode={LOAVES.onCode}
        onAsk={async (q) => {
          await wait(1900);
          return /sourdough|yeast|leaven/i.test(q)
            ? 'Our leaven is older than the shop. Nobody has given it a name, and we would like to keep it that way.'
            : 'We’ve pinned it to the wall by the oven. Whoever is up tonight will write to you.';
        }}
      />
    </div>
  );
}

export function LogBlock() {
  return (
    <main className="block">
      <Changelog
        heading={1}
        title="What has grown"
        text="Every ring is a release. The wider it is, the more there is in it."
        releases={releases}
        read="v2-3"
      />
    </main>
  );
}

export function WoodBlock() {
  const [sound] = useState(woodSound);
  return (
    <div className="landing" onClickCapture={inside}>
      <LandingWood {...sound} />
    </div>
  );
}

export function PigeonBlock() {
  return (
    <div className="landing" onClickCapture={inside}>
      <LandingClouds />
    </div>
  );
}
export function FernBlock() {
  return (
    <div className="landing" onClickCapture={inside}>
      <LandingGlass />
    </div>
  );
}
export function SandBlock() {
  return (
    <div className="landing" onClickCapture={inside}>
      <LandingSand />
    </div>
  );
}

/** A part that does not fill a page: the end of one, or a piece in the middle. */
const piece = (what: ReactNode, high: number, end = false) => (
  <main
    className="full block piece"
    style={{
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr)',
      alignContent: end ? 'end' : 'center',
      minHeight: high,
      padding: end ? '76px 0 0' : '76px 16px 24px',
    }}
    onClickCapture={end ? inside : undefined}
  >
    {what}
  </main>
);
export function CallStopDemo() {
  return piece(
    <CallFullStop
      title="That is all there is to say"
      text="Leave your email, and we write once a month. Not more."
      label="Write to me"
      note="You can leave with one press."
      onEmail={() => wait(1300)}
    />,
    620,
  );
}
export function CallLampDemo() {
  return piece(
    <CallLamp
      title="We leave the light on"
      text="Somebody is here until late. Come in and have a look around."
    >
      <button type="button" className="pkm-pill" data-strong>
        Come in
      </button>
      <button type="button" className="pkm-pill">
        Call us
      </button>
    </CallLamp>,
    700,
  );
}
export function CallTicketDemo() {
  return piece(
    <CallTicket
      title="The first ones are on us"
      text="Tear off the end, and use it whenever you like. It is good until spring."
      kind="Free"
      worth="3 cards"
      code="PIGEON-3"
    />,
    560,
  );
}

export function FootWrittenDemo() {
  return piece(
    <FooterWritten
      name="Pigeon"
      note="We print your picture on a real card, and carry it to the post."
      links={FOOT}
    />,
    600,
    true,
  );
}
export function FootDotsDemo() {
  return piece(
    <FooterDots
      name="Pigeon"
      note="We print your picture on a real card, and carry it to the post."
      links={FOOT}
    />,
    620,
    true,
  );
}
export function FootLineDemo() {
  return piece(
    <FooterLine
      name="Pigeon"
      note="2026"
      links={[
        { label: 'Cards', href: '#cards' },
        { label: 'Prices', href: '#prices' },
        { label: 'Questions', href: '#questions' },
        { label: 'Write to us', href: '#write' },
      ]}
    />,
    300,
    true,
  );
}
