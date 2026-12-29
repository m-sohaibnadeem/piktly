import { useRef } from 'react';
import { ComparePlans, type ComparePlansProps } from '../../sections/compare-plans/compare-plans';
import { Contact, type ContactProps } from '../../sections/contact/contact';
import { FooterWritten } from '../../sections/footer-written/footer-written';
import { HowItWorks, type HowStep } from '../../sections/how-it-works/how-it-works';
import type { KnitHandle } from '../../backgrounds/knit/knit';
import { LandingPage, LandingSection } from '../../sections/landing-page/landing-page';
import { OpeningKnit } from '../../sections/opening-knit/opening-knit';
import { Questions, type Question } from '../../sections/questions/questions';

/* Everything that is said on this page. The company is made up: write your own words here. */

const nav = {
  logo: <a href="#top">Ravel</a>,
  items: [
    { label: 'How it goes', href: '#how' },
    { label: 'Prices', href: '#prices' },
    { label: 'Questions', href: '#ask' },
  ],
  actions: (
    <a className="pkm-pill" data-strong href="#write">
      Send us one
    </a>
  ),
};

const steps: HowStep[] = [
  {
    picture: 'parcel',
    title: 'You send it',
    text: 'We send you a bag. Put it in, holes and all, and give it to the post.',
  },
  {
    picture: 'needle',
    title: 'We mend it',
    text: 'By hand, with wool in the colour that you choose. It takes about a week.',
  },
  {
    picture: 'jumper',
    title: 'You wear it',
    text: 'And if it goes again in the same place, we do it again for nothing.',
  },
];

const plans: ComparePlansProps['plans'] = [
  { name: 'Now and then', price: 0, per: 'and 14 for each piece' },
  { name: 'Wardrobe', price: 9, per: 'a month' },
  { name: 'Household', price: 24, per: 'a month' },
];

const rows: ComparePlansProps['rows'] = [
  { label: 'Wool in your colour', values: [true, true, true] },
  { label: 'Free post both ways', values: [true, true, true] },
  { label: 'Guarantee', values: ['a year', 'a year', 'a year'] },
  { label: 'Pieces a month', values: [1, 3, 10] },
  { label: 'Back within', values: ['Two weeks', 'One week', 'Three days'] },
  { label: 'Socks', note: 'By the pair', values: [false, true, true] },
  { label: 'Zips and linings', values: [false, true, true] },
  { label: 'Everyone at home', note: 'Up to six people', values: [false, false, true] },
  { label: 'We fetch it from your door', values: [false, false, true] },
];

const ways: ContactProps['ways'] = [
  { label: 'By email', text: 'nora@ravel.example', href: 'mailto:nora@ravel.example' },
  { label: 'By phone', text: '020 555 0142', href: 'tel:+442055550142' },
  { label: 'In person', text: 'Weavers Yard 4, ring twice' },
];

const questions: Question[] = [
  {
    q: 'Will you see that it was mended?',
    a: 'If you like. We can match the wool so that nobody finds it, or take one that you are proud of.',
  },
  {
    q: 'Is it too far gone?',
    a: 'Probably not. We once had a sleeve with no jumper, and it is a jumper now.',
  },
  {
    q: 'Can you do something about the moths?',
    a: 'We have asked them. They speak highly of your cashmere.',
  },
  { q: 'My grandmother knitted it. Will you be careful?', a: 'Yes. Ours are watching.' },
];

const links = [
  {
    title: 'Ravel',
    items: [
      { label: 'How it goes', href: '#how' },
      { label: 'Prices', href: '#prices' },
      { label: 'Questions', href: '#ask' },
    ],
  },
  {
    title: 'Help',
    items: [
      { label: 'Write to us', href: '#write' },
      { label: 'Washing wool', href: '#top' },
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

export type LandingKnitProps = {
  /** Somebody has written to you. When it throws, the letter comes back. */
  onSend: ContactProps['onSend'];
};

/** A page on wool, for people who mend jumpers. Press it at the top, and see what they do. */
export function LandingKnit({ onSend }: LandingKnitProps) {
  const wool = useRef<KnitHandle>(null);

  return (
    <LandingPage
      nav={nav}
      opening={
        <OpeningKnit
          ref={wool}
          title={'Things that last\nare mended'}
          text="Send us the jumper with the hole. It comes back with a story on its elbow."
        >
          <a className="pkm-pill" data-strong href="#write">
            Send us one
          </a>
          <button
            type="button"
            className="pkm-pill"
            onClick={() => {
              /* Somewhere at the side, where nothing is written. */
              const side = Math.random() < 0.5 ? 0.14 : 0.86;
              const x = window.innerWidth * (window.innerWidth < 700 ? 0.3 + Math.random() * 0.4 : side);
              const y = window.innerHeight * (window.innerWidth < 700 ? 0.84 : 0.3 + Math.random() * 0.45);
              wool.current?.tear({ x, y });
            }}
          >
            Make a hole
          </button>
        </OpeningKnit>
      }
      closing={
        <FooterWritten
          name="ravel"
          links={links}
          note="The company is made up, to show how it looks. So is Nora."
        />
      }
    >
      <LandingSection id="how">
        <HowItWorks
          title="Mended in three stitches"
          text="You need nothing but a jumper with a hole in it."
          steps={steps}
        >
          <a href="#write">Send us one</a>
        </HowItWorks>
      </LandingSection>
      <LandingSection id="prices">
        <ComparePlans
          title="How much do you wear out"
          text="All three are mended by the same six hands."
          plans={plans}
          rows={rows}
          action={(plan) => (
            <a className="pkm-pill" data-strong href="#write">
              Take {plan.name}
            </a>
          )}
        />
      </LandingSection>
      <LandingSection id="ask" title="Before you put it in the bag" layout="slim">
        <Questions items={questions} />
      </LandingSection>
      <LandingSection id="write">
        <Contact
          title="Tell us where the hole is"
          text="Nora reads everything that comes in, and she has seen worse."
          topics={['Something to mend', 'An order', 'Something else']}
          ways={ways}
          note="We answer by tomorrow evening."
          sent={{ title: 'On its way', text: 'Nora writes back by tomorrow evening.' }}
          onSend={onSend}
        />
      </LandingSection>
    </LandingPage>
  );
}
