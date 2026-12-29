import { AIChat, type AIChatProps } from '../../sections/ai-chat/ai-chat';
import { Closing } from '../../sections/closing/closing';
import { FeatureGrid, type Feature } from '../../sections/feature-grid/feature-grid';
import { LandingPage, LandingSection } from '../../sections/landing-page/landing-page';
import { Testimonials, type Testimonial } from '../../sections/testimonials/testimonials';
import './landing-rain.css';

/* Everything that is said on this page. The company is made up: write your own words here. */

const ideas = [
  'What can I do on a rainy Sunday?',
  'What should I cook tonight?',
  'Why does rain smell so good?',
];

const nav = {
  logo: <a href="#top">Brolly</a>,
  items: [
    { label: 'What it does', href: '#does' },
    { label: 'What people say', href: '#said' },
  ],
  actions: (
    <a className="pkm-pill" data-strong href="#top">
      Ask something
    </a>
  ),
};

const features: Feature[] = [
  {
    picture: 'pencil',
    title: 'It shows its work',
    text: 'Every step is there while it happens, and folds away when it is done.',
  },
  {
    picture: 'page',
    title: 'It says where from',
    text: 'Press a number and read the page that it has read.',
  },
  {
    picture: 'umbrella',
    title: 'It stops when you say so',
    text: 'One press, at any moment. What it has written stays.',
  },
  { picture: 'again', title: 'It forgets', text: 'Begin a new conversation, and the old one is gone.' },
];

const voices: Testimonial[] = [
  {
    text: 'I asked it for a rainy Sunday, and it gave me one.',
    name: 'Tomas Reik',
    role: 'Postman',
    look: { hair: 'cap', moustache: true, wear: 'collar', cloth: 'ink' },
  },
  {
    text: 'It told me that it did not know. No machine had ever done that to me.',
    name: 'Amara Osei',
    role: 'Nurse',
    look: { hair: 'scarf', wear: 'round', cloth: 'lines' },
  },
  {
    text: 'My father is eighty-one and asks it about the tides. They get along.',
    name: 'Lena Fisk',
    role: 'Fisherwoman',
    look: { hair: 'long', wear: 'roll', cloth: 'lines' },
  },
  {
    text: 'Short answers, and a page to check them. That is all I have ever wanted from anybody.',
    name: 'Paul Verdier',
    role: 'Judge',
    look: { hair: 'side', glasses: true, wear: 'open', cloth: 'ink' },
  },
  {
    text: 'I only came for the soup.',
    name: 'Noor Haddad',
    role: 'Student',
    look: { hair: 'tail', wear: 'hood' },
  },
];

const links = [
  {
    title: 'Brolly',
    items: [
      { label: 'What it does', href: '#does' },
      { label: 'What people say', href: '#said' },
      { label: 'Ask something', href: '#top' },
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

/** What only your server can do: answer. */
export type LandingRainProps = Pick<AIChatProps, 'ask' | 'models' | 'onFeedback'>;

/** A page that begins with your own assistant, in the rain. */
export function LandingRain({ ask, models, onFeedback }: LandingRainProps) {
  return (
    <LandingPage
      nav={nav}
      opening={
        <AIChat
          heading={1}
          title="Ask, and stay dry"
          text="Brolly keeps the small things off you. Try it, you don’t need an account."
          words={{ first: 'What is on your mind?' }}
          ideas={ideas}
          ask={ask}
          models={models}
          onFeedback={onFeedback}
        />
      }
      closing={
        <Closing
          title="It will rain again"
          text="Keep Brolly by the door. It weighs nothing."
          name="Brolly"
          note="Brolly and these people are made up, to show how it looks."
          links={links}
        >
          <a className="pkm-pill" data-strong href="#top">
            Ask something
          </a>
        </Closing>
      }
    >
      <LandingSection
        id="does"
        title="It thinks where you can see it"
        text="Four promises, and all of them are true in the box above."
      >
        <FeatureGrid items={features} />
      </LandingSection>
      <LandingSection id="said" title="People who got home dry">
        <Testimonials label="People who got home dry" items={voices} defaultIndex={2} />
      </LandingSection>
    </LandingPage>
  );
}
