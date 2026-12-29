import { BikeRoad } from '../../components/bike-road/bike-road';
import { ChatLine } from '../../components/chat-line/chat-line';
import { CutStrip } from '../../components/cut-strip/cut-strip';
import { PagePart } from '../../sections/page-part/page-part';
import { PaperBike } from '../../components/paper-bike/paper-bike';
import { PaperFriend } from '../../components/paper-friend/paper-friend';
import { PaperTag } from '../../components/paper-tag/paper-tag';
import { QuotePicker } from '../../sections/quote-picker/quote-picker';
import { StoryOpening } from '../../sections/story-opening/story-opening';
import { StorySteps } from '../../sections/story-steps/story-steps';
import { WorkDay } from '../../components/work-day/work-day';
import { Closing, Page, paper, SIGNS } from './shell';
import { BRAND, CAST, QUOTES, STORY } from './words';

const { january, february, march, june } = STORY.steps;
/** Worried, busy, busy, and on a bike. */
const MOODS = ['asks', 'waits', 'waits', 'happy'] as const;
const LOOKS = [[-0.8, 0.3], [0.9, 0.5], [0.9, 0.3], 'pointer'] as const;

const STEPS = [
  {
    ...january,
    text: (
      <>
        <p>{january.text}</p>
        <p>{january.more}</p>
        <blockquote>{january.quote}</blockquote>
      </>
    ),
  },
  {
    ...february,
    text: (
      <>
        <p>{february.text}</p>
        <p>{february.more}</p>
      </>
    ),
  },
  {
    ...march,
    text: (
      <>
        <p>{march.text}</p>
        <div className="pkm-lpaper-asked">
          <ChatLine old mine name="A customer" text={march.asked} />
          <ChatLine old name={BRAND.name} text={march.said} />
        </div>
        <p>{march.more}</p>
      </>
    ),
  },
  {
    ...june,
    text: (
      <>
        <p>{june.text}</p>
        <p>{june.more}</p>
        <blockquote>{june.quote}</blockquote>
      </>
    ),
  },
].map((one, index) => ({ ...one, id: STORY.days[index].when, when: STORY.days[index].when }));

/** What two others say. */
const OTHERS = QUOTES.items.filter((one) => !one.role.includes(STORY.whose));
const FACES = [CAST.ines, CAST.lena];

/** What one customer did with it, from January to June. The picture beside the text changes while you read. */
export function LandingPaperStory() {
  return (
    <Page look="story">
      <StoryOpening
        id="story"
        back={STORY.back}
        whose={
          <>
            <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">
              <path d={SIGNS[2]} />
            </svg>
            {STORY.whose}
          </>
        }
        title={STORY.title}
        text={STORY.text}
        on={paper}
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
      >
        <PaperTag title={STORY.whose} items={STORY.facts} />
      </StoryOpening>

      <StorySteps
        label={STORY.title}
        items={STEPS}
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
                mood={MOODS[now]}
                look={LOOKS[now] === 'pointer' ? 'pointer' : [...LOOKS[now]]}
              />
            }
          />
        )}
      />

      <PagePart title={STORY.numbers.title} text={STORY.numbers.text}>
        <div className="pkm-lpaper-cut">
          {STORY.numbers.items.map((one) => (
            <CutStrip key={one.label} {...one} />
          ))}
        </div>
        <p className="pkm-lpaper-note">{STORY.numbers.note}</p>
      </PagePart>

      <PagePart title={QUOTES.title} quiet>
        <QuotePicker
          items={OTHERS.map((one, index) => ({
            ...one,
            face: <PaperFriend {...FACES[index]} size={46} look={[0, 0.1]} mood="happy" />,
          }))}
          label={QUOTES.title}
        />
      </PagePart>

      <Closing id="start" title={STORY.closing.title} text={STORY.closing.text} />
    </Page>
  );
}
