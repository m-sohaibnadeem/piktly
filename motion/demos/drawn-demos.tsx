import { AudioPlayer } from '../src/components/audio-player/audio-player';
import type { AudioPlayerHandle } from '../src/components/audio-player/audio-player';
import { OpeningClouds } from '../src/sections/opening-clouds/opening-clouds';
import { OpeningFolds } from '../src/sections/opening-folds/opening-folds';
import { OpeningMap } from '../src/sections/opening-map/opening-map';
import { OpeningGlass } from '../src/sections/opening-glass/opening-glass';
import { OpeningMist } from '../src/sections/opening-mist/opening-mist';
import { OpeningMoon } from '../src/sections/opening-moon/opening-moon';
import { OpeningNight } from '../src/sections/opening-night/opening-night';
import { OpeningPins } from '../src/sections/opening-pins/opening-pins';
import { OpeningPool } from '../src/sections/opening-pool/opening-pool';
import { OpeningSand } from '../src/sections/opening-sand/opening-sand';
import { OpeningSea } from '../src/sections/opening-sea/opening-sea';
import { OpeningTown } from '../src/sections/opening-town/opening-town';
import { OpeningWhale } from '../src/sections/opening-whale/opening-whale';
import { OpeningWood } from '../src/sections/opening-wood/opening-wood';
import { Opening } from '../src/components/opening/opening';
import { Portrait } from '../src/components/portrait/portrait';
import { useState } from 'react';
import { useRef } from 'react';
import { SectionTitle } from '../src/components/section-title/section-title';
import { Signature } from '../src/components/signature/signature';
import { TreeRings } from '../src/components/tree-rings/tree-rings';
import { WOOD, woodSound } from './wood-sound';

