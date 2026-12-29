import { useRef, useState } from 'react';
import {
  AudioPlayer,
  type AudioPlayerHandle,
  type AudioPlayerProps,
  type Chapter,
} from '../../components/audio-player/audio-player';
import { Changelog } from '../../sections/changelog/changelog';
import { Closing } from '../../sections/closing/closing';
import { FeatureGrid, type Feature } from '../../sections/feature-grid/feature-grid';
import { LandingPage, LandingSection } from '../../sections/landing-page/landing-page';
import { OpeningWood } from '../../sections/opening-wood/opening-wood';
import { Questions, type Question } from '../../sections/questions/questions';
import { Testimonials, type Testimonial } from '../../sections/testimonials/testimonials';
import { releases } from './releases';

/* Everything that is said on this page. The company is made up: write your own words here. */

const chapters: Chapter[] = [
  { at: 0, name: 'Walking in' },
  { at: 11.5, name: 'An owl asks', note: 'About forty metres off' },
  { at: 24.3, name: 'Another one answers', note: 'It took her two nights' },
  { at: 37, name: 'Nothing at all', note: 'Our favourite part' },
  { at: 47.2, name: 'Rain, and home' },
];

const nav = {
  logo: <a href="#top">Hush</a>,
  items: [
    { label: 'Listen', href: '#listen' },
    { label: 'How it’s made', href: '#made' },
    { label: 'What’s new', href: '#grown' },
    { label: 'Questions', href: '#ask' },
  ],
  actions: (
    <a className="pkm-pill" data-strong href="#listen">
      Listen
    </a>
  ),
};

const features: Feature[] = [
  { picture: 'cup', title: 'A flask of tea', text: 'Opened before we begin. You would hear it.' },
  {
    picture: 'umbrella',
    title: 'Any weather',
    text: 'Rain is the most asked for. Wind comes second, and hail has one fan.',
  },
  { picture: 'people', title: 'Two people', text: 'One listens, one keeps the other from falling asleep.' },
  {
    picture: 'calendar',
    title: 'Every second Friday',
    text: 'Unless something is nesting in the microphone.',
  },
];

const voices: Testimonial[] = [
  {
    text: 'I have never heard the end of one. I give it five stars.',
    name: 'Noor Haddad',
    role: 'Works nights',
    look: { hair: 'scarf', cloth: 'lines' },
  },
  {
    text: 'My cat sits in front of the speaker and has questions.',
    name: 'Ivo Marek',
    role: 'Second floor',
    look: { hair: 'side', beard: true, wear: 'roll', cloth: 'ink' },
  },
  {
    text: 'At 37 seconds nothing happens. I play it to people who say they’re fine.',
    name: 'Lena Voss',
    role: 'Teacher',
    look: { hair: 'bob', glasses: true, wear: 'collar', cloth: 'lines' },
  },
];

const questions: Question[] = [
  { q: 'Does really nobody talk?', a: 'Somebody says “sorry” in episode 4. We left it in.' },
  { q: 'Can I use it to fall asleep?', a: 'Most people do. We try not to take it personally.' },
  {
    q: 'Where is the wood?',
    a: 'We don’t say. The owls were there first, and they’d like it to stay that way.',
  },
  {
    q: 'Can I come along?',
    a: 'If you can sit still for an hour. We test that, and most of us failed the first time.',
  },
];

const links = [
  {
    title: 'Hush',
    items: [
      { label: 'Listen', href: '#listen' },
      { label: 'How it’s made', href: '#made' },
      { label: 'What’s new', href: '#grown' },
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

/** Your recording. `peaksOf(src)` works out the `peaks`: do it once, and keep them. */
export type LandingWoodProps = Pick<AudioPlayerProps, 'src' | 'peaks' | 'duration'>;

/** A page that begins in a wood at night. While something plays, the fireflies come to listen. */
export function LandingWood(recording: LandingWoodProps) {
  const navRef = useRef<HTMLDivElement>(null);
  const player = useRef<AudioPlayerHandle>(null);
  const [playing, setPlaying] = useState(false);

  return (
    <LandingPage
      nav={nav}
      navRef={navRef}
      opening={
        <OpeningWood
          title={'Nobody\ntalks'}
          text="A podcast from a wood at night. One hour, two microphones, and whoever happens to be there."
          wind={0.35}
          gather={playing}
          sound={() => player.current?.level() ?? 0}
          behind={[navRef]}
          front={
            <LandingSection id="listen">
              <AudioPlayer
                ref={player}
                {...recording}
                title="Two owls, one of them late"
                by="Episode 12, recorded in November"
                chapters={chapters}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnd={() => setPlaying(false)}
              />
            </LandingSection>
          }
        />
      }
      closing={
        <Closing
          title="Go to bed"
          text="We’ll stay up."
          name="Hush"
          note="The podcast is made up, to show how it looks. So are the owls."
          links={links}
        >
          <a className="pkm-pill" data-strong href="#listen">
            One more
          </a>
        </Closing>
      }
    >
      <LandingSection
        id="made"
        title="We go out, sit down and wait"
        text="That is nearly all there is to it."
      >
        <FeatureGrid items={features} />
      </LandingSection>
      <LandingSection id="grown">
        <Changelog
          title="What has grown"
          text="Every ring is something that we changed. The wider it is, the more there was."
          releases={releases}
          first={5}
          heading={2}
        />
      </LandingSection>
      <LandingSection id="heard" title="From people who stayed awake" text="There are not many.">
        <Testimonials label="From people who stayed awake" items={voices} defaultIndex={1} />
      </LandingSection>
      <LandingSection id="ask" title="Asked in a whisper" layout="slim">
        <Questions items={questions} />
      </LandingSection>
    </LandingPage>
  );
}
