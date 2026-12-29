import { useRef, useState } from 'react';
import { ImageMaker, type MakeOptions } from '../src/components/image-maker/image-maker';

/* No model is asked. These pictures are drawn right here, from a few shapes and a little chance. */
type Look = { time: 'dusk' | 'night' | 'day'; snow: boolean; boat: boolean; n: number };
const SKY = {
  dusk: ['#2c3f66', '#c96f5b', '#f7c98a'],
  night: ['#070d1f', '#14264a', '#3a4f7c'],
  day: ['#5f9fd0', '#a9d0e6', '#f3ead2'],
};
const SEA = { dusk: ['#8a5a5c', '#1f2c47'], night: ['#1b2d52', '#050a18'], day: ['#6fa9bd', '#1f5673'] };
const LAND = {
  dusk: ['#5b4a63', '#38344f', '#171b2e'],
  night: ['#1a2747', '#101a33', '#04070f'],
  day: ['#8fb0a6', '#5c8573', '#24483c'],
};
function paint({ time, snow, boat, n }: Look, rough = 0) {
  let s = n * 7919 + 13;
  const r = (a: number, b: number) => {
    s = (s * 16807) % 2147483647;
    return a + ((s % 10000) / 10000) * (b - a);
  };
  const x = n % 2 ? r(330, 450) : r(760, 880);
  const side = x > 600 ? -1 : 1;
  const hill = (y: number, up: number, c: string) => {
    let d = `M0 900V${y}`;
    for (let i = 0; i <= 6; i++)
      d += `S${i * 200 - 60} ${y - r(0, up)} ${i * 200 + 40} ${y - r(0, up * 0.7)}`;
    return `<path d="${d}V900Z" fill="${c}"/>`;
  };
  const [a, b, c] = SKY[time];
  const [d, e] = SEA[time];
  const land = LAND[time];
  const lit = time !== 'day';
  const white = snow ? '#eef3f8' : land[2];
  const stars =
    time === 'night'
      ? Array.from(
          { length: 70 },
          () =>
            `<circle cx="${r(0, 1200)}" cy="${r(0, 430)}" r="${r(0.8, 2.6)}" fill="#fff" opacity="${r(0.3, 1)}"/>`,
        ).join('')
      : '';
  const flakes = snow
    ? Array.from(
        { length: 150 },
        () =>
          `<circle cx="${r(0, 1200)}" cy="${r(0, 900)}" r="${r(1.6, 5)}" fill="#fff" opacity="${r(0.35, 0.95)}"/>`,
      ).join('')
    : '';
  const waves = Array.from({ length: 34 }, () => {
    const y = r(560, 800);
    const w = r(30, 170) * (y / 700);
    return `<path d="M${r(-50, 1150)} ${y}q${w / 2} -5 ${w} 0" stroke="${lit ? c : '#fff'}" stroke-width="${r(1.5, 4)}" opacity="${r(0.12, 0.5)}" fill="none" stroke-linecap="round"/>`;
  }).join('');
  const sun =
    time === 'night'
      ? `<path d="M${1190 - x} 124A46 46 0 1 0 ${1242 - x} 196A44 44 0 0 1 ${1190 - x} 124Z" fill="#f4efdc"/>`
      : `<circle cx="${1200 - x + 40}" cy="${time === 'dusk' ? 500 : 190}" r="${time === 'dusk' ? 92 : 58}" fill="${time === 'dusk' ? '#ffe1a6' : '#fff6d8'}"/>`;
  const beam = lit ? `<path d="M${x} 262L${x + side * 1300} 60V430Z" fill="url(#l)"/>` : '';
  const tower = `<path d="M${x - 42} 690L${x - 26} 300H${x + 26}L${x + 42} 690Z" fill="#f3ece0"/><path d="M${x - 37.5} 590L${x - 33} 480H${x + 33}L${x + 37.5} 590ZM${x - 29.5} 390L${x - 26} 300H${x + 26}L${x + 29.5} 390Z" fill="#c8453a"/><path d="M${x + 6} 690V300H${x + 26}L${x + 42} 690Z" fill="#1a1c2e" opacity=".28"/><rect x="${x - 38}" y="290" width="76" height="13" rx="4" fill="#20222f"/><rect x="${x - 21}" y="240" width="42" height="50" fill="${lit ? '#ffeeb0' : '#cfe3ea'}"/><path d="M${x - 28} 241L${x} 204L${x + 28} 241Z" fill="#c8453a"/><path d="M${x - 7} 240V290M${x + 7} 240V290" stroke="#20222f" stroke-width="3"/>${lit ? `<circle cx="${x}" cy="265" r="90" fill="url(#g)"/>` : ''}`;
  const rock = `<path d="M${x - 330} 900C${x - 250} 760 ${x - 170} 700 ${x - 70} 682S${x + 90} 676 ${x + 150} 706S${x + 300} 800 ${x + 380} 900Z" fill="${land[2]}"/>${snow ? `<path d="M${x - 190} 738C${x - 120} 700 ${x - 70} 682 ${x} 680S${x + 110} 688 ${x + 180} 728C${x + 80} 706 ${x - 40} 706 ${x - 190} 738Z" fill="${white}"/>` : ''}`;
  const bx = 1200 - x;
  const ship = boat
    ? `<g transform="translate(${bx} 640)"><path d="M-62 0H62L42 30H-44Z" fill="#c8453a"/><path d="M-4 -8V-124L-58 -8Z" fill="#f6efe2"/><path d="M6 -8V-104L46 -8Z" fill="#e2d6c2"/><path d="M-70 38q70 12 140 0" stroke="#fff" stroke-width="4" opacity=".5" fill="none"/></g>`
    : '';
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".62" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${d}"/><stop offset="1" stop-color="${e}"/></linearGradient><linearGradient id="l" gradientUnits="userSpaceOnUse" x1="${x}" y1="0" x2="${x + side * 1000}" y2="0"><stop stop-color="#fff0b8" stop-opacity=".75"/><stop offset="1" stop-color="#fff0b8" stop-opacity="0"/></linearGradient><radialGradient id="g"><stop stop-color="#fff4c4" stop-opacity=".95"/><stop offset="1" stop-color="#fff4c4" stop-opacity="0"/></radialGradient><filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${rough || 0.01}"/></filter></defs><g${rough ? ' filter="url(#b)"' : ''}><rect width="1200" height="580" fill="url(#s)"/>${stars}${sun}${hill(560, 130, land[0])}${hill(575, 60, land[1])}<rect y="556" width="1200" height="344" fill="url(#w)"/>${rough > 20 ? '' : waves}${beam}${rough > 20 ? '' : ship}${rock}${tower}${flakes}</g></svg>`)}`;
}
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((yes, no) => {
    const t = setTimeout(yes, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(t);
      no(new DOMException('Stopped', 'AbortError'));
    });
  });

