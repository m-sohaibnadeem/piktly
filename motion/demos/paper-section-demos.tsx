/** The sections of the paper template, each alone. The website shows them in frames. */
import { useRef, useState, type ReactNode } from 'react';
import { AgentInbox } from '../src/sections/agent-inbox/agent-inbox';
import { AgentStart } from '../src/sections/agent-start/agent-start';
import { BikeRoad } from '../src/components/bike-road/bike-road';
import { ClosingStart } from '../src/sections/closing-start/closing-start';
import { CustomerNames } from '../src/sections/customer-names/customer-names';
import { DaySwitch } from '../src/components/day-switch/day-switch';
import { DemoBooking } from '../src/sections/demo-booking/demo-booking';
import { DoorSignIn, type DoorPage } from '../src/sections/door-sign-in/door-sign-in';
import { EmailSignUp } from '../src/components/email-sign-up/email-sign-up';
import { Folds } from '../src/backgrounds/folds/folds';
import { FooterPaper } from '../src/sections/footer-paper/footer-paper';
import { HelpBook } from '../src/sections/help-book/help-book';
import { HelpShelf } from '../src/sections/help-shelf/help-shelf';
import {
  BRAND,
  CAST,
  CLOSING,
  CUSTOMERS,
  DEMO,
  DOOR,
  FOOT,
  PAPER,
  PRICES,
  QUOTES,
  RULES,
  START,
  startResult,
  STORY,
  SUPPORT,
  TALKS,
  TODAY,
  TOOLS,
} from '../src/templates/landing-paper/words';
import {
  answer,
  checkCode,
  companySignIn,
  freeTimes,
  join,
  newPassword,
  sendCode,
  signIn,
  signUp,
} from '../src/templates/landing-paper/server';
import { setNight, useNight } from '../src/templates/landing-paper/theme';
import { Logo, SIGNS } from '../src/templates/landing-paper/shell';
import { OpeningProduct } from '../src/sections/opening-product/opening-product';
import { PagePart } from '../src/sections/page-part/page-part';
import { PaperBike } from '../src/components/paper-bike/paper-bike';
import { PaperFriend } from '../src/components/paper-friend/paper-friend';
import { PaperSlip } from '../src/components/paper-things/paper-things';
import { PaperTag } from '../src/components/paper-tag/paper-tag';
import { PlanFit } from '../src/sections/plan-fit/plan-fit';
import { Questions } from '../src/sections/questions/questions';
import { QuotePicker } from '../src/sections/quote-picker/quote-picker';
import { ShowTile, ShowTiles } from '../src/sections/show-tile/show-tile';
import { SpeechBubble } from '../src/components/speech-bubble/speech-bubble';
import { StoryOpening } from '../src/sections/story-opening/story-opening';
import { StorySteps } from '../src/sections/story-steps/story-steps';
import { WorkDay } from '../src/components/work-day/work-day';
import { WorksWith } from '../src/sections/works-with/works-with';

const none = (event: { preventDefault: () => void }) => event.preventDefault();
const sheet = (color: string, ink = '#1d1604') =>
  ({ '--pk-sheet': color, '--pk-stage': color, '--pk-on-stage': ink }) as object;
/** One part in the middle of a page of its own. It is as tall as it needs to be. */
const alone = (padding: string, more?: object) =>
  ({
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    alignContent: 'center',
    minHeight: 0,
    padding,
    ...more,
  }) as object;
const folds = (part: ReactNode) => (
  <Folds one={false} fade={0} part={0} fold={0.5}>
    {part}
  </Folds>
);
const later = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