const PEOPLE = ['Mara Lindt', 'Theo Okafor', 'June Park', 'Noor Haddad', 'Ivo Marek', 'Lena Voss'];
export function PortraitDemo() {
  const [who, set] = useState(-1);
  return (
    <main className="show" style={{ width: 'min(720px, 100% - 32px)', marginInline: 'auto' }}>
      <div className="pkm-base people-row">
        {PEOPLE.map((n, i) => (
          <button key={n} type="button" aria-pressed={who === i} onClick={() => set(who === i ? -1 : i)}>
            <Portrait name={n} talking={who === i} size="100%" />
            <span>{n.split(' ')[0]}</span>
          </button>
        ))}
      </div>
      <p className="fine">They look after your hand. Press one, and they talk until you press again.</p>
    </main>
  );
}
export function SignDemo() {
  const [name, set] = useState('Mara Lindt');
  const [ok, sign] = useState(true);
  return (
    <main className="show" style={{ width: 'min(420px, 100% - 32px)', marginInline: 'auto' }}>
      <div className="pkm-base pkm-plane sign-card">
        <label>
          Your name
          <input value={name} maxLength={24} onChange={(e) => set(e.target.value)} />
        </label>
        <Signature name={name} signed={ok && !!name.trim()} height={110} />
        <button type="button" className="pkm-pill" data-strong={!ok || undefined} onClick={() => sign(!ok)}>
          {ok ? 'Take it back' : 'Sign'}
        </button>
      </div>
    </main>
  );
}
const YEARS = [3, 4, 2, 5, 7, 6, 3, 1, 2, 4, 6, 8, 5, 4];
export function RingsDemo() {
  const [i, set] = useState(YEARS.length - 1);
  return (
    <main className="show" style={{ width: 'min(520px, 100% - 32px)', marginInline: 'auto' }}>
      <TreeRings
        label="Year"
        rings={YEARS.map((size, k) => ({ id: String(k), size, big: k === 4 || k === 11 }))}
        value={i}
        onChange={set}
        name={(k) => String(2012 + k)}
      />
      <p className="fine">Press a ring, or use the arrow keys, and the tree goes back to {2012 + i}.</p>
    </main>
  );
}
export function OpeningDemo() {
  return (
    <main className="show" style={{ width: 'min(1080px, 100%)', marginInline: 'auto', paddingTop: 80 }}>
      <Opening title={'It ends\nin a point'} text="Hand it to a scene, and the scene begins with it.">
        <button type="button" className="pkm-pill" data-strong>
          Begin
        </button>
        <button type="button" className="pkm-pill">
          Look around
        </button>
      </Opening>
    </main>
  );
}
export function TitleDemo() {
  return (
    <main className="show" style={{ width: 'min(1000px, 100% - 40px)', marginInline: 'auto', gap: 72 }}>
      <SectionTitle
        title="What a part of a page is called"
        text="And one line about it, for those who want to know before they read on."
      />
      <SectionTitle title="Read on, and the point comes along" />
      <SectionTitle title="Did it land?" text="Press any of them, and it goes there." />
    </main>
  );
}
const two = (
  <>
    <button type="button" className="pkm-pill" data-strong>
      Begin
    </button>
    <button type="button" className="pkm-pill">
      Look around
    </button>
  </>
);
export function OpenMapDemo() {
  return (
    <main className="full block">
      <OpeningMap title={'Everybody works\nfrom somewhere'} text="The full stop goes for a walk.">
        {two}
      </OpeningMap>
    </main>
  );
}
export function OpenNightDemo() {
  return (
    <main className="full block">
      <OpeningNight title={'It was a\nclear night'} text="The sky turns around the full stop.">
        {two}
      </OpeningNight>
    </main>
  );
}
export function OpenSeaDemo() {
  return (
    <main className="full block">
      <OpeningSea title={'The tide\nis at six'} text="The full stop goes to sea.">
        {two}
      </OpeningSea>
    </main>
  );
}
export function OpenTownDemo() {
  return (
    <main className="full block">
      <OpeningTown title={'Somebody is\nstill up'} text="The full stop looks for a window.">
        {two}
      </OpeningTown>
    </main>
  );
}
export function OpenWoodDemo() {
  const [t] = useState(woodSound);
  const sound = useRef<AudioPlayerHandle>(null);
  const [on, set] = useState(false);
  return (
    <main className="full block">
      <OpeningWood
        title={'Nobody\ntalks'}
        text="Press play, and see who comes to listen."
        gather={on}
        sound={() => sound.current?.level() ?? 0}
        front={
          <AudioPlayer
            ref={sound}
            {...t}
            title="Two owls, one of them late"
            by="Episode 12"
            chapters={WOOD}
            onPlay={() => set(true)}
            onPause={() => set(false)}
            onEnd={() => set(false)}
          />
        }
      />
    </main>
  );
}
export function OpenSandDemo() {
  return (
    <main className="full block">
      <OpeningSand
        title={'Nothing here\nis in a hurry'}
        text="The full stop rakes around the words. Go through it with your hand, and it is put in order again."
      >
        {two}
      </OpeningSand>
    </main>
  );
}
export function OpenFoldsDemo() {
  return (
    <main className="full block">
      <OpeningFolds
        title={'It fits\nin your pocket'}
        text="One sheet, folded from the full stop. Lay it flat with your hand and see how it was done."
      >
        {two}
      </OpeningFolds>
    </main>
  );
}
export function OpenPinsDemo() {
  return (
    <main className="full block">
      <OpeningPins
        title="Hello"
        text="Thousands of pins had to move so that you can read this. Put your hand under them."
      >
        {two}
      </OpeningPins>
    </main>
  );
}
export function OpenCloudsDemo() {
  return (
    <main className="full block">
      <OpeningClouds
        title={'It looks like\nrain later'}
        text="Two inks and nothing else. Blow the clouds away with your hand while you can."
      >
        {two}
      </OpeningClouds>
    </main>
  );
}
export function OpenMoonDemo() {
  return (
    <main className="full block">
      <OpeningMoon
        title="Up all night"
        text="Every dot is either there or not. Take the light with your hand, and the moon waxes and wanes."
      >
        {two}
      </OpeningMoon>
    </main>
  );
}
export function OpenWhaleDemo() {
  return (
    <main className="full block">
      <OpeningWhale
        title="There is something under the words"
        text="Read it line by line, or wait until it comes by."
      >
        {two}
      </OpeningWhale>
    </main>
  );
}
export function OpenGlassDemo() {
  return (
    <main className="full block">
      <OpeningGlass
        title={'Something\ngrows in here'}
        text="There is a greenhouse behind the glass. Take the light with your hand, and look for the leaves."
      >
        {two}
      </OpeningGlass>
    </main>
  );
}
export function OpenMistDemo() {
  return (
    <main className="full block">
      <OpeningMist
        title="Be seen"
        text="The light is behind the words, and your hand has it. By night it comes out of every letter."
      >
        {two}
      </OpeningMist>
    </main>
  );
}
export function OpenPoolDemo() {
  return (
    <main className="full block">
      <OpeningPool
        title={'Jump in,\nit is warm'}
        text="Draw through the water with your hand, or throw something in. The light on the floor knows."
      >
        {two}
      </OpeningPool>
    </main>
  );
}
