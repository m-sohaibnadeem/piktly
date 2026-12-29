/** One demo for each part of the paper template. The lab and the website show the same ones. */
import { useEffect, useState, type ReactNode } from 'react';
import { AgentRule } from '../src/components/agent-rule/agent-rule';
import { AmountPicker } from '../src/components/amount-picker/amount-picker';
import { AnswerSource } from '../src/components/answer-source/answer-source';
import { BikeRoad } from '../src/components/bike-road/bike-road';
import { BookSpine } from '../src/components/book-spine/book-spine';
import { ChatButton } from '../src/components/chat-button/chat-button';
import { ChatLine } from '../src/components/chat-line/chat-line';
import { CutStrip } from '../src/components/cut-strip/cut-strip';
import { firstOf, monthOf, todayIs, type Day } from '../src/components/date-picker/days';
import { DaySwitch } from '../src/components/day-switch/day-switch';
import { DraftLetter } from '../src/components/draft-letter/draft-letter';
import { checkEmail } from '../src/components/email-sign-up/check-email';
import { FoundList } from '../src/components/found-list/found-list';
import { HelpBook } from '../src/sections/help-book/help-book';
import { HelpShelf } from '../src/sections/help-shelf/help-shelf';
import {
  CAST,
  CHAT,
  FEATURES,
  PAPER,
  RULES,
  STORY,
  SUPPORT,
  TALKS,
} from '../src/templates/landing-paper/words';
import { LanguageBubbles } from '../src/components/language-bubbles/language-bubbles';
import { MarkedText } from '../src/components/marked-text/marked-text';
import { MonthDays } from '../src/components/month-days/month-days';
import { NumberStepper } from '../src/components/number-stepper/number-stepper';
import { OpenBook } from '../src/components/open-book/open-book';
import { PageGaps } from '../src/components/page-gaps/page-gaps';
import { PageShelf } from '../src/components/page-shelf/page-shelf';
import { PaperBike } from '../src/components/paper-bike/paper-bike';
import { PaperDoor } from '../src/components/paper-door/paper-door';
import { PaperEyes, type Mood } from '../src/components/paper-eyes/paper-eyes';
import { PaperFriend, type FriendShape } from '../src/components/paper-friend/paper-friend';
import { PaperWord } from '../src/components/paper-letters/paper-letters';
import { PaperMouth } from '../src/components/paper-mouth/paper-mouth';
import { PaperPile } from '../src/components/paper-pile/paper-pile';
import { PaperSky } from '../src/components/paper-sky/paper-sky';
import { PaperTag } from '../src/components/paper-tag/paper-tag';
import {
  PaperCalendar,
  PaperPencil,
  PaperSlip,
  PaperThing,
} from '../src/components/paper-things/paper-things';
import { PlugCord } from '../src/components/plug-cord/plug-cord';
import { ReceiptButton } from '../src/components/receipt-button/receipt-button';
import { ReplyLine } from '../src/components/reply-line/reply-line';
import { SearchField } from '../src/components/search-field/search-field';
import { SecretField } from '../src/components/secret-field/secret-field';
import { SourceBook } from '../src/components/source-book/source-book';
import { SpeechBubble } from '../src/components/speech-bubble/speech-bubble';
import { TextField } from '../src/components/text-field/text-field';
import { TimeSlips } from '../src/components/time-slips/time-slips';
import { WaitingLine } from '../src/components/waiting-line/waiting-line';
import { WeekReport } from '../src/components/week-report/week-report';
import { WeekStacks } from '../src/components/week-stacks/week-stacks';
import { WorkDay } from '../src/components/work-day/work-day';
import './paper-demos.css';

type GroundProps = { color?: string; high?: 'tall' | 'low' | 'room'; children: ReactNode };

/** What a part stands on. */
function Ground({ color, high, children }: GroundProps) {
  return (
    <div
      className="pkm-base pp-ground"
      data-high={high}
      data-plain={!color || undefined}
      style={{ background: color }}
    >
      {children}
    </div>
  );
}

