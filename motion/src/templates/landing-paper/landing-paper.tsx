import { useState, type ReactNode } from 'react';
import { AgentInbox, type State } from '../../sections/agent-inbox/agent-inbox';
import { AgentStart } from '../../sections/agent-start/agent-start';
import { CustomerNames } from '../../sections/customer-names/customer-names';
import { DemoBooking } from '../../sections/demo-booking/demo-booking';
import { LanguageBubbles } from '../../components/language-bubbles/language-bubbles';
import { OpeningProduct } from '../../sections/opening-product/opening-product';
import { PagePart } from '../../sections/page-part/page-part';
import { PageShelf } from '../../components/page-shelf/page-shelf';
import { PaperFriend } from '../../components/paper-friend/paper-friend';
import { PaperCalendar, PaperPencil, PaperSlip } from '../../components/paper-things/paper-things';
import { PlanFit } from '../../sections/plan-fit/plan-fit';
import { Questions } from '../../sections/questions/questions';
import { QuotePicker } from '../../sections/quote-picker/quote-picker';
import { ShowTile, ShowTiles } from '../../sections/show-tile/show-tile';
import { WaitingLine, type Waiter } from '../../components/waiting-line/waiting-line';
import { WeekStacks } from '../../components/week-stacks/week-stacks';
import { WorksWith } from '../../sections/works-with/works-with';
import { SourceBook } from '../../components/source-book/source-book';
import { TO } from './addresses';
import { answer, book, freeTimes } from './server';
import { Closing, Page, paper, SIGNS } from './shell';
import {
  BRAND,
  CAST,
  CLOSING,
  CUSTOMERS,
  DEMO,
  FEATURES,
  HELP,
  PAPER,
  PRICES,
  QUOTES,
  RULES,
  START,
  STORY,
  startResult,
  TALKS,
  TODAY,
  TOOLS,
} from './words';

/** What each of them holds up. */
const HOLDS: Record<string, ReactNode> = {
  maya: (
    <>
      <g transform="translate(-13 5) rotate(-15)">
        <PaperSlip text="$48" />
      </g>
      <g transform="translate(13 0) rotate(9)">
        <PaperSlip text="$48" />
      </g>
    </>
  ),
  tom: <PaperSlip text="$19" />,
  ines: <PaperCalendar />,
  sam: <PaperPencil />,
};

const LINE: Waiter[] = [
  { id: 'maya', at: 13, size: 1.12 },
  { id: 'tom', at: 38, size: 1.02 },
  { id: 'ines', at: 63, size: 1.12 },
  { id: 'sam', at: 87, size: 1 },
].map((one) => ({ ...one, ...CAST[one.id], holds: HOLDS[one.id] }));

/** The product, and the people who wait behind it. */
function Desk() {
  const [open, setOpen] = useState(TALKS[0].id);
  const [states, setStates] = useState<Record<string, State>>({});

  return (
    <WaitingLine
      people={LINE}
      now={open}
      gone={LINE.filter((one) => states[one.id] === 'solved').map((one) => one.id)}
      onPick={setOpen}
    >
      <AgentInbox
        agent={BRAND.name}
        talks={TALKS}
        rules={RULES}
        today={TODAY}
        open={open}
        onOpen={setOpen}
        onStates={setStates}
        face={(talk) => <PaperFriend {...CAST[talk.id]} size={30} look={[0, 0.2]} />}
      />
    </WaitingLine>
  );
}

const SPEAKERS = ['drop', 'hill', 'cat'] as const;
const TONES = [PAPER.sun, '#fffdf8', PAPER.rose];
const QUOTED = [CAST.ines, STORY.owen, CAST.lena];
/** One, a few, and many. */
const CROWDS: Record<string, [string, number][]> = {
  free: [['lena', 82]],
  team: [
    ['tom', 78],
    ['maya', 90],
    ['sam', 74],
  ],
  business: [
    ['ines', 74],
    ['priya', 66],
    ['tom', 80],
    ['maya', 70],
    ['lena', 78],
  ],
};

