import { useRef, useState } from 'react';
import { Closing } from '../../sections/closing/closing';
import { FeatureGrid, type Feature } from '../../sections/feature-grid/feature-grid';
import { LandingPage, LandingSection } from '../../sections/landing-page/landing-page';
import { OpeningSea } from '../../sections/opening-sea/opening-sea';
import { SettingsPage, type SettingsSection } from '../../sections/settings-page/settings-page';
import { Testimonials, type Testimonial } from '../../sections/testimonials/testimonials';

/* Everything that is said on this page. The company is made up: write your own words here. */

const winds = ['a flat sea', 'a light wind', 'a good wind', 'a fresh wind', 'a strong wind'];

const nav = {
  logo: <a href="#top">Skerry</a>,
  items: [
    { label: 'Your letter', href: '#letter' },
    { label: 'What it does', href: '#water' },
    { label: 'Voices', href: '#logbook' },
  ],
  actions: (
    <a className="pkm-pill" data-strong href="#letter">
      Find a day
    </a>
  ),
};

const features: Feature[] = [
  { picture: 'umbrella', title: 'Asks four forecasts', text: 'And tells you when they don’t agree.' },
  {
    picture: 'telescope',
    title: 'Looks round the corner',
    text: 'Behind the headland the sea is another sea.',
  },
  {
    picture: 'people',
    title: 'Tells the others',
    text: 'Your friends get the day, the place and what to bring.',
  },
  { picture: 'cup', title: 'Knows a harbour', text: 'With a free place, and somebody who is still cooking.' },
];

const voices: Testimonial[] = [
  {
    text: 'It wrote: Tuesday, six o’clock, bring the good knife. It was right about the knife.',
    name: 'Ida Holm',
    role: 'Sails alone',
    look: { hair: 'cap', wear: 'roll', cloth: 'lines' },
  },
  {
    text: 'I said I like it rough. Then I pulled the wind up and saw what I had said. Fourteen knots it is.',
    name: 'Marek Sol',
    role: 'Dentist',
    look: { hair: 'side', glasses: true, wear: 'open', cloth: 'ink' },
  },
  {
    text: 'Woken at five for dolphins. Would be woken again.',
    name: 'Efua Mensah',
    role: 'Teacher',
    look: { hair: 'scarf', wear: 'round', cloth: 'lines' },
  },
];

const links = [
  {
    title: 'Skerry',
    items: [
      { label: 'Your letter', href: '#letter' },
      { label: 'What it does', href: '#water' },
      { label: 'Voices', href: '#logbook' },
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

export type LandingSeaProps = {
  /** Keep what was changed. Throw when it didn’t work: the letter takes it back. */
  onSave: (setting: string, value: unknown) => void | Promise<void>;
};

/** A page that begins at the sea. The settings are a letter, and the wind in it is the wind on the water. */
export function LandingSea({ onSave }: LandingSeaProps) {
  const navRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState('Ada');
  const [knots, setKnots] = useState(14);
  const wind = winds[Math.min(4, Math.floor(knots / 5.7))];

  const sections: SettingsSection[] = [
    {
      id: 'sail',
      label: 'The sail',
      says: [
        'My name is ',
        {
          kind: 'text',
          id: 'name',
          label: 'Name',
          value: name,
          check: (value) => (value ? undefined : 'What should we shout over the water?'),
          onChange: async (value) => {
            await onSave('name', value);
            setName(value);
          },
        },
        '. I am happy in ',
        {
          kind: 'amount',
          id: 'wind',
          label: 'Wind',
          value: knots,
          min: 0,
          max: 28,
          unit: (count) => (count === 1 ? 'knot' : 'knots'),
          hum: (count) => count / 40,
          onPull: setKnots,
          onChange: async (value) => {
            await onSave('wind', value);
            setKnots(value);
          },
        },
        ` of wind, and call that ${wind}. I sail `,
        {
          kind: 'pick',
          id: 'crew',
          label: 'Crew',
          value: 'with two friends',
          options: ['alone', 'with one friend', 'with two friends', 'with the whole family'],
          onChange: (value) => onSave('crew', value),
        },
        '.',
      ],
    },
    {
      id: 'day',
      label: 'The day',
      says: [
        'We leave ',
        {
          kind: 'pick',
          id: 'when',
          label: 'Leaving',
          value: 'at first light',
          options: ['at first light', 'after breakfast', 'at noon', 'when the tide says so'],
          onChange: (value) => onSave('when', value),
        },
        ', and are back ',
        {
          kind: 'pick',
          id: 'home',
          label: 'Back',
          value: 'before dark',
          options: ['for lunch', 'before dark', 'some other day'],
          onChange: (value) => onSave('home', value),
        },
        '. ',
        {
          kind: 'flip',
          id: 'wake',
          label: 'Wake me for dolphins',
          value: true,
          on: 'Wake me',
          off: 'Don’t wake me',
          onChange: (next) => onSave('wake', next),
        },
        ' if there are dolphins.',
      ],
    },
    {
      id: 'box',
      label: 'The box',
      says: [
        'Remind us to bring ',
        {
          kind: 'some',
          id: 'bring',
          label: 'Bring',
          value: ['coffee', 'bread', 'a blanket'],
          options: ['coffee', 'bread', 'cheese', 'a blanket', 'the good knife', 'a book'],
          none: 'nothing at all',
          onChange: (texts) => onSave('bring', texts),
        },
        '.',
      ],
    },
  ];

  return (
    <LandingPage
      nav={nav}
      navRef={navRef}
      opening={
        <OpeningSea
          title={'Go where\nthe wind is kind'}
          text="Say once how you like to sail. Skerry finds the day for it."
          rough={Math.min(1, knots / 28)}
          behind={[navRef]}
          front={
            <LandingSection id="letter" layout="sheet">
              <SettingsPage
                heading="h2"
                title="Dear Skerry"
                text="Pull the wind, and look at the sea."
                sections={sections}
              />
            </LandingSection>
          }
        >
          <a className="pkm-pill" data-strong href="#letter">
            Write your letter
          </a>
          <a className="pkm-pill" href="#water">
            See what it does
          </a>
        </OpeningSea>
      }
      closing={
        <Closing
          title="The tide is at six"
          text="You have time for a coffee."
          name="Skerry"
          note="Skerry is made up, to show how it looks."
          links={links}
        >
          <a className="pkm-pill" data-strong href="#letter">
            Write your letter
          </a>
        </Closing>
      }
    >
      <LandingSection
        id="water"
        title="It reads the water, so you can look at it"
        text="Four quiet things it does while you find your shoes."
      >
        <FeatureGrid items={features} />
      </LandingSection>
      <LandingSection id="logbook" title="From the logbooks" text="Written with wet hands.">
        <Testimonials label="From the logbooks" items={voices} defaultIndex={1} />
      </LandingSection>
    </LandingPage>
  );
}