const later = (ms: number) => new Promise((done) => setTimeout(done, ms));

const HOURS = [6.5, 9, 12, 15, 18.5, 22].map((hour) => ({
  id: String(hour),
  label: new Date(Date.UTC(2026, 0, 1, 0, hour * 60)).toLocaleTimeString('en-US', {
    timeZone: 'UTC',
    hour: 'numeric',
    minute: '2-digit',
  }),
}));

const DOORS = ['Closed', 'Blind', 'A letter', 'Wrong', 'Open'];

const SHAPES: FriendShape[] = ['hill', 'cat', 'cloud', 'drop', 'sheet', 'block', 'bubble'];

const TONES = [PAPER.sky, PAPER.coral, PAPER.leaf, PAPER.grape, PAPER.rose, PAPER.sun, PAPER.sun];

const MOODS: Mood[] = ['waits', 'asks', 'happy', 'rests'];

const SHELF = [
  ['Inviting people', PAPER.sky, 0.82],
  ['Refunds', PAPER.sun, 0.7],
  ['Changing plans', PAPER.leaf, 0.94],
  ['Signing in', PAPER.coral, 0.78],
  ['Your data', PAPER.grape, 0.88],
] as const;

function Moods({ value, onChange }: { value: Mood; onChange: (mood: Mood) => void }) {
  return (
    <div className="pp-row" role="group" aria-label="Mood">
      {MOODS.map((one) => (
        <button
          key={one}
          type="button"
          className="pkm-pill"
          data-small
          aria-pressed={one === value}
          onClick={() => onChange(one)}
        >
          {one}
        </button>
      ))}
    </div>
  );
}

export function PaperDoorDemo() {
  const [now, setNow] = useState(0);
  const [rattle, setRattle] = useState(0);

  return (
    <Ground color="#ff9ec4" high="room">
      <div className="pp-doors">
        <PaperDoor
          name="Askerby"
          size={210}
          blind={now === 1}
          letter={now === 2}
          open={now === 4}
          rattle={rattle}
        >
          <PaperFriend
            {...CAST.priya}
            shape="hill"
            size="88%"
            mood={(['waits', 'rests', 'waits', 'asks', 'happy'] as const)[now]}
          />
        </PaperDoor>
        <div className="pp-row">
          {DOORS.map((one, index) => (
            <button
              key={one}
              type="button"
              className="pkm-pill"
              data-small
              aria-pressed={index === now}
              onClick={() => {
                setNow(index);
                if (index === 3) setRattle(rattle + 1);
              }}
            >
              {one}
            </button>
          ))}
        </div>
      </div>
    </Ground>
  );
}

export function HelpShelfSmall() {
  return (
    <Ground color="#ffb6d0" high="room">
      <div className="pp-help">
        <HelpShelf
          title={SUPPORT.title}
          books={SUPPORT.books.map((book) => ({
            ...book,
            pages: book.pages.map((page) => ({ ...page, href: '#' })),
          }))}
          most={[]}
          friend={(state) => (
            <PaperFriend
              {...CAST.ines}
              size="100%"
              mood={({ waits: 'waits', found: 'happy', none: 'asks' } as const)[state]}
            />
          )}
        />
      </div>
    </Ground>
  );
}

export function HelpBookSmall() {
  const book = SUPPORT.books[3];
  const [open, setOpen] = useState(book.pages[0].id);

  return (
    <Ground high="room">
      <div
        className="pp-book"
        onClick={(event) => {
          const link = (event.target as Element).closest('a');
          if (!link) return;
          event.preventDefault();
          setOpen(link.getAttribute('href')!.split(/[/-]/).pop()!);
        }}
      >
        <HelpBook book={book} page={open} query="month" />
      </div>
    </Ground>
  );
}

