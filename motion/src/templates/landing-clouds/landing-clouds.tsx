import { CallTicket } from '../../sections/call-ticket/call-ticket';
import { FeatureGrid, type Feature } from '../../sections/feature-grid/feature-grid';
import { FooterDots } from '../../sections/footer-dots/footer-dots';
import { LandingPage, LandingSection } from '../../sections/landing-page/landing-page';
import { NumbersRow, type NumberItem } from '../../sections/numbers-row/numbers-row';
import { OpeningClouds } from '../../sections/opening-clouds/opening-clouds';
import { Testimonials, type Testimonial } from '../../sections/testimonials/testimonials';
import './landing-clouds.css';

/* Everything that is said on this page. The company is made up: write your own words here. */

const nav = {
  logo: <a href="#top">Pigeon</a>,
  items: [
    { label: 'How it goes', href: '#how' },
    { label: 'Letters to us', href: '#letters' },
    { label: 'Three cards', href: '#ticket' },
  ],
  actions: (
    <a className="pkm-pill" data-strong href="#ticket">
      Send a card
    </a>
  ),
};

const features: Feature[] = [
  {
    picture: 'camera',
    title: 'You take the picture',
    text: 'With the phone you have. It does not have to be a good one.',
  },
  {
    picture: 'postcard',
    title: 'We print it in dots',
    text: 'Two inks on thick paper, the way it was done for a hundred years.',
  },
  {
    picture: 'plane',
    title: 'It goes by post',
    text: 'With a stamp on it. We lick them ourselves, and take turns.',
  },
  {
    picture: 'fridge',
    title: 'It stays on the fridge',
    text: 'For four years, as far as we know. Nobody scrolls past a fridge.',
  },
];

const numbers: NumberItem[] = [
  { value: 48210, label: 'cards on their way or already there' },
  { value: 61, label: 'countries with a letter box' },
  { value: 2, label: 'inks, blue and orange' },
];

const voices: Testimonial[] = [
  {
    text: 'My grandmother has the picture of the goat over her bed now. I sent it as a joke.',
    name: 'Theo Okafor',
    role: 'Sends one a month',
    look: { hair: 'short', beard: true, wear: 'roll', cloth: 'ink' },
  },
  {
    text: 'It took nine days to come four streets, and it was the best thing that happened that week.',
    name: 'June Park',
    role: 'Gets one a month',
    look: { hair: 'bob', wear: 'collar', cloth: 'lines' },
  },
  {
    text: 'The postman reads them first. He says that I should call my brother.',
    name: 'Mara Lindt',
    role: 'Has a brother',
    look: { hair: 'bun', glasses: true, cloth: 'lines' },
  },
];

const links = [
  {
    title: 'Pigeon',
    items: [
      { label: 'How it goes', href: '#how' },
      { label: 'Letters to us', href: '#letters' },
      { label: 'Three cards', href: '#ticket' },
    ],
  },
  {
    title: 'Help',
    items: [
      { label: 'Where is my card?', href: '#top' },
      { label: 'Write to us', href: '#top' },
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
 * A page that is printed. It begins under a sky made of dots in two inks, has a ticket to tear off, and ends in its own
 * name, made of the same dots.
 */
export function LandingClouds() {
  return (
    <LandingPage
      nav={nav}
      opening={
        <OpeningClouds
          title={'Somebody still\nreads their post'}
          text="Send us a picture. We print it on a real card, and it lands on a real doormat."
        >
          <a className="pkm-pill" data-strong href="#ticket">
            Send a card
          </a>
          <a className="pkm-pill" href="#how">
            How it goes
          </a>
        </OpeningClouds>
      }
      closing={
        <FooterDots
          name="Pigeon"
          note="Pigeon is made up, to show how it looks. The post is real."
          links={links}
        />
      }
    >
      <LandingSection id="how" title="Four steps, and one of them is a stamp">
        <FeatureGrid items={features} />
      </LandingSection>
      <LandingSection id="numbers">
        <NumbersRow items={numbers} />
      </LandingSection>
      <LandingSection
        id="letters"
        title="Letters to us"
        text="All of them came by post, so this took a while."
      >
        <Testimonials label="Letters to us" items={voices} defaultIndex={1} />
      </LandingSection>
      <LandingSection id="ticket">
        <CallTicket
          title="The first three are on us"
          text="Tear off the end, and use it whenever you like. It is good until spring."
          kind="Free"
          worth="3 cards"
          code="PIGEON-3"
        />
      </LandingSection>
    </LandingPage>
  );
}
