import { useRef } from 'react';
import { Closing } from '../../sections/closing/closing';
import { FeatureGrid, type Feature } from '../../sections/feature-grid/feature-grid';
import { LandingPage, LandingSection } from '../../sections/landing-page/landing-page';
import { NumbersRow, type NumberItem } from '../../sections/numbers-row/numbers-row';
import { Opening } from '../../components/opening/opening';
import { Questions, type Question } from '../../sections/questions/questions';
import { Sand, type Stone } from '../../backgrounds/sand/sand';
import { Testimonials, type Testimonial } from '../../sections/testimonials/testimonials';
import './landing-sand.css';

/* Everything that is said on this page. The company is made up: write your own words here. */

/* Where stones may lie. Where there is no room for one, there is none. */
const stones: Stone[] = [
  { x: 0.12, y: 0.1, size: 118, turn: -18 },
  { x: 0.19, y: 0.125, size: 58, turn: 24 },
  { x: 0.89, y: 0.055, size: 86, turn: 34 },
  { x: 0.8, y: 0.22, size: 104, turn: 12 },
  { x: 0.3, y: 0.24, size: 62, turn: -30 },
  { x: 0.93, y: 0.36, size: 74, turn: 70 },
  { x: 0.06, y: 0.42, size: 92, turn: 60 },
  { x: 0.7, y: 0.5, size: 90, turn: -12 },
  { x: 0.22, y: 0.52, size: 54, turn: 20 },
  { x: 0.91, y: 0.62, size: 110, turn: 20 },
  { x: 0.8, y: 0.74, size: 96, turn: -22 },
  { x: 0.87, y: 0.79, size: 50, turn: 40 },
  { x: 0.13, y: 0.86, size: 108, turn: 14 },
  { x: 0.86, y: 0.9, size: 78, turn: -40 },
];

const nav = {
  logo: <a href="#top">Linger</a>,
  items: [
    { label: 'The house', href: '#house' },
    { label: 'Guest book', href: '#guests' },
    { label: 'Questions', href: '#ask' },
  ],
  actions: (
    <a className="pkm-pill" data-strong href="#ask">
      Stay a while
    </a>
  ),
};

const numbers: NumberItem[] = [
  { value: 6, label: 'rooms, all of them quiet' },
  { value: 1, label: 'garden, raked every morning' },
  { value: 0, label: 'things you have to see' },
];

const features: Feature[] = [
  { picture: 'cup', title: 'Tea at four', text: 'It is ready then, and it stays warm until you come.' },
  { picture: 'telescope', title: 'A dark sky', text: 'The nearest street light is eleven kilometres away.' },
  { picture: 'umbrella', title: 'A roof to sit under', text: 'So that you can stay outside when it rains.' },
  {
    picture: 'calendar',
    title: 'No plan',
    text: 'We have written down what happens tomorrow. The page is empty.',
  },
];

const voices: Testimonial[] = [
  {
    text: 'I had brought four books. I read a wall.',
    name: 'Noor Haddad',
    role: 'Stayed three nights',
    look: { hair: 'scarf', cloth: 'lines' },
  },
  {
    text: 'On the second day I stopped asking what time it was.',
    name: 'Ivo Marek',
    role: 'Stayed a week',
    look: { hair: 'side', beard: true, wear: 'roll', cloth: 'ink' },
  },
  {
    text: 'I walked through the garden by mistake. An hour later you could not see it.',
    name: 'Lena Voss',
    role: 'Stayed two nights',
    look: { hair: 'bob', glasses: true, wear: 'collar', cloth: 'lines' },
  },
];

const questions: Question[] = [
  { q: 'Is there a signal?', a: 'By the gate, if you hold on to it.' },
  { q: 'What do people do all day?', a: 'We have looked into this and could not find out.' },
  { q: 'May I walk on the sand?', a: 'Yes. That is what the rake is for.' },
];

const links = [
  {
    title: 'Linger',
    items: [
      { label: 'The house', href: '#house' },
      { label: 'Guest book', href: '#guests' },
      { label: 'Questions', href: '#ask' },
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

/**
 * One bed of sand from top to bottom. The full stop falls into it, and rakes around every section when you
 * come to it.
 */
export function LandingSand() {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);

  return (
    <LandingPage
      nav={nav}
      ground={(page) => (
        <Sand
          long
          from={stop}
          around={[words, more]}
          stones={stones}
          fade={0}
          part={0}
          className="pkm-land-sand"
        >
          {page}
        </Sand>
      )}
      opening={
        <Opening
          title={'Nothing here\nis in a hurry'}
          text="A house with six rooms, one garden and no programme."
          stop={stop}
          words={words}
          more={more}
        >
          <a className="pkm-pill" data-strong href="#ask">
            Stay a while
          </a>
          <a className="pkm-pill" href="#house">
            See the house
          </a>
        </Opening>
      }
      closing={
        <Closing
          title="We’ll leave the light on"
          text="Come whenever you get here."
          name="Linger"
          note="The house is made up, to show how it looks."
          links={links}
          bare
        >
          <a className="pkm-pill" data-strong href="#ask">
            Ask us something
          </a>
        </Closing>
      }
    >
      <LandingSection id="numbers">
        <NumbersRow items={numbers} />
      </LandingSection>
      <LandingSection
        id="house"
        title="What there is"
        text="It is not much, and we have been working on that."
      >
        <FeatureGrid items={features} />
      </LandingSection>
      <LandingSection id="guests" title="From the guest book" text="Most people write that they’ll be back.">
        <Testimonials label="From the guest book" items={voices} defaultIndex={1} />
      </LandingSection>
      <LandingSection id="ask" title="You may ask" layout="slim">
        <Questions items={questions} />
      </LandingSection>
    </LandingPage>
  );
}
