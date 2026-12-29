import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type Ref } from 'react';
import { clamp, cx, useSize, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { createEye } from '../../foundation/eye';
import { flatten } from '../../foundation/path';
import { feel } from '../../foundation/springs';
import { PICTURES, type PictureName } from './pictures';
import './one-line.css';

export { PICTURES, type PictureName } from './pictures';

/**
 * A picture by its name, or a path of your own. Yours stands on the ground at 84 in a box of 120 by 100, begins at 0 84, ends
 * at 120 84, and never lifts the pen.
 */
export type Picture = PictureName | (string & {});

export type OneLineProps = {
  /** What is drawn, from the beginning of the line to its end. */
  pictures: Picture[];
  /** How many of them are drawn. 1.5 is one and a half. */
  at?: number;
  /** How many are drawn at first, when you don’t keep that yourself. */
  defaultAt?: number;
  /** The pen has come this far, or somebody has pulled it here. */
  onAt?: (at: number) => void;
  /** The pen was let go here, or a key was pressed. */
  onPull?: (at: number) => void;
  /** Take the pen and draw it yourself. */
  pull?: boolean;
  /** What each picture is, for people who hear the page. Without it, it is only decoration. */
  labels?: string[];
  /** In pixels on the screen. */
  weight?: number;
  /** How much ground there is on both sides of a picture, in units of it. There is less on a phone by itself. */
  gap?: number;
  /** The drawing itself, to measure where something is in it. */
  svg?: Ref<SVGSVGElement>;
  className?: string;
};

/** Units in a second, when it does not have to hurry. */
const QUICK = 420;

type Track = {
  /** x and y in turn. */
  dots: number[];
  /** How long the line is up to each of them. */
  sums: number[];
  /** How long it is at the end of each picture. The first is 0. */
  ends: number[];
  d: string;
};

function lay(pictures: Picture[], gap: number): Track {
  const dots: number[] = [];
  const sums: number[] = [];
  const ends = [0];
  const wide = 120 + gap * 2;

  pictures.forEach((picture, i) => {
    const own = Object.hasOwn(PICTURES, picture) ? PICTURES[picture as PictureName] : picture;
    const path = [0, 84, ...flatten(own).map((value, j) => (j % 2 ? value : value + gap)), wide, 84];

    for (let j = 0; j < path.length; j += 2) {
      const x = path[j] + i * wide;
      const y = path[j + 1];
      const n = dots.length;
      const far = n ? Math.hypot(x - dots[n - 2], y - dots[n - 1]) : 0;
      if (n && far < 0.01) continue;
      dots.push(x, y);
      sums.push((sums.at(-1) ?? 0) + far);
    }

    ends.push(sums.at(-1) ?? 0);
  });

  const d = dots.reduce((all, value, i) => all + (i % 2 ? ' ' : i ? 'L' : 'M') + +value.toFixed(2), '');
  return { dots, sums, ends, d };
}

/** Between how many pictures are drawn, and how long the line is then. */
const toLong = ({ ends }: Track, at: number) => {
  const i = clamp(Math.floor(at), 0, ends.length - 2);
  return ends[i] + (ends[i + 1] - ends[i]) * clamp(at - i, 0, 1);
};

const toAt = ({ ends }: Track, long: number) => {
  let i = 0;
  while (i < ends.length - 2 && ends[i + 1] <= long) i++;
  return i + (long - ends[i]) / (ends[i + 1] - ends[i] || 1);
};

const spot = ({ dots, sums }: Track, long: number) => {
  let a = 0;
  let b = sums.length - 1;

  while (b - a > 1) {
    const middle = (a + b) >> 1;
    if (sums[middle] <= long) a = middle;
    else b = middle;
  }

  const k = clamp((long - sums[a]) / (sums[b] - sums[a] || 1), 0, 1);

  return [
    dots[a * 2] + (dots[b * 2] - dots[a * 2]) * k,
    dots[a * 2 + 1] + (dots[b * 2 + 1] - dots[a * 2 + 1]) * k,
  ];
};

/**
 * Pictures that are all drawn with one line, without lifting the pen. Say how far it is, and the pen runs there and draws
 * what lies between. Or take the pen, and draw them yourself.
 */
export function OneLine({
  pictures,
  at,
  defaultAt = pictures.length,
  onAt,
  onPull,
  pull = true,
  labels,
  weight = 2,
  gap: given,
  svg,
  className,
}: OneLineProps) {
  const root = useRef<HTMLDivElement>(null);
  const ink = useRef<SVGPathElement>(null);
  const pen = useRef<SVGGElement>(null);
  const { w } = useSize(root);
  const gap = given ?? (w && w / pictures.length < 170 ? 3 : 15);
  const key = pictures.join('|');
  const track = useMemo(() => lay(key.split('|'), gap), [key, gap]);
  const [value, setValue] = useValue(at, defaultAt);
  const wide = pictures.length * (120 + gap * 2);
  /** One pixel of the screen, in units of the picture. */
  const px = w ? wide / w : 1;
  const goal = clamp(value, 0, pictures.length);

  const [first] = useState(() => toLong(track, goal));
  const drawn = useRef(track);
  const now = useRef({ long: first, v: 0, held: false, to: first });
  const tell = useRef(onAt);
  const wake = useRef<() => void>(() => {});

  useIsoLayoutEffect(() => {
    tell.current = onAt;
  });

  useEffect(() => {
    const eye = createEye(root.current!);
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let last = 0;
    let runs = false;

    const paint = () => {
      const { long } = now.current;
      const [x, y] = spot(track, long);
      ink.current!.setAttribute('stroke-dasharray', `${long.toFixed(2)} 99999`);
      ink.current!.style.visibility = long < 0.5 ? 'hidden' : '';
      pen.current!.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
      tell.current?.(toAt(track, long));
    };

    const frame = (ms: number) => {
      const s = now.current;
      let dt = last ? Math.min(0.05, (ms - last) / 1000) * feel().pace : 0.016;
      last = ms;

      for (; dt > 1e-6; dt -= 0.004) {
        const h = Math.min(dt, 0.004);
        const far = s.to - s.long;
        /* It sets off softly, has a speed of its own, and slows down before it is there. A long way takes a little longer. */
        const most = s.held ? 5200 : QUICK + Math.max(0, Math.abs(far) - 500) * 1.4;
        const wish = Math.sign(far) * Math.min(most, Math.abs(far) * (s.held ? 26 : 9));
        s.v += (wish - s.v) * Math.min(1, h * (s.held ? 60 : 11));
        s.long += s.v * h;
      }

      if (Math.abs(s.to - s.long) < 0.12 && Math.abs(s.v) < 4) {
        s.long = s.to;
        s.v = 0;
        last = 0;
        runs = false;
        paint();
        return;
      }

      paint();
      eye.next(frame);
    };

    wake.current = () => {
      const s = now.current;

      if (calm.matches) {
        s.long = s.to;
        s.v = 0;
        paint();
      } else if (!runs) {
        runs = true;
        eye.next(frame);
      }
    };

    /* Other pictures: what both have in common stays drawn, and from there the pen goes on. */
    const old = drawn.current;

    if (old !== track) {
      let i = 0;
      while (i < track.dots.length && track.dots[i] === old.dots[i]) i++;
      const same = track.sums[Math.max(0, (i >> 1) - 1)] ?? 0;
      if (now.current.long > same)
        now.current.long = Math.min(now.current.long, same + 30, track.sums.at(-1)!);
      drawn.current = track;
    }

    paint();
    wake.current();

    return () => eye.end();
  }, [track]);

  useEffect(() => {
    if (now.current.held) return;
    now.current.to = toLong(track, goal);
    wake.current();
  }, [track, goal]);

  /** The place on the line that is nearest to the hand, not far from where the pen is. */
  const under = (event: PointerEvent) => {
    const rect = root.current!.getBoundingClientRect();
    const rtl = getComputedStyle(root.current!).direction === 'rtl';
    const x = (rtl ? rect.right - event.clientX : event.clientX - rect.left) * px;
    const y = (event.clientY - rect.top) * px;
    const { dots, sums } = track;
    const { long } = now.current;
    let best = long;
    let least = Infinity;

    for (let i = 0; i < sums.length; i++) {
      const way = Math.abs(sums[i] - long);
      const straight = Math.abs(dots[i * 2] - x);
      /* On the same picture it only looks nearby, so that it does not jump over to a line that crosses this one. */
      if (way > 190 && straight > 40) continue;
      const far = Math.hypot(dots[i * 2] - x, dots[i * 2 + 1] - y) + way * 0.09;
      if (far < least) {
        least = far;
        best = sums[i];
      }
    }

    return best;
  };

  const down = (event: PointerEvent<HTMLElement>) => {
    if (event.button || !(event.target as Element).closest('.pkm-oneline-pen')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.held = '';
    now.current.held = true;
  };

  const move = (event: PointerEvent) => {
    if (!now.current.held) return;
    now.current.to = under(event);
    wake.current();
  };

  const up = () => {
    if (!now.current.held) return;
    now.current.held = false;
    delete root.current!.dataset.held;
    const to = toAt(track, now.current.to);
    setValue(to);
    onPull?.(to);
  };

  const press = (event: KeyboardEvent) => {
    const rtl = getComputedStyle(root.current!).direction === 'rtl';
    const more = event.key === 'ArrowUp' || event.key === (rtl ? 'ArrowLeft' : 'ArrowRight');
    const less = event.key === 'ArrowDown' || event.key === (rtl ? 'ArrowRight' : 'ArrowLeft');

    const to = more
      ? Math.min(pictures.length, Math.floor(goal + 0.01) + 1)
      : less
        ? Math.max(0, Math.ceil(goal - 0.01) - 1)
        : event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? pictures.length
            : null;

    if (to === null) return;
    event.preventDefault();
    setValue(to);
    onPull?.(to);
  };

  const whole = Math.round(goal);

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-oneline', className)}
      data-draws={pull || undefined}
      style={{ '--_px': px } as React.CSSProperties}
      onPointerDown={pull ? down : undefined}
      onPointerMove={pull ? move : undefined}
      onPointerUp={pull ? up : undefined}
      onPointerCancel={pull ? up : undefined}
      {...(pull && labels
        ? {
            role: 'slider',
            tabIndex: 0,
            'aria-label': labels.join(', '),
            'aria-valuemin': 0,
            'aria-valuemax': pictures.length,
            'aria-valuenow': whole,
            'aria-valuetext': labels[whole - 1] ?? '0',
            onKeyDown: press,
          }
        : { 'aria-hidden': true })}
    >
      <svg ref={svg} viewBox={`0 0 ${wide} 100`} aria-hidden="true">
        <g strokeWidth={weight * px}>
          <path d={track.d} />
          <path ref={ink} d={track.d} strokeDasharray={`${first} 99999`} />
        </g>
        <g ref={pen} className="pkm-oneline-pen">
          <circle r={22 * px} />
          <circle r={5.5 * px} />
        </g>
      </svg>
    </div>
  );
}