export function WorkDayDemo() {
  const [now, setNow] = useState(0);

  return (
    <Ground high="room">
      <div className="pp-days">
        <WorkDay
          {...STORY.days[now]}
          most={STORY.days[0].left}
          riding={now === 3}
          arm={STORY.owen.color}
          friend={
            <PaperFriend
              {...STORY.owen}
              size="100%"
              mood={now === 0 ? 'asks' : now === 3 ? 'happy' : 'waits'}
            />
          }
        />
        <div className="pp-row">
          {STORY.days.map((one, index) => (
            <button
              key={one.when}
              type="button"
              className="pkm-pill"
              data-small
              aria-pressed={index === now}
              onClick={() => setNow(index)}
            >
              {one.when}
            </button>
          ))}
        </div>
      </div>
    </Ground>
  );
}

export function PaperBikeDemo() {
  const [built, setBuilt] = useState(1);

  return (
    <Ground color={PAPER.sun}>
      <PaperBike built={built as 0 | 1 | 2 | 3} size="min(78%, 300px)" />
      <button type="button" className="pkm-pill" onClick={() => setBuilt((built + 1) % 4)}>
        {built === 3 ? 'Take it apart' : 'Put the next part on'}
      </button>
    </Ground>
  );
}

export function PaperSkyDemo() {
  const [at, setAt] = useState('9');

  return (
    <Ground color="#ffe3a0">
      <PaperSky hour={+at} className="pp-sky" />
      <div className="pp-hours">
        <TimeSlips
          label="Time of the day"
          items={HOURS}
          value={at}
          onChange={setAt}
          onPoint={(id) => id && setAt(id)}
        />
      </div>
    </Ground>
  );
}

export function MonthDaysDemo() {
  const today = todayIs();
  const [month, setMonth] = useState<Day>(today);
  const [day, setDay] = useState<Day | null>(null);
  const free = new Set<Day>();
  const first = firstOf(monthOf(month));
  for (let one = first; one < first + 31; one++)
    if (one > today && ((one + 4) % 7) % 6 && one % 11 !== 3) free.add(one);

  return (
    <Ground color="#2f58de" high="tall">
      <div className="pp-sheet">
        <MonthDays
          month={month}
          onMonth={(to) => {
            setMonth(to);
            setDay(null);
          }}
          free={free}
          value={day}
          onChange={setDay}
          folded={day !== null}
          onUnfold={() => setDay(null)}
          first={today}
        />
      </div>
    </Ground>
  );
}

export function TimeSlipsDemo() {
  const [at, setAt] = useState('15');
  const [folded, setFolded] = useState(false);

  return (
    <Ground color={PAPER.rose}>
      <div className="pp-sheet">
        <TimeSlips
          label="Times"
          items={HOURS}
          value={at}
          onChange={(to) => {
            setAt(to);
            setFolded(true);
          }}
          folded={folded}
          onUnfold={() => setFolded(false)}
        />
      </div>
    </Ground>
  );
}

export function TextFieldDemo() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('sam@example');

  return (
    <Ground color={PAPER.leaf}>
      <div className="pp-sheet">
        <TextField label="Your name" value={name} onChange={setName} autoComplete="off" />
        <TextField
          label="Your work email"
          value={email}
          onChange={setEmail}
          autoComplete="off"
          wrong={email ? checkEmail(email)?.text : null}
        />
      </div>
    </Ground>
  );
}

export function PaperEyesDemo() {
  const [mood, setMood] = useState<Mood>('waits');
  return (
    <Ground color={PAPER.coral}>
      <PaperEyes size={190} mood={mood} mouth />
      <Moods value={mood} onChange={setMood} />
    </Ground>
  );
}

export function PaperFriendDemo() {
  const [mood, setMood] = useState<Mood>('waits');
  return (
    <Ground color="#ffe3a0">
      <div className="pp-friends">
        {SHAPES.map((shape, index) => (
          <PaperFriend key={shape} shape={shape} color={TONES[index]} mood={mood} size="100%" />
        ))}
      </div>
      <Moods value={mood} onChange={setMood} />
    </Ground>
  );
}

