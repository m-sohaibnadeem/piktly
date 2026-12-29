import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type InputHTMLAttributes,
  type PointerEvent,
} from 'react';
import { useReducedMotion } from 'motion/react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink, type InkShape } from '../../foundation/ink';
import { Written } from '../../foundation/written';
import { createKnob, H, still, W, type Frame, type Knob } from './drop';
import './switch.css';

const WORDS = { saving: 'Saving', failed: 'That didn’t work. Nothing was changed.' };
type Answer = void | boolean;

export type SwitchProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'onChange' | 'size' | 'type' | 'checked' | 'defaultChecked'
> & {
  /** What it switches. Without it, give an `aria-label`. */
  label?: string;
  /** A line under it. With two, the one that is true now is written there, so not before it is saved. */
  text?: string | { on: string; off: string };
  checked?: boolean;
  defaultChecked?: boolean;
  /**
   * Return a promise and it waits for it: the colour comes only when it is true. `false` or an error takes
   * it back. When it is switched again meanwhile, the signal is aborted.
   */
  onChange?: (on: boolean, signal: AbortSignal) => Answer | Promise<Answer>;
  /** Drawn on the knob in place of the dash and the tick. */
  icons?: { on: InkShape; off: InkShape };
  /** On which side of the words it is. */
  side?: 'start' | 'end';
  /** Its height in pixels. */
  size?: number;
  words?: Partial<typeof WORDS>;
};

/**
 * A switch whose knob is a drop. It leans to where it would go, is thrown over, and lets its colour out once
 * it is really on.
 */
