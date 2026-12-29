import { BentoGrid, type BentoItem } from '../../sections/bento-grid/bento-grid';
import { CallLamp } from '../../sections/call-lamp/call-lamp';
import { FooterLine } from '../../sections/footer-line/footer-line';
import { LandingPage, LandingSection } from '../../sections/landing-page/landing-page';
import { LogoRow } from '../../sections/logo-row/logo-row';
import { OpeningGlass } from '../../sections/opening-glass/opening-glass';
import { Questions } from '../../sections/questions/questions';
import { Testimonials, type Testimonial } from '../../sections/testimonials/testimonials';
import { logos } from './marks';
import { People, Plant, Sun, Water } from './pictures';
import './landing-glass.css';

/* Everything that is said on this page. The company is made up: write your own words here. */

const nav = {
  logo: <a href="#top">Fern</a>,
  items: [
    { label: 'What we do', href: '#what' },
    { label: 'Who says so', href: '#voices' },
    { label: 'Questions', href: '#questions' },
  ],
  actions: (
    <a className="pkm-pill" data-strong href="#visit">
      Ask for a visit
    </a>
  ),
};

const tiles: [BentoItem, BentoItem, BentoItem, BentoItem] = [
  {
    title: 'It grows',
    text: 'We bring plants that like the place where they will stand. That is the whole secret.',
    children: <Plant />,
  },
  {
    title: 'We follow the light',
    text: 'First we sit in your office for one day, and draw where the sun goes.',
    children: <Sun />,
  },
  {
    title: 'It drinks when it wants to',
    text: 'Every pot has a tank under it. It is empty after three weeks, and we come after two.',
    children: <Water />,
  },
  {
    title: 'It is always the same three',
    text: 'Noor, Aldo and Ines. They have keys, and they know which one is afraid of the draught.',
    children: <People />,
  },
];

const voices: Testimonial[] = [
  {
    text: 'We used to buy a new one every spring, and never talk about the old one.',
    name: 'June Park',
    role: 'Runs the office at Halden',
    look: { hair: 'bob', wear: 'collar', cloth: 'lines' },
  },
  {
    text: 'The palm by the window is older than the company now. People say hello to it.',
    name: 'Theo Okafor',
    role: 'Sits next to it, at Mill & Son',
    look: { hair: 'short', beard: true, wear: 'roll', cloth: 'ink' },
  },
  {
    text: 'Ines told us to move one desk. She was right about the light, and about the desk.',
    name: 'Mara Lindt',
    role: 'Moved, at Tessel',
    look: { hair: 'bun', glasses: true, cloth: 'lines' },
  },
];

const questions = [
  { q: 'What happens when one dies?', a: 'We bring another one, and find out why. You pay for neither.' },
  { q: 'Do we have to do anything?', a: 'Open the blinds in the morning. We do the rest.' },
  {
    q: 'We have hardly any light',
    a: 'Some of them like that. If it is too dark even for those, we say so and go home.',
  },
];

const links = [
  { label: 'What we do', href: '#what' },
  { label: 'Who says so', href: '#voices' },
  { label: 'Questions', href: '#questions' },
  { label: 'Ask for a visit', href: '#visit' },
];

/**
 * A page around one light. It is behind ribbed glass at the top, then rolls along a line of logos, holds four tiles
 * together, hangs from the ceiling, and ends as a point on the last line.
 */
export function LandingGlass() {
  return (
    <LandingPage
      nav={nav}
      opening={
        <OpeningGlass
          title={'Your office\ncould breathe'}
          text="We bring the plants, and we keep them alive. You only have to sit next to them."
        >
          <a className="pkm-pill" data-strong href="#visit">
            Ask for a visit
          </a>
          <a className="pkm-pill" href="#what">
            What we do
          </a>
        </OpeningGlass>
      }
      closing={
        <FooterLine
          name="Fern"
          note="Fern is made up, to show how it looks. The plants are not."
          links={links}
        />
      }
    >
      <LandingSection id="who">
        <LogoRow items={logos} title="They have not lost a plant since" />
      </LandingSection>
      <LandingSection id="what" title="Nothing to remember">
        <BentoGrid items={tiles} />
      </LandingSection>
      <LandingSection id="voices" title="People who sit next to one">
        <Testimonials label="What people say" items={voices} defaultIndex={1} />
      </LandingSection>
      <LandingSection id="questions" title="Before you ask">
        <Questions items={questions} defaultOpen={[0]} />
      </LandingSection>
      <LandingSection id="visit">
        <CallLamp
          title="We could come on Thursday"
          text="It takes one day, and costs nothing. Noor brings cake."
        >
          <a className="pkm-pill" data-strong href="#visit">
            Ask for a visit
          </a>
        </CallLamp>
      </LandingSection>
    </LandingPage>
  );
}
