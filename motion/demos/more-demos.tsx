import { BentoGrid } from '../src/sections/bento-grid/bento-grid';
import '../src/templates/landing-glass/landing-glass.css';
import { logos } from '../src/templates/landing-glass/marks';
import { People as Three, Plant, Sun, Water } from '../src/templates/landing-glass/pictures';
import { LogoRow } from '../src/sections/logo-row/logo-row';
import { AudioPlayer } from '../src/components/audio-player/audio-player';
import { WOOD, woodSound } from './wood-sound';
import { Valley } from '../src/templates/landing-map/valley';
import { useState } from 'react';
import { AnswerFeedback } from '../src/components/answer-feedback/answer-feedback';
import { BeforeAfter } from '../src/sections/before-after/before-after';
import { Carousel } from '../src/components/carousel/carousel';
import { Checkbox } from '../src/components/checklist/checklist';
import { CodeBlock } from '../src/components/code-block/code-block';
import { FeatureGrid } from '../src/sections/feature-grid/feature-grid';
import { Hero } from '../src/sections/hero/hero';
import { LineChart } from '../src/components/line-chart/line-chart';
import { inside } from './inside';
import { NavigationBar } from '../src/sections/navigation-bar/navigation-bar';
import { NumbersRow } from '../src/sections/numbers-row/numbers-row';
import { People } from '../src/components/people/people';
import { Questions } from '../src/sections/questions/questions';
import { Sheet } from '../src/components/sheet/sheet';
import { Table } from '../src/components/table/table';
import { Testimonials, type Testimonial } from '../src/sections/testimonials/testimonials';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const wave = (n: number, a: number, b: number, c: number) =>
  Math.round(a + b * Math.sin(n * 0.9) + b * 0.6 * Math.cos(n * 2.3) + c * n);
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const SALES = [
  {
    id: 'week',
    label: 'Week',
    points: days.map((label, i) => ({
      label,
      value: wave(i, 900, 180, 60),
      before: wave(i + 3, 800, 120, 40),
    })),
  },
  {
    id: 'month',
    label: 'Month',
    points: Array.from({ length: 30 }, (_, i) => ({
      label: `${i + 1} June`,
      value: wave(i / 3, 880, 220, 45),
      before: wave(i / 3 + 2, 820, 140, 30),
    })),
  },
  {
    id: 'year',
    label: 'Year',
    points: months.map((label, i) => ({
      label,
      value: wave(i, 21000, 3400, 1400),
      before: wave(i + 1, 18000, 2600, 900),
    })),
  },
];
export function ChartDemo() {
  return (
    <main className="steps show">
      <LineChart label="Sales" ranges={SALES} sign="$" format={(n) => '$' + n.toLocaleString('en-US')} />
      <small className="fine">
        Move over it, or change the time: the same line bends into the new one, and the bead stays on it.
        These numbers are made up.
      </small>
    </main>
  );
}

type Guest = { id: string; name: string; city: string; seats: number; came: string };
const GUESTS: Guest[] = [
  { id: 'a', name: 'Mara Lind', city: 'Oslo', seats: 4, came: '2 May' },
  { id: 'b', name: 'Aldo Ferri', city: 'Turin', seats: 12, came: '5 May' },
  { id: 'c', name: 'Zoe Park', city: 'Busan', seats: 1, came: '6 May' },
  { id: 'd', name: 'Ben Okoro', city: 'Accra', seats: 7, came: '9 May' },
  { id: 'e', name: 'Ines Duarte', city: 'Porto', seats: 2, came: '11 May' },
];
export function TableDemo() {
  const [rows, set] = useState(GUESTS);
  return (
    <main className="steps show" style={{ width: 'min(620px, 100% - 40px)' }}>
      <Table
        label="Guests"
        rows={rows}
        defaultSort={{ by: 'name' }}
        columns={[
          { id: 'name', label: 'Name' },
          { id: 'city', label: 'City' },
          { id: 'came', label: 'Asked', fixed: true },
          { id: 'seats', label: 'Seats', end: true, amount: true },
        ]}
        actions={(ids, clear) => (
          <button
            type="button"
            className="pkm-pill"
            data-small
            data-quiet
            onClick={() => {
              set(rows.filter((r) => !ids.includes(r.id)));
              clear();
            }}
          >
            Remove
          </button>
        )}
        empty={
          <button type="button" className="pkm-pill" onClick={() => set(GUESTS)}>
            Bring them back
          </button>
        }
      />
      <small className="fine">Press Seats, and press it again. Then press a box and pull down.</small>
    </main>
  );
}
const APP = `import { Rating } from '@/components/piktly/rating';

export function Stay() {
  return <Rating label="How was it?" />;
}`;
const APP2 = `import { Rating } from '@/components/piktly/rating';

export function Stay({ save }) {
  // Halves too
  return <Rating label="How was it?" half onChange={save} />;
}`;
export function CodeDemo2() {
  return (
    <main className="steps show" style={{ width: 'min(600px, 100% - 40px)' }}>
      <CodeBlock
        label="Install"
        files={['npm', 'pnpm', 'yarn', 'bun'].map((name) => ({
          name,
          lang: 'sh',
          code: {
            npm: 'npm install motion',
            pnpm: 'pnpm add motion',
            yarn: 'yarn add motion',
            bun: 'bun add motion',
          }[name]!,
        }))}
      />
      <CodeBlock
        label="Example"
        numbers
        files={[
          { name: 'Before', lang: 'tsx', code: APP },
          { name: 'After', lang: 'tsx', code: APP2, mark: [3, 5] },
        ]}
      />
      <small className="fine">
        Change the tab: only what is different changes, and the other words walk to their place.
      </small>
    </main>
  );
}
export function FeedbackDemo() {
  return (
    <main className="steps show">
      <p style={{ margin: 0 }}>
        The room is free on Friday from four until nine. I have held it for you until tomorrow at noon.
      </p>
      <div style={{ marginTop: -20 }}>
        <AnswerFeedback onSend={() => wait(900)} />
      </div>
      <small className="fine">Press a thumb. Press it again to take it back.</small>
    </main>
  );
}

