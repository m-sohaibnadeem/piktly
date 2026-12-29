import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { cx, messageOf, useCalm, useSize } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { knows } from '../../foundation/hand';
import { Ink } from '../../foundation/ink';
import { createCable, plan, type CableState } from './cable';
import './try-again.css';

export type TryAgainProps = {
  /** Tries it once more. When it throws, the plug comes out again and says why. */
  onTry: () => unknown;
  /** It worked, and the light is on. */
  onDone?: () => void;
  /** A short word that the cable writes, from a to z. Nothing, and it only lies there. */
  word?: string;
  /** Other ways out of here, next to the button. */
  children?: ReactNode;
  words?: Partial<typeof WORDS>;
  /** The button and what it says stand in the middle. */
  middle?: boolean;
  className?: string;
};

const WORDS = {
  again: 'Try again',
  trying: 'Trying',
  works: 'It works again',
  failed: 'Still nothing.',
};

/** Something has come loose: the plug lies next to its socket. Put it back, or press the button. */
export function TryAgain({
  onTry,
  onDone,
  word = 'oops',
  children,
  words,
  middle,
  className,
}: TryAgainProps) {
  const t = { ...WORDS, ...words };
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const cable = useRef<ReturnType<typeof createCable> | null>(null);
  const { w: width } = useSize(box);
  const calm = useCalm();
  const [state, setState] = useState<CableState>('loose');
  const [problem, setProblem] = useState('');
  const written = knows(word) ? word.trim().slice(0, 12) : '';
  const lies = useMemo(() => plan(width || 720, written), [width, written]);
  const busy = useRef(false);
  const alive = useRef(true);

  const attempt = async () => {
    if (busy.current) return;
    busy.current = true;
    setProblem('');
    setState('trying');
    cable.current?.run(true);
    /* However quickly it goes: the current needs a moment to get there. */
    const there = new Promise((resolve) => setTimeout(resolve, calm ? 0 : 750));

    try {
      await onTry();
      await there;
      if (!alive.current) return;
      setState('works');
      onDone?.();
    } catch (reason) {
      await there;
      if (!alive.current) return;
      setState('loose');
      setProblem(messageOf(reason, t.failed));
      cable.current?.out();
    }

    busy.current = false;
  };

  const latest = useRef(attempt);
  const now = useRef(state);

  useIsoLayoutEffect(() => {
    latest.current = attempt;
    now.current = state;
  });

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useIsoLayoutEffect(() => {
    if (!width) return;

    if (cable.current) cable.current.resize(lies);
    else
      cable.current = createCable(svg.current!, lies, {
        first: now.current,
        onIn: () => void latest.current(),
      });
  }, [lies, width]);

  useEffect(
    () => () => {
      cable.current?.end();
      cable.current = null;
    },
    [],
  );

  const press = () => {
    if (state !== 'loose') return;
    if (calm) void attempt();
    else cable.current?.go();
  };

  const take = (event: PointerEvent<SVGGElement>) => {
    if (event.button || state !== 'loose') return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    cable.current?.take(event);
  };

  const { from, socket, out } = lies;

  return (
    <div className={cx('pkm-base pkm-plug', className)} data-state={state} data-middle={middle || undefined}>
      <div ref={box} className="pkm-plug-wire" dir="ltr">
        <svg ref={svg} aria-hidden="true" style={width ? undefined : { visibility: 'hidden' }}>
          <path d={lies.word} />
          <path d={lies.rest} />
          <path data-plug="cable" d={`M${from.x} ${from.y}H${out.x}`} />
          <path
            className="pkm-plug-current"
            data-plug="flowA"
            pathLength={1}
            d={lies.word}
            style={{ opacity: 0 }}
          />
          <path
            className="pkm-plug-current"
            data-plug="flowB"
            pathLength={1}
            d={`M${from.x} ${from.y}H${out.x}`}
            style={{ opacity: 0 }}
          />
          <path
            className="pkm-plug-current"
            data-plug="flowC"
            pathLength={1}
            d={lies.rest}
            style={{ opacity: 0 }}
          />
          <g className="pkm-plug-light" transform={`translate(${lies.lamp.x} ${lies.lamp.y})`}>
            <circle r="34" />
            <circle r="7" />
          </g>
          <g
            data-plug="hold"
            className="pkm-plug-hold"
            transform={`translate(${out.x} ${out.y})`}
            onPointerDown={take}
            onPointerMove={(event) => event.buttons && cable.current?.take(event)}
            onPointerUp={() => cable.current?.let()}
            onPointerCancel={() => cable.current?.let()}
            onLostPointerCapture={() => cable.current?.let()}
          >
            <circle cx="16" r="30" />
            <path d="M29 -5H41M29 5H41" strokeWidth="2.5" />
            <path
              className="pkm-plug-body"
              d="M0 -2.5H6C9 -2.5 10 -9 14 -9H27Q30 -9 30 -6V6Q30 9 27 9H14C10 9 9 2.5 6 2.500H0Z"
              strokeWidth="1.5"
            />
          </g>
          <g transform={`translate(${socket.x} ${socket.y})`}>
            <path
              className="pkm-plug-body"
              d="M3 -11H18C24 -11 25 -3 30 -2.500V2.500C25 3 24 11 18 11H3Q0 11 0 8V-8Q0 -11 3 -11Z"
              strokeWidth="1.5"
            />
            <path className="pkm-plug-holes" d="M9 -6V6M14 -6V6" />
          </g>
        </svg>
      </div>
      <div className="pkm-plug-go">
        {/* It stays where it is, so that the keyboard does not lose it. */}
        <button
          type="button"
          className="pkm-pill"
          data-strong
          data-busy={state === 'trying' || undefined}
          aria-disabled={state !== 'loose' || undefined}
          onClick={press}
        >
          {state === 'trying' && <Ink shape="loop" size={18} weight={1.7} />}
          {state === 'works' && <Ink shape="check" size={18} weight={1.7} />}
          {state === 'trying' ? t.trying : state === 'works' ? t.works : t.again}
        </button>
        {state === 'loose' && children}
        <p role="status">{problem}</p>
      </div>
    </div>
  );
}
