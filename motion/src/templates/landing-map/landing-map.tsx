import { BeforeAfter } from '../../sections/before-after/before-after';
import { Closing } from '../../sections/closing/closing';
import { FeatureGrid, type Feature } from '../../sections/feature-grid/feature-grid';
import { LandingPage, LandingSection } from '../../sections/landing-page/landing-page';
import { Notifications } from '../../components/notifications/notifications';
import { OpeningMap } from '../../sections/opening-map/opening-map';
import { TeamPage, type TeamPageProps } from '../../sections/team-page/team-page';
import { Valley } from './valley';
import './landing-map.css';

/* Everything that is said on this page. The company is made up: write your own words here. */

const roles = ['Leads', 'Draws the way', 'Walks along'];

const nav = {
  logo: <a href="#top">Hillock</a>,
  items: [
    { label: 'What it does', href: '#way' },
    { label: 'On the hill', href: '#hill' },
    { label: 'Together', href: '#crew' },
  ],
  actions: (
    <>
      <Notifications />
      <a className="pkm-pill" data-strong href="#crew">
        Plan a walk
      </a>
    </>
  ),
};

const features: Feature[] = [
  {
    picture: 'telescope',
    title: 'See all of it first',
    text: 'Turn the valley in your hands before you put on your boots.',
  },
  {
    picture: 'umbrella',
    title: 'Weather by the hour',
    text: 'For the ridge that you are on, and not for the town below.',
  },
  {
    picture: 'people',
    title: 'One map for everybody',
    text: 'Move the path, and it moves for all who walk along.',
  },
  { picture: 'cup', title: 'Huts that are open', text: 'And how long the soup is served.' },
];

const links = [
  {
    title: 'Hillock',
    items: [
      { label: 'What it does', href: '#way' },
      { label: 'On the hill', href: '#hill' },
      { label: 'Together', href: '#crew' },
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

/** What only your server knows and can do: who is there, and who may what. */
export type LandingMapProps = Pick<
  TeamPageProps,
  'members' | 'onInvite' | 'onRole' | 'onRemove' | 'onUndo' | 'onAgain'
>;

/** A page that begins with a map that stands up. */
export function LandingMap(team: LandingMapProps) {
  return (
    <LandingPage
      nav={nav}
      opening={
        <OpeningMap
          title={'Every summit\nstarts as a point'}
          text="Hillock draws the way up, and keeps everybody on it."
        >
          <a className="pkm-pill" data-strong href="#crew">
            Plan a walk
          </a>
          <a className="pkm-pill" href="#hill">
            See it on the hill
          </a>
        </OpeningMap>
      }
      closing={
        <Closing
          title="The first hill is free"
          text="So is every one after it, if you go alone."
          name="Hillock"
          note="Hillock is made up, to show how it looks."
          links={links}
        >
          <a className="pkm-pill" data-strong href="#crew">
            Plan a walk
          </a>
        </Closing>
      }
    >
      <LandingSection
        id="way"
        title="Less map, more hill"
        text="Four things you will be glad of at two thousand metres."
      >
        <FeatureGrid items={features} />
      </LandingSection>
      <LandingSection
        id="hill"
        title="What you draw is what you find"
        text="Roll the map away. The same valley is under it."
      >
        <BeforeAfter
          label="A valley, on the map and on the morning you get there"
          before={<Valley drawn />}
          after={<Valley />}
          words={{ before: 'On the map', after: 'When you get there' }}
        />
      </LandingSection>
      <LandingSection id="crew">
        <TeamPage
          {...team}
          roles={roles}
          heading="h2"
          words={{
            title: 'Who does what',
            text: [
              'Carry somebody to another line, and that is what they do.',
              'Carry somebody to another line, and that is what they do.',
            ],
          }}
        />
      </LandingSection>
    </LandingPage>
  );
}