export function ImageDemo() {
  const [run, setRun] = useState(0);
  const [bad, setBad] = useState(false);
  const [known, setKnown] = useState(true);
  const look = useRef<Look>({ time: 'dusk', snow: false, boat: false, n: 1 });
  const set = useRef({ bad, known });
  set.current = { bad, known };
  const make = async (words: string, { signal, from, onProgress, onPreview }: MakeOptions) => {
    const next = { ...look.current };
    if (from) {
      if (/night|dark|star|moon/i.test(words)) next.time = 'night';
      if (/day|sun|bright|light\b/i.test(words)) next.time = 'day';
      if (/dusk|evening/i.test(words)) next.time = 'dusk';
      if (/snow|winter|cold/i.test(words)) next.snow = !/no snow/i.test(words);
      if (/boat|ship|sail/i.test(words)) next.boat = !/no (boat|ship)/i.test(words);
    } else if (run || next.n > 1 || look.current !== first.current) next.n++;
    first.current = null;
    await wait(1400, signal);
    if (set.current.bad) {
      setBad(false);
      throw new Error('Too many people are drawing right now');
    }
    if (set.current.known)
      for (let i = 1; i <= 10; i++) {
        onProgress(i / 10);
        if (i === 4) onPreview(paint(next, 34));
        if (i === 7) onPreview(paint(next, 12));
        await wait(330, signal);
      }
    else await wait(3200, signal);
    look.current = next;
    return {
      src: paint(next),
      alt: `A lighthouse by the sea, ${next.time === 'day' ? 'in daylight' : next.time === 'night' ? 'at night' : 'at dusk'}${next.snow ? ', in snow' : ''}${next.boat ? ', with a sailing boat' : ''}`,
    };
  };
  const first = useRef<Look | null>(look.current);
  return (
    <main className="steps pictured">
      <div className="mine">
        <div className="bubble">
          <i />
          <span>A lighthouse at dusk, its lamp just lit</span>
        </div>
      </div>
      <ImageMaker
        key={run}
        auto={run === 0}
        prompt="A lighthouse at dusk, its lamp just lit"
        make={make}
        changeLabel="Make it night"
        fileName="lighthouse"
      />
      <nav aria-label="Things to try">
        <button
          type="button"
          onClick={() => {
            look.current = { time: 'dusk', snow: false, boat: false, n: 1 };
            first.current = look.current;
            setBad(false);
            setRun(run + 1);
          }}
        >
          Start again
        </button>
        <button type="button" aria-pressed={!known} onClick={() => setKnown(!known)}>
          {known ? 'Hide how far it is' : 'Say how far it is'}
        </button>
        <button type="button" aria-pressed={bad} onClick={() => setBad(!bad)}>
          {bad ? 'The next one fails' : 'Make it fail'}
        </button>
      </nav>
      <small className="fine">Try “add snow” or “a boat”. Sample pictures, no model is asked.</small>
    </main>
  );
}