export function PaperLettersDemo() {
  const [text, setText] = useState('Piktly');
  return (
    <Ground color="#2f58de">
      <PaperWord text={text || ' '} colors={[PAPER.sun, PAPER.coral, '#a9d3ff', PAPER.rose, PAPER.leaf]} />
      <label className="pp-type">
        <span className="pkm-sr">Your own name</span>
        <input
          value={text}
          maxLength={14}
          spellCheck={false}
          placeholder="Your own name"
          onChange={(event) => setText(event.target.value.replace(/[^a-z0-9 .-]/gi, ''))}
        />
      </label>
    </Ground>
  );
}

export function OpenBookDemo() {
  const [at, setAt] = useState<[number, number]>([0, 0]);
  const { pages } = FEATURES.source;
  return (
    <Ground color="#2f58de" high="tall">
      <div className="pp-book">
        <OpenBook
          pages={pages}
          page={at[0]}
          line={at[1]}
          reader={
            <PaperFriend
              shape="cat"
              color={PAPER.sun}
              size="100%"
              look={[at[0] ? 0.8 : -0.4, 0.5 + at[1] * 0.2]}
            />
          }
        />
      </div>
      <div className="pp-row">
        {[0, 1, 2, 3, 4].map((one) => (
          <button
            key={one}
            type="button"
            className="pkm-pill"
            data-small
            aria-pressed={at[0] * 3 + at[1] === one}
            onClick={() => setAt([Math.floor(one / 3), one % 3])}
          >
            Line {one + 1}
          </button>
        ))}
      </div>
    </Ground>
  );
}

export function PaperPileDemo() {
  const [count, setCount] = useState(24);
  const [marked, setMarked] = useState(6);
  const [up, setUp] = useState(false);
  return (
    <Ground color="#0c7a54" high="tall">
      <button
        type="button"
        className="pp-pile"
        aria-pressed={up}
        aria-label={`${count + marked} sheets, ${marked} of them marked`}
        onPointerEnter={() => setUp(true)}
        onPointerLeave={() => setUp(false)}
        onClick={() => setUp(!up)}
      >
        <PaperPile count={count} marked={marked} room={72} lifted={up} size={130} />
      </button>
      <div className="pp-row pp-count">
        <NumberStepper small label="Sheets" value={count} onChange={setCount} min={1} max={60} />
        <NumberStepper small label="Marked" value={marked} onChange={setMarked} min={0} max={12} />
      </div>
    </Ground>
  );
}

export function PlugCordDemo() {
  const [on, setOn] = useState(true);
  return (
    <Ground color={PAPER.sun}>
      <div className="pp-cord">
        <svg viewBox="0 0 300 200" aria-hidden="true">
          <PlugCord from={[66, 62]} to={on ? [206, 118] : undefined} />
        </svg>
        <button type="button" className="pkm-pill" data-strong aria-pressed={on} onClick={() => setOn(!on)}>
          {on ? 'Unplug' : 'Plug in'}
        </button>
        <PaperFriend shape="bubble" color={PAPER.coral} size={104} mood={on ? 'happy' : 'rests'} />
      </div>
    </Ground>
  );
}

export function AgentRuleDemo() {
  const [permit, setPermit] = useState({ on: false, limit: 20 });
  return (
    <Ground high="low">
      <div className="pp-sheet">
        <AgentRule
          rule={RULES[0]}
          permit={permit}
          onChange={(change) => setPermit((old) => ({ ...old, ...change }))}
        />
      </div>
    </Ground>
  );
}

export function DraftLetterDemo() {
  const talk = TALKS[0];
  const [text, setText] = useState(talk.draft!);
  const [sent, setSent] = useState(false);
  return (
    <Ground high="low">
      <div className="pp-sheet">
        <DraftLetter
          title={sent ? 'Sent by Askerby' : 'Draft by Askerby'}
          text={text}
          sent={sent}
          label="the reply"
          onSave={sent ? undefined : setText}
        />
        <button type="button" className="pkm-pill" data-small onClick={() => setSent(!sent)}>
          {sent ? 'Take it back' : 'Send it'}
        </button>
      </div>
    </Ground>
  );
}

