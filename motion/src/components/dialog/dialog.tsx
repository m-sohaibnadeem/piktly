import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { MotionConfig, animate, motion, useReducedMotion } from 'motion/react';
import { ActionButton } from '../action-button/action-button';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink, type InkShape } from '../../foundation/ink';
import { travel } from '../../foundation/point';
import { corner, glide, spring } from '../../foundation/springs';
import { Fit, Written } from '../../foundation/written';
import { hold } from '../../foundation/hold';
import { Drawn } from '../../foundation/drawn';
import './dialog.css';

const WORDS = {
  close: 'Close',
  discard: 'Discard what you changed?',
  keep: 'Keep editing',
  throwAway: 'Discard',
  failed: 'That didn’t work. Try again.',
};

export type DialogWords = typeof WORDS;

export type DialogProps = {
  /**
   * The button that becomes the dialog. Leave it out to open it yourself with `open`: it then comes out of
   * the thing that had the focus.
   */
  label?: string;
  icon?: InkShape;
  disabled?: boolean;
  /** Without it, the words of the button. */
  title?: string;
  text?: ReactNode;
  children?: ReactNode | ((close: () => void) => ReactNode);
  /** The button that does it, like "Rename". Without it there are no buttons. */
  confirm?: string;
  cancel?: string | null;
  /**
   * Gets everything that was filled in. Return a promise and it waits. Throw an Error to say what went
   * wrong, return `false` to stay open.
   */
  onConfirm?: (data: FormData, signal: AbortSignal) => unknown;
  /** Said by the button for a moment when it has worked, like "Renamed". */
  done?: string;
  tone?: 'ink' | 'danger';
  /** Ask before closing it when something was changed inside. */
  guard?: boolean;
  /** Only the buttons close it, not a press beside it. */
  mustAnswer?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * It is back in its place. `worked` when `onConfirm` went well. Take the thing it was about off the page
   * here, not before.
   */
  onClosed?: (worked: boolean) => void;
  width?: number;
  words?: Partial<DialogWords>;
  className?: string;
};

/**
 * Puts something somewhere at once, so that not even the first frame is wrong, and tells the spring where it
 * is.
 */
const put = (element: HTMLElement, at: Record<string, number>) => {
  const px = (key: string) => (at[key] === undefined ? undefined : `${at[key]}px`);

  for (const key of ['left', 'top', 'width', 'height'])
    if (at[key] !== undefined) element.style.setProperty(key, px(key)!);

  if (at.borderRadius !== undefined) element.style.borderRadius = px('borderRadius')!;
  if (at['--_m'] !== undefined) element.style.setProperty('--_m', String(at['--_m']));
  if (at.x !== undefined || at.scale !== undefined)
    element.style.transform = `translate(${at.x ?? 0}px, ${at.y ?? 0}px) scale(${at.scale ?? 1})`;

  from.set(element, { ...from.get(element), ...at });
};

const from = new WeakMap<HTMLElement, Record<string, number>>();

/** The first move after `put` starts from there, every later one from wherever it is. */
const move = (element: HTMLElement, to: Record<string, number>, how: object) => {
  const f = from.get(element);
  from.delete(element);

  animate(
    element,
    (f
      ? Object.fromEntries(
          Object.entries(to).map(([key, value]) => [key, key in f ? [f[key], value] : value]),
        )
      : to) as Record<string, number>,
    how,
  );
};

type Box = { x: number; y: number; w: number; h: number; r: number };

/** What is filled in right now, to see later whether anything has changed. */
const filled = (form: HTMLFormElement | null) =>
  JSON.stringify(
    [...(form?.elements ?? [])].map((element) =>
      element instanceof HTMLInputElement && (element.type === 'checkbox' || element.type === 'radio')
        ? element.checked
        : element instanceof HTMLInputElement ||
            element instanceof HTMLTextAreaElement ||
            element instanceof HTMLSelectElement
          ? element.value
          : 0,
    ),
  );

/**
 * A dialog that is its own button: the button grows into it, its words become the title, its icon becomes
 * the cross, and it folds back into the place that was kept for it.
 */
