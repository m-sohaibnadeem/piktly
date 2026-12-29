import { useRef, useState, type ReactNode } from 'react';
import { Article, type ArticlePart } from '../src/sections/article/article';
import { Book } from '../src/components/book/book';
import { Bookshelf, type ShelfBook } from '../src/components/bookshelf/bookshelf';
import { Journal } from '../src/sections/journal/journal';
import { Marker } from '../src/components/marker/marker';
import { Ribbon } from '../src/components/ribbon/ribbon';
import { TearOff } from '../src/components/tear-off/tear-off';
import { WhatsOn, type Happening } from '../src/sections/whats-on/whats-on';
import { CallCover } from '../src/sections/call-cover/call-cover';
import { LandingMarble } from '../src/templates/landing-marble/landing-marble';
import { CookieNotice } from '../src/components/cookie-notice/cookie-notice';
import { PictureLine, type HungPicture } from '../src/components/picture-line/picture-line';
import { Bread, Cat, Ferry, Goat, Rain } from '../src/templates/landing-marble/prints';
import { Marble, type Pattern } from '../src/backgrounds/marble/marble';
import { OpeningMarble } from '../src/sections/opening-marble/opening-marble';

/** The demos of round twelve. */
export const piece = (what: ReactNode, wide = 1080) => (
  <main
    className="full block piece"
    style={{
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr)',
      alignContent: 'center',
      minHeight: 620,
      padding: '76px 20px 40px',
    }}
  >
    <div style={{ width: `min(${wide}px, 100%)`, margin: '0 auto' }}>{what}</div>
  </main>
);

export function MarbleDemo() {
  const [pattern, set] = useState<Pattern>(
    (new URLSearchParams(location.search).get('p') as Pattern) ?? 'combed',
  );
  return (
    <main className="full block">
      <Marble pattern={pattern}>
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'end',
            justifyContent: 'center',
            gap: 8,
            padding: 24,
          }}
        >
          {(['stones', 'combed', 'waves', 'curls'] as const).map((one) => (
            <button
              key={one}
              type="button"
              className="pkm-pill"
              data-strong={one === pattern || undefined}
              style={one === pattern ? undefined : { background: 'var(--_surface)' }}
              onClick={() => set(one)}
            >
              {one}
            </button>
          ))}
        </div>
      </Marble>
    </main>
  );
}

export function OpeningMarbleDemo() {
  return (
    <main className="full block">
      <OpeningMarble
        above="Quire, a press for four books a year"
        title="Read slowly"
        text="Each one is set, printed and sewn by six people in one room. Then we wait until everybody has read it."
      >
        <a className="pkm-pill" data-strong href="#opening-marble">
          See this year’s four
        </a>
        <a className="pkm-pill" href="#opening-marble">
          Visit us
        </a>
      </OpeningMarble>
    </main>
  );
}

const sheet = {
  height: '100%',
  padding: '12% 13%',
  display: 'flex',
  flexDirection: 'column',
  gap: 14,
  fontSize: 'clamp(13px, 1.45vw, 16px)',
  lineHeight: 1.62,
} as const;
const PAGES_OF = [
  <div style={{ ...sheet, background: '#22344f', color: '#f3ecdf', justifyContent: 'space-between' }}>
    <strong style={{ fontSize: 'clamp(28px, 4vw, 46px)', lineHeight: 1.05, letterSpacing: '-.04em' }}>
      The Slow Ferry
    </strong>
    <span>Ines Duarte</span>
  </div>,
  <div style={{ ...sheet, justifyContent: 'end' }}>
    <span>
      Set by hand in Hanken, printed on paper from the mill at Lea, and sewn by six people in one room.
    </span>
  </div>,
  <div style={{ ...sheet, justifyContent: 'center' }}>
    <strong style={{ fontSize: 28 }}>One</strong>
    <span>
      The ferry has been late for as long as anybody on the island can remember, and nobody on the island has
      ever minded.
    </span>
  </div>,
  <div style={sheet}>
    <span>
      It leaves when it is full, or when Mr Almeida has finished his coffee, whichever is later. On some days
      it does not leave at all, and then you hear it from the cook, who hears it from the birds.
    </span>
    <span>I had a ticket for nine o’clock. It said so in blue ink, and under it, in pencil: about.</span>
  </div>,
  <div style={sheet}>
    <span>“About nine,” I said.</span>
    <span>“That is the one,” said Mr Almeida, and he sat down again.</span>
    <span>
      So I learned to wait. It is not difficult. You begin with your hands, which want to hold something, and
      you give them nothing. After that it goes by itself.
    </span>
  </div>,
  <div style={{ ...sheet, justifyContent: 'center' }}>
    <strong style={{ fontSize: 28 }}>Two</strong>
    <span>By noon there were eleven of us, and a goat.</span>
  </div>,
  <div style={sheet}>
    <span>
      The goat had been on the ferry more often than any of us, and stood where the good shade would be at
      two.
    </span>
  </div>,
  <div style={{ ...sheet, background: '#22344f', color: '#f3ecdf', justifyContent: 'end' }}>
    <span>
      “I have read it three times, and the ferry has still not left.”
      <br />
      Nora, who sews
    </span>
  </div>,
];
export function BookDemo() {
  return piece(<Book label="The Slow Ferry" pages={PAGES_OF} />, 860);
}