export function ChatButtonDemo() {
  return (
    <Ground color="#a9d3ff" high="room">
      <ChatButton
        place="here"
        name="Askerby"
        text={CHAT.text}
        hello={CHAT.hello}
        ideas={CHAT.ideas.slice(0, 2)}
        note={CHAT.note}
        onAsk={async (question, { to, wait }) => {
          wait('Reading our help pages');
          await later(2200);
          if (to === 'person') return CHAT.reply;
          const words = question.toLowerCase().split(/[^a-z]+/);
          return (
            CHAT.answers.find((one) => one.words.some((word) => words.includes(word))) ?? {
              text: CHAT.unknown,
              person: true,
            }
          );
        }}
        onPerson={async () => {
          await later(1500);
          return {
            ...CHAT.person,
            friend: <PaperFriend {...CAST.lena} size={74} />,
            tone: PAPER.grape,
          };
        }}
      />
    </Ground>
  );
}

export function PaperMouthDemo() {
  const [mood, setMood] = useState<Mood>('waits');
  return (
    <Ground color={PAPER.leaf} high="room">
      <PaperMouth place="here" label="Choose a mood" title="Mood" height={250} width={330} mood={mood}>
        <div className="pp-mouth">
          <Moods value={mood} onChange={setMood} />
        </div>
      </PaperMouth>
    </Ground>
  );
}

export function ReplyLineDemo() {
  const [said, setSaid] = useState<{ text: string; origin: DOMRect }[]>([]);
  return (
    <Ground high="room">
      <div className="pp-talk">
        <ChatLine old text="Write to me. I only listen." />
        {said.slice(-4).map((one, index) => (
          <ChatLine key={said.length - Math.min(4, said.length) + index} mine {...one} />
        ))}
      </div>
      <ReplyLine
        label="Write something"
        max={90}
        onSend={(text, origin) => setSaid((old) => [...old, { text, origin }])}
      />
    </Ground>
  );
}

export function SearchFieldDemo() {
  const [query, setQuery] = useState('refund');
  return (
    <Ground high="low">
      <div className="pp-fields">
        <SearchField label="Write a word" value={query} onChange={setQuery} />
      </div>
    </Ground>
  );
}

export function SecretFieldDemo() {
  const [secret, setSecret] = useState('open sesame');
  return (
    <Ground high="low">
      <div className="pp-fields">
        <SecretField
          label="Password"
          hint="At least 8 characters"
          value={secret}
          onChange={setSecret}
          autoComplete="off"
        />
      </div>
    </Ground>
  );
}

export function PaperTagDemo() {
  return (
    <Ground color="#a9d3ff" high="tall">
      <div className="pp-hangs">
        <PaperTag title={STORY.whose} items={STORY.facts} />
      </div>
    </Ground>
  );
}

export function BikeRoadDemo() {
  return (
    <Ground color="#a9d3ff">
      <div className="pp-road">
        <BikeRoad label={STORY.ride} size={210}>
          {(gone) => (
            <PaperBike
              gone={gone}
              size="100%"
              arm={STORY.owen.color}
              rider={<PaperFriend {...STORY.owen} size="100%" mood="happy" />}
            />
          )}
        </BikeRoad>
      </div>
    </Ground>
  );
}

export function CutStripDemo() {
  return (
    <Ground color="#5b3fd6">
      <div className="pp-strips">
        <CutStrip {...STORY.numbers.items[1]} />
        <CutStrip
          label="Solved without Owen"
          before={{ value: 0, text: 'None' }}
          now={{ value: 2, text: 'Two in three' }}
          piece="40 of 60 each day"
          color={PAPER.rose}
        />
      </div>
    </Ground>
  );
}