export function Switch({
  label,
  text,
  checked,
  defaultChecked = false,
  onChange,
  icons,
  side = 'end',
  size = 32,
  words,
  className,
  style,
  disabled,
  id: given,
  ...rest
}: SwitchProps) {
  const say = { ...WORDS, ...words };
  const own = useId();
  const id = given ?? own;
  const calm = !!useReducedMotion();
  const input = useRef<HTMLInputElement>(null);
  const [mine, setMine] = useState(defaultChecked);

  /** What is true. */
  const truth = checked ?? mine;

  /** What was asked for and is not true yet. */
  const [asked, setAsked] = useState<boolean | null>(null);

  const on = asked ?? truth;
  const busy = asked !== null;
  const [problem, setProblem] = useState('');
  const [first] = useState(() => still(on));
  const knob = useRef<Knob>(null);
  const drop = useRef<SVGPathElement>(null);
  const line = useRef<SVGPathElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const flood = useRef<SVGCircleElement>(null);
  const icon = useRef<HTMLElement>(null);
  const work = useRef<AbortController>(null);

  const held = useRef<{
    id: number;
    x: number;
    from: number;
    at: number;
    t: number;
    v: number;
    moved: boolean;
  } | null>(null);

  const skip = useRef(false);
  const [over, setOver] = useState<boolean | null>(null);
  const shown = over ?? on;

  const place = useRef(() => {});

  useIsoLayoutEffect(() => {
    place.current = () => {
      const currentHeld = held.current;
      const at = currentHeld ? (currentHeld.moved ? currentHeld.at : on ? 0.8 : 0.2) : on ? 1 : 0;

      knob.current?.to(
        at,
        currentHeld?.moved ? currentHeld.at > 0.5 : truth,
        busy,
        !!currentHeld?.moved,
        calm,
      );
    };
  });

  useIsoLayoutEffect(() => {
    const paint = (frame: Frame) => {
      drop.current!.setAttribute('d', frame.knob);
      line.current?.setAttribute('d', frame.mark);
      trail.current!.setAttribute('d', frame.trail);
      flood.current!.setAttribute('cx', String(frame.x));
      flood.current!.setAttribute('r', frame.flood.toFixed(2));
      if (icon.current) icon.current.style.setProperty('--_x', frame.x.toFixed(2));
    };

    const item = createKnob(input.current!.checked, paint);
    knob.current = item;
    item.turnRound(getComputedStyle(input.current!).direction === 'rtl');

    return () => {
      item.stop();
      knob.current = null;
    };
  }, []);

  const seen = useRef(false);

  useIsoLayoutEffect(() => {
    if (!seen.current) {
      seen.current = true;
      if (!busy) return;
    }

    knob.current?.turnRound(getComputedStyle(input.current!).direction === 'rtl');
    place.current();
  }, [on, truth, busy, calm]);

  useEffect(
    () => () => {
      work.current?.abort();
      work.current = null;
    },
    [],
  );

  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;

    const back = () => {
      work.current?.abort();
      work.current = null;
      setAsked(null);
      setProblem('');
      setMine(defaultChecked);
    };

    form.addEventListener('reset', back);
    return () => form.removeEventListener('reset', back);
  }, [defaultChecked]);

  const change = useCallback(
    (next: boolean) => {
      work.current?.abort();
      const controller = new AbortController();
      work.current = controller;
      setProblem('');

      const mineToo = () => {
        setMine(next);
        setAsked(null);
      };

      const fail = (reason?: unknown) => {
        if (controller.signal.aborted) return;
        work.current = null;
        setAsked(null);
        setProblem(reason instanceof Error && reason.message ? reason.message : say.failed);
      };

      try {
        const r = onChange?.(next, controller.signal);

        if (typeof (r as PromiseLike<Answer> | undefined)?.then !== 'function') {
          if (r === false) fail();
          else mineToo();

          return;
        }

        setAsked(next);

        (r as Promise<Answer>).then((ok) => {
          if (controller.signal.aborted) return;
          work.current = null;

          if (ok === false) fail();
          else mineToo();
        }, fail);
      } catch (reason) {
        fail(reason);
      }
    },
    [onChange, say.failed],
  );

  /* It can be pressed, and it can be pulled over. */
  const down = (event: PointerEvent<HTMLInputElement>) => {
    rest.onPointerDown?.(event);
    if (event.button || held.current) return;
    skip.current = false;

    held.current = {
      id: event.pointerId,
      x: event.clientX,
      from: on ? 1 : 0,
      at: on ? 1 : 0,
      t: event.timeStamp,
      v: 0,
      moved: false,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
    place.current();
  };

  const move = (event: PointerEvent<HTMLInputElement>) => {
    rest.onPointerMove?.(event);
    const currentHeld = held.current;
    if (!currentHeld || currentHeld.id !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const flip = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
    const by = (event.clientX - currentHeld.x) * flip;
    if (!currentHeld.moved && Math.abs(by) < 4) return;
    const at = Math.max(0, Math.min(1, currentHeld.from + by / ((rect.width * (W - H)) / W)));
    currentHeld.v = ((at - currentHeld.at) / Math.max(1, event.timeStamp - currentHeld.t)) * 1000;
    currentHeld.t = event.timeStamp;
    currentHeld.at = at;
    currentHeld.moved = true;
    setOver(at > 0.5);
    place.current();
  };

  const up = (event: PointerEvent<HTMLInputElement>) => {
    const currentHeld = held.current;
    if (!currentHeld || currentHeld.id !== event.pointerId) return;
    held.current = null;
    setOver(null);

    if (currentHeld.moved) {
      skip.current = true;
      const fast = Math.abs(currentHeld.v) > 3 && event.timeStamp - currentHeld.t < 60;
      const is5 = event.type === 'pointercancel' ? on : fast ? currentHeld.v > 0 : currentHeld.at > 0.5;

      if (is5 !== on) {
        change(is5);
        return;
      }
    }

    place.current();
  };

  const now = problem || (typeof text === 'object' ? (truth ? text.on : text.off) : (text ?? ''));
  const room = useRef<HTMLSpanElement>(null);
  const [tall, setTall] = useState<number>();

  useIsoLayoutEffect(() => {
    const element = room.current;
    if (!element) return;
    const read = () => setTall(element.offsetHeight);
    read();
    const resizeObserver = new ResizeObserver(read);
    resizeObserver.observe(element);
    return () => resizeObserver.disconnect();
  }, []);

  const lines = typeof text === 'object' ? [text.on, text.off] : text ? [text] : [];

  const told =
    [rest['aria-describedby'], (lines.length || problem) && `${own}d`].filter(Boolean).join(' ') || undefined;

  return (
    <label
      className={'pkm-sw' + (className ? ' ' + className : '')}
      style={style}
      data-side={side}
      data-on={shown || undefined}
      data-busy={busy || undefined}
      data-bad={!!problem || undefined}
    >
      {(label !== undefined || lines.length > 0) && (
        <span className="pkm-sw-words">
          {label !== undefined && (
            <span id={`${own}l`} className="pkm-sw-label">
              {label}
            </span>
          )}
          <span className="pkm-sw-more" style={{ height: tall }}>
            <span ref={room} className="pkm-sw-room" aria-hidden="true">
              {lines.map((value) => (
                <span key={value}>{value}</span>
              ))}
              {problem && <span>{problem}</span>}
            </span>
            <Written text={now} />
          </span>
        </span>
      )}
      <span className="pkm-sw-track" style={{ '--_u': `${size / H}px` } as CSSProperties}>
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <path ref={trail} className="pkm-sw-trail" d={first.trail} />
          <circle ref={flood} className="pkm-sw-flood" cx={first.x} cy={H / 2} r={first.flood.toFixed(2)} />
          <path ref={drop} className="pkm-sw-drop" d={first.knob} />
          {!icons && <path ref={line} className="pkm-sw-line" d={first.mark} />}
        </svg>
        {icons && (
          <i ref={icon} style={{ '--_x': first.x.toFixed(2) } as CSSProperties}>
            <Ink
              shape={busy ? 'loop' : shown ? icons.on : icons.off}
              size={(15 * size) / H}
              weight={(1.5 * size) / H}
              time={0.4}
            />
          </i>
        )}
        <input
          {...rest}
          ref={input}
          id={id}
          type="checkbox"
          role="switch"
          checked={on}
          disabled={disabled}
          aria-labelledby={rest['aria-labelledby'] ?? (label !== undefined ? `${own}l` : undefined)}
          aria-describedby={told}
          aria-busy={busy || undefined}
          aria-invalid={!!problem || undefined}
          onChange={(event) => {
            if (skip.current) {
              skip.current = false;
              return;
            }

            change(event.target.checked);
          }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={(event) => {
            rest.onPointerUp?.(event);
            up(event);
          }}
          onPointerCancel={(event) => {
            rest.onPointerCancel?.(event);
            up(event);
          }}
        />
      </span>
      {(lines.length > 0 || problem) && (
        <span id={`${own}d`} className="pkm-sr">
          {problem || (typeof text === 'object' ? (truth ? text.on : text.off) : text)}
        </span>
      )}
      <span className="pkm-sr" role="status">
        {busy ? say.saving : ''}
      </span>
      <span className="pkm-sr" role="alert">
        {problem}
      </span>
    </label>
  );
}
