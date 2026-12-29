import { useRef, useState, type ReactNode } from 'react';
import { Book } from '../../components/book/book';
import { CallCover } from '../../sections/call-cover/call-cover';
import {
  CookieNotice,
  type CookieKind,
  type CookieNoticeProps,
} from '../../components/cookie-notice/cookie-notice';
import { FooterLine } from '../../sections/footer-line/footer-line';
import { Journal, type JournalProps } from '../../sections/journal/journal';
import { LandingPage, LandingSection } from '../../sections/landing-page/landing-page';
import type { MarbleHandle } from '../../backgrounds/marble/marble';
import { OpeningMarble } from '../../sections/opening-marble/opening-marble';
import { PictureLine, type HungPicture } from '../../components/picture-line/picture-line';
import { WhatsOn, type Happening } from '../../sections/whats-on/whats-on';
import { Bread, Cat, Ferry, Goat, Rain } from './prints';
import './landing-marble.css';

/* Everything that is said on this page. The press is made up: write your own words here. */

const nav = {
  logo: <a href="#top">Quire</a>,
  items: [
    { label: 'Books', href: '#books' },
    { label: 'Read a little', href: '#read' },
    { label: 'Evenings', href: '#evenings' },
    { label: 'Prints', href: '#prints' },
  ],
  actions: (
    <a className="pkm-pill" data-strong href="#cover">
      Make a cover
    </a>
  ),
};

const look = <a href="#read">Read the first pages</a>;

const books: JournalProps['books'] = [
  {
    title: 'The Slow Ferry',
    by: 'Duarte',
    long: 212,
    text: 'Eleven people and a goat wait for a boat.',
    action: look,
    begun: true,
  },
  {
    title: 'A Room for Rain',
    by: 'Okafor',
    long: 148,
    text: 'Why old houses leak, and who sits under it.',
    action: look,
    pattern: 'stones',
  },
  {
    title: 'Small Repairs',
    by: 'Lindqvist',
    long: 96,
    text: 'Essays about glue, string and saying sorry.',
    action: look,
  },
  {
    title: 'What the Baker Heard',
    by: 'Moreau',
    long: 264,
    text: 'A town, told from four in the morning.',
    action: look,
    pattern: 'curls',
  },
  { title: 'Salt', by: 'Haddad', long: 120, text: 'It is in everything, and she counts.', action: look },
  {
    title: 'The Last Lighthouse Cat',
    by: 'Brandt',
    long: 188,
    text: 'He was paid in fish, and there are records.',
    action: look,
  },
  {
    title: 'Maps of Nowhere Much',
    by: 'Tanaka',
    long: 320,
    text: 'Forty places that were left out.',
    action: look,
    pattern: 'waves',
  },
  {
    title: 'Letters to a Plumber',
    by: 'Silva',
    long: 132,
    text: 'He answered every one of them.',
    action: look,
  },
  {
    title: 'Under the Table',
    by: 'Novak',
    long: 84,
    text: 'For children, and for people who hide.',
    action: look,
  },
  { title: 'Everything Is a Hat', by: 'Ferro', long: 172, text: 'You only have to try.', action: look },
];

const page = (words: ReactNode, how?: 'cover' | 'middle' | 'end') => (
  <div className="pkm-quire-page" data-how={how}>
    {words}
  </div>
);

const pages = [
  page(
    <>
      <strong>The Slow Ferry</strong>
      <span>Ines Duarte</span>
    </>,
    'cover',
  ),
  page(<p>Set by hand, printed on paper from the mill at Lea, and sewn by six people in one room.</p>, 'end'),
  page(
    <>
      <b>One</b>
      <p>
        The ferry has been late for as long as anybody on the island can remember, and nobody on the island
        has ever minded.
      </p>
    </>,
    'middle',
  ),
  page(
    <>
      <p>
        It leaves when it is full, or when Mr Almeida has finished his coffee, whichever is later. On some
        days it does not leave at all, and then you hear it from the cook, who hears it from the birds.
      </p>
      <p>I had a ticket for nine o’clock. It said so in blue ink, and under it, in pencil: about.</p>
    </>,
  ),
  page(
    <>
      <p>“About nine,” I said.</p>
      <p>“That is the one,” said Mr Almeida, and he sat down again.</p>
      <p>
        So I learned to wait. It is not difficult. You begin with your hands, which want to hold something,
        and you give them nothing. After that it goes by itself.
      </p>
    </>,
  ),
  page(
    <>
      <b>Two</b>
      <p>By noon there were eleven of us, and a goat.</p>
    </>,
    'middle',
  ),
  page(
    <p>
      The goat had been on the ferry more often than any of us, and stood where the good shade would be at
      two.
    </p>,
  ),
  page(
    <p>
      “I have read it three times, and the ferry has still not left.”
      <br />
      Nora, who sews
    </p>,
    'cover',
  ),
];

const chair = (words: string) => (
  <a className="pkm-pill" data-small data-strong href="#evenings">
    {words}
  </a>
);

