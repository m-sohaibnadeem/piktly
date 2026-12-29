import { useRef } from 'react';
import { Closing } from '../../sections/closing/closing';
import { Dashboard, type DashboardNumber } from '../../sections/dashboard/dashboard';
import { FeatureGrid, type Feature } from '../../sections/feature-grid/feature-grid';
import { LandingPage, LandingSection } from '../../sections/landing-page/landing-page';
import { OpeningNight } from '../../sections/opening-night/opening-night';
import { Questions, type Question } from '../../sections/questions/questions';

/* Everything that is said on this page. The company is made up: write your own words here. */

const nav = {
  logo: <a href="#top">Nightjar</a>,
  items: [
    { label: 'What it does', href: '#does' },
    { label: 'Questions', href: '#asked' },
  ],
  actions: (
    <a className="pkm-pill" data-strong href="#top">
      Try it here
    </a>
  ),
};

const features: Feature[] = [
  {
    picture: 'telescope',
    title: 'Look at any day',
    text: 'Move along one line, and everything on the board goes there with you.',
  },
  {
    picture: 'shop',
    title: 'Four numbers, not forty',
    text: 'Choose the ones that you would ask for at the door.',
  },
  {
    picture: 'plane',
    title: 'It writes when it matters',
    text: 'One letter when something changes. None when nothing does.',
  },
  {
    picture: 'cup',
    title: 'Done before the coffee',
    text: 'Open it, see that all is well, close it. That is the whole idea.',
  },
];

const questions: Question[] = [
  {
    q: 'Where do the numbers come from?',
    a: 'From your till, your shop and your calendar. Nightjar reads them once an hour and never writes to them.',
  },
  {
    q: 'Who can see them?',
    a: 'You, and the people you invite. We can’t: they are locked with a key that only you have.',
  },
  {
    q: 'What does it cost?',
    a: 'Nothing for one shop. A second one is four dollars a month, and so is every shop after it.',
  },
  {
    q: 'Can I leave?',
    a: 'Any day, in one step. You take a file with every number in it, and we forget the rest.',
  },
  {
    q: 'Why is it called Nightjar?',
    a: 'It is a small bird that is awake while you sleep. It also sings, but we left that out.',
  },
];

const links = [
  {
    title: 'Nightjar',
    items: [
      { label: 'What it does', href: '#does' },
      { label: 'Questions', href: '#asked' },
      { label: 'Try it here', href: '#top' },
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

export type LandingNightProps = {
  /** What the dashboard shows. */
  numbers: DashboardNumber[];
};

/** A page that begins with your dashboard, under the stars. Move along its line, and the sky turns. */
export function LandingNight({ numbers }: LandingNightProps) {
  const navRef = useRef<HTMLDivElement>(null);

  return (
    <LandingPage
      nav={nav}
      navRef={navRef}
      opening={
        <OpeningNight
          title={'A thousand points,\none picture'}
          text="Nightjar watches the numbers of your shop, and shows you what they draw."
          behind={[navRef]}
          front={({ stop, turn }) => (
            <Dashboard numbers={numbers} origin={stop} onTurn={turn} night={false} />
          )}
        >
          <a className="pkm-pill" data-strong href="#asked">
            Start free
          </a>
          <a className="pkm-pill" href="#does">
            What it does
          </a>
        </OpeningNight>
      }
      closing={
        <Closing
          title="Sleep well, it is watching"
          text="Connect your shop tonight and read your first morning tomorrow."
          name="Nightjar"
          note="Nightjar is made up, to show how it looks."
          links={links}
        >
          <a className="pkm-pill" data-strong href="#top">
            Start free
          </a>
        </Closing>
      }
    >
      <LandingSection
        id="does"
        title="Fewer numbers, further apart"
        text="Four things that a dashboard should have done all along."
      >
        <FeatureGrid items={features} />
      </LandingSection>
      <LandingSection
        id="asked"
        title="You may ask"
        text="Press one, and watch the question mark."
        layout="slim"
      >
        <Questions items={questions} />
      </LandingSection>
    </LandingPage>
  );
}
