import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { cx, useCalm } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { FullStop } from '../../foundation/full-stop';
import { placeIn, travel } from '../../foundation/point';
import { AWAKE, createCat, draw, HANGING, HOOK, THREAD } from './cat';
import './empty-state.css';

export type EmptyStateProps = {
  /** What is missing. */
  title: string;
  text?: ReactNode;
  /** The button that puts the first thing here. */
  action?: ReactNode;
  /** Whether there is nothing. When that changes, the cat makes room and `children` come out of the point. */
  empty?: boolean;
  /** What is here when it is not empty. */
  children?: ReactNode;
  heading?: 2 | 3;
  /** After how many seconds without anything to look at it falls asleep. */
  bored?: number;
  className?: string;
};

/**
 * An empty box, and a cat has got into it. It looks after the point that hangs above, and after your hand,
 * hits what comes too near, and falls asleep when nothing happens.
 */
export function EmptyState({
  title,
  text,
  action,
  empty = true,
  children,
  heading = 2,
  bored,
  className,
}: EmptyStateProps) {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const cat = useRef<ReturnType<typeof createCat> | null>(null);
  const calm = useCalm();
  const [here, setHere] = useState(empty);
  const from = useRef<{ x: number; y: number } | null>(null);
  const Heading = `h${heading}` as 'h2';
  const still = draw(AWAKE);

  useEffect(() => {
    if (!here || calm) return;
    const one = createCat(svg.current!, { bored });
    cat.current = one;
    one.start();
    const see = (event: globalThis.PointerEvent) => event.pointerType !== 'touch' && one.see(event);
    window.addEventListener('pointermove', see, { passive: true });

    return () => {
      window.removeEventListener('pointermove', see);
      one.end();
      cat.current = null;
    };
  }, [here, calm, bored]);

  useEffect(() => {
    if (empty === here) return;

    let first = 0;

    if (here) {
      const point = svg.current!.querySelector('[data-cat=point]')!.getBoundingClientRect();
      const own = box.current!.getBoundingClientRect();
      from.current = {
        x: point.left + point.width / 2 - own.left,
        y: point.top + point.height / 2 - own.top,
      };

      if (!calm) {
        cat.current?.hide(true);
        /* It ducks first. */
        first = window.setTimeout(
          () =>
            travel(
              box.current!.querySelectorAll<HTMLElement>('[data-part]'),
              box.current!,
              from.current!,
              false,
            ),
          230,
        );
      }
    } else from.current = null;

    const timer = setTimeout(() => setHere(empty), here && !calm ? 440 : 0);

    return () => {
      clearTimeout(timer);
      clearTimeout(first);
    };
  }, [empty, here, calm]);

  /* What has come instead starts where the point was. */
  useIsoLayoutEffect(() => {
    if (here || !from.current || calm) return;
    const list = [...box.current!.children].filter((one) => one instanceof HTMLElement);
    const { x } = from.current;
    const y = Math.min(from.current.y, ...list.map((one) => placeIn(one, box.current!).y + one.offsetHeight));
    travel(list, box.current!, { x, y }, true);
  }, [here]);

  if (!here)
    return (
      <div ref={box} className={cx('pkm-base pkm-empty', className)}>
        {children}
      </div>
    );

  const take = (event: PointerEvent<SVGGElement>) => {
    if (event.button || !cat.current) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    cat.current.take(event);
  };

  return (
    <div ref={box} className={cx('pkm-base pkm-empty', className)}>
      <div className="pkm-empty-nothing">
        <div data-part>
          <svg ref={svg} className="pkm-empty-cat" viewBox="0 0 320 250" aria-hidden="true">
            <path d="M92 168L104 154H216L228 168" />
            <path
              className="pkm-empty-box"
              d="M92 168L104 154L68 138L52 153ZM228 168L216 154L252 138L268 153Z"
            />
            <path data-cat="tail" pathLength={1} {...still.tail} />
            <path className="pkm-empty-fur" stroke="none" data-cat="body" {...still.body} />
            <g data-cat="head" {...still.head}>
              <g className="pkm-empty-fur">
                <path
                  data-cat="earA"
                  {...still.earA}
                  d="M-30 0C-32 -16 -32 -30 -28 -38C-20 -34 -12 -28 -4 -20Z"
                />
                <path data-cat="earB" {...still.earB} d="M30 0C32 -16 32 -30 28 -38C20 -34 12 -28 4 -20Z" />
                <path d="M-32 4C-32 -14 -20 -23 0 -23S32 -14 32 4C32 18 18 24 0 24S-32 18 -32 4Z" />
              </g>
              <g strokeWidth="1.1">
                <path d="M-26 11L-46 7M-26 14L-45 15M26 11L46 7M26 14L45 15" />
              </g>
              <g className="pkm-empty-eyes">
                <ellipse data-cat="eyeA" {...still.eyeA} />
                <ellipse data-cat="eyeB" {...still.eyeB} />
                <ellipse data-cat="pupilA" {...still.pupilA} />
                <ellipse data-cat="pupilB" {...still.pupilB} />
              </g>
              <g className="pkm-empty-face">
                <path data-cat="lids" {...still.lids} d="M-20 1Q-13.5 6 -7 1M7 1Q13.5 6 20 1" />
                <path d="M-1.6 11.500H1.600L0 13.200ZM0 13.500Q-1 17 -5 16.500M0 13.500Q1 17 5 16.5" />
              </g>
            </g>
            {/* The front of the box stands before the cat, and its paws lie over the edge. */}
            <path className="pkm-empty-box" d="M92 168H228V240Q228 246 222 246H98Q92 246 92 240Z" />
            <path d="M150 246V222H170V246" stroke="var(--_hair)" />
            <path data-cat="pawA" {...still.pawA} />
            <path data-cat="pawB" {...still.pawB} />
            <path data-cat="thread" d={HANGING} />
            <g
              data-cat="point"
              className="pkm-empty-point"
              transform={`translate(${HOOK.x} ${HOOK.y + THREAD})`}
              onPointerDown={take}
              onPointerMove={(event) => event.buttons && cat.current?.take(event)}
              onPointerUp={() => cat.current?.let()}
              onPointerCancel={() => cat.current?.let()}
              onLostPointerCapture={() => cat.current?.let()}
            >
              <circle r="24" />
              <circle r="5.5" />
            </g>
          </svg>
        </div>
        <Heading data-part>
          <FullStop>{title}</FullStop>
        </Heading>
        {text && <p data-part>{text}</p>}
        {action && (
          <div className="pkm-empty-go" data-part>
            {action}
          </div>
        )}
      </div>
    </div>
  );
}
