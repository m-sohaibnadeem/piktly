import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { clamp, cx, say, useSeen, useSize, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { body, end, lines, step, still, thick, turned, type Roll } from './roll';
import './before-after.css';
import { feel } from '../../foundation/springs';

const WORDS = { before: 'Before', after: 'After', value: '{n}% before, {m}% after' };

export type BeforeAfterProps = {
  /** What is compared, for people who don't see it. */
  label: string;
  /** The sheet on top. */
  before: ReactNode;
  /** What is under it. */
  after: ReactNode;
  /** How much of the sheet lies flat, from 0 to 100. */
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/**
 * The first picture is a sheet of paper that lies on the second one. Roll it up, and roll it out again. Pull
 * one end, and it goes ahead of the other.
 */
export function BeforeAfter({
  label,
  before,
  after,
  value,
  defaultValue = 50,
  onChange,
  words,
  className,
}: BeforeAfterProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [percent, set] = useValue(value, defaultValue, onChange);
  const box = useRef<HTMLDivElement>(null);
  const { w, h } = useSize(box);
  const seen = useSeen(box, 0.45);
  const top = useRef<HTMLDivElement>(null);
  const roll = useRef<SVGGElement>(null);
  const paper = useRef<SVGPathElement>(null);
  const rim = useRef<SVGPathElement>(null);
  const pen = useRef<SVGPathElement>(null);
  const band = useRef<SVGGElement>(null);
  const shade = useRef<HTMLSpanElement>(null);
  const run = useRef(0);

  const curlRef = useRef<
    Roll & {
      held: boolean;
      hand: number;
      last: number;
      px: number;
      pt: number;
      pv: number;
      first: boolean;
      to: number;
    }
  >({
    x: seen ? percent : 100,
    v: 0,
    m: 0,
    mv: 0,
    held: false,
    hand: 0,
    last: 0,
    px: 0,
    pt: 0,
    pv: 0,
    first: true,
    to: percent,
  });

  const paint = () => {
    const curl = curlRef.current;
    if (!w || !top.current) return;
    const x = (clamp(curl.x, 0, 100) / 100) * w;
    const slope = curl.m;
    const radius = thick(w - x);
    const a = (-Math.atan(slope) * 180) / Math.PI;
    const up = x - (slope * h) / 2;
    const low = x + (slope * h) / 2;
    top.current.style.clipPath = `polygon(0 0, ${up.toFixed(1)}px 0, ${low.toFixed(1)}px 100%, 0 100%)`;
    const at = `translate(${x.toFixed(2)} ${h / 2}) rotate(${a.toFixed(3)})`;
    roll.current!.setAttribute('transform', at);
    const long = h + 6;
    const turn = turned(w - x);
    paper.current!.setAttribute('d', body(radius, long));
    rim.current!.setAttribute('d', end(radius, long, turn));
    pen.current!.setAttribute('d', lines(radius, long, turn));
    band.current!.style.setProperty('--r', `${radius.toFixed(2)}px`);
    band.current!.dataset.end = curl.x > 99.4 ? 'right' : curl.x < 0.6 ? 'left' : '';
    shade.current!.style.transform = `translate(${x.toFixed(1)}px, 0) skewX(${(-a).toFixed(2)}deg)`;
    shade.current!.style.opacity = String(clamp((100 - curl.x) / 4, 0, 1));
  };

  const go = () => {
    const curl = curlRef.current;
    if (run.current) return;
    curl.last = 0;

    const frame = (ms: number) => {
      const dt = Math.min(0.05, curl.last ? ((ms - curl.last) / 1000) * feel().pace : 0.012);
      curl.last = ms;
      step(curl, curl.to, w, curl.held, curl.hand, dt);
      paint();

      if (!curl.held && still(curl, curl.to)) {
        curl.x = curl.to;
        curl.v = curl.m = curl.mv = 0;
        run.current = 0;
        paint();
        return;
      }

      run.current = requestAnimationFrame(frame);
    };

    run.current = requestAnimationFrame(frame);
  };

  useIsoLayoutEffect(() => {
    const curl = curlRef.current;
    curl.to = seen ? percent : 100;
    if (!w) return;
    if (calm || (curl.first && seen)) {
      curl.x = curl.to;
      curl.v = curl.m = curl.mv = 0;
      curl.first = false;
      paint();
      return;
    }

    curl.first = false;
    paint();
    go();
  }, [percent, w, h, calm, seen]);

  useEffect(
    () => () => {
      cancelAnimationFrame(run.current);
      run.current = 0;
    },
    [w, h],
  );

  useEffect(() => {
    const curl = curlRef.current;
    if (w && !calm && Math.abs(curl.to - curl.x) > 0.01) go();
  }, [w, h]); // eslint-disable-line react-hooks/exhaustive-deps

  const at = (event: PointerEvent) => {
    const curl = curlRef.current;
    const rect = box.current!.getBoundingClientRect();
    curl.hand = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    return clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100);
  };

  const grip = useRef(0);

  const drop = (event: PointerEvent, fling: boolean) => {
    const curl = curlRef.current;
    if (!curl.held) return;
    curl.held = false;
    delete box.current!.dataset.held;

    if (fling && !calm && event.timeStamp - curl.pt < 60 && Math.abs(curl.pv) > 55)
      set(clamp(curl.to + curl.pv * 0.16, 0, 100));
  };

  return (
    <figure className={cx('pkm-base pkm-half', className)} dir="ltr">
      <div ref={box} className="pkm-half-box">
        <div className="pkm-half-clip">
          <div className="pkm-half-under">
            {after}
            <span className="pkm-half-word" data-end aria-hidden="true">
              {labels.after}
            </span>
          </div>
          <span ref={shade} className="pkm-half-shade" aria-hidden="true" />
          <div ref={top} className="pkm-half-top" style={{ clipPath: `inset(0 ${100 - defaultValue}% 0 0)` }}>
            {before}
            <span className="pkm-half-word" aria-hidden="true">
              {labels.before}
            </span>
          </div>
        </div>
        <svg
          className="pkm-half-roll"
          width="100%"
          height="100%"
          aria-hidden="true"
          style={{ visibility: w ? undefined : 'hidden' }}
        >
          <defs>
            <linearGradient id={`${id}p`}>
              <stop offset="0" stopColor="var(--_roll-side)" />
              <stop offset=".22" stopColor="var(--_roll)" />
              <stop offset=".55" stopColor="var(--_roll)" />
              <stop offset="1" stopColor="var(--_roll-dark)" />
            </linearGradient>
            <linearGradient id={`${id}l`} gradientUnits="userSpaceOnUse" x1="-14" x2="14">
              <stop offset="0" stopColor="var(--_roll-ink)" stopOpacity="0" />
              <stop offset=".5" stopColor="var(--_roll-ink)" stopOpacity=".12" />
              <stop offset=".72" stopColor="var(--_roll-ink)" stopOpacity=".5" />
              <stop offset="1" stopColor="var(--_roll-ink)" stopOpacity=".85" />
            </linearGradient>
          </defs>
          <g ref={roll}>
            <path
              ref={paper}
              fill={`url(#${id}p)`}
              stroke="var(--_roll-ink)"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path ref={rim} fill="none" stroke="var(--_roll-ink)" strokeWidth=".9" />
            <path ref={pen} stroke={`url(#${id}l)`} strokeWidth="1" fill="none" />
            <g ref={band} className="pkm-half-band">
              <rect data-ring="" />
              <rect data-band="" />
              <path data-side="left" d="M-3 -4.5L-7 0L-3 4.5" />
              <path data-side="right" d="M3 -4.5L7 0L3 4.5" />
            </g>
          </g>
        </svg>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(percent)}
          aria-label={label}
          aria-valuetext={say(labels.value, { n: Math.round(percent), m: 100 - Math.round(percent) })}
          onPointerDown={(event) => {
            const curl = curlRef.current;
            if (event.button) return;
            event.preventDefault();
            box.current!.dataset.hand = '';
            event.currentTarget.focus({ preventScroll: true });
            event.currentTarget.setPointerCapture(event.pointerId);
            const percentAt = at(event);
            const near = (Math.abs(percentAt - curl.x) / 100) * w < 30;
            grip.current = near ? percentAt - curl.x : 0;
            curl.pv = 0;
            curl.px = percentAt;
            curl.pt = event.timeStamp;

            if (near) {
              curl.held = true;
              box.current!.dataset.held = '';
              set(clamp(percentAt - grip.current, 0, 100));
            } else {
              /* It comes to you, and can be taken on the way. */
              curl.hand *= 0.5;

              set(percentAt);
              curl.held = false;
              box.current!.dataset.held = 'far';
            }
          }}
          onPointerMove={(event) => {
            const curl = curlRef.current;
            if (box.current!.dataset.held === undefined) return;
            const percentAt = at(event);

            if (!curl.held) {
              if (Math.abs(percentAt - curl.px) * w < 400) return;
              curl.held = true;
              box.current!.dataset.held = '';
            }

            const dt = Math.max(4, event.timeStamp - curl.pt) / 1000;
            curl.pv = curl.pv * 0.4 + ((percentAt - curl.px) / dt) * 0.6;
            curl.px = percentAt;
            curl.pt = event.timeStamp;
            set(clamp(percentAt - grip.current, 0, 100));
          }}
          onPointerUp={(event) => {
            const curl = curlRef.current;
            if (curl.held) drop(event, true);
            delete box.current!.dataset.held;
          }}
          onPointerCancel={(event) => {
            drop(event, false);
            delete box.current!.dataset.held;
          }}
          onBlur={() => {
            delete box.current!.dataset.hand;
          }}
          onChange={(event) => {
            const curl = curlRef.current;
            curl.hand = 0;
            set(+event.target.value);
          }}
          onKeyDown={(event) => {
            const curl = curlRef.current;
            delete box.current!.dataset.hand;
            const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[event.key];

            if (d) {
              event.preventDefault();
              curl.hand = 0;
              set(clamp(Math.round(percent) + d, 0, 100));
            }
          }}
        />
      </div>
      <figcaption className="pkm-sr">{label}</figcaption>
    </figure>
  );
}
