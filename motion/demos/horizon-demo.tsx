import { Clouds } from '../src/backgrounds/clouds/clouds';
import { Contours } from '../src/backgrounds/contours/contours';
import { Flock } from '../src/backgrounds/flock/flock';
import { Folds } from '../src/backgrounds/folds/folds';
import { Forest } from '../src/backgrounds/forest/forest';
import { Glass } from '../src/backgrounds/glass/glass';
import { Horizon } from '../src/backgrounds/horizon/horizon';
import { Meadow } from '../src/backgrounds/meadow/meadow';
import { Mist } from '../src/backgrounds/mist/mist';
import { Moon } from '../src/backgrounds/moon/moon';
import { NightSky } from '../src/backgrounds/night-sky/night-sky';
import { OpenSea } from '../src/backgrounds/open-sea/open-sea';
import { Pins } from '../src/backgrounds/pins/pins';
import { Pool } from '../src/backgrounds/pool/pool';
import { Rain } from '../src/backgrounds/rain/rain';
import { useRef, useState } from 'react';
import { Rooftops } from '../src/backgrounds/rooftops/rooftops';
import { Sand } from '../src/backgrounds/sand/sand';
import { Whale } from '../src/backgrounds/whale/whale';

export function HorizonDemo() {
  return (
    <main className="full block">
      <Horizon className="fill">
        <small
          className="fine"
          style={{ position: 'absolute', inset: '92px 20px auto', textAlign: 'center' }}
        >
          Every line is computed while you look at it. Move over it, press the water, and change to dark mode.
        </small>
      </Horizon>
    </main>
  );
}
export function MeadowDemo() {
  return (
    <main className="full block">
      <Meadow className="fill" level={0.5}>
        <small
          className="fine"
          style={{ position: 'absolute', inset: '92px 20px auto', textAlign: 'center' }}
        >
          Go through it with your hand, or press it. In dark mode the flowers close, and their light flies.
        </small>
      </Meadow>
    </main>
  );
}
export function MapDemo() {
  const words = useRef<HTMLElement>(null);
  const [flat, set] = useState(false);
  return (
    <main className="full block">
      <Contours className="fill" tilt={flat ? 0 : 1} around={[words]}>
        <span
          ref={words as never}
          style={{
            position: 'absolute',
            top: 84,
            left: '50%',
            translate: '-50%',
            display: 'grid',
            justifyItems: 'center',
            gap: 10,
            width: 'max-content',
            maxWidth: 'calc(100% - 40px)',
          }}
        >
          <small className="fine" style={{ margin: 0, textAlign: 'center' }}>
            Move your hand over the land. Press to raise a hill.
          </small>
          <button type="button" className="pkm-pill" data-small onClick={() => set(!flat)}>
            {flat ? 'Stand it up' : 'See it from above'}
          </button>
        </span>
      </Contours>
    </main>
  );
}
export function NightDemo() {
  const words = useRef<HTMLElement>(null);
  return (
    <main className="full block">
      <NightSky className="fill" pole={{ x: 0.5, y: 0.6 }} around={[words]}>
        <small
          ref={words}
          className="fine"
          style={{
            position: 'absolute',
            top: 92,
            left: '50%',
            width: 'max-content',
            maxWidth: 'calc(100% - 40px)',
            translate: '-50%',
            textAlign: 'center',
          }}
        >
          Move your hand over the stars to join them. Press for a shooting star.
        </small>
      </NightSky>
    </main>
  );
}
export function FlockDemo() {
  return (
    <main className="full block">
      <Flock className="fill" level={0.78}>
        <small
          className="fine"
          style={{ position: 'absolute', inset: '92px 20px auto', textAlign: 'center' }}
        >
          Move your hand along the wires, or press to make them all fly up.
        </small>
      </Flock>
    </main>
  );
}
export function RainDemo() {
  const words = useRef<HTMLElement>(null);
  return (
    <main className="full block">
      <Rain className="fill" level={0.52} around={[words]}>
        <small
          ref={words}
          className="fine"
          style={{
            position: 'absolute',
            top: 92,
            left: '50%',
            width: 'max-content',
            maxWidth: 'calc(100% - 40px)',
            translate: '-50%',
            textAlign: 'center',
          }}
        >
          Your hand gets an umbrella. Press the water to throw something in.
        </small>
      </Rain>
    </main>
  );
}
export function SeaDemo() {
  const words = useRef<HTMLElement>(null);
  const [at, set] = useState(0.5);
  return (
    <main className="full block">
      <OpenSea className="fill" level={0.4} rough={at} around={[words]}>
        <span
          ref={words as never}
          style={{
            position: 'absolute',
            top: 84,
            left: '50%',
            translate: '-50%',
            display: 'grid',
            justifyItems: 'center',
            gap: 10,
            width: 'max-content',
            maxWidth: 'calc(100% - 40px)',
          }}
        >
          <small className="fine" style={{ margin: 0, textAlign: 'center' }}>
            Press the water, and the boat goes there.
          </small>
          <span style={{ display: 'flex', gap: 6 }}>
            {[
              ['Calm', 0.08],
              ['Fresh', 0.5],
              ['Rough', 1],
            ].map(([n, v]) => (
              <button
                key={n}
                type="button"
                className="pkm-pill"
                data-small
                data-strong={at === v || undefined}
                aria-pressed={at === v}
                onClick={() => set(v as number)}
              >
                {n}
              </button>
            ))}
          </span>
        </span>
      </OpenSea>
    </main>
  );
}
export function TownDemo() {
  const words = useRef<HTMLElement>(null);
  const [at, set] = useState(0.34);
  return (
    <main className="full block">
      <Rooftops className="fill" level={0.42} lights={at} around={[words]}>
        <span
          ref={words as never}
          style={{
            position: 'absolute',
            top: 84,
            left: '50%',
            translate: '-50%',
            display: 'grid',
            justifyItems: 'center',
            gap: 10,
            width: 'max-content',
            maxWidth: 'calc(100% - 40px)',
          }}
        >
          <small className="fine" style={{ margin: 0, textAlign: 'center' }}>
            Press a house, and somebody is home. The cat comes too.
          </small>
          <span style={{ display: 'flex', gap: 6 }}>
            {[
              ['Late', 0.06],
              ['Evening', 0.34],
              ['A feast', 1],
            ].map(([n, v]) => (
              <button
                key={n}
                type="button"
                className="pkm-pill"
                data-small
                data-strong={at === v || undefined}
                aria-pressed={at === v}
                onClick={() => set(v as number)}
              >
                {n}
              </button>
            ))}
          </span>
        </span>
      </Rooftops>
    </main>
  );
}
export function ForestDemo() {
  const words = useRef<HTMLElement>(null);
  const [at, set] = useState(0.4);
  return (
    <main className="full block">
      <Forest className="fill" level={0.4} wind={at} fireflies={0.8} around={[words]}>
        <span
          ref={words as never}
          style={{
            position: 'absolute',
            top: 84,
            left: '50%',
            translate: '-50%',
            display: 'grid',
            justifyItems: 'center',
            gap: 10,
            width: 'max-content',
            maxWidth: 'calc(100% - 40px)',
          }}
        >
          <small className="fine" style={{ margin: 0, textAlign: 'center' }}>
            Hold still, and the fireflies come. Press for wind.
          </small>
          <span style={{ display: 'flex', gap: 6 }}>
            {[
              ['Still', 0],
              ['Breeze', 0.4],
              ['Windy', 1],
            ].map(([n, v]) => (
              <button
                key={n}
                type="button"
                className="pkm-pill"
                data-small
                data-strong={at === v || undefined}
                aria-pressed={at === v}
                onClick={() => set(v as number)}
              >
                {n}
              </button>
            ))}
          </span>
        </span>
      </Forest>
    </main>
  );
}
export function SandDemo() {
  const words = useRef<HTMLElement>(null);
  return (
    <main className="full block">
      <Sand className="fill" around={[words]}>
        <small
          ref={words}
          className="fine"
          style={{
            position: 'absolute',
            top: '44%',
            left: '50%',
            width: 'max-content',
            maxWidth: 'calc(100% - 40px)',
            translate: '-50%',
            textAlign: 'center',
          }}
        >
          Rake it with your hand. Press, and a stone falls.
        </small>
      </Sand>
    </main>
  );
}
const under = {
  position: 'absolute',
  top: '44%',
  left: '50%',
  width: 'max-content',
  maxWidth: 'calc(100% - 40px)',
  translate: '-50%',
  textAlign: 'center',
} as const;
export function FoldsDemo() {
  const words = useRef<HTMLElement>(null);
  return (
    <main className="full block">
      <Folds className="fill" around={[words]}>
        <small ref={words} className="fine" style={under}>
          Lay it flat with your hand. Press, and the folds run through it.
        </small>
      </Folds>
    </main>
  );
}
export function PinsDemo() {
  const words = useRef<HTMLElement>(null);
  return (
    <main className="full block">
      <Pins className="fill" around={[words]}>
        <small ref={words} className="fine" style={under}>
          Your hand is under it. Press, and a ring runs outwards.
        </small>
      </Pins>
    </main>
  );
}
export function CloudsDemo() {
  const words = useRef<HTMLElement>(null);
  const [at, set] = useState(0.5);
  return (
    <main className="full block">
      <Clouds className="fill" cover={at} around={[words]}>
        <span
          ref={words as never}
          style={{
            position: 'absolute',
            top: 84,
            left: '50%',
            translate: '-50%',
            display: 'grid',
            justifyItems: 'center',
            gap: 10,
            width: 'max-content',
            maxWidth: 'calc(100% - 40px)',
          }}
        >
          <small className="fine" style={{ margin: 0, textAlign: 'center' }}>
            Blow them away with your hand. Press for more of it.
          </small>
          <span style={{ display: 'flex', gap: 6 }}>
            {[
              ['Clear', 0.2],
              ['Fair', 0.5],
              ['Covered', 0.9],
            ].map(([n, v]) => (
              <button
                key={n}
                type="button"
                className="pkm-pill"
                data-small
                data-strong={at === v || undefined}
                aria-pressed={at === v}
                onClick={() => set(v as number)}
              >
                {n}
              </button>
            ))}
          </span>
        </span>
      </Clouds>
    </main>
  );
}
export function MoonDemo() {
  const words = useRef<HTMLElement>(null);
  return (
    <main className="full block">
      <Moon className="fill" around={[words]}>
        <small
          ref={words}
          className="fine"
          style={{
            position: 'absolute',
            top: 92,
            left: '50%',
            width: 'max-content',
            maxWidth: 'calc(100% - 40px)',
            translate: '-50%',
            textAlign: 'center',
          }}
        >
          Your hand has the light. Press the moon, and it gets one more crater.
        </small>
      </Moon>
    </main>
  );
}
export function WhaleDemo() {
  const words = useRef<HTMLElement>(null);
  return (
    <main className="full block">
      <Whale className="fill" around={[words]}>
        <small
          ref={words}
          className="fine"
          style={{
            position: 'absolute',
            top: 92,
            left: '50%',
            width: 'max-content',
            maxWidth: 'calc(100% - 40px)',
            translate: '-50%',
            textAlign: 'center',
          }}
        >
          It goes after the light, and your hand has it.
        </small>
      </Whale>
    </main>
  );
}
export function GlassDemo() {
  const words = useRef<HTMLElement>(null);
  return (
    <main className="full block">
      <Glass className="fill" around={[words]}>
        <small
          ref={words}
          className="fine"
          style={{
            position: 'absolute',
            top: 92,
            left: '50%',
            width: 'max-content',
            maxWidth: 'calc(100% - 40px)',
            translate: '-50%',
            textAlign: 'center',
          }}
        >
          Carry the light between the leaves. Press, and somebody opens a door.
        </small>
      </Glass>
    </main>
  );
}
export function MistDemo() {
  const words = useRef<HTMLHeadingElement>(null);
  return (
    <main className="full block">
      <Mist className="fill" cast={words}>
        <h1
          ref={words}
          style={{
            position: 'absolute',
            inset: 'auto 20px 20%',
            margin: 0,
            textAlign: 'center',
            fontSize: 'clamp(64px, 17vw, 220px)',
            lineHeight: 1,
            fontWeight: 600,
            letterSpacing: '-.05em',
          }}
        >
          Good morning
        </h1>
      </Mist>
    </main>
  );
}
export function PoolDemo() {
  const words = useRef<HTMLElement>(null);
  return (
    <main className="full block">
      <Pool className="fill" around={[words]}>
        <small
          ref={words}
          className="fine"
          style={{
            position: 'absolute',
            top: 92,
            left: '50%',
            width: 'max-content',
            maxWidth: 'calc(100% - 40px)',
            translate: '-50%',
            textAlign: 'center',
          }}
        >
          Draw through the water with your hand. Press to throw something in.
        </small>
      </Pool>
    </main>
  );
}