const evenings: Happening[] = [
  {
    date: '2027-01-14',
    title: 'Ines Duarte reads, slowly',
    time: '19:30',
    place: 'in the workshop',
    text: 'The first chapter, and the one she took out. There is soup.',
    action: chair('Keep a chair'),
  },
  {
    date: '2027-01-23',
    title: 'Marble your own paper',
    time: '10:00',
    place: 'at the trays',
    text: 'Wear something you do not like. You take home what you make, once it is dry.',
    action: chair('Keep a place'),
  },
  {
    date: '2027-02-07',
    title: 'Sewing on a Sunday',
    time: '14:00',
    place: 'at the long table',
    text: 'Bring a book that is falling apart. Two of us will show you how to stop it.',
    action: chair('Keep a place'),
  },
  {
    date: '2027-02-18',
    title: 'Chidi Okafor talks about roofs',
    time: '19:30',
    place: 'under ours',
    text: 'If it rains, we move him to the kitchen.',
    action: chair('Keep a chair'),
  },
  {
    date: '2027-03-06',
    title: 'The open door',
    time: 'all day',
    place: 'everywhere',
    text: 'Come in, touch everything, and ask Joana about the comb.',
  },
];

const prints: HungPicture[] = [
  {
    title: 'The nine o’clock ferry',
    text: 'Lino, four inks. Twenty of them, and one with a thumb on it.',
    drawing: <Ferry />,
    ratio: 1.3,
  },
  {
    title: 'Under the roof',
    text: 'Lino, five inks. It has rained on two of these.',
    drawing: <Rain />,
    ratio: 0.8,
  },
  {
    title: 'Before it is light',
    text: 'Lino, four inks. The one that hangs at the baker’s.',
    drawing: <Bread />,
    ratio: 1.1,
  },
  {
    title: 'He was paid in fish',
    text: 'Lino, five inks. The cat did not sit still.',
    drawing: <Cat />,
    ratio: 0.9,
  },
  {
    title: 'The twelfth passenger',
    text: 'Lino, four inks. She has seen it, and did not say anything.',
    drawing: <Goat />,
    ratio: 1.2,
  },
];

const kinds: CookieKind[] = [
  { id: 'needed', label: 'What keeps the page working', needed: true },
  { id: 'count', label: 'Counting', text: 'How many people read a page, not who' },
  { id: 'film', label: 'Films from elsewhere', text: 'They want to know that you watch' },
];

export type LandingMarbleProps = {
  /** What somebody has said about cookies before. Null: nothing yet. Keep it where you keep such things. */
  cookies?: CookieNoticeProps['value'];
  onCookies?: CookieNoticeProps['onChange'];
  /** Somebody has made a cover and wants the book in it. */
  onOrder?: (cover: HTMLCanvasElement) => void;
};

/** A page for people who make books, on paper that they marble themselves. */
export function LandingMarble({ cookies, onCookies, onOrder }: LandingMarbleProps) {
  const water = useRef<MarbleHandle>(null);
  const cover = useRef<HTMLCanvasElement>(null);
  const [ordered, setOrdered] = useState(false);

  return (
    <LandingPage
      nav={nav}
      opening={
        <OpeningMarble
          ref={water}
          above="Quire, a press for four books a year"
          title="Read slowly"
          text="Each one is set, printed and sewn by six people in one room. Then we wait until everybody has read it."
        >
          <a className="pkm-pill" data-strong href="#books">
            See the books
          </a>
          <button type="button" className="pkm-pill" onClick={() => water.current?.comb('curls')}>
            Stir it
          </button>
        </OpeningMarble>
      }
      closing={
        <FooterLine
          name="Quire"
          links={[
            { label: 'Books', href: '#books' },
            { label: 'Evenings', href: '#evenings' },
            { label: 'Prints', href: '#prints' },
          ]}
          note="The press is made up, to show how it looks."
        />
      }
    >
      <LandingSection id="books">
        <Journal
          title="Ten books in three years"
          text="They are as thick here as they are on paper. Take one out."
          books={books}
        />
      </LandingSection>
      <LandingSection id="read" title="Read a little of it" text="Turn the page where you would turn it.">
        <div className="pkm-quire-book">
          <Book label="The Slow Ferry" pages={pages} defaultAt={1} />
        </div>
      </LandingSection>
      <LandingSection id="evenings">
        <WhatsOn
          title="Come and sit with us"
          text="There are thirty chairs, and one of them wobbles."
          events={evenings}
        />
      </LandingSection>
      <LandingSection
        id="prints"
        title="Hung up to dry"
        text="The pictures from the books, printed by hand. Take one down to look at it."
      >
        <div className="pkm-quire-line">
          <PictureLine label="Prints from the books" pictures={prints} />
        </div>
      </LandingSection>
      <LandingSection id="cover">
        <CallCover
          title="Make the cover yourself"
          text="Let the ink fall, comb it, and lift the paper. We print your sheet, and sew the book into it."
          book={{ title: 'The Slow Ferry', by: 'Ines Duarte' }}
          note={
            ordered
              ? 'We have it. Somebody is looking for the glue.'
              : 'The only one of its kind, 38 with the post'
          }
          onCover={(paper) => {
            cover.current = paper;
            setOrdered(false);
          }}
          action={
            <button
              type="button"
              className="pkm-pill"
              data-strong
              disabled={ordered}
              onClick={() => {
                setOrdered(true);
                if (cover.current) onOrder?.(cover.current);
              }}
            >
              {ordered ? 'Ordered' : 'Sew mine'}
            </button>
          }
        />
      </LandingSection>
      <CookieNotice
        kinds={kinds}
        value={cookies}
        onChange={onCookies}
        text="We keep a few crumbs about how you read."
      />
    </LandingPage>
  );
}
