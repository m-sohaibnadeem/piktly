import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { cx, useAlive, useCalm, useSize, useValue } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { corner, glide, settle } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import { Biscuit, CHIP, SPOTS } from './biscuit';
import './cookie-notice.css';

export type CookieKind = {
  id: string;
  label: string;
  text?: ReactNode;
  /** The page does not work without it, so nobody is asked. */
  needed?: boolean;
};

export type CookieNoticeProps = {
  kinds: CookieKind[];
  /** The ids that somebody has said yes to. Null: they have not been asked yet. Keep it yourself, for example in a cookie. */
  value?: string[] | null;
  defaultValue?: string[] | null;
  onChange?: (value: string[]) => void;
  title?: string;
  text?: ReactNode;
  /** A link to the long version. */
  more?: ReactNode;
  /** In the corner of the window. False: where you put it. */
  fixed?: boolean;
  side?: 'start' | 'end';
  /** How long it lets people look at the page first, in milliseconds. */
  wait?: number;
  labels?: Partial<typeof LABELS>;
  className?: string;
};

const LABELS = {
  needed: 'Only what it needs',
  all: 'All of them',
  choose: 'Choose',
  save: 'Like this',
  always: 'Always in it',
  again: 'Cookies',
};

const SMALL = 48;
const WIDE = 384;

type Flight = { id: string; on: boolean; from: DOMRect; to: DOMRect; nth: number };

/**
 * Asks about cookies, with a biscuit. What people say yes to jumps into it as a piece of chocolate, and
 * out again when they say no.
 */
