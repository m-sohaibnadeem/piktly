import { Closing } from '../../sections/closing/closing';
import { FeatureGrid, type Feature } from '../../sections/feature-grid/feature-grid';
import { LandingPage, LandingSection } from '../../sections/landing-page/landing-page';
import { NumbersRow, type NumberItem } from '../../sections/numbers-row/numbers-row';
import { SignIn, type SignInProps } from '../../sections/sign-in/sign-in';

/* Everything that is said on this page. The company is made up: write your own words here. */

const nav = {
  logo: <a href="#top">Wren</a>,
  items: [
    { label: 'In numbers', href: '#numbers' },
    { label: 'What it does', href: '#does' },
  ],
  actions: (
    <a className="pkm-pill" data-strong href="#top">
      Start free
    </a>
  ),
};

const months = [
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

const numbers: NumberItem[] = [
  {
    value: 412,
    suffix: 'k',
    label: 'letters carried this year',
    history: [21, 48, 80, 119, 151, 180, 204, 226, 268, 318, 364, 412],
    times: months,
  },
  {
    value: 64,
    suffix: '%',
    label: 'are opened the same day',
    history: [51, 52, 55, 54, 58, 59, 57, 58, 61, 62, 64, 64],
    times: months,
  },
  { value: 0, label: 'addresses ever sold' },
];

const features: Feature[] = [
  {
    picture: 'plane',
    title: 'Sent when they read',
    text: 'Each letter goes out at the hour its reader likes best.',
  },
  { picture: 'people', title: 'People, not lists', text: 'See who came, who stayed, and who wrote back.' },
  {
    picture: 'calendar',
    title: 'Every second Tuesday',
    text: 'Say how often. Wren reminds you, and never them.',
  },
  { picture: 'cup', title: 'Quiet by nature', text: 'No banners, no countdowns, one click to leave.' },
];

const links = [
  {
    title: 'Wren',
    items: [
      { label: 'In numbers', href: '#numbers' },
      { label: 'What it does', href: '#does' },
      { label: 'Start free', href: '#top' },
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

/** What only your server can do: send the code, and check it. */
export type LandingBirdsProps = Pick<SignInProps, 'onEmail' | 'onCode' | 'onDone' | 'note'>;

/** A page that begins with a sign-in, and birds that sit down on it. */
export function LandingBirds({ onEmail, onCode, onDone, note }: LandingBirdsProps) {
  return (
    <LandingPage
      nav={nav}
      opening={
        <SignIn
          onEmail={onEmail}
          onCode={onCode}
          onDone={onDone}
          note={note}
          words={{
            title: 'Start with your email',
            text: 'We send you a code. The first thousand letters are free.',
          }}
        >
          <h1>Letters people wait for</h1>
          <p>Wren brings your news to everyone who asked for it, and to nobody else.</p>
        </SignIn>
      }
      closing={
        <Closing
          title="Somebody is waiting to hear from you"
          text="Write the first letter today. It takes less than a cup of tea."
          name="Wren"
          note="Wren is made up, to show how it looks."
          links={links}
        >
          <a className="pkm-pill" data-strong href="#top">
            Start free
          </a>
        </Closing>
      }
    >
      <LandingSection id="numbers">
        <NumbersRow items={numbers} />
      </LandingSection>
      <LandingSection
        id="does"
        title="You write, it flies"
        text="Four things it does for you, and does well."
      >
        <FeatureGrid items={features} />
      </LandingSection>
    </LandingPage>
  );
}