export function SpeechBubbleDemo() {
  return (
    <Ground color="#6b4bea">
      <div className="pp-says">
        <SpeechBubble
          text="Bonjour, où est mon colis ?"
          lang="fr"
          back="Hi, where is my parcel?"
          backLang="en"
          label="French"
        />
        <PaperFriend {...CAST.ines} size={120} mood="asks" />
      </div>
    </Ground>
  );
}

export function LanguageBubblesDemo() {
  return (
    <Ground color="#6b4bea" high="room">
      <LanguageBubbles
        yours={FEATURES.languages.yours}
        items={FEATURES.languages.items.map((one, index) => ({
          ...one,
          color: [PAPER.sun, '#fffdf8', PAPER.rose][index],
          who: (heard) => (
            <PaperFriend
              shape={(['drop', 'hill', 'cat'] as const)[index]}
              color={[PAPER.leaf, PAPER.coral, PAPER.sky][index]}
              size="100%"
              mood={heard ? 'happy' : 'asks'}
            />
          ),
        }))}
      />
    </Ground>
  );
}

export function BookSpineDemo() {
  return (
    <Ground color={PAPER.rose}>
      <div className="pp-shelf">
        {SHELF.map(([title, color, tall]) => (
          <BookSpine key={title} title={title} color={color} tall={tall} />
        ))}
      </div>
    </Ground>
  );
}

export function PaperThingsDemo() {
  return (
    <Ground color="#a9d3ff">
      <div className="pp-row">
        <PaperThing size={104}>
          <PaperSlip text="$48" />
        </PaperThing>
        <PaperThing size={104}>
          <PaperCalendar />
        </PaperThing>
        <PaperThing size={104}>
          <PaperPencil />
        </PaperThing>
      </div>
    </Ground>
  );
}

export function DaySwitchDemo() {
  return (
    <Ground high="low">
      <DaySwitch size={176} />
    </Ground>
  );
}

export function AmountPickerDemo() {
  return (
    <Ground high="low">
      <AmountPicker label="How many conversations?" amounts={[100, 500, 1000, 2500]} defaultValue={500} />
    </Ground>
  );
}

export function FoundListDemo() {
  return (
    <Ground high="low">
      <div className="pp-sheet">
        <FoundList title="What Askerby found" items={TALKS.find((one) => one.found)!.found!} />
      </div>
    </Ground>
  );
}

const PEOPLE = [
  { id: 'maya', at: 20, size: 1.5 },
  { id: 'tom', at: 52, size: 1.4 },
  { id: 'ines', at: 82, size: 1.5 },
].map((one) => ({ ...one, ...CAST[one.id] }));

export function WaitingLineDemo() {
  const [gone, setGone] = useState<string[]>([]);
  const next = PEOPLE.find((one) => !gone.includes(one.id));
  return (
    <Ground color={PAPER.sun}>
      <WaitingLine className="pp-line" people={PEOPLE} now={next?.id} gone={gone}>
        <div className="pp-sheet">
          <p>{next ? `${PEOPLE.length - gone.length} are waiting` : 'Nobody is waiting'}</p>
          <button
            type="button"
            className="pkm-pill"
            data-strong
            onClick={() => setGone(next ? [...gone, next.id] : [])}
          >
            {next ? 'Next, please' : 'Ask them back'}
          </button>
        </div>
      </WaitingLine>
    </Ground>
  );
}

export function SourceBookDemo() {
  const { question, parts, pages } = FEATURES.source;
  return (
    <Ground color="#2f58de" high="room">
      <div className="pp-light">
        <SourceBook
          question={question}
          parts={parts}
          pages={pages}
          reader={(line, page) => (
            <PaperFriend
              shape="cat"
              color={PAPER.sun}
              size="100%"
              look={[page ? -0.1 : -0.9, 0.55 + line * 0.2]}
            />
          )}
        />
      </div>
    </Ground>
  );
}