const CREW = [
  { id: 'a', name: 'Mara Lind', note: 'Design', here: true },
  { id: 'b', name: 'Aldo Ferri', note: 'Print' },
  { id: 'c', name: 'Zoe Park', note: 'Photos' },
  { id: 'd', name: 'Ben Okoro', note: 'Sound', here: true },
  { id: 'e', name: 'Ines Duarte', note: 'Text' },
  { id: 'f', name: 'Kai Moreno', note: 'Light' },
];
export function PeopleDemo() {
  const [people, set] = useState(CREW);
  return (
    <main className="steps show middle">
      <People
        people={people}
        onRemove={(id) => set(people.filter((p) => p.id !== id))}
        onAdd={() =>
          set([
            ...people,
            {
              id: String(people.length + Math.random()),
              name: ['Noa Weiss', 'Teo Blanc', 'Uma Rao'][people.length % 3],
              note: 'New',
            },
          ])
        }
      />
      <small className="fine">Press the circles. They are the list.</small>
    </main>
  );
}
export function SheetDemo() {
  return (
    <main className="steps show middle">
      <Sheet
        label="Filters"
        icon="folder"
        title="What are you looking for?"
        snaps={[0.6, 0.92]}
        foot={(close) => (
          <button type="button" className="pkm-pill" data-strong style={{ width: '100%' }} onClick={close}>
            Show 24 rooms
          </button>
        )}
      >
        <div style={{ display: 'grid', gap: 4 }}>
          {[
            'With a garden',
            'With a piano',
            'Dogs are welcome',
            'By the water',
            'Near a station',
            'With a fireplace',
            'For more than ten',
            'With breakfast',
            'Quiet street',
            'Open in winter',
          ].map((x, i) => (
            <Checkbox key={x} label={x} defaultChecked={i === 1} />
          ))}
        </div>
      </Sheet>
      <small className="fine">Pull it by its line. The line bends to where it will go when you let go.</small>
    </main>
  );
}
const Card = ({ h, title, text }: { h: number; title: string; text: string }) => (
  <div
    style={{
      display: 'grid',
      alignContent: 'end',
      minHeight: 220,
      padding: 20,
      borderRadius: 22,
      background: `linear-gradient(160deg, light-dark(oklch(.93 .05 ${h}), oklch(.42 .06 ${h})), light-dark(oklch(.84 .08 ${h + 30}), oklch(.3 .06 ${h + 30})))`,
    }}
  >
    <b style={{ fontWeight: 600 }}>{title}</b>
    <span>{text}</span>
  </div>
);
export function CarouselDemo() {
  return (
    <main className="steps show">
      <Carousel label="Rooms" slide="86%">
        <Card h={95} title="The yellow room" text="Faces the morning" />
        <Card h={160} title="The garden room" text="Has its own door" />
        <Card h={250} title="The attic" text="You hear the rain" />
        <Card h={20} title="The kitchen" text="Everybody ends up here" />
      </Carousel>
      <small className="fine">Swipe slowly and watch the thread below.</small>
    </main>
  );
}