export const BOOKS: ShelfBook[] = [
  {
    title: 'The Slow Ferry',
    by: 'Duarte',
    long: 212,
    text: 'Eleven people and a goat wait for a boat.',
    begun: true,
    pattern: 'combed',
  },
  {
    title: 'A Room for Rain',
    by: 'Okafor',
    long: 148,
    text: 'Why old houses leak, and who sits under it.',
    pattern: 'stones',
  },
  { title: 'Small Repairs', by: 'Lindqvist', long: 96, text: 'Essays about glue, string and saying sorry.' },
  {
    title: 'What the Baker Heard',
    by: 'Moreau',
    long: 264,
    text: 'A town, told from four in the morning.',
    pattern: 'curls',
  },
  { title: 'Salt', by: 'Haddad', long: 120, text: 'It is in everything, and she counts.' },
  {
    title: 'The Last Lighthouse Cat',
    by: 'Brandt',
    long: 188,
    text: 'He was paid in fish, and there are records.',
  },
  {
    title: 'Maps of Nowhere Much',
    by: 'Tanaka',
    long: 320,
    text: 'Forty places that were left out.',
    pattern: 'waves',
  },
  { title: 'Letters to a Plumber', by: 'Silva', long: 132, text: 'He answered every one of them.' },
  { title: 'Under the Table', by: 'Novak', long: 84, text: 'For children, and for people who hide.' },
  { title: 'Everything Is a Hat', by: 'Ferro', long: 172, text: 'You only have to try.' },
];
export function BookshelfDemo() {
  return piece(
    <Bookshelf
      label="Our books"
      books={BOOKS.map((book) => ({ ...book, action: <a href="#bookshelf">Read the first pages</a> }))}
    />,
    1000,
  );
}

export function JournalDemo() {
  return piece(
    <Journal
      title="Ten books in three years"
      text="They are as thick here as they are on paper. Take one out."
      books={BOOKS.map((book) => ({ ...book, action: <a href="#journal">Read the first pages</a> }))}
      defaultOpen={3}
    >
      <a className="pkm-pill" href="#journal">
        All of them
      </a>
    </Journal>,
    1040,
  );
}