/** The first page: the product at work, what it does, what it costs, and a demo to book. */
export function LandingPaper() {
  return (
    <Page>
      <OpeningProduct title={BRAND.title} text={BRAND.text} note={BRAND.note} on={paper} product={<Desk />}>
        <a className="pkm-pill" data-strong href={TO.signUp}>
          {BRAND.start}
        </a>
        <a className="pkm-pill" href={TO.how}>
          {BRAND.more}
        </a>
      </OpeningProduct>

      <CustomerNames
        title={CUSTOMERS.title}
        items={CUSTOMERS.names.map((name, index) => ({
          name,
          href: name === STORY.whose ? TO.story : undefined,
          mark: (
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
              <path d={SIGNS[index]} />
            </svg>
          ),
        }))}
      />

      <PagePart id="how" title={START.title} text={START.text}>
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
      </PagePart>

      <PagePart id="product" title={FEATURES.title} text={FEATURES.text}>
        <ShowTiles>
          <ShowTile
            wide="above"
            full
            color="#2f58de"
            ink="#fff"
            title={FEATURES.source.title}
            text={FEATURES.source.text}
          >
            <SourceBook
              question={FEATURES.source.question}
              parts={FEATURES.source.parts}
              pages={FEATURES.source.pages}
              reader={(line, page) => (
                <PaperFriend
                  shape="cat"
                  color={PAPER.sun}
                  size="100%"
                  mood="waits"
                  look={[page ? -0.1 : -0.9, 0.55 + line * 0.2]}
                />
              )}
            />
          </ShowTile>
          <ShowTile
            full
            color={PAPER.rose}
            ink="#3a0a1f"
            title={FEATURES.gaps.title}
            text={FEATURES.gaps.text}
          >
            <PageShelf
              books={FEATURES.gaps.books}
              gaps={FEATURES.gaps.items}
              between={FEATURES.gaps.between}
              friend={(left) => (
                <PaperFriend shape="cloud" color={PAPER.sky} size="100%" mood={left ? 'waits' : 'happy'} />
              )}
            />
          </ShowTile>
          <ShowTile
            full
            color="#6b4bea"
            ink="#fff"
            title={FEATURES.languages.title}
            text={FEATURES.languages.text}
          >
            <LanguageBubbles
              yours={FEATURES.languages.yours}
              items={FEATURES.languages.items.map((one, index) => ({
                ...one,
                color: TONES[index],
                who: (heard) => (
                  <PaperFriend
                    shape={SPEAKERS[index]}
                    color={[PAPER.leaf, PAPER.coral, PAPER.sky][index]}
                    size="100%"
                    mood={heard ? 'happy' : 'asks'}
                  />
                ),
              }))}
            />
          </ShowTile>
          <ShowTile
            wide="beside"
            full
            color="#0c7a54"
            ink="#fff"
            under={<PaperFriend shape="hill" color={PAPER.rose} size={190} mood="happy" />}
            title={FEATURES.week.title}
            text={FEATURES.week.text}
          >
            <WeekStacks agent={BRAND.name} days={FEATURES.week.days} reply={FEATURES.week.reply} />
          </ShowTile>
        </ShowTiles>
      </PagePart>

      <PagePart id="integrations" title={TOOLS.title} text={TOOLS.text}>
        <WorksWith
          agent={BRAND.name}
          groups={TOOLS.groups}
          abilities={TOOLS.abilities}
          face={<PaperFriend shape="bubble" color={PAPER.sun} size="100%" />}
        />
      </PagePart>

      <PagePart title={QUOTES.title} quiet>
        <QuotePicker
          items={QUOTES.items.map((one, index) => ({
            ...one,
            face: <PaperFriend {...QUOTED[index]} size={46} look={[0, 0.1]} mood="happy" />,
          }))}
          label={QUOTES.title}
        />
      </PagePart>

      <PagePart id="pricing" title={PRICES.title} text={PRICES.text}>
        <PlanFit
          plans={PRICES.plans}
          amounts={PRICES.amounts}
          defaultAmount={PRICES.amount}
          above={(plan, best) =>
            CROWDS[plan.id].map(([who, size]) => (
              <PaperFriend key={who} {...CAST[who]} size={size} mood={best ? 'happy' : 'waits'} />
            ))
          }
          action={(plan, { best }) => (
            <a
              className="pkm-pill"
              data-strong={best || undefined}
              href={plan.id === 'business' ? TO.demo : TO.signUp}
            >
              {plan.id === 'business' ? PRICES.talk : PRICES.begin.replace('{plan}', plan.name)}
            </a>
          )}
        />
      </PagePart>

      <PagePart id="demo" title={DEMO.title} text={DEMO.text}>
        <DemoBooking
          text={DEMO.about}
          free={freeTimes}
          onBook={book}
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
      </PagePart>

      <PagePart id="questions" title={HELP.title} text={HELP.text}>
        <Questions items={HELP.items} level={3} defaultOpen={[0]} onAsk={answer} />
      </PagePart>

      <Closing id="start" title={CLOSING.title} text={CLOSING.text} />
    </Page>
  );
}
