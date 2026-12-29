import { useCallback, useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { cx, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { hold } from '../../foundation/hold';
import { Ink, type InkShape } from '../../foundation/ink';
import { travel } from '../../foundation/point';
import { corner, glide } from '../../foundation/springs';
import './sheet.css';

const WORDS = { close: 'Close', taller: 'Make it taller', smaller: 'Make it smaller' };

export type SheetProps = {
  /** The button that becomes the sheet. Leave it out to open it yourself with `open`. */
  label?: string;
  icon?: InkShape;
  title: string;
  children: ReactNode | ((close: () => void) => ReactNode);
  /** Stays at the bottom while the rest scrolls. */
  foot?: ReactNode | ((close: () => void) => ReactNode);
  /**
   * Where it can stand: parts of the screen from 0 to 1, or "fit", as tall as what is in it. It opens at the
   * first.
   */
  snaps?: (number | 'fit')[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  width?: number;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/**
 * A button that grows into a sheet at the bottom. Pull it by its line: the line bends to the way it will go
 * when you let go.
 */
export function Sheet({
  label,
  icon,
  title,
  children,
  foot,
  snaps = ['fit'],
  open,
  onOpenChange,
  width = 480,
  words,
  className,
}: SheetProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [want, setWant] = useValue(open, false, onOpenChange);
  const [alive, setAlive] = useState(false);
  const [away, setAway] = useState(false);
  const [step, setStep] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const layer = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const fit = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const from = useRef<Element | null>(null);
  const x = useMotionValue(0);
  const w = useMotionValue(0);
  const y = useMotionValue(0);
  const h = useMotionValue(0);
  const motionValue = useMotionValue(20);
  const bend = useMotionValue(0);
  const line = useTransform(bend, (b) => `M3 10L18 ${(10 + b).toFixed(2)}L33 10`);
  const at = useRef(0);

  const drag = useRef<{
    y: number;
    h: number;
    ly: number;
    lt: number;
    v: number;
    id?: number;
    on: boolean;
  } | null>(null);

  const timer = useRef(0);
  const goal = useRef({ h: 0 });
  const last = useRef(false);
  const close = useCallback(() => setWant(false), [setWant]);
  const boxRef = useRef({ x, w, y, h, r: motionValue });

  const home = () => {
    const element =
      button.current ??
      (from.current instanceof HTMLElement && from.current !== document.body ? from.current : null);

    const rect = element?.getBoundingClientRect();

    return rect?.width
      ? { x: rect.left, y: rect.top, w: rect.width, h: rect.height, r: corner(Math.min(22, rect.height / 2)) }
      : { x: innerWidth / 2 - 30, y: innerHeight, w: 60, h: 0, r: corner(22) };
  };

  const sizes = useCallback(() => {
    const vw = document.documentElement.clientWidth;
    const vh = window.visualViewport?.height ?? innerHeight;
    const wide = Math.min(width, vw - 16);
    inner.current!.style.width = `${wide}px`;
    const top = vh - 28;
    const chrome = inner.current!.offsetHeight - body.current!.offsetHeight;
    const natural = fit.current!.offsetHeight + chrome;

    return {
      vh,
      x: (vw - wide) / 2,
      w: wide,
      list: snaps.map((snap) =>
        Math.round(Math.min(top, snap === 'fit' ? natural : Math.max(160, snap * vh))),
      ),
    };
  }, [snaps, width]);

  const go = useCallback(
    (to: Partial<Record<'x' | 'w' | 'y' | 'h' | 'r', number>>, how: object = glide) => {
      const box = boxRef.current;

      for (const [key, value] of Object.entries(to))
        animate(box[key as 'x'], value, calm ? { duration: 0 } : how);
    },
    [calm],
  );

  const stand = useCallback(
    (i: number, value = 0) => {
      const item = sizes();
      at.current = Math.min(i, item.list.length - 1);
      setStep(at.current);
      const height = item.list[at.current];
      goal.current.h = height;
      const how = { ...glide, velocity: 0 };
      go({ x: item.x, w: item.w, r: corner(28) }, how);
      animate(h, height, calm ? { duration: 0 } : { ...how, velocity: value });
      animate(y, item.vh - 8 - height, calm ? { duration: 0 } : { ...how, velocity: -value });
      animate(bend, 0, calm ? { duration: 0 } : glide);
    },
    [sizes, go, h, y, bend, calm],
  );

  const items = () => inner.current!.querySelectorAll<HTMLElement>('[data-item]');

  const finish = useCallback(() => {
    setAway(false);
    layer.current?.close();
    setAlive(false);
    const element = button.current ?? from.current;
    if (element instanceof HTMLElement && element.isConnected) element.focus({ preventScroll: true });
  }, []);

  const act = useRef({ unfold() {}, fold() {} });

  useIsoLayoutEffect(() => {
    if (want && !alive) {
      from.current = document.activeElement;
      setAlive(true);
    } else if (alive && last.current !== want) act.current[want ? 'unfold' : 'fold']();

    last.current = want;
  }, [want, alive]);

  useIsoLayoutEffect(() => {
    act.current = {
      unfold() {
        clearTimeout(timer.current);
        setAway(true);
        animate(card.current!, { opacity: 1 }, { duration: 0 });
        stand(at.current);

        animate(
          shade.current!,
          { opacity: 1 },
          calm ? { duration: 0 } : { duration: 0.42, ease: [0.4, 0, 0.3, 1] },
        );

        travel(items(), inner.current!, { x: w.get() / 2, y: h.get() / 2 }, true);
      },

      fold() {
        const area = home();
        go(area);

        animate(
          shade.current!,
          { opacity: 0 },
          calm ? { duration: 0 } : { duration: 0.36, ease: [0.4, 0, 0.3, 1] },
        );

        travel(items(), inner.current!, { x: area.w / 2, y: area.h / 2 }, false);
        clearTimeout(timer.current);
        if (!calm) animate(card.current!, { opacity: 0 }, { duration: 0.16, delay: 0.26 });
        if (!calm)
          timer.current = window.setTimeout(() => {
            setAway(false);
            timer.current = window.setTimeout(finish, 190);
          }, 260);
        else timer.current = window.setTimeout(finish, 0);
      },
    };
  });

  useIsoLayoutEffect(() => {
    if (!alive) return;
    const dialog = layer.current!;
    dialog.showModal();
    const free = hold();
    const area = home();
    x.jump(area.x);
    y.jump(area.y);
    w.jump(area.w);
    h.jump(area.h);
    motionValue.jump(area.r);
    at.current = 0;
    inner.current!.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    act.current.unfold();

    const again = () => {
      if (last.current && !drag.current) stand(at.current);
    };

    let first = true;

    const resizeObserver = new ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }

      again();
    });

    resizeObserver.observe(fit.current!);
    addEventListener('resize', again);

    return () => {
      free();
      resizeObserver.disconnect();
      clearTimeout(timer.current);
      removeEventListener('resize', again);
    };
  }, [alive]);

  /* Pulling it: what is under the finger is where it will be, and the line says what comes next. */
  const start = useCallback(
    (py: number, pid?: number) => {
      [x, w, y, h].forEach((ref) => ref.stop());
      drag.current = { y: py, h: h.get(), ly: py, lt: performance.now(), v: 0, id: pid, on: false };
    },
    [x, w, y, h],
  );

  const next = useCallback(() => {
    const currentDrag = drag.current!;
    const item = sizes();
    const to = h.get() - currentDrag.v * 0.16;
    const min = Math.min(...item.list);
    if (to < min * 0.6) return { i: -1, s: item };
    let i = 0;

    item.list.forEach((value, index) => {
      if (Math.abs(value - to) < Math.abs(item.list[i] - to)) i = index;
    });

    return { i, s: item };
  }, [sizes, h]);

  const pull = useCallback(
    (py: number) => {
      const currentDrag = drag.current;
      if (!currentDrag) return;
      const now = performance.now();
      const dt = Math.max(1, now - currentDrag.lt) / 1000;
      currentDrag.v = currentDrag.v * 0.6 + ((py - currentDrag.ly) / dt) * 0.4;
      currentDrag.ly = py;
      currentDrag.lt = now;
      if (Math.abs(py - currentDrag.y) > 3) currentDrag.on = true;
      if (!currentDrag.on) return;
      const item = sizes();
      const max = Math.max(...item.list);
      let nextHeight = currentDrag.h - (py - currentDrag.y);
      if (nextHeight > max) nextHeight = max + (nextHeight - max) * 0.18;
      nextHeight = Math.max(0, nextHeight);
      h.set(nextHeight);
      y.set(item.vh - 8 - nextHeight);
      const to = next();

      const b =
        to.i < 0
          ? 5
          : to.s.list[to.i] < item.list[at.current] - 2
            ? 4
            : to.s.list[to.i] > item.list[at.current] + 2
              ? -4
              : 0;

      animate(bend, b, calm ? { duration: 0 } : glide);
    },
    [sizes, h, y, next, bend, calm],
  );

  const drop = useCallback(() => {
    const currentDrag = drag.current;
    if (!currentDrag) return;
    if (performance.now() - currentDrag.lt > 90) currentDrag.v = 0;
    const { i } = next();
    const speed = -currentDrag.v;
    const moved = currentDrag.on;
    drag.current = null;

    if (!moved) {
      stand(at.current);
      return;
    }

    if (i < 0) close();
    else stand(i, speed);
  }, [next, stand, close]);

  useEffect(() => {
    const element = body.current;
    if (!alive || !element) return;
    let startScroll = 0;
    let mine: boolean | null = null;
    let from1 = 0;

    const down = (event: TouchEvent) => {
      startScroll = event.touches[0].clientY;
      from1 = element.scrollTop;

      mine =
        event.touches.length > 1 || (event.target as Element).closest('input[type=range], textarea')
          ? false
          : null;
    };

    const move = (event: TouchEvent) => {
      const ty = event.touches[0].clientY;
      const dy = ty - startScroll;

      if (mine === null && Math.abs(dy) > 4) {
        mine = (dy > 0 && from1 <= 0) || (dy < 0 && h.get() < Math.max(...sizes().list) - 2);
        if (mine) start(ty);
      }

      if (mine) {
        event.preventDefault();
        pull(ty);
      }
    };

    const up = () => {
      if (mine) drop();
      mine = null;
    };

    element.addEventListener('touchstart', down, { passive: true });
    element.addEventListener('touchmove', move, { passive: false });
    element.addEventListener('touchend', up);
    element.addEventListener('touchcancel', up);

    return () => {
      element.removeEventListener('touchstart', down);
      element.removeEventListener('touchmove', move);
      element.removeEventListener('touchend', up);
      element.removeEventListener('touchcancel', up);
    };
  }, [alive, start, pull, drop, sizes, h]);

  const grip = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button || (event.target as Element).closest('.pkm-deck-shut')) return;
      start(event.clientY, event.pointerId);
    },

    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const currentDrag = drag.current;
      if (!currentDrag || currentDrag.id !== event.pointerId) return;
      pull(event.clientY);

      if (currentDrag.on && !event.currentTarget.hasPointerCapture(event.pointerId))
        event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerUp: drop,
    onPointerCancel: drop,
  };

  const inside = (c: SheetProps['children'] | SheetProps['foot']) => (typeof c === 'function' ? c(close) : c);

  return (
    <span className={cx('pkm-base pkm-deck', className)}>
      {label !== undefined && (
        <button
          ref={button}
          type="button"
          className="pkm-pill"
          aria-haspopup="dialog"
          aria-expanded={want}
          data-away={away || undefined}
          onClick={() => setWant(true)}
        >
          {icon && <Ink shape={icon} size={18} weight={1.5} />}
          {label}
        </button>
      )}
      {alive && (
        <dialog
          ref={layer}
          className="pkm-deck-layer"
          aria-labelledby={id}
          onCancel={(event) => {
            event.preventDefault();
            close();
          }}
          onPointerDown={(event) => {
            if (event.target === event.currentTarget || event.target === shade.current) close();
          }}
        >
          <div ref={shade} className="pkm-deck-shade" />
          <motion.div
            ref={card}
            className="pkm-deck-card"
            style={{ x, y, width: w, height: h, borderRadius: motionValue }}
          >
            <div ref={inner} className="pkm-deck-in">
              <div className="pkm-deck-grip" data-item {...grip}>
                {snaps.length > 1 ? (
                  <button
                    type="button"
                    className="pkm-deck-line"
                    aria-label={step < snaps.length - 1 ? labels.taller : labels.smaller}
                    onClick={() => {
                      if (!drag.current?.on) stand(step < snaps.length - 1 ? step + 1 : 0);
                    }}
                  >
                    <svg viewBox="0 0 36 20" width="36" height="20" aria-hidden="true">
                      <motion.path d={line} />
                    </svg>
                  </button>
                ) : (
                  <span className="pkm-deck-line">
                    <svg viewBox="0 0 36 20" width="36" height="20" aria-hidden="true">
                      <motion.path d={line} />
                    </svg>
                  </span>
                )}
                <div className="pkm-deck-head">
                  <h2 id={id} tabIndex={-1}>
                    {title}
                  </h2>
                  <button
                    type="button"
                    className="pkm-tap pkm-deck-shut"
                    aria-label={labels.close}
                    onClick={close}
                  >
                    <Ink shape="cross" size={20} weight={1.5} />
                  </button>
                </div>
              </div>
              <div ref={body} className="pkm-deck-body" data-item>
                <div ref={fit} className="pkm-deck-fit">
                  {inside(children)}
                </div>
              </div>
              {foot && (
                <div className="pkm-deck-foot" data-item>
                  {inside(foot)}
                </div>
              )}
            </div>
          </motion.div>
        </dialog>
      )}
    </span>
  );
}