const PARTS: ArticlePart[] = [
  {
    id: 'water',
    title: 'First, the water',
    text: (
      <>
        <p>
          It has to be thicker than water. We cook seaweed in it the evening before, and in the morning it is
          a little like cold soup. If a drop of ink sinks, it is too thin, and we wait.
        </p>
        <p>
          Nobody has ever found a way to make this quicker. <em>Somebody</em> tries every spring.
        </p>
      </>
    ),
  },
  {
    id: 'ink',
    title: 'Then, the ink',
    text: (
      <>
        <p>
          The ink falls from a brush, and it does not mix. Each drop pushes the ones before it to the side, so
          the first colour that you let fall ends up at the edge, very thin, and the last is a round pond in
          the middle.
        </p>
        <blockquote>You cannot put anything back. You can only add something.</blockquote>
        <p>
          That is the whole craft, really. There is ox gall in it too, but people do not like to hear about
          that at the table.
        </p>
      </>
    ),
  },
  {
    id: 'comb',
    title: 'The comb',
    text: (
      <>
        <p>
          A comb is a piece of wood with nails in it. You draw it through once, from one side to the other,
          without stopping, and all the ponds become feathers. If you stop to think, the paper shows where.
        </p>
        <p>
          Joana, who has done this for thirty years, hums. She says that it is not for the paper, it is so
          that she does not stop.
        </p>
      </>
    ),
  },
  {
    id: 'paper',
    title: 'One sheet, once',
    text: (
      <>
        <p>
          Then the paper goes down on it, from one corner, as you would lay a blanket on somebody who sleeps.
          You count to three, and lift it, and the water is clear again.
        </p>
        <p>
          There is no second one. The next sheet will have the same colours and the same comb, and it will be
          another sheet. We print four hundred books, and so there are four hundred covers.
        </p>
      </>
    ),
  },
];
const sheet2 = { padding: 'clamp(90px, 14vh, 150px) 20px 40vh' };
export function ArticleDemo() {
  return (
    <main className="full block" style={sheet2}>
      <Article
        above="From the workshop"
        title="Four hundred covers, and no two alike"
        text="How a sheet of marbled paper is made, by the people who get wet doing it."
        by="Written by Tomas Brandt"
        minutes={6}
        parts={PARTS}
        defaultMarks={[{ id: 'a', start: 175, end: 216 }]}
        next={{ title: 'Who sews the books', text: 'Six people, one table', href: '#article' }}
      >
        <p>
          There is a room behind the press where nobody wears anything they like. It has a sink, two long
          trays, and a window that does not close. On Thursdays we make paper there, and what goes wrong is
          used to wrap the bread.
        </p>
        <p>
          People ask whether a machine could do it. It could. It would make the same sheet four hundred times,
          and then we would have to explain what is good about that.
        </p>
      </Article>
    </main>
  );
}
export function RibbonDemo() {
  const text = useRef<HTMLDivElement>(null);
  return (
    <main className="full block" style={sheet2}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 28px',
          gap: 'clamp(14px, 5vw, 44px)',
          width: 'min(700px, 100%)',
          margin: '0 auto',
        }}
      >
        <div ref={text} className="pkm-article-body">
          {PARTS.map((part) => (
            <section key={part.id}>
              <h2 id={part.id}>{part.title}</h2>
              {part.text}
            </section>
          ))}
        </div>
        <Ribbon of={text} stops={PARTS.map((part) => ({ id: part.id, label: part.title }))} minutes={4} />
      </div>
    </main>
  );
}
export function MarkerDemo() {
  return piece(
    <Marker
      defaultValue={[
        { id: 'a', start: 101, end: 155 },
        { id: 'b', start: 255, end: 298, note: 'Say this on Monday' },
      ]}
    >
      <div
        style={{
          fontSize: 'clamp(19px, 2.6vw, 25px)',
          lineHeight: 1.6,
          letterSpacing: '-.012em',
          display: 'grid',
          gap: 18,
        }}
      >
        <p style={{ margin: 0 }}>
          The ink falls from a brush, and it does not mix. Each drop pushes the ones before it to the side, so
          the first colour that you let fall ends up at the edge, very thin, and the last is a round pond in
          the middle.
        </p>
        <p style={{ margin: 0 }}>
          A comb is a piece of wood with nails in it. If you stop to think, the paper shows where. Choose some
          words here, and mark them.
        </p>
      </div>
    </Marker>,
    640,
  );
}

