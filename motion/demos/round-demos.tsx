import { useState, type ReactNode } from 'react';
import { ComparePlans } from '../src/sections/compare-plans/compare-plans';
import { Contact } from '../src/sections/contact/contact';
import { EmptyState } from '../src/components/empty-state/empty-state';
import { ErrorPage } from '../src/sections/error-page/error-page';
import { HowItWorks } from '../src/sections/how-it-works/how-it-works';
import { Knit } from '../src/backgrounds/knit/knit';
import { LandingKnit } from '../src/templates/landing-knit/landing-knit';
import { Maze } from '../src/components/maze/maze';
import { NotFound } from '../src/sections/not-found/not-found';
import { Onboarding } from '../src/sections/onboarding/onboarding';
import { OpeningKnit } from '../src/sections/opening-knit/opening-knit';
import { PaperPlane } from '../src/components/paper-plane/paper-plane';
import { TryAgain } from '../src/components/try-again/try-again';
import { OneLine, type PictureName } from '../src/components/one-line/one-line';

/** The demos of round eleven. */
const piece = (what: ReactNode, wide = 1080) => (
  <main
    className="full block piece"
    style={{
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr)',
      alignContent: 'center',
      minHeight: 620,
      padding: '76px 20px 40px',
    }}
  >
    <div style={{ width: `min(${wide}px, 100%)`, margin: '0 auto' }}>{what}</div>
  </main>
);

export function OneLineDemo() {
  return piece(
    <div style={{ display: 'grid', gap: 56 }}>
      {[
        ['cup', 'pencil', 'letter', 'van', 'house'],
        ['key', 'bicycle', 'tree', 'boat', 'heart'],
      ].map((row) => (
        <OneLine
          key={row[0]}
          pictures={row as PictureName[]}
          labels={row}
          defaultAt={row[0] === 'cup' ? 2.4 : 3}
        />
      ))}
    </div>,
  );
}
export function HowDemo() {
  return piece(
    <HowItWorks
      title="Mended in three stitches"
      text="You need nothing but a jumper with a hole in it."
      steps={[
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
      ]}
    >
      <a href="#how-it-works">Send us one</a>
    </HowItWorks>,
  );
}

export function ComparePlansDemo() {
  return piece(
    <ComparePlans
      title="How much will you wear out"
      text="All three are mended by the same six hands."
      plans={[
        { name: 'Now and then', price: 0, per: 'and 14 for each piece' },
        { name: 'Wardrobe', price: 9, per: 'a month' },
        { name: 'Household', price: 24, per: 'a month' },
      ]}
      rows={[
        { label: 'Wool in your colour', values: [true, true, true] },
        { label: 'Free post both ways', values: [true, true, true] },
        { label: 'Guarantee', values: ['a year', 'a year', 'a year'] },
        { label: 'Pieces a month', values: [1, 3, 10] },
        { label: 'Back within', values: ['Two weeks', 'One week', 'Three days'] },
        { label: 'Socks', note: 'By the pair', values: [false, true, true] },
        { label: 'Zips and linings', values: [false, true, true] },
        { label: 'Everyone at home', note: 'Up to six people', values: [false, false, true] },
        { label: 'We fetch it from your door', values: [false, false, true] },
      ]}
      action={(plan) => (
        <a className="pkm-pill" data-strong href="#compare-plans">
          Take {plan.name}
        </a>
      )}
    />,
    960,
  );
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export function ContactDemo() {
  return piece(
    <Contact
      title="Tell us where the hole is"
      text="Nora reads everything that comes in, and she has seen worse."
      topics={['Something to mend', 'An order', 'Something else']}
      ways={[
        { label: 'By email', text: 'nora@ravel.example', href: 'mailto:nora@ravel.example' },
        { label: 'By phone', text: '020 555 0142', href: 'tel:+442055550142' },
        { label: 'In person', text: 'Weavers Yard 4, ring twice' },
      ]}
      note="We answer by tomorrow evening."
      sent={{ title: 'On its way', text: 'Nora writes back by tomorrow evening.' }}
      onSend={async ({ message }) => {
        await wait(3600);
        if (/fail/i.test(message))
          throw new Error('The wind was against it. Nothing is lost: send it once more.');
      }}
    />,
  );
}
export function PaperPlaneDemo() {
  const [state, set] = useState<'here' | 'away' | 'sent'>('here');
  const go = async (back: boolean) => {
    set('away');
    await wait(3200);
    set(back ? 'here' : 'sent');
  };
  return piece(
    <PaperPlane
      state={state}
      after={
        <div style={{ display: 'grid', justifyItems: 'center', gap: 20 }}>
          <i
            data-land
            style={{
              width: 11,
              height: 11,
              borderRadius: '50%',
              background: 'var(--pk-glow, light-dark(#ee5a36, #ffb27a))',
            }}
          />
          <button type="button" className="pkm-pill" onClick={() => set('here')}>
            Another sheet
          </button>
        </div>
      }
    >
      <div style={{ padding: 40, display: 'grid', gap: 18, minHeight: 460, alignContent: 'start' }}>
        <strong style={{ fontSize: 22, lineHeight: '28px' }}>Anything can be on it.</strong>
        <span style={{ fontSize: 17, lineHeight: '30px' }}>
          These words are folded with the paper, and you can read them on the wings while it is folded. It
          flies for as long as something really takes. When that went well it leaves, and when it did not it
          comes back and opens again.
        </span>
        <span style={{ display: 'flex', gap: 10, marginTop: 12 }}>
          <button type="button" className="pkm-pill" data-strong onClick={() => go(false)}>
            Let it go
          </button>
          <button type="button" className="pkm-pill" onClick={() => go(true)}>
            Let it come back
          </button>
        </span>
      </div>
    </PaperPlane>,
    440,
  );
}

export function OnboardingDemo() {
  return piece(
    <Onboarding
      onDone={() => wait(1500)}
      questions={[
        {
          id: 'name',
          kind: 'text',
          title: 'What shall we call you',
          text: 'Your first name is enough.',
          autoComplete: 'given-name',
        },
        {
          id: 'work',
          kind: 'one',
          title: 'What do you do all day',
          options: [
            { value: 'write', label: 'I write', picture: 'pencil' },
            { value: 'sell', label: 'I sell things', picture: 'bag' },
            { value: 'build', label: 'I build things', picture: 'laptop' },
            { value: 'teach', label: 'I teach', picture: 'book' },
          ],
        },
        {
          id: 'with',
          kind: 'one',
          title: 'Who is with you',
          options: [
            { value: '1', label: 'Only me', picture: 'one' },
            { value: '2', label: 'One other', picture: 'two' },
            { value: '3', label: 'A few of us', picture: 'many' },
          ],
        },
        {
          id: 'like',
          kind: 'many',
          title: 'What helps you to think',
          text: 'Choose as many as you like. We only ask because it looks nice.',
          optional: true,
          options: [
            { value: 'tea', label: 'Something hot', picture: 'cup' },
            { value: 'ride', label: 'A ride', picture: 'bicycle' },
            { value: 'tree', label: 'Being outside', picture: 'tree' },
            { value: 'talk', label: 'Talking', picture: 'chat' },
          ],
        },
      ]}
      done={{
        title: 'So this is you',
        text: 'We have put a desk by the window. Everything is where you would look for it.',
        children: (
          <a className="pkm-pill" data-strong href="#onboarding">
            Come in
          </a>
        ),
      }}
    />,
  );
}

export function EmptyStateDemo() {
  const [list, set] = useState<string[]>([]);
  const row = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    borderBottom: '1px solid light-dark(rgb(24 34 28 / .16), rgb(255 255 255 / .15))',
  };
  return piece(
    <EmptyState
      empty={!list.length}
      title="Nothing in here but the cat"
      text="Letters that you keep will be here, and it will have to find another box."
      action={
        <button
          type="button"
          className="pkm-pill"
          data-strong
          onClick={() => set(['Aunt Vera, on the pears', 'The bank, once more', 'Tomas, with a photograph'])}
        >
          Keep three letters
        </button>
      }
    >
      {list.map((one, i) => (
        <div key={one} style={row}>
          {one}
          <button
            type="button"
            className="pkm-pill"
            data-small
            onClick={() => set(list.filter((other) => other !== one))}
          >
            Let go
          </button>
        </div>
      ))}
    </EmptyState>,
    560,
  );
}