const MORE = [
  { label: 'Forms', href: '#password', note: 'Fields that answer', icon: 'pencil' as const },
  { label: 'AI', href: '#prompt-box', note: 'While it thinks and writes', icon: 'search' as const },
  { label: 'Everyday', href: '#sheet', note: 'Lists, sheets and tables', icon: 'folder' as const },
  { label: 'Landing', href: '#hero', note: 'For the first look', icon: 'star' as const },
  { label: 'Backgrounds', href: '#open-sea', note: 'Drawn with one pen', icon: 'sun' as const },
];
const DAY = [
  {
    id: 'dawn',
    label: 'Dawn',
    title: 'The harbour is still asleep',
    text: 'One lamp is on, and it is the baker’s. Nets lie in heaps like folded clouds. If you stand still, you hear the ropes talk to each other.',
  },
  {
    id: 'noon',
    label: 'Noon',
    title: 'Everything smells of tar',
    text: 'Somebody paints a hull the colour of a plum. Children count the masts and never agree. The soup is ready when the bell says so.',
  },
  {
    id: 'dusk',
    label: 'Dusk',
    title: 'The boats come home one by one',
    text: 'Each one has its own sound, and the dog knows all of them. The light goes slowly here, as if it had forgotten something.',
  },
  {
    id: 'night',
    label: 'Night',
    title: 'Only the water works',
    text: 'It lifts every boat a little, and puts it down again. Nobody thanks it. It will be here tomorrow, before the baker.',
  },
];
const NAV = [...DAY.map((d) => ({ label: d.label, href: `#${d.id}` })), { label: 'More', menu: MORE }];
export function NavDemo() {
  return (
    <main className="full block day" onClickCapture={inside}>
      <div className="day-nav">
        <NavigationBar
          logo={<a href="#landing-top">Quay</a>}
          items={NAV}
          actions={
            <button type="button" className="pkm-pill" data-strong>
              Subscribe
            </button>
          }
        />
      </div>
      {DAY.map((d) => (
        <section key={d.id} id={d.id}>
          <h1>{d.title}</h1>
          <p>{d.text}</p>
        </section>
      ))}
    </main>
  );
}
export function HeroDemo() {
  const [n, set] = useState(0);
  return (
    <main className="full block">
      <Hero
        key={n}
        title="Small things that feel made by hand"
        text="Fifty parts for your page, and one line that draws all of them."
        note="Free, with the MIT licence"
      >
        <button type="button" className="pkm-pill" data-strong>
          Look at them
        </button>
        <button type="button" className="pkm-pill" onClick={() => set((x) => x + 1)}>
          Play it again
        </button>
      </Hero>
    </main>
  );
}
export const FEATURES = [
  {
    picture: 'calendar' as const,
    title: 'One calendar',
    text: 'Every booking on one page. Two people can’t take the same hour.',
  },
  {
    picture: 'people' as const,
    title: 'Who came',
    text: 'What they like, when they were here last, and what you promised.',
  },
  {
    picture: 'plane' as const,
    title: 'Kind reminders',
    text: 'One message the day before. Fewer empty chairs on Saturday.',
  },
  {
    picture: 'shop' as const,
    title: 'Open at night',
    text: 'Your page takes orders, even when the door is closed.',
  },
  {
    picture: 'parcel' as const,
    title: 'Ready to send',
    text: 'Each order says what goes in, and who is waiting for it.',
  },
  { picture: 'cup' as const, title: 'Home by six', text: 'The day adds itself up while the kettle boils.' },
];
export function FeatureDemo() {
  return (
    <main className="steps show wide">
      <FeatureGrid items={FEATURES} />
      <small className="fine">Press a tile. Then go over the drawing with your hand.</small>
    </main>
  );
}
export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
export const NUMBERS = [
  {
    value: 2601,
    label: 'shops run on it',
    history: [180, 240, 420, 610, 700, 1040, 1310, 1290, 1650, 1980, 2240, 2601],
    times: MONTHS,
  },
  {
    value: 48,
    suffix: 'k',
    label: 'bookings on a Saturday',
    history: [4, 6, 9, 13, 21, 26, 24, 22, 30, 37, 41, 48],
    times: MONTHS,
  },
  {
    value: 99.9,
    decimals: 1,
    suffix: '%',
    label: 'of the year online',
    history: [98.2, 99.1, 99.4, 99.9, 97.8, 99.7, 99.9, 99.9, 99.8, 99.9, 99.9, 99.9],
    times: MONTHS,
  },
  { value: 4, label: 'people make it' },
];
export function NumbersDemo() {
  return (
    <main className="steps show wide" style={{ paddingTop: 200 }}>
      <NumbersRow items={NUMBERS} />
      <small className="fine">Press a number, and its wire shows how it got there.</small>
    </main>
  );
}
export const SAY: Testimonial[] = [
  {
    text: 'It does what I expect, and it does it beautifully.',
    name: 'Aldo Ferri',
    role: 'Printer',
    look: { hair: 'none', beard: true, glasses: true, wear: 'collar', cloth: 'lines' },
  },
  {
    text: 'We took the notifications first. A week later we had taken everything else as well, one after the other.',
    name: 'Zoe Park',
    role: 'Photographer',
    look: { hair: 'bob', wear: 'roll', cloth: 'ink' },
  },
  {
    text: 'I press the button just to see the line come back. My colleagues do it too, I have watched them.',
    name: 'Mara Lind',
    role: 'Designer',
    look: { hair: 'bun', wear: 'open' },
  },
  {
    text: 'It still works when I turn the movement off. That is how I know that somebody cared.',
    name: 'Ben Okoro',
    role: 'Sound engineer',
    look: { hair: 'round', wear: 'round', cloth: 'lines' },
  },
  {
    text: 'Nobody at the bakery asks me how it works any more.',
    name: 'Ines Duarte',
    role: 'Baker',
    look: { hair: 'curls', wear: 'hood' },
  },
];
export function SayDemo() {
  return (
    <main className="steps show wide" style={{ paddingTop: 130 }}>
      <Testimonials label="What people say" items={SAY} defaultIndex={2} />
      <small className="fine">
        Press somebody else. These people and their words are made up, to show how it looks.
      </small>
    </main>
  );
}
export const ASK = [
  {
    q: 'Can I use it at work?',
    a: 'Yes. It has the MIT licence, so you can use it anywhere, for free, and change it.',
  },
  {
    q: 'Do I have to install a library?',
    a: 'Only Motion. The parts themselves are copied into your project as files that you can read and change.',
  },
  {
    q: 'What if people don’t want movement?',
    a: 'Then nothing moves. Every part follows the setting of the device, and still says everything that it has to say.',
  },
  {
    q: 'Does it work with my colours?',
    a: 'You set five colours, and everything follows. Light and dark come with it.',
  },
];
export function AskDemo() {
  return (
    <main className="steps show" style={{ width: 'min(620px, 100% - 40px)' }}>
      <Questions
        items={ASK}
        defaultOpen={[0]}
        onAsk={async (q) => {
          await new Promise((r) => setTimeout(r, 1900));
          if (/fail/i.test(q)) throw new Error('Nobody picked up. Your question is still here.');
          return /price|cost|pay|free/i.test(q)
            ? 'Nothing. It is free, and it stays free for what you have already copied.'
            : 'We wrote it down, and somebody will look at it. This page is only an example, so nobody really will.';
        }}
      />
    </main>
  );
}
export function HalfDemo() {
  return (
    <main className="steps show" style={{ width: 'min(720px, 100% - 40px)' }}>
      <BeforeAfter
        label="A valley, on the map and on the morning you get there"
        before={<Valley drawn />}
        after={<Valley />}
        words={{ before: 'On the map', after: 'When you get there' }}
      />
      <small className="fine">Pull one end of the roll, or throw it.</small>
    </main>
  );
}
export function SoundDemo() {
  const [t] = useState(woodSound);
  return (
    <main className="show" style={{ width: 'min(620px, 100% - 32px)', marginInline: 'auto' }}>
      <AudioPlayer
        {...t}
        title="Two owls, one of them late"
        by="Hush, episode 12. Nobody talks."
        chapters={WOOD}
      />
      <AudioPlayer
        src="missing.wav"
        title="This one is lost"
        by="So that you can see what happens then"
        peaks={t.peaks}
        duration={62}
      />
      <p className="fine">Take hold of the line anywhere and pull. The speed is on the same line.</p>
    </main>
  );
}
export function BentoDemo() {
  return (
    <main className="steps show wide">
      <BentoGrid
        items={[
          { title: 'It grows', text: 'Give it room, and there is another leaf.', children: <Plant /> },
          { title: 'It turns', text: 'The sun goes as far as you let it.', children: <Sun /> },
          {
            title: 'It fills',
            text: 'Pull the point away from here, and there is more water.',
            children: <Water />,
          },
          {
            title: 'They look',
            text: 'Three people who want to know what you are doing there.',
            children: <Three />,
          },
        ]}
      />
      <small className="fine">Pull the point, or press a tile.</small>
    </main>
  );
}
export function LogosDemo() {
  return (
    <main className="steps show wide" style={{ paddingTop: 220 }}>
      <LogoRow items={logos} title="They have not lost a plant since" />
    </main>
  );
}