export const EVENINGS: Happening[] = [
  {
    date: '2027-01-14',
    title: 'Ines Duarte reads, slowly',
    time: '19:30',
    place: 'in the workshop',
    text: 'The first chapter, and the one she took out. There is soup.',
    action: (
      <a className="pkm-pill" data-small data-strong href="#whats-on">
        Keep a chair
      </a>
    ),
  },
  {
    date: '2027-01-23',
    title: 'Marble your own paper',
    time: '10:00',
    place: 'at the trays',
    text: 'Wear something you do not like. You take home what you make, once it is dry.',
    action: (
      <a className="pkm-pill" data-small data-strong href="#whats-on">
        Keep a place
      </a>
    ),
  },
  {
    date: '2027-02-07',
    title: 'Sewing on a Sunday',
    time: '14:00',
    place: 'at the long table',
    text: 'Bring a book that is falling apart. Two of us will show you how to stop it.',
    action: (
      <a className="pkm-pill" data-small data-strong href="#whats-on">
        Keep a place
      </a>
    ),
  },
  {
    date: '2027-02-18',
    title: 'A Room for Rain',
    time: '19:30',
    place: 'under the roof',
    text: 'Chidi Okafor talks about roofs. If it rains, we move him to the kitchen.',
    action: (
      <a className="pkm-pill" data-small data-strong href="#whats-on">
        Keep a chair
      </a>
    ),
  },
  {
    date: '2027-03-06',
    title: 'The open door',
    time: 'all day',
    place: 'everywhere',
    text: 'Come in, touch everything, and ask Joana about the comb.',
  },
];
export function TearOffDemo() {
  return piece(
    <div style={{ display: 'grid', placeItems: 'center' }}>
      <TearOff
        label="Evenings at the press"
        days={[
          ...EVENINGS.map((one) => ({ date: one.date, title: one.title, text: `${one.time}, ${one.place}` })),
          { date: '2027-03-19', title: 'Moreau brings bread', text: '07:00, yes, in the morning' },
          { date: '2027-04-04', title: 'Nothing at all', text: 'We are asleep' },
        ]}
      />
    </div>,
    500,
  );
}
export function WhatsOnDemo() {
  return piece(
    <WhatsOn
      title="Come and sit with us"
      text="There are thirty chairs, and one of them wobbles."
      events={EVENINGS}
    />,
    1040,
  );
}

export const PRINTS: HungPicture[] = [
  {
    title: 'The nine o’clock ferry',
    text: 'Lino, four inks. Twenty of them, and one with a thumb on it.',
    drawing: <Ferry />,
    ratio: 1.3,
    alt: 'A small ferry with a red chimney, in front of a yellow sky',
  },
  {
    title: 'Under the roof',
    text: 'Lino, five inks. It has rained on two of these.',
    drawing: <Rain />,
    ratio: 0.8,
    alt: 'A house with a red roof in the rain',
  },
  {
    title: 'Before it is light',
    text: 'Lino, four inks. The one that hangs at the baker’s.',
    drawing: <Bread />,
    ratio: 1.1,
    alt: 'A loaf of bread that steams',
  },
  {
    title: 'He was paid in fish',
    text: 'Lino, five inks. The cat did not sit still.',
    drawing: <Cat />,
    ratio: 0.9,
    alt: 'A cat in front of a lighthouse',
  },
  {
    title: 'The twelfth passenger',
    text: 'Lino, four inks. She has seen it, and did not say anything.',
    drawing: <Goat />,
    ratio: 1.2,
    alt: 'A white goat on a hill',
  },
];
export function PictureLineDemo() {
  return piece(<PictureLine label="Prints from the books" pictures={PRINTS} />, 1240);
}

export const KINDS = [
  { id: 'needed', label: 'What keeps the page working', text: 'Always in it', needed: true },
  { id: 'count', label: 'Counting', text: 'How many people read a page, not who' },
  { id: 'film', label: 'Films from elsewhere', text: 'They want to know that you watch' },
  { id: 'ads', label: 'Telling others about us', text: 'So that we find people like you' },
];
export function CookieDemo() {
  return piece(
    <div style={{ display: 'grid', justifyItems: 'center' }}>
      <div style={{ width: 'min(384px, 100%)', height: 430, display: 'flex', alignItems: 'end' }}>
        <CookieNotice
          fixed={false}
          kinds={KINDS}
          text="We keep a few crumbs about how you read."
          more={<a href="#cookie-notice">Which ones?</a>}
        />
      </div>
    </div>,
    700,
  );
}

export function CallCoverDemo() {
  return piece(
    <CallCover
      title="Make the cover yourself"
      text="Let the ink fall, comb it, and lift the paper. We print your sheet, and sew the book into it."
      book={{ title: 'The Slow Ferry', by: 'Ines Duarte' }}
      note="The only one of its kind, 38 with the post"
      action={
        <a className="pkm-pill" data-strong href="#call-cover">
          Sew mine
        </a>
      }
    />,
    1040,
  );
}
export function LandingMarbleDemo() {
  return (
    <main className="full block">
      <LandingMarble />
    </main>
  );
}
