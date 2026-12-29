import { Closing } from '../../sections/closing/closing';
import { FeatureGrid, type Feature } from '../../sections/feature-grid/feature-grid';
import { Hero } from '../../sections/hero/hero';
import { LandingPage, LandingSection } from '../../sections/landing-page/landing-page';
import { Pricing, type Plan, type PricingProps } from '../../sections/pricing/pricing';

/* Everything that is said on this page. The company is made up: write your own words here. */

const plans: Plan[] = [
  {
    id: 'solo',
    name: 'Solo',
    note: 'For yourself',
    price: 12,
    features: ['One calendar', 'Unlimited bookings'],
  },
  {
    id: 'team',
    name: 'Team',
    note: 'For working together',
    price: 9,
    people: { min: 2, max: 50 },
    features: ['A calendar for each person', 'Roles', 'Reports'],
  },
];

const nav = {
  logo: <a href="#top">Otter</a>,
  items: [
    { label: 'What it does', href: '#what' },
    { label: 'Prices', href: '#price' },
  ],
  actions: (
    <a className="pkm-pill" data-strong href="#price">
      Start free
    </a>
  ),
};

const features: Feature[] = [
  {
    picture: 'calendar',
    title: 'One calendar',
    text: 'Every booking on one page. Two people can’t take the same hour.',
  },
  {
    picture: 'people',
    title: 'Who came',
    text: 'What they like, when they were here last, and what you promised.',
  },
  {
    picture: 'plane',
    title: 'Kind reminders',
    text: 'One message the day before. Fewer empty chairs on Saturday.',
  },
  { picture: 'shop', title: 'Open at night', text: 'Your page takes orders, even when the door is closed.' },
  {
    picture: 'parcel',
    title: 'Ready to send',
    text: 'Each order says what goes in, and who is waiting for it.',
  },
  { picture: 'cup', title: 'Home by six', text: 'The day adds itself up while the kettle boils.' },
];

const links = [
  {
    title: 'Otter',
    items: [
      { label: 'What it does', href: '#what' },
      { label: 'Prices', href: '#price' },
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

export type LandingSunriseProps = {
  /** Somebody chose a plan. Resolve when it worked, throw when it didn’t. */
  onChoose: PricingProps['onChoose'];
};

/** A page that begins with a sunrise. */
export function LandingSunrise({ onChoose }: LandingSunriseProps) {
  return (
    <LandingPage
      nav={nav}
      opening={
        <Hero
          title="The calm way to run a small shop"
          text="Bookings, orders and people in one place. Set up in an afternoon."
          note="Free for one person, for as long as you like."
        >
          <a className="pkm-pill" data-strong href="#price">
            Start free
          </a>
          <a className="pkm-pill" href="#what">
            What it does
          </a>
        </Hero>
      }
      closing={
        <Closing
          title="Your first booking could be today"
          text="Set it up in an afternoon. Leave whenever you like, and take everything with you."
          name="Otter"
          note="Otter is made up, to show how it looks."
          links={links}
        >
          <a className="pkm-pill" data-strong href="#price">
            Start free
          </a>
        </Closing>
      }
    >
      <LandingSection
        id="what"
        title="Less to look after"
        text="Everything a small shop needs, and nothing that needs a manual."
      >
        <FeatureGrid items={features} />
      </LandingSection>
      <LandingSection
        id="price"
        title="Pay when it pays for itself"
        text="Change or leave with one click."
        layout="beside"
      >
        <Pricing plans={plans} defaultPlan="team" onChoose={onChoose} />
      </LandingSection>
    </LandingPage>
  );
}