export function AnswerSourceDemo() {
  const { question, parts, pages } = FEATURES.source;
  return (
    <Ground high="tall">
      <div className="pp-wide">
        <AnswerSource question={question} parts={parts} pages={pages} />
      </div>
    </Ground>
  );
}

export function PageShelfDemo() {
  const { books, items, between } = FEATURES.gaps;
  return (
    <Ground color={PAPER.rose} high="tall">
      <div className="pp-dark">
        <PageShelf
          books={books}
          gaps={items}
          between={between}
          friend={(left) => (
            <PaperFriend shape="cloud" color={PAPER.sky} size="100%" mood={left ? 'waits' : 'happy'} />
          )}
        />
      </div>
    </Ground>
  );
}

export function PageGapsDemo() {
  return (
    <Ground high="tall">
      <div className="pp-wide">
        <PageGaps gaps={FEATURES.gaps.items} />
      </div>
    </Ground>
  );
}

export function WeekReportDemo() {
  return (
    <Ground high="tall">
      <div className="pp-wide">
        <WeekReport agent="Askerby" days={FEATURES.week.days} reply={FEATURES.week.reply} />
      </div>
    </Ground>
  );
}

export function WeekStacksDemo() {
  return (
    <Ground color="#0c7a54" high="tall">
      <div className="pp-light">
        <WeekStacks agent="Askerby" days={FEATURES.week.days} reply={FEATURES.week.reply} />
      </div>
    </Ground>
  );
}

const TEXT = 'Refunds go to the card you paid with and take three to five working days.';

export function MarkedTextDemo() {
  const [word, setWord] = useState('card');
  const at = TEXT.indexOf(word);
  return (
    <Ground high="low">
      <p className="pp-text">
        <MarkedText text={TEXT} at={[[at, at + word.length]]} />
      </p>
      <div className="pp-row">
        {['card', 'three to five', 'Refunds'].map((one) => (
          <button
            key={one}
            type="button"
            className="pkm-pill"
            data-small
            aria-pressed={one === word}
            onClick={() => setWord(one)}
          >
            {one}
          </button>
        ))}
      </div>
    </Ground>
  );
}

export function ReceiptButtonDemo() {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const label = { idle: 'Refund $48', busy: 'Refunding $48', done: 'Refunded $48' }[state];
  return (
    <Ground high="low">
      <div className="pp-row">
        <ReceiptButton
          strong
          label={label}
          shape={({ idle: null, busy: 'loop', done: 'check' } as const)[state]}
          over={state === 'done' ? 'good' : undefined}
          off={state !== 'idle'}
          onPress={async () => {
            setState('busy');
            await later(1100);
            setState('done');
          }}
        />
        {state === 'done' && (
          <button type="button" className="pkm-pill" onClick={() => setState('idle')}>
            Undo
          </button>
        )}
      </div>
    </Ground>
  );
}

const SAID = 'We refund every payment within 30 days. It will be on your card in three to five days.';

/** The answer comes in gusts, as it does from a model. */
export function ChatLineDemo() {
  const [text, setText] = useState(SAID);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!round) return;
    let at = 0;
    const words = SAID.split(' ');
    const timers = [
      setTimeout(function more() {
        at += 1 + Math.floor(Math.random() * 5);
        setText(words.slice(0, at).join(' '));
        if (at < words.length) timers.push(setTimeout(more, 90 + Math.random() * 240));
      }, 1400),
    ];
    return () => timers.forEach(clearTimeout);
  }, [round]);
  return (
    <Ground>
      <div className="pp-talk" data-top>
        <ChatLine old mine text="Can I get my money back?" />
        <ChatLine
          key={round}
          old={!round}
          name="Askerby"
          text={text}
          live={text !== SAID}
          wait="Reading Refund policy"
        />
      </div>
      <button
        type="button"
        className="pkm-pill"
        onClick={() => {
          setText('');
          setRound(round + 1);
        }}
      >
        Ask again
      </button>
    </Ground>
  );
}
