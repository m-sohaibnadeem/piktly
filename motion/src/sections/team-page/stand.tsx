import { useEffect, useInsertionEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import {
  animate,
  motion,
  useIsPresent,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react';
import { cx } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Face } from '../../foundation/face';
import { settle, spring } from '../../foundation/springs';
import { guess, mouth, type Person } from '../../components/portrait/person';
import { Portrait } from '../../components/portrait/drawing';
import { TALL, type Spot } from './line';

export type Held = { move: (x: number, y: number) => void; drop: () => void };

type Props = {
  id: string;
  name: string;
  src?: string;
  look?: Person;
  waiting?: boolean;
  here?: boolean;
  /** Under the first name. */
  note?: string;
  label: string;
  spot: Spot;
  cell: number;
  rtl: number;
  calm: boolean;
  up: boolean;
  order: number;
  open: boolean;
  stays?: boolean;
  tab: boolean;
  panel: string;
  onOpen: () => void;
  onLand: (row: number, x: number) => void;
  onLift: (e: PointerEvent, me: HTMLElement) => Held | null;
  onKey: (e: KeyboardEvent) => void;
};

const WAIT = 260;

/** Somebody on the line. They come up from behind it, walk to another one, and can be carried. */
export function Stand({
  id,
  name,
  src,
  look,
  waiting,
  here,
  note,
  label,
  spot,
  cell,
  rtl,
  calm,
  up,
  order,
  open,
  stays,
  tab,
  panel,
  onOpen,
  onLand,
  onLift,
  onKey,
}: Props) {
  const refObject = useRef<HTMLButtonElement>(null);
  const present = useIsPresent();
  const px = rtl ? -spot.x : spot.x;
  const x = useMotionValue(px);
  const y = useMotionValue(spot.y);
  const held = useRef<Held | null>(null);

  /** They hang from your hand, and turn around their head. On the ground they lean from their feet. */
  const hang = useRef(0);

  const was = useRef(spot);
  const hop = useMotionValue(0);
  const speed = useVelocity(x);

  const swing = useSpring(
    useTransform(speed, (value) =>
      hang.current
        ? Math.max(-15, Math.min(15, value * 0.022))
        : Math.max(-3.5, Math.min(3.5, value * 0.007)),
    ),
    spring(260, 16),
  );

  const place = useRef(spot);

  useInsertionEffect(() => {
    place.current = spot;
  });

  const home = () => {
    const spot = place.current;
    const from = was.current;
    was.current = spot;
    const to = rtl ? -spot.x : spot.x;

    if (calm) {
      x.jump(to);
      y.jump(spot.y);
      return;
    }

    const other = from.role !== spot.role || held.current;
    const timeline = animate(x, to, settle);
    const otherTimeline = animate(y, spot.y, settle);

    if (other && !held.current && Math.abs(from.y - spot.y) > 2)
      animate(hop, [0, -16, 0], { duration: 0.42, ease: 'easeInOut' });
    if (other)
      window.setTimeout(() => {
        if (refObject.current?.isConnected) onLand(spot.row, spot.x);
      }, 300);

    return () => {
      timeline.stop();
      otherTimeline.stop();
    };
  };

  useIsoLayoutEffect(() => {
    if (!held.current) return home();
  }, [spot.x, spot.y, rtl, calm]);

  /* Surprised while they are carried. */
  const feel = (yes: number) => {
    const button = refObject.current!;
    button.toggleAttribute('data-held', yes > 0);
    clearTimeout(hang.current > 1 ? hang.current : 0);

    if (yes) {
      hang.current = 1;
      button.dataset.hang = '';
    } else
      hang.current = window.setTimeout(() => {
        hang.current = 0;
        delete button.dataset.hang;
      }, 750);

    const element = button.querySelector('[data-mouth]');

    if (element)
      animate<number>(yes ? 0 : 0.8, yes ? 0.8 : 0, {
        duration: calm ? 0 : yes ? 0.16 : 0.5,
        delay: yes || calm ? 0 : 0.25,
        onUpdate: (count) => element.setAttribute('d', mouth(count)),
      });
  };

  const pressRef = useRef({ t: 0, x: 0, y: 0, dx: 0, dy: 0, id: -1, done: false });
  useEffect(() => () => clearTimeout(pressRef.current.t), []);

  const lift = (event: PointerEvent) => {
    const press = pressRef.current;
    clearTimeout(press.t);
    press.t = 0;
    const otherHeld = onLift(event, refObject.current!);
    if (!otherHeld) return;
    held.current = otherHeld;
    press.done = true;
    x.stop();
    y.stop();
    refObject.current!.setPointerCapture(press.id);
    feel(1);
    if (event.pointerType === 'touch') navigator.vibrate?.(8);
  };

  useEffect(() => {
    const button = refObject.current!;

    const stop = (event: TouchEvent) => {
      if (held.current) event.preventDefault();
    };

    button.addEventListener('touchmove', stop, { passive: false });
    return () => button.removeEventListener('touchmove', stop);
  }, []);

  const down = (event: PointerEvent) => {
    const press = pressRef.current;
    press.done = false;
    if (stays || event.button || !present) return;

    Object.assign(press, {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dx: x.get(),
      dy: y.get(),
    });

    if (event.pointerType === 'touch') {
      event.persist?.();
      press.t = window.setTimeout(() => lift(event), WAIT);
    }
  };

  const move = (event: PointerEvent) => {
    const press = pressRef.current;
    if (press.id !== event.pointerId) return;
    const far = Math.hypot(event.clientX - press.x, event.clientY - press.y);

    if (!held.current) {
      if (event.pointerType === 'touch') {
        if (far > 8) {
          clearTimeout(press.t);
          press.id = -1;
        }

        return;
      }

      if (far < 5) return;
      lift(event);
      if (!held.current) return;
    }

    const top = held.current;
    x.set(press.dx + event.clientX - press.x);
    y.set(press.dy + event.clientY - press.y + scroll.current());
    top.move(event.clientX, event.clientY);
  };

  const start = useRef(0);
  const scroll = useRef<() => number>(() => 0);

  useInsertionEffect(() => {
    scroll.current = () => scrollY - start.current;
  });

  const end = (event: PointerEvent, ok: boolean) => {
    const press = pressRef.current;
    clearTimeout(press.t);
    if (press.id !== event.pointerId) return;
    press.id = -1;
    const currentHeld = held.current;
    if (!currentHeld) return;
    held.current = null;
    feel(0);

    if (ok) currentHeld.drop();
    else currentHeld.move(-1e5, -1e5);

    /* If they stay where they were, nothing else will bring them back. */
    requestAnimationFrame(() => {
      was.current = { ...was.current, role: '' };
      home();
    });
  };

  const [first, ...rest] = name.trim().split(/\s+/);
  const seen = up && present;
  const person = look ?? guess(name);

  return (
    <motion.button
      ref={refObject}
      type="button"
      data-id={id}
      className="pkm-staff-one"
      style={{ x, y, width: cell, marginInlineStart: -cell / 2, marginTop: -TALL }}
      data-waiting={waiting || undefined}
      data-stays={stays || undefined}
      aria-label={label}
      aria-expanded={open}
      aria-controls={open ? panel : undefined}
      tabIndex={tab ? 0 : -1}
      inert={!present}
      exit={{ opacity: 1, transition: { duration: calm ? 0 : 0.4 } }}
      onPointerDown={(event) => {
        start.current = scrollY;
        down(event);
      }}
      onPointerMove={move}
      onPointerUp={(event) => end(event, true)}
      onPointerCancel={(event) => end(event, false)}
      onContextMenu={(event) => {
        const press = pressRef.current;
        if (held.current || press.t) event.preventDefault();
      }}
      onClick={() => {
        const press = pressRef.current;

        if (press.done) {
          press.done = false;
          return;
        }

        onOpen();
      }}
      onKeyDown={onKey}
    >
      <motion.span className="pkm-staff-hang" style={{ rotate: swing, y: hop }}>
        <span className="pkm-staff-hole">
          <motion.span
            className="pkm-staff-body"
            initial={calm ? false : { y: '104%' }}
            animate={{ y: seen ? '0%' : '104%' }}
            transition={
              calm ? { duration: 0 } : { ...settle, delay: present ? Math.min(order, 14) * 0.035 : 0 }
            }
          >
            {src ? (
              <Face name={name} src={src} size={60} className="pkm-staff-photo" />
            ) : (
              <Portrait person={person} />
            )}
          </motion.span>
        </span>
      </motion.span>
      <motion.span
        className="pkm-staff-name"
        initial={false}
        animate={{ opacity: seen ? 1 : 0 }}
        transition={{
          duration: calm ? 0 : 0.2,
          delay: seen && !calm ? 0.12 + Math.min(order, 14) * 0.035 : 0,
        }}
      >
        <b className={cx(here && 'pkm-staff-here')}>{first}</b>
        <small>{note ?? rest.join(' ')}</small>
      </motion.span>
    </motion.button>
  );
}