function Inbox() {
  return (
    <AgentInbox
      agent={BRAND.name}
      talks={TALKS}
      rules={RULES}
      today={TODAY}
      face={(talk) => <PaperFriend {...CAST[talk.id]} size={30} look={[0, 0.2]} />}
    />
  );
}
export function AgentInboxDemo() {
  return (
    <main className="full block piece" style={alone('24px')}>
      <Inbox />
    </main>
  );
}
export function OpeningProductDemo() {
  return (
    <main
      className="full block"
      style={sheet('#ffc83a')}
      onClick={(event) => (event.target as Element).closest('a') && none(event)}
    >
      <OpeningProduct title={BRAND.title} text={BRAND.text} note={BRAND.note} on={folds} product={<Inbox />}>
        <a className="pkm-pill" data-strong href="#start">
          {BRAND.start}
        </a>
        <a className="pkm-pill" href="#how">
          {BRAND.more}
        </a>
      </OpeningProduct>
    </main>
  );
}
export function StoryOpeningDemo() {
  return (
    <main className="full block piece" style={alone('0', sheet('#a9d3ff', '#0a1a3d'))}>
      <StoryOpening
        on={folds}
        under={
          <BikeRoad label={STORY.ride} size={230} at={0.3}>
            {(gone) => (
              <PaperBike
                gone={gone}
                size="100%"
                arm={STORY.owen.color}
                rider={<PaperFriend {...STORY.owen} size="100%" mood="happy" />}
              />
            )}
          </BikeRoad>
        }
        back={{ label: 'All stories', href: '#stories' }}
        whose={STORY.whose}
        title={STORY.title}
        text={STORY.text}
      >
        <PaperTag title={STORY.whose} items={STORY.facts} />
      </StoryOpening>
    </main>
  );
}
export function StoryStepsDemo() {
  const items = STORY.days.map((one, index) => ({
    id: 's' + index,
    when: one.when,
    title: [
      'Nine questions left at night',
      'It reads everything first',
      'It answers what it knows',
      'Home, by bike',
    ][index],
    text: (
      <p>
        {
          [
            'Owen answered sixty questions a day, most of them the same three. The bikes had to wait.',
            'It read the help pages in a morning and wrote a draft for every question. Owen sent them.',
            'By May it answered two in three by itself, and asked about the rest.',
            'Nothing is left over at five. There is time for a bike, and to ride it home.',
          ][index]
        }
      </p>
    ),
  }));
  return (
    <main className="full block" style={{ padding: '24px clamp(16px, 4vw, 64px)' }}>
      <StorySteps
        label="From January to June"
        items={items}
        picture={(now) => (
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
        )}
      />
    </main>
  );
}
export function CustomerNamesDemo() {
  return (
    <main className="full block piece" style={alone('64px 24px')}>
      <CustomerNames
        title={CUSTOMERS.title}
        items={CUSTOMERS.names.map((name, index) => ({
          name,
          mark: (
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
              <path d={SIGNS[index]} />
            </svg>
          ),
        }))}
      />
    </main>
  );
}
export function AgentStartDemo() {
  return (
    <main
      className="full block piece"
      style={alone('56px clamp(16px, 4vw, 64px)', { '--pk-ground': '#14a06a' })}
    >
      <AgentStart
        {...START}
        result={startResult}
        friend={(step) => (
          <PaperFriend
            shape="bubble"
            color={PAPER.sun}
            size={150}
            mood={step === 1 ? 'asks' : step === 2 ? 'happy' : 'waits'}
          />
        )}
      />
    </main>
  );
}
export function WorksWithDemo() {
  return (
    <main
      className="full block piece"
      style={alone('56px clamp(16px, 4vw, 64px)', { '--pk-board': '#ff7d61', '--pk-on-board': '#2b0b03' })}
    >
      <WorksWith
        agent={BRAND.name}
        groups={TOOLS.groups}
        abilities={TOOLS.abilities}
        face={<PaperFriend shape="bubble" color={PAPER.sun} size="100%" />}
      />
    </main>
  );
}
const QUOTED = [CAST.ines, STORY.owen, CAST.lena];
export function QuotePickerDemo() {
  return (
    <main className="full block piece" style={alone('56px clamp(16px, 4vw, 64px)')}>
      <QuotePicker
        label={QUOTES.title}
        items={QUOTES.items.map((one, index) => ({
          ...one,
          link: undefined,
          face: <PaperFriend {...QUOTED[index]} size={46} look={[0, 0.1]} mood="happy" />,
        }))}
      />
    </main>
  );
}
export function ShowTileDemo() {
  return (
    <main className="full block piece" style={alone('24px')}>
      <ShowTiles>
        <ShowTile
          color="#6b4bea"
          ink="#fff"
          title="It answers in their language"
          text="Point at the bubble, and read it in yours."
        >
          <div style={{ display: 'grid', justifyItems: 'center', gap: 20, '--pk-say': '24px' } as object}>
            <SpeechBubble
              text="Bonjour, où est mon colis ?"
              lang="fr"
              back="Hi, where is my parcel?"
              backLang="en"
              label="French"
            />
            <PaperFriend {...CAST.ines} size={120} mood="asks" />
          </div>
        </ShowTile>
        <ShowTile
          full
          color={PAPER.sun}
          ink="#1d1604"
          title="Somebody is there at night"
          text="And you can sleep."
        >
          <WorkDay
            {...STORY.days[2]}
            most={STORY.days[0].left}
            arm={STORY.owen.color}
            friend={<PaperFriend {...STORY.owen} size="100%" />}
          />
        </ShowTile>
      </ShowTiles>
    </main>
  );
}
export function PagePartDemo() {
  return (
    <main className="full block piece" style={alone('0')}>
      <PagePart
        title="Good questions"
        text="One part of a page: its name, a sentence, and the thing itself, with the same room around each."
      >
        <Questions
          level={3}
          defaultOpen={[0]}
          onAsk={answer}
          items={[
            {
              q: 'What goes in here?',
              a: 'Anything. These are the questions from our own shelf.',
            },
            { q: 'Does it need a background?', a: 'No. It takes the colour of your page.' },
          ]}
        />
      </PagePart>
    </main>
  );
}
export function PlanFitDemo() {
  return (
    <main className="full block piece" style={alone('56px clamp(16px, 4vw, 64px)')}>
      <PlanFit
        plans={PRICES.plans}
        amounts={PRICES.amounts}
        defaultAmount={PRICES.amount}
        above={(plan, best) => (
          <PaperFriend
            {...CAST[({ free: 'lena', team: 'maya' } as Record<string, string>)[plan.id] ?? 'priya']}
            size={84}
            mood={best ? 'happy' : 'waits'}
          />
        )}
        action={(plan, { best }) => (
          <button type="button" className="pkm-pill" data-strong={best || undefined}>
            {PRICES.begin.replace('{plan}', plan.name)}
          </button>
        )}
      />
    </main>
  );
}
/** The first time is always taken, so that you can see it. */
export function DemoBookingDemo() {
  const tries = useRef(0);
  return (
    <main className="full block piece" style={alone('24px')}>
      <DemoBooking
        text={DEMO.about}
        free={freeTimes}
        onBook={async () => {
          await later(1200);
          if (!tries.current++) return 'taken';
        }}
        after={({ email }) => DEMO.after.replace('{email}', email)}
        host={{
          ...DEMO.host,
          friend: (mood, time) => (
            <PaperFriend
              {...CAST.lena}
              size="100%"
              mood={mood}
              holds={time && <PaperSlip text={time.replace(/ ?[AP]M$/i, '')} />}
            />
          ),
        }}
        you={(mood) => <PaperFriend shape="hill" color={PAPER.coral} size="100%" mood={mood} />}
      />
    </main>
  );
}
export function HelpShelfDemo() {
  return (
    <main
      className="full block piece"
      style={alone('0', { alignContent: 'start', ...sheet('#ffb6d0', '#35091d') })}
      onClick={(event) => (event.target as Element).closest('a') && none(event)}
    >
      <HelpShelf
        title={SUPPORT.title}
        books={SUPPORT.books}
        most={SUPPORT.most}
        on={folds}
        friend={(state) => (
          <PaperFriend
            {...CAST.ines}
            size="100%"
            mood={({ waits: 'waits', found: 'happy', none: 'asks' } as const)[state]}
          />
        )}
      />
    </main>
  );
}
export function HelpBookDemo() {
  const book = SUPPORT.books[3];
  const [open, setOpen] = useState(book.pages[0].id);
  return (
    <main
      className="full block piece"
      style={alone('24px')}
      onClick={(event) => {
        const link = (event.target as Element).closest('a');
        if (!link) return;
        none(event);
        setOpen(book.pages.find((page) => page.href === link.getAttribute('href'))?.id ?? open);
      }}
    >
      <HelpBook book={book} page={open} />
    </main>
  );
}
export function DoorSignInDemo() {
  const [page, setPage] = useState<DoorPage>('in');
  const [round, setRound] = useState(0);
  return (
    <main
      className="full block"
      style={{ '--pk-wall': '#ff9ec4', '--pk-floor': '#ec6f9f' } as object}
      onClick={(event) => {
        const link = (event.target as Element).closest('a');
        if (!link) return;
        none(event);
        const to = link.getAttribute('href')!.slice(1);
        if (['in', 'up', 'forgot'].includes(to)) setPage(to as DoorPage);
        else {
          setPage('in');
          setRound(round + 1);
        }
      }}
    >
      <DoorSignIn
        key={round}
        page={page}
        links={{ in: '#in', up: '#up', forgot: '#forgot' }}
        onSignIn={signIn}
        onSignUp={signUp}
        onForgot={sendCode}
        onCode={checkCode}
        onPassword={newPassword}
        others={[{ label: DOOR.company, onPress: companySignIn }]}
        home={BRAND.name}
        color={PAPER.sky}
        friend={({ mood, look }) => (
          <PaperFriend shape="hill" color={CAST.priya.color} size="88%" mood={mood} look={look} />
        )}
        after={
          <a className="pkm-pill" data-strong href="#again">
            Go out again
          </a>
        }
        note={DOOR.note}
      />
    </main>
  );
}
export function ClosingStartDemo() {
  return (
    <main className="full block piece" style={alone('24px', sheet('#ffc83a'))}>
      <ClosingStart title={CLOSING.title} text={CLOSING.text} on={folds}>
        <EmailSignUp {...CLOSING.form} onJoin={join} inbox={false} />
      </ClosingStart>
    </main>
  );
}
export function FooterPaperDemo() {
  const night = useNight();
  return (
    <main
      className="full block piece"
      style={alone('0', { alignContent: 'end' })}
      onClick={(event) => (event.target as Element).closest('a') && none(event)}
    >
      <FooterPaper
        name={BRAND.name}
        logo={<Logo />}
        text={FOOT.text}
        links={FOOT.links}
        note={FOOT.note}
        colors={[PAPER.sun, PAPER.coral, '#a9d3ff', PAPER.rose, PAPER.leaf]}
        mood={night ? 'rests' : 'waits'}
      >
        <DaySwitch night={night} onChange={setNight} />
      </FooterPaper>
    </main>
  );
}