export function CookieNotice({
  kinds,
  value,
  defaultValue = null,
  onChange,
  title = 'Would you like a biscuit?',
  text,
  more,
  fixed = true,
  side = 'start',
  wait = 900,
  labels,
  className,
}: CookieNoticeProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const calm = useCalm();
  const alive = useAlive();
  const root = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const { h } = useSize(inner);
  const { w: room } = useSize(root);
  const [said, setSaid] = useValue<string[] | null>(value, defaultValue, (next) => next && onChange?.(next));
  const [open, setOpen] = useState(false);
  const [chooses, setChooses] = useState(false);
  const [bitten, setBitten] = useState(said !== null);
  /** What is chosen now, before it is saved. */
  const [on, setOn] = useState<string[]>(() => said ?? []);
  const [air, setAir] = useState<Flight[]>([]);
  const timer = useRef(0);
  const flying = air.map((flight) => flight.id);
  const wide = Math.min(WIDE, room || WIDE);

  /* It begins as a biscuit in the corner, and then it asks. */
  const asks = useRef(said === null);

  useEffect(() => {
    if (asks.current) timer.current = window.setTimeout(() => setOpen(true), wait);
    return () => clearTimeout(timer.current);
  }, [wait]);

  const spotOf = (kind: string) => kinds.findIndex((one) => one.id === kind) % SPOTS.length;
  const chips = kinds.flatMap((kind, i) =>
    kind.needed || (on.includes(kind.id) && !flying.includes(kind.id)) ? [i % SPOTS.length] : [],
  );

  /** The chocolate goes from the names into the biscuit, or back. */
  const change = (next: string[], from?: Element) => {
    const moved = kinds.filter((kind) => !kind.needed && next.includes(kind.id) !== on.includes(kind.id));
    setOn(next);
    if (calm) return 0;
    const paths = root.current!.querySelectorAll('.pkm-biscuit-chip');

    setAir((list) => [
      ...list.filter((flight) => !moved.some((kind) => kind.id === flight.id)),
      ...moved.map((kind, nth) => {
        const hole =
          (chooses && root.current!.querySelector(`[data-hole='${CSS.escape(kind.id)}']`)) ||
          from ||
          root.current!;
        const there = paths[spotOf(kind.id)].getBoundingClientRect();
        const here = hole.getBoundingClientRect();
        const yes = next.includes(kind.id);
        return { id: kind.id, on: yes, from: yes ? here : there, to: yes ? there : here, nth };
      }),
    ]);

    return moved.length;
  };

  const decide = (next: string[], from: Element) => {
    const moved = change(next, from);
    setSaid(kinds.flatMap((kind) => (kind.needed || next.includes(kind.id) ? [kind.id] : [])));
    clearTimeout(timer.current);
    const within = root.current?.contains(document.activeElement);

    const close = () => {
      setOpen(false);
      setChooses(false);
      if (within)
        root.current!.querySelector<HTMLElement>('.pkm-cookie-again')?.focus({ preventScroll: true });
    };

    if (calm) {
      setBitten(true);
      close();
      return;
    }

    /* First the chocolate, then the bite, and then it is gone. */
    timer.current = window.setTimeout(
      () => {
        setBitten(true);
        timer.current = window.setTimeout(close, 620);
      },
      moved ? 460 + moved * 70 : 60,
    );
  };

  const again = () => {
    clearTimeout(timer.current);
    setBitten(false);
    setOpen(true);
    setChooses(true);
    setTimeout(() => inner.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }), 40);
  };

  const how = calm || !alive ? { duration: 0 } : open ? glide : settle;

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-cookie', className)}
      data-fixed={fixed || undefined}
      data-side={side}
      role="region"
      aria-label={title}
    >
      <motion.div
        className="pkm-cookie-plane"
        data-open={open || undefined}
        initial={false}
        animate={
          open
            ? { width: wide, height: h || 'auto', borderRadius: corner(24) }
            : { width: SMALL, height: SMALL, borderRadius: SMALL / 2 }
        }
        transition={how}
      >
        <div ref={inner} className="pkm-cookie-in" style={{ width: wide }} inert={!open}>
          <div className="pkm-cookie-words">
            <b>{title}</b>
            {(text || more) && (
              <p>
                {text} {more}
              </p>
            )}
          </div>
          <Fold open={chooses} id={id}>
            <ul>
              {kinds.map((kind) => {
                const yes = kind.needed || on.includes(kind.id);

                return (
                  <li key={kind.id}>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={yes}
                      disabled={kind.needed}
                      onClick={() => change(yes ? on.filter((one) => one !== kind.id) : [...on, kind.id])}
                    >
                      <svg viewBox="-9 -9 18 18" data-hole={kind.id} aria-hidden="true">
                        <path d={CHIP} />
                        {!yes && !flying.includes(kind.id) && <path className="pkm-cookie-chip" d={CHIP} />}
                      </svg>
                      <span>
                        <b>{kind.label}</b>
                        {(kind.text || kind.needed) && <small>{kind.text ?? words.always}</small>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Fold>
          <div className="pkm-cookie-do">
            <button type="button" className="pkm-pill" onClick={(event) => decide([], event.currentTarget)}>
              {words.needed}
            </button>
            <button
              type="button"
              className="pkm-pill"
              onClick={(event) =>
                decide(
                  kinds.filter((kind) => !kind.needed).map((kind) => kind.id),
                  event.currentTarget,
                )
              }
            >
              {words.all}
            </button>
            <button
              type="button"
              className="pkm-pill"
              data-quiet={!chooses || undefined}
              data-strong={chooses || undefined}
              aria-expanded={chooses}
              aria-controls={id}
              onClick={(event) => (chooses ? decide(on, event.currentTarget) : setChooses(true))}
            >
              <Fit text={chooses ? words.save : words.choose} />
            </button>
          </div>
        </div>
        <motion.div
          className="pkm-cookie-biscuit"
          initial={false}
          animate={
            open
              ? { top: 20, insetInlineStart: 20, width: 84, height: 84 }
              : { top: 7, insetInlineStart: 7, width: 34, height: 34 }
          }
          transition={how}
        >
          <Biscuit chips={chips} bitten={bitten} />
        </motion.div>
        {!open && (
          <button type="button" className="pkm-cookie-again" aria-label={words.again} onClick={again} />
        )}
      </motion.div>
      {air.map((flight) => (
        <Jump
          key={flight.id + flight.on}
          flight={flight}
          turn={SPOTS[spotOf(flight.id)].turn}
          onDone={() => setAir((list) => list.filter((one) => one !== flight))}
        />
      ))}
    </div>
  );
}

/** One piece of chocolate, on its way. */
function Jump({ flight, turn, onDone }: { flight: Flight; turn: number; onDone: () => void }) {
  const { from, to, on, nth } = flight;
  const size = on ? to.width : from.width;
  const [x0, y0] = [from.left + from.width / 2, from.top + from.height / 2];
  const [x1, y1] = [to.left + to.width / 2, to.top + to.height / 2];
  const high = Math.min(y0, y1) - 34;
  const [a, b] = [Math.min(1, from.width / size), Math.min(1, to.width / size)];
  const time = { duration: 0.46, delay: nth * 0.07 };

  return (
    <motion.svg
      className="pkm-cookie-jump"
      viewBox="-9 -9 18 18"
      width={size * 1.24}
      height={size * 1.24}
      style={{ marginLeft: -size * 0.62, marginTop: -size * 0.62 }}
      initial={{ x: x0, y: y0, scale: from.width > 60 ? 0.2 : a, rotate: on ? -140 : turn }}
      animate={{ x: x1, y: [y0, high, y1], scale: to.width > 60 ? 0 : b, rotate: on ? turn : turn + 200 }}
      transition={{
        x: { ...time, ease: 'linear' },
        y: { ...time, times: [0, 0.42, 1], ease: ['easeOut', 'easeIn'] },
        scale: time,
        rotate: { ...time, ease: 'easeOut' },
      }}
      onAnimationComplete={onDone}
      aria-hidden="true"
    >
      <path className="pkm-cookie-chip" d={CHIP} />
    </motion.svg>
  );
}
