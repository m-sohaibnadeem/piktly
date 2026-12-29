import { useRef, useState } from 'react';
import {
  Checkout,
  type CheckoutItem,
  type CheckoutProps,
  type CheckoutWay,
} from '../../sections/checkout/checkout';
import { Closing } from '../../sections/closing/closing';
import { FeatureGrid, type Feature } from '../../sections/feature-grid/feature-grid';
import { LandingPage, LandingSection } from '../../sections/landing-page/landing-page';
import { OpeningTown } from '../../sections/opening-town/opening-town';
import { Questions, type Question, type QuestionsProps } from '../../sections/questions/questions';
import type { RooftopsHandle } from '../../backgrounds/rooftops/rooftops';
import { Testimonials, type Testimonial } from '../../sections/testimonials/testimonials';

/* Everything that is said on this page. The company is made up: write your own words here. */

const items: CheckoutItem[] = [
  { id: 'rye', name: 'Dark rye', note: 'Baked on Tuesday', price: 7.5, count: 1 },
  { id: 'bun', name: 'Cardamom bun', note: 'Still warm at eight', price: 3.2, count: 3 },
  { id: 'jam', name: 'Plum jam', note: 'From the tree behind', price: 6, count: 1 },
];

const ways: CheckoutWay[] = [
  { id: 'collect', name: 'I’ll collect it', note: 'Miller’s Lane 4', place: 'Miller’s Lane 4' },
  { id: 'bring', name: 'Bring it to me', note: 'By bike', price: 3.5, address: true },
];

const times = ['Tomorrow, 8:00', 'Tomorrow, 10:00', 'Saturday, 9:00'];

const nav = {
  logo: <a href="#top">Crumb & Son</a>,
  items: [
    { label: 'Order', href: '#order' },
    { label: 'The night', href: '#night' },
    { label: 'Voices', href: '#street' },
    { label: 'Questions', href: '#ask' },
  ],
  actions: (
    <a className="pkm-pill" data-strong href="#order">
      Order bread
    </a>
  ),
};

const features: Feature[] = [
  {
    picture: 'cup',
    title: 'Eleven: coffee',
    text: 'Ours, not yours. The oven takes an hour to wake up as well.',
  },
  { picture: 'people', title: 'One: four hands', text: 'Two people, one table, and the radio on low.' },
  {
    picture: 'calendar',
    title: 'Five: the list',
    text: 'Every loaf has a name on it before it leaves the oven.',
  },
  { picture: 'umbrella', title: 'Eight: the bike', text: 'It also comes when it rains.' },
];

const voices: Testimonial[] = [
  {
    text: 'My name was on the bag. I’m fifty-one, and I was very pleased about that.',
    name: 'Pia Holm',
    role: 'Canal St 12',
    look: { hair: 'bun', wear: 'round', cloth: 'lines' },
  },
  {
    text: 'I signed for three buns and arrived with two. The receipt is right, I’m not.',
    name: 'Gustav Brandt',
    role: 'Miller’s Lane 9',
    look: { hair: 'side', glasses: true, wear: 'open', cloth: 'ink' },
  },
  {
    text: 'It’s the only light on when I come home from the late shift. That is worth a rye.',
    name: 'Amara Osei',
    role: 'Nurse',
    look: { hair: 'curls', wear: 'roll', cloth: 'lines' },
  },
];

const questions: Question[] = [
  {
    q: 'Until when can I order for tomorrow?',
    a: 'Until midnight. After that the dough has made up its mind.',
  },
  {
    q: 'What if I oversleep?',
    a: 'We keep it until noon. Then it becomes somebody’s lunch, and you get your money back.',
  },
  {
    q: 'Is there anything without nuts?',
    a: 'The rye and the buns. But we work with nuts on the same table, so please ask us if it matters.',
  },
  { q: 'Where does the flour come from?', a: 'From the mill at Lowbridge, eleven kilometres up the canal.' },
];

const links = [
  {
    title: 'Crumb & Son',
    items: [
      { label: 'Order', href: '#order' },
      { label: 'The night', href: '#night' },
      { label: 'Voices', href: '#street' },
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
 * What only your server can do: take the money, know the codes, and answer. Put the card field of your
 * payment provider in `card`.
 */
export type LandingTownProps = Pick<CheckoutProps, 'onPay' | 'onCode' | 'card'> &
  Pick<QuestionsProps, 'onAsk'>;

/** A page that begins in a town in the evening. When somebody has paid, one more house lights up. */
export function LandingTown({ onPay, onCode, card, onAsk }: LandingTownProps) {
  const navRef = useRef<HTMLDivElement>(null);
  const town = useRef<RooftopsHandle>(null);
  const [paid, setPaid] = useState(0);

  /* A light goes on for them, once the money is really there. */
  const pay: CheckoutProps['onPay'] = async (order) => {
    const receipt = await onPay(order);
    setPaid((count) => count + 1);
    setTimeout(() => town.current?.visit(), 1500);
    return receipt;
  };

  return (
    <LandingPage
      nav={nav}
      navRef={navRef}
      opening={
        <OpeningTown
          title={'Somebody is\nalready up'}
          text="We bake while the street sleeps. Tell us by midnight, and it’s warm at eight."
          ref={town}
          lights={Math.min(1, 0.34 + paid * 0.12)}
          behind={[navRef]}
          front={
            <LandingSection id="order">
              <Checkout
                heading={2}
                words={{ title: 'For tomorrow' }}
                shop="Crumb & Son"
                items={items}
                ways={ways}
                times={times}
                card={card}
                onCode={onCode}
                onPay={pay}
              />
            </LandingSection>
          }
        >
          <a className="pkm-pill" data-strong href="#order">
            Order for tomorrow
          </a>
          <a className="pkm-pill" href="#night">
            How the night goes
          </a>
        </OpeningTown>
      }
      closing={
        <Closing
          title="The oven is on"
          text="You can go to bed."
          name="Crumb & Son"
          note="The bakery is made up, to show how it looks."
          links={links}
        >
          <a className="pkm-pill" data-strong href="#order">
            Order for tomorrow
          </a>
        </Closing>
      }
    >
      <LandingSection
        id="night"
        title="What happens while you sleep"
        text="Four things, always in this order."
      >
        <FeatureGrid items={features} />
      </LandingSection>
      <LandingSection id="street" title="From the street" text="You can ask any of them.">
        <Testimonials label="From the street" items={voices} defaultIndex={1} />
      </LandingSection>
      <LandingSection id="ask" title="Before you ask at the counter" layout="slim">
        <Questions items={questions} onAsk={onAsk} />
      </LandingSection>
    </LandingPage>
  );
}