export function Dialog({
  label,
  icon,
  disabled,
  title = label ?? '',
  text,
  children,
  confirm,
  cancel = 'Cancel',
  onConfirm,
  done,
  tone = 'ink',
  guard = true,
  mustAnswer = false,
  open,
  onOpenChange,
  onClosed,
  width = 440,
  words,
  className,
}: DialogProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [own, setOwn] = useState(false);
  const want = open ?? own;
  const [alive, setAlive] = useState(false);
  const [away, setAway] = useState(false);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState('');
  const [told, setTold] = useState(false);
  const [wide, setWide] = useState<number>();
  const button = useRef<HTMLButtonElement>(null);
  const size = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLDialogElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLFormElement>(null);
  const name = useRef<HTMLDivElement>(null);
  const cross = useRef<HTMLButtonElement>(null);
  const source = useRef<Element | null>(null);
  const start = useRef('');
  const work = useRef<AbortController | null>(null);
  const worked = useRef(false);
  const timersRef = useRef({ end: 0, told: 0 });
  const drag = useRef<{ id: number; x: number; y: number; t: number; vy: number; dy: number } | null>(null);
  const up = useRef(false);
  const last = useRef(want);
  const flow = calm ? { duration: 0 } : glide;

  /* The place it comes from: its button, or one point on whatever opened it. */
  const home = useCallback((): Box => {
    const element = button.current;

    if (element?.isConnected) {
      const rect = element.getBoundingClientRect();
      return { x: rect.left, y: rect.top, w: rect.width, h: rect.height, r: corner(rect.height / 2) };
    }

    const target = source.current;
    const box = target?.isConnected && target !== document.body ? target.getBoundingClientRect() : null;

    return box?.width
      ? { x: box.left + box.width / 2, y: box.top + box.height / 2, w: 0, h: 0, r: 0 }
      : { x: innerWidth / 2, y: innerHeight / 2, w: 0, h: 0, r: 0 };
  }, []);

  const place = useCallback((): Box => {
    const vw = document.documentElement.clientWidth;
    const visualViewport = window.visualViewport;
    const vh = visualViewport?.height ?? innerHeight;
    const top = visualViewport?.offsetTop ?? 0;
    const form = inner.current!;
    const w = Math.min(width, vw - 24);
    form.style.width = `${w}px`;
    form.style.maxHeight = `${vh - 24}px`;
    const h = form.offsetHeight;

    return {
      x: (vw - w) / 2,
      y: top + (vw < 560 ? vh - h - 12 : Math.max(12, (vh - h) * 0.46)),
      w,
      h,
      r: corner(28),
    };
  }, [width]);

  const go = useCallback((box: Box, now: boolean, first = false) => {
    const at = { left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: box.r };

    if (first) put(card.current!, at);
    else move(card.current!, at, now ? { duration: 0 } : glide);
  }, []);

  /** The title and the cross, either in their own place or in the place they have on the button. */
  const parts = useCallback((on: boolean, box: Box, now: boolean, first = false) => {
    const set = (element: HTMLElement, at: Record<string, number>) =>
      first ? put(element, at) : move(element, at, now ? { duration: 0 } : glide);

    const target = name.current!;
    const buttonElement = cross.current!;
    const words1 = button.current?.querySelector('[data-words]')?.getBoundingClientRect();
    const mark = button.current?.querySelector('[data-mark]')?.getBoundingClientRect();

    set(
      target,
      on
        ? { x: 0, y: 0, scale: 1, '--_m': 0 }
        : words1
          ? {
              x: words1.left - box.x - target.offsetLeft,
              y: words1.top - box.y - target.offsetTop - 1,
              scale: 0.8,
              '--_m': 100,
            }
          : { x: -target.offsetLeft, y: -target.offsetTop, scale: 0.1, '--_m': 0 },
    );

    set(
      buttonElement,
      on
        ? { x: 0, y: 0 }
        : {
            x: (mark ? mark.left - box.x + mark.width / 2 : box.w / 2) - buttonElement.offsetLeft - 22,
            y: box.h / 2 - buttonElement.offsetTop - 22,
          },
    );
  }, []);

  /** The page behind gets quieter, all of it at once and slowly enough not to be noticed. */
  const dim = useCallback((on: boolean, now: boolean) => {
    animate(
      shade.current!,
      { opacity: on ? 1 : 0 },
      now ? { duration: 0 } : { duration: on ? 0.42 : 0.36, ease: [0.4, 0, 0.3, 1] },
    );
  }, []);

  const after = useRef({ onClosed, done });

  useIsoLayoutEffect(() => {
    after.current = { onClosed, done: label === undefined ? undefined : done };
  });

  const items = () => inner.current!.querySelectorAll<HTMLElement>('[data-item]');

  const finish = useCallback(() => {
    const timers = timersRef.current;
    clearTimeout(timers.end);
    if (!up.current) return;
    up.current = false;
    if (layer.current?.open) layer.current.close();
    const element = button.current ?? source.current;
    if (element instanceof HTMLElement && element.isConnected) element.focus({ preventScroll: true });
    setAway(false);
    setAlive(false);
    setBusy(false);
    setAsking(false);
    setProblem('');
    const ok = worked.current;
    worked.current = false;
    after.current.onClosed?.(ok);

    if (ok && after.current.done) {
      setTold(true);
      timers.told = window.setTimeout(() => setTold(false), 2000);
    }
  }, []);

  const unfold = useCallback(() => {
    const timers = timersRef.current;
    clearTimeout(timers.end);
    const box = home();
    const fresh = !up.current;
    up.current = true;

    if (fresh) {
      go(box, true, true);
      parts(false, box, true, true);
      start.current = filled(inner.current);
    }

    setAway(true);
    const now = calm;
    const otherBox = place();
    go(otherBox, now);
    parts(true, box, now);
    dim(true, now);
    animate(card.current!, { x: 0, y: 0 }, { duration: 0 });
    travel(items(), inner.current!, { x: box.w / 2, y: box.h / 2 }, true);
  }, [calm, go, home, parts, place, dim]);

  const fold = useCallback(() => {
    const timers = timersRef.current;
    const box = home();
    work.current?.abort();
    work.current = null;
    go(box, calm);
    parts(false, box, calm);
    dim(false, calm);
    animate(card.current!, { x: 0, y: 0 }, calm ? { duration: 0 } : glide);
    travel(items(), inner.current!, { x: box.w / 2, y: box.h / 2 }, false);
    setAway(false);
    clearTimeout(timers.end);
    timers.end = window.setTimeout(finish, calm ? 0 : 440);
  }, [calm, finish, go, home, parts, dim]);

  const act = useRef({ unfold, fold });

  useIsoLayoutEffect(() => {
    act.current = { unfold, fold };
  });

  useIsoLayoutEffect(() => {
    const timers = timersRef.current;

    if (want && !alive) {
      source.current = document.activeElement;
      clearTimeout(timers.told);
      setTold(false);
      setAlive(true);
    } else if (alive && last.current !== want) {
      if (want) act.current.unfold();
      else act.current.fold();
    }

    last.current = want;
  }, [want, alive]);

  useIsoLayoutEffect(() => {
    if (!alive) return;
    const dialog = layer.current!;
    const free = hold();
    dialog.showModal();
    act.current.unfold();
    const from = performance.now();
    let tall = inner.current!.offsetHeight;
    let wide1 = inner.current!.offsetWidth;

    /* Small steps are something inside that is moving already: then it keeps up. Large ones it takes at its
       own pace. */
    const follow = (reason?: unknown) => {
      if (!last.current || !up.current) return;
      const box = place();
      const step = Math.abs(box.h - tall);
      const same = Array.isArray(reason) && !step && box.w === wide1;
      tall = box.h;
      wide1 = box.w;

      if (!same)
        go(
          box,
          matchMedia('(prefers-reduced-motion: reduce)').matches ||
            (step < 14 && performance.now() - from > 520),
        );
    };

    const resizeObserver = new ResizeObserver(follow);
    resizeObserver.observe(inner.current!);
    addEventListener('resize', follow);
    window.visualViewport?.addEventListener('resize', follow);

    return () => {
      resizeObserver.disconnect();
      removeEventListener('resize', follow);
      window.visualViewport?.removeEventListener('resize', follow);
      up.current = false;
      free();
      if (dialog.open) dialog.close();
    };
  }, [alive, go, place]);

  useEffect(
    () => () => {
      const timers = timersRef.current;
      clearTimeout(timers.end);
      clearTimeout(timers.told);
      work.current?.abort();
    },
    [],
  );

  useIsoLayoutEffect(() => {
    const element = size.current;
    if (!element) return;
    const read = () => setWide(element.offsetWidth);
    read();
    const resizeObserver = new ResizeObserver(read);
    resizeObserver.observe(element);
    return () => resizeObserver.disconnect();
  }, [label === undefined]);

  const set = (next: boolean) => {
    if (open === undefined) setOwn(next);
    onOpenChange?.(next);
  };

  /** It is held: it gives a little towards the hand, and comes back. */
  const tug = (x: number, y: number) => {
    if (calm) return;
    const rect = card.current!.getBoundingClientRect();
    const dx = x - rect.left - rect.width / 2;
    const dy = y - rect.top - rect.height / 2;
    const distance = Math.hypot(dx, dy) || 1;
    animate(card.current!, { x: 0 }, { ...spring(520, 17), velocity: (dx / distance) * 420 });
    animate(card.current!, { y: 0 }, { ...spring(520, 17), velocity: (dy / distance) * 420 });
  };

  const leave = (at?: { x: number; y: number }, outside = false) => {
    if (!want) return;
    if (asking) {
      setAsking(false);
      if (at) tug(at.x, at.y);
      return;
    }

    if (outside && mustAnswer) {
      tug(at!.x, at!.y);
      return;
    }

    if (guard && confirm && !busy && filled(inner.current) !== start.current) {
      setProblem('');
      setAsking(true);
      if (at) tug(at.x, at.y);

      requestAnimationFrame(() =>
        inner.current?.querySelector<HTMLElement>('.pkm-dg-foot button')?.focus({ preventScroll: true }),
      );

      return;
    }

    set(false);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (busy || !want) return;
    if (asking) {
      set(false);
      return;
    }

    setProblem('');
    const controller = new AbortController();
    work.current = controller;
    let ok = true;

    try {
      const result = onConfirm?.(new FormData(event.currentTarget), controller.signal);

      if (typeof (result as PromiseLike<unknown> | undefined)?.then === 'function') {
        setBusy(true);
        ok = (await result) !== false;
      } else ok = result !== false;
    } catch (reason) {
      if (controller.signal.aborted) return;
      ok = false;
      setProblem(reason instanceof Error && reason.message ? reason.message : labels.failed);
    }

    if (controller.signal.aborted || work.current !== controller) return;
    work.current = null;
    setBusy(false);

    if (ok) {
      worked.current = true;
      set(false);
    }
  };

  /* Pull it down by its top to put it away. */
  const grab = (event: PointerEvent) => {
    if (!want || event.button || (event.target as Element).closest('button, a, input')) return;

    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      t: event.timeStamp,
      vy: 0,
      dy: 0,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const pull = (event: PointerEvent) => {
    const currentDrag = drag.current;
    if (!currentDrag || currentDrag.id !== event.pointerId) return;
    const dy = event.clientY - currentDrag.y;
    currentDrag.vy = ((dy - currentDrag.dy) / Math.max(1, event.timeStamp - currentDrag.t)) * 1000;
    currentDrag.t = event.timeStamp;
    currentDrag.dy = dy;

    animate(
      card.current!,
      { x: (event.clientX - currentDrag.x) * 0.16, y: dy > 0 ? dy : dy * 0.16 },
      { duration: 0 },
    );
  };

  const release = (event: PointerEvent) => {
    const currentDrag = drag.current;
    if (!currentDrag || currentDrag.id !== event.pointerId) return;
    drag.current = null;

    const far =
      event.type !== 'pointercancel' &&
      (currentDrag.dy > 120 ||
        (currentDrag.dy > 24 && currentDrag.vy > 650 && event.timeStamp - currentDrag.t < 60));

    if (far && !mustAnswer && !(guard && confirm && filled(inner.current) !== start.current)) {
      set(false);
      return;
    }

    animate(card.current!, { x: 0, y: 0 }, flow);
    if (far) leave();
  };

  const main = asking ? labels.throwAway : confirm;
  const line = asking ? labels.discard : problem;
  const other = asking ? labels.keep : cancel;

  return (
    <MotionConfig reducedMotion="user">
      <span className={'pkm-dg' + (className ? ' ' + className : '')} data-tone={tone}>
        {label !== undefined && (
          <motion.button
            ref={button}
            type="button"
            className="pkm-dg-open"
            data-away={alive || undefined}
            data-done={told || undefined}
            aria-label={told ? done : label}
            aria-haspopup="dialog"
            aria-expanded={want}
            disabled={disabled}
            initial={false}
            animate={wide ? { width: wide } : undefined}
            transition={flow}
            onClick={() => set(true)}
          >
            <span ref={size} className="pkm-dg-size">
              {(icon || told) && (
                <i data-mark>
                  <Ink shape={told ? 'check' : icon!} size={18} weight={1.6} />
                </i>
              )}
              <span data-words>
                <Fit text={told ? done! : label} />
              </span>
            </span>
          </motion.button>
        )}
        {alive && (
          <dialog
            ref={layer}
            className="pkm-dg-layer"
            role={mustAnswer || tone === 'danger' ? 'alertdialog' : undefined}
            aria-labelledby={`${id}t`}
            aria-describedby={text ? `${id}d` : undefined}
            onClick={(event) => event.stopPropagation()}
            onCancel={(event) => {
              if (event.target === event.currentTarget) {
                event.preventDefault();
                leave();
              }
            }}
            onClose={(event) => {
              if (event.target === event.currentTarget && !event.currentTarget.open && up.current) {
                finish();
                if (want) set(false);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && !event.defaultPrevented) {
                event.preventDefault();
                event.stopPropagation();
                leave();
              }
            }}
            onPointerDown={(event) => {
              if (!card.current?.contains(event.target as Node)) {
                event.preventDefault();
                leave({ x: event.clientX, y: event.clientY }, true);
              }
            }}
          >
            <div ref={shade} className="pkm-dg-shade" />
            <div ref={card} className="pkm-dg-card">
              <form
                ref={inner}
                className="pkm-dg-in"
                noValidate={asking}
                onSubmit={submit}
                onInput={() => {
                  if (asking) setAsking(false);
                  if (problem) setProblem('');
                }}
                aria-busy={busy || undefined}
              >
                <div
                  className="pkm-dg-top"
                  onPointerDown={grab}
                  onPointerMove={pull}
                  onPointerUp={release}
                  onPointerCancel={release}
                >
                  <div
                    ref={name}
                    className="pkm-dg-name"
                    data-same={label === undefined || label === title || undefined}
                  >
                    <h2 id={`${id}t`}>{title}</h2>
                    {label !== undefined && label !== title && <span aria-hidden="true">{label}</span>}
                  </div>
                  {text && (
                    <div data-item id={`${id}d`} className="pkm-dg-text">
                      {text}
                    </div>
                  )}
                </div>
                {children !== undefined && (
                  <div data-item className="pkm-dg-body">
                    {typeof children === 'function' ? (
                      <Drawn draw={children} with={() => leave()} />
                    ) : (
                      children
                    )}
                  </div>
                )}
                {confirm && (
                  <div data-item className="pkm-dg-foot">
                    <p
                      className="pkm-dg-line"
                      data-on={!!line || undefined}
                      data-bad={(!!problem && !asking) || undefined}
                    >
                      <Written text={line} />
                    </p>
                    {other && (
                      <ActionButton
                        tone="soft"
                        onPress={() => {
                          if (asking) setAsking(false);
                          else leave();
                        }}
                        rest={1}
                      >
                        {other}
                      </ActionButton>
                    )}
                    <ActionButton
                      type="submit"
                      tone={asking || tone === 'danger' ? 'danger' : 'ink'}
                      state={busy ? 'busy' : 'idle'}
                    >
                      {main!}
                    </ActionButton>
                  </div>
                )}
                <button
                  ref={cross}
                  type="button"
                  className="pkm-dg-x"
                  data-home={!away || undefined}
                  aria-label={labels.close}
                  onClick={() => leave()}
                >
                  <Ink shape={away ? 'cross' : (icon ?? null)} size={18} weight={1.6} time={0.36} />
                </button>
              </form>
            </div>
            <span className="pkm-sr" role="alert">
              {line}
            </span>
          </dialog>
        )}
      </span>
    </MotionConfig>
  );
}

/** A field that is one line, drawn over by the pen while you write on it. */
export function DialogField({
  label,
  className,
  ...rest
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={'pkm-dg-field' + (className ? ' ' + className : '')}>
      <span>{label}</span>
      <input autoComplete="off" {...rest} />
      <i />
    </label>
  );
}