export function TryAgainDemo() {
  const [n, set] = useState(0);
  return piece(
    <TryAgain
      onTry={async () => {
        await wait(1800);
        set(n + 1);
        if (n % 2 === 0) throw new Error('Still nothing. Is it raining where you are?');
      }}
    >
      <a className="pkm-pill" data-quiet href="#try-again">
        Go home
      </a>
    </TryAgain>,
    760,
  );
}

export function ErrorPageDemo() {
  const [n, set] = useState(0);
  return piece(
    <ErrorPage
      title="Something has come loose"
      text="It is on our side, and somebody is already under the table looking for it. What you had written is still there."
      code="R-7K2M-0418"
      onTry={async () => {
        await wait(1600);
        set(n + 1);
        if (n % 2 === 0) throw new Error('Not yet. Give it another minute.');
      }}
    >
      <a className="pkm-pill" data-quiet href="#error-page">
        Go home
      </a>
    </ErrorPage>,
    760,
  );
}
export function MazeDemo() {
  return piece(
    <Maze
      seed="ravel"
      exits={[
        { label: 'Home', href: '#maze' },
        { label: 'Prices', href: '#maze' },
        { label: 'Send us one', href: '#maze' },
      ]}
    />,
    960,
  );
}
const PAGES = [
  { label: 'Home', href: '/', note: 'Where it all begins' },
  { label: 'Prices', href: '/prices', note: 'Three plans', words: 'plans pricing cost' },
  { label: 'Send us one', href: '/send', note: 'With the post', words: 'order mend repair' },
  { label: 'Journal', href: '/journal', note: 'Notes from the table', words: 'blog news' },
  { label: 'Darning', href: '/journal/darning', note: 'How we do it', words: 'mending socks' },
  { label: 'Contact', href: '/contact', note: 'Nora reads it' },
];
export function NotFoundDemo() {
  return piece(
    <NotFound title="You have lost the thread" path="/jurnal/darning-soks" pages={PAGES} onOut={() => {}} />,
    960,
  );
}

export function KnitDemo() {
  return (
    <main className="full block">
      <Knit>
        <div style={{ minHeight: '100vh' }} />
      </Knit>
    </main>
  );
}
export function OpeningKnitDemo() {
  return (
    <main className="full block">
      <OpeningKnit
        title="Things that last are mended"
        text="Send us the jumper with the hole. It comes back with a story on its elbow."
      >
        <a className="pkm-pill" data-strong href="#opening-knit">
          Send us one
        </a>
      </OpeningKnit>
    </main>
  );
}
export function LandingKnitDemo() {
  return (
    <main className="full block">
      <LandingKnit
        onSend={async ({ message }) => {
          await wait(3200);
          if (/fail/i.test(message))
            throw new Error('The wind was against it. Nothing is lost: send it once more.');
        }}
      />
    </main>
  );
}
