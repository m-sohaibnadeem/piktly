import { useCallback, useEffect, useId, useInsertionEffect, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { useIsoLayoutEffect, useNow } from '../../foundation/clock';
import { Ink, type InkShape } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { travel } from '../../foundation/point';
import { corner, glide, snap } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import { webLink } from '../../foundation/link';
import { useChange } from '../../foundation/base';
import { createSpiral, type Sheet, type Spiral } from './spiral';
import './image-maker.css';

export type Picture = {
  src: string;
  /** What can be seen in it. The words that asked for it, if you leave it out. */
  alt?: string;
};

export type MakeOptions = {
  signal: AbortSignal;
  /** The picture to change, when the words ask for a change. */
  from?: Picture;
  /** From 0 to 1. Only call it with a number that your service really gave you. */
  onProgress: (done: number) => void;
  /** An unfinished picture. It is drawn in ink, and gets its colours when the real one is there. */
  onPreview: (src: string) => void;
};

export type ImageMakerProps = {
  /** The words that ask for the picture. */
  prompt: string;
  make: (prompt: string, options: MakeOptions) => Promise<Picture | string>;
  /** Width divided by height, until the picture itself is there. */
  ratio?: number;
  /** Start at once. Without it there is a button to press. */
  auto?: boolean;
  /** Pictures that are there already, the newest last. */
  defaultPictures?: Picture[];
  onPictures?: (all: Picture[]) => void;
  startLabel?: string;
  busyLabel?: string;
  /** In the field for changes. `null` for no field. */
  changeLabel?: string | null;
  /** Name of the saved file, without an ending. */
  fileName?: string;
  className?: string;
};

type Phase = 'idle' | 'busy' | 'done' | 'failed';
type Version = Picture & { key: number };
const DOT = 56;
const BAR = 60;
const EDGE = 6;
let keys = 0;

const load = (src: string, open = true): Promise<HTMLImageElement> =>
  new Promise((yes, no) => {
    const image = new Image();
    if (open && /^https?:/.test(src)) image.crossOrigin = 'anonymous';

    image.onload = () =>
      image.decode
        ? image.decode().then(
            () => yes(image),
            () => yes(image),
          )
        : yes(image);

    image.onerror = () =>
      open && image.crossOrigin ? load(src, false).then(yes, no) : no(new Error('The picture didn’t arrive'));

    image.src = src;
  });

const shapeOf = (image: HTMLImageElement) =>
  Math.max(0.4, Math.min(3, (image.naturalWidth || 4) / (image.naturalHeight || 3)));

/**
 * A picture on its way from an AI: one line winds out of a point, shows what is known so far, and turns into
 * the picture.
 */
export function ImageMaker({
  prompt,
  make,
  ratio = 4 / 3,
  auto = true,
  defaultPictures,
  onPictures,
  startLabel = 'Draw it',
  busyLabel = 'Drawing',
  changeLabel = 'Say what to change',
  fileName = 'picture',
  className,
}: ImageMakerProps) {
  const id = useId();
  const calm = !!useReducedMotion();
  const outer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const spiral = useRef<Spiral>(null);
  const bar = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const photo = useRef<HTMLButtonElement>(null);

  const [all, setAll] = useState<Version[]>(() =>
    (defaultPictures ?? []).map((picture) => ({ ...picture, key: ++keys })),
  );

  const [at, setAt] = useState(Math.max(0, all.length - 1));
  const now = all[at] as Version | undefined;
  const [phase, setPhase] = useState<Phase>(all.length ? 'done' : 'idle');
  const [shown, setShown] = useState(!!all.length);
  const [form, setForm] = useState(ratio);
  const [wide, setWide] = useState(0);
  const [ask, setAsk] = useState('');
  const [asked, setAsked] = useState('');
  const [done, setDone] = useState<number | null>(null);
  const [trouble, setTrouble] = useState('');
  const [large, setLarge] = useState<ReturnType<typeof frameOf> | null>(null);
  const [seen, setSeen] = useState(false);
  const [quiet, setQuiet] = useState(auto && !all.length);
  const [pill, setPill] = useState(0);
  const pillOf = useRef<HTMLButtonElement>(null);
  const [note, setNote] = useState<{ on: 'copy' | 'save'; ok: boolean } | null>(null);
  const run = useRef<AbortController>(null);
  const [born, setBorn] = useState(0);
  const alive = useRef(true);
  const timer = useRef(0);
  const lists = useRef(all);

  useInsertionEffect(() => {
    lists.current = all;
  });

  const busy = phase === 'busy';
  const clock = useNow(busy, 500, asked);
  const secs = busy && clock ? Math.max(0, Math.floor((clock - born) / 1000)) : 0;
  const open = phase === 'busy' || phase === 'done' || (phase === 'failed' && !!trouble);
  const w = wide - 2 * EDGE;
  const h = w / form;

  useIsoLayoutEffect(() => {
    const element = outer.current!;
    const read = () => setWide(element.offsetWidth);
    read();
    const resizeObserver = new ResizeObserver(read);
    resizeObserver.observe(element);
    const item = createSpiral(canvas.current!);
    spiral.current = item;

    return () => {
      resizeObserver.disconnect();
      item.stop();
    };
  }, []);

  useIsoLayoutEffect(() => {
    if (w > 0) spiral.current!.size(w, h);
  }, [w, h]);

  const sheetOf = useCallback(async (src: string) => {
    const img = await load(src);
    return { img, sheet: (): Sheet => spiral.current!.sheet(img) };
  }, []);

  /** Draws a picture into the frame: all of it from the point, or over the one that is there. */
  const show = async (src: string, over: boolean, mine: () => boolean) => {
    const { img, sheet } = await sheetOf(src);
    if (!mine()) return false;
    flushSync(() => setForm(shapeOf(img)));

    if (calm) {
      spiral.current!.clear();
      setShown(true);
      return true;
    }

    if (await spiral.current!.finish(sheet(), over)) {
      if (!mine()) return false;
      flushSync(() => setShown(true));
      await img.decode?.().catch(() => {});

      requestAnimationFrame(() => {
        if (mine()) spiral.current?.clear();
      });

      return true;
    }

    return false;
  };

  const back = async (mine: () => boolean) => {
    const old = lists.current[lists.current.length - 1 < at ? lists.current.length - 1 : at];
    if (!calm) await spiral.current!.fold();
    if (!mine()) return;
    if (old) await show(old.src, true, mine).catch(() => setShown(true));
    else spiral.current!.clear();
  };

  const start = async (words: string) => {
    run.current?.abort();
    const stop = new AbortController();
    run.current = stop;
    const mine = () => alive.current && run.current === stop;
    const from = now;
    const visible = shown;
    setBorn(Date.now());
    setQuiet(false);
    setSeen(false);
    setAsked(words);
    setAsk(words);
    setTrouble('');
    setDone(null);
    setPhase('busy');
    setLarge(null);
    setNote(null);

    const folded = (async () => {
      if (from && !calm) {
        try {
          const { sheet } = await sheetOf(from.src);
          if (!mine()) return;
          const promise = spiral.current!.fold(visible ? sheet() : undefined);
          flushSync(() => setShown(false));
          await promise;
        } catch {
          /* gone in the meantime */
        }
      }

      if (mine()) {
        setShown(false);

        if (calm) spiral.current!.clear();
        else spiral.current!.wait();
      }
    })();

    let known = false;
    let sent = 0;

    try {
      const got = await make(words || prompt, {
        signal: stop.signal,
        from: words && from ? { src: from.src, alt: from.alt } : undefined,
        onProgress: (d) => {
          if (!mine() || !Number.isFinite(d)) return;
          known = true;
          const progress = Math.max(0, Math.min(1, d));
          setDone((x) => Math.max(x ?? 0, progress));

          void folded.then(() => {
            if (mine()) spiral.current!.follow(progress);
          });
        },

        onPreview: (src) => {
          const turn = ++sent;

          void Promise.all([sheetOf(src), folded]).then(
            ([{ img, sheet }]) => {
              if (!mine() || turn !== sent) return;
              flushSync(() => setForm(shapeOf(img)));

              if (calm) {
                spiral.current!.still(sheet());
                setSeen(true);
              } else spiral.current!.sketch(sheet(), known);
            },
            () => {},
          );
        },
      });

      const next = typeof got === 'string' ? { src: got } : got;
      await Promise.all([folded, load(next.src)]);
      if (!mine()) return;
      sent++;
      const version: Version = { alt: words ? `${prompt}. ${words}` : prompt, ...next, key: ++keys };
      const list = [...lists.current, version];
      lists.current = list;
      setAll(list);
      setAt(list.length - 1);
      setPhase('done');
      setAsk('');
      setAsked('');
      onPictures?.(list.map(({ src, alt }) => ({ src, alt })));
      await show(version.src, false, mine);
    } catch (reason) {
      if (!mine()) return;
      await folded;
      if (!mine()) return;
      setTrouble(reason instanceof Error && reason.message ? reason.message : 'It didn’t work');
      setPhase(lists.current.length ? 'done' : 'failed');
      await back(mine);
    }
  };

  const halt = () => {
    const before = run.current;
    before?.abort();
    const stop = new AbortController();
    run.current = stop;
    const mine = () => alive.current && run.current === stop;
    setPhase(all.length ? 'done' : 'idle');
    setDone(null);
    setAsked('');
    void back(mine);
  };

  const go = useRef(start);

  useInsertionEffect(() => {
    go.current = start;
  });

  const first = useRef(auto && !all.length);

  useEffect(() => {
    alive.current = true;

    const t = setTimeout(() => {
      if (first.current) {
        first.current = false;
        void go.current('');
      }
    }, 0);

    return () => {
      alive.current = false;
      clearTimeout(t);
      clearTimeout(timer.current);
      run.current?.abort();
    };
  }, []);

  const turn = (index: number) => {
    const version = all[index];
    if (!version) return;
    run.current?.abort();
    const stop = new AbortController();
    run.current = stop;
    const mine = () => alive.current && run.current === stop;
    const old = now;
    setAt(index);
    setTrouble('');

    void (async () => {
      try {
        if (old && !calm && shown) {
          const { sheet } = await sheetOf(old.src);
          if (!mine()) return;
          spiral.current!.lay(sheet());
        }

        if (!mine()) return;
        flushSync(() => setShown(false));
        await show(version.src, true, mine);
      } catch {
        if (mine()) setShown(true);
      }
    })();
  };

  const tell = (on: 'copy' | 'save', ok: boolean) => {
    if (!alive.current) return;
    setNote({ on, ok });
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(null), 1600);
  };

  const copy = async () => {
    try {
      const { img } = await sheetOf(now!.src);

      const png = new Promise<Blob>((yes, no) => {
        const element = document.createElement('canvas');
        element.width = img.naturalWidth;
        element.height = img.naturalHeight;
        element.getContext('2d')!.drawImage(img, 0, 0);
        element.toBlob((blob) => (blob ? yes(blob) : no(new Error())), 'image/png');
      });

      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
      tell('copy', true);
    } catch {
      tell('copy', false);
    }
  };

  const save = async () => {
    const anchor = document.createElement('a');

    try {
      const result = await (await fetch(now!.src)).blob();
      const end = (result.type.split('/')[1] ?? 'png').replace('jpeg', 'jpg').replace(/\+.*/, '');
      anchor.href = URL.createObjectURL(result);
      anchor.download = `${fileName}.${end}`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(anchor.href), 4000);
      tell('save', true);
    } catch {
      /* Another website keeps it: then it opens in a tab of its own. */
      const page = webLink(now!.src);

      if (page) {
        anchor.href = page;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.click();
      }

      tell('save', false);
    }
  };

  /* The buttons come out of the one that stops, and go back into it. */
  const ready = phase === 'done' && !trouble;

  const been = useRef(false);

  useIsoLayoutEffect(() => {
    const element = bar.current;
    if (!element || !wide) return;
    const items = element.querySelectorAll<HTMLElement>('[data-tool]');
    travel(items, element, { x: element.offsetWidth - 28, y: 28 }, ready, { still: calm || !been.current });
    been.current = true;
  }, [ready, calm, !wide]);

  const closed = phase === 'idle' && !quiet;

  useIsoLayoutEffect(() => {
    setPill(closed ? Math.min(wide || 9999, pillOf.current!.offsetWidth) : 0);
  }, [closed, startLabel, wide]);

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (ask.trim() && !busy) void start(ask.trim());
  };

  const flow = calm ? { duration: 0 } : glide;
  const bare = !wide && open;

  const full = bare
    ? { width: '100%', height: 'auto', '--_c': 28 }
    : open
      ? { width: wide, height: h + EDGE + BAR, '--_c': 28 }
      : { width: pill || DOT, height: DOT, '--_c': DOT / 2 };

  /* When the control in use goes away, the keyboard stays with the picture. */
  const inside = useRef(false);

  useEffect(() => {
    const element = outer.current!;

    const see = (event: Event) => {
      inside.current = element.contains(event.target as Node);
    };

    addEventListener('focusin', see);
    addEventListener('pointerdown', see);

    return () => {
      removeEventListener('focusin', see);
      removeEventListener('pointerdown', see);
    };
  }, []);

  useEffect(() => {
    if (!inside.current || large) return;

    const frame = requestAnimationFrame(() => {
      const element = document.activeElement;

      if (!element || element === document.body || element.closest('[inert], :disabled'))
        outer.current?.focus({ preventScroll: true });
    });

    return () => cancelAnimationFrame(frame);
  }, [phase, trouble, large]);

  /* When only the room around it changes, it is there at once. It glides when something happens in it. */
  const [byRoom, setByRoom] = useState(false);

  useChange(`${phase} ${open}`, () => setByRoom(false));
  useChange(wide, () => setByRoom(true));
  const jump = byRoom && open;

  const middle: InkShape | null = phase === 'failed' ? 'again' : null;

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={outer}
        className={'pkm-pic' + (className ? ' ' + className : '')}
        data-phase={phase}
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && busy) {
            event.stopPropagation();
            halt();
          }
        }}
        role="group"
        aria-label="Picture"
        aria-busy={busy || undefined}
      >
        <motion.div
          className="pkm-pic-card"
          initial={false}
          animate={full}
          transition={jump ? { duration: 0 } : flow}
          data-open={open || undefined}
        >
          {bare && <div style={{ paddingTop: `calc((100% - ${2 * EDGE}px) / ${form} + ${EDGE + BAR}px)` }} />}
          {closed && (
            <button ref={pillOf} type="button" className="pkm-pic-start" onClick={() => void start('')}>
              <Ink shape="pencil" size={20} weight={1.7} still />
              <span>{startLabel}</span>
            </button>
          )}
          <motion.div
            className="pkm-pic-frame"
            initial={false}
            animate={
              open
                ? { top: EDGE, left: EDGE, right: EDGE, bottom: BAR }
                : { top: 0, left: 0, right: 0, bottom: 0 }
            }
            transition={jump ? { duration: 0 } : flow}
          >
            {now && (
              <button
                ref={photo}
                type="button"
                className="pkm-pic-photo"
                aria-label={`${now.alt ?? prompt}. See it large`}
                disabled={!shown}
                style={{
                  width: wide ? w : '100%',
                  height: wide ? h : '100%',
                  opacity: shown && !large ? 1 : 0,
                }}
                onClick={() => setLarge(frameOf(photo.current!))}
              >
                <img src={now.src} alt="" draggable={false} />
              </button>
            )}
            <canvas
              ref={canvas}
              aria-hidden="true"
              style={{ width: Math.max(0, w), height: Math.max(0, h) }}
            />
            {calm && busy && !seen && (
              <span className="pkm-pic-still">
                <Ink shape="pencil" size={24} weight={1.7} />
              </span>
            )}
            <AnimatePresence>
              {middle && trouble && (
                <motion.button
                  key="again"
                  type="button"
                  className="pkm-pic-again"
                  aria-label="Try again"
                  initial={{ scale: 0.2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.2, opacity: 0 }}
                  whileTap={{ scale: 0.92 }}
                  transition={snap}
                  onClick={() => void start(asked)}
                >
                  <Ink shape={middle} size={22} weight={1.7} />
                </motion.button>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {ready && all.length > 1 && (
                <motion.div
                  className="pkm-pic-pages"
                  initial={{ scale: 0.3, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.3, opacity: 0 }}
                  transition={snap}
                  role="group"
                  aria-label="Versions"
                >
                  <button type="button" aria-label="Older" disabled={at === 0} onClick={() => turn(at - 1)}>
                    <Ink shape="left" size={18} weight={1.6} />
                  </button>
                  <span>
                    {at + 1} of {all.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Newer"
                    disabled={at === all.length - 1}
                    onClick={() => turn(at + 1)}
                  >
                    <Ink shape="right" size={18} weight={1.6} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
          <div ref={bar} className="pkm-pic-bar" inert={!open}>
            <form onSubmit={send} data-on={(ready && changeLabel !== null) || undefined}>
              {changeLabel !== null && (
                <input
                  ref={field}
                  id={id + 'f'}
                  value={ready ? ask : ''}
                  onChange={(event) => setAsk(event.target.value)}
                  aria-label={changeLabel}
                  placeholder={ready ? changeLabel : ''}
                  disabled={!ready}
                  enterKeyHint="send"
                  autoComplete="off"
                />
              )}
              {changeLabel !== null && (
                <motion.button
                  type="submit"
                  aria-label="Change it"
                  initial={false}
                  animate={ready && ask.trim() ? { scale: 1, opacity: 1 } : { scale: 0.2, opacity: 0 }}
                  transition={snap}
                  inert={!ready || !ask.trim()}
                  className="pkm-pic-send"
                >
                  <Ink shape="up" size={18} weight={1.7} />
                </motion.button>
              )}
              <span
                className="pkm-pic-say"
                data-bad={!!trouble || undefined}
                aria-hidden={ready || undefined}
              >
                {busy ? (
                  <>
                    <Fit text={asked || busyLabel} />
                    <i>
                      {done !== null ? (
                        <>
                          <Figures value={Math.round(done * 100)} size={17} weight={1.4} live />%
                        </>
                      ) : secs > 2 ? (
                        <>
                          <Figures value={secs} size={17} weight={1.4} /> s
                        </>
                      ) : null}
                    </i>
                  </>
                ) : trouble ? (
                  <span>{trouble}</span>
                ) : null}
              </span>
            </form>
            <div className="pkm-pic-tools">
              <button
                type="button"
                data-tool
                aria-label="Make another"
                inert={!ready}
                onClick={() => void start('')}
              >
                <Ink shape="again" size={20} weight={1.6} />
              </button>
              <Tool
                shape={note?.on !== 'copy' ? 'copy' : note.ok ? 'check' : 'cross'}
                label="Copy"
                ready={ready}
                onClick={() => void copy()}
              />
              <Tool
                shape={note?.on !== 'save' ? 'save' : note.ok ? 'check' : 'right'}
                label="Save"
                ready={ready}
                onClick={() => void save()}
              />
              <motion.button
                type="button"
                className="pkm-pic-stop"
                aria-label={trouble ? 'Try again' : 'Stop'}
                initial={false}
                animate={ready || phase === 'failed' ? { scale: 0.2, opacity: 0 } : { scale: 1, opacity: 1 }}
                transition={flow}
                inert={ready || phase === 'failed'}
                whileTap={{ scale: 0.92 }}
                onClick={() => (busy ? halt() : void start(asked))}
              >
                <Ink shape={trouble ? 'again' : 'stop'} size={20} weight={1.7} />
              </motion.button>
              {trouble && phase === 'done' && (
                <button
                  type="button"
                  className="pkm-pic-drop"
                  aria-label="Leave it"
                  onClick={() => {
                    setTrouble('');
                    setAsk(asked);
                  }}
                >
                  <Ink shape="cross" size={18} weight={1.6} />
                </button>
              )}
            </div>
          </div>
        </motion.div>
        <span className="pkm-sr" role="status">
          {busy
            ? asked || busyLabel
            : trouble
              ? trouble
              : phase === 'done' && shown
                ? 'The picture is there'
                : ''}
          {note
            ? note.on === 'copy'
              ? note.ok
                ? 'Copied'
                : 'It couldn’t be copied'
              : note.ok
                ? 'Saved'
                : 'Opened in a new tab'
            : ''}
        </span>
        {large && now && (
          <Large
            picture={now}
            alt={now.alt ?? prompt}
            fromRef={photo}
            start={large}
            calm={calm}
            onGone={() => {
              setLarge(null);
              requestAnimationFrame(() => photo.current?.focus({ preventScroll: true }));
            }}
          />
        )}
      </div>
    </MotionConfig>
  );
}

/** The picture itself moves to the front and grows, and goes back to its place. */

/** The picture where it lies in its card. It grows large from there. */
const frameOf = (element: HTMLElement) => {
  const rect = element.getBoundingClientRect();

  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    borderRadius: corner(22),
  };
};

function Tool({
  shape,
  label,
  ready,
  onClick,
}: {
  shape: InkShape;
  label: string;
  ready: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" data-tool aria-label={label} inert={!ready} onClick={onClick}>
      <Ink shape={shape} size={20} weight={1.6} />
    </button>
  );
}

function Large({
  picture,
  alt,
  fromRef,
  start,
  calm,
  onGone,
}: {
  picture: Picture;
  alt: string;
  fromRef: React.RefObject<HTMLButtonElement | null>;
  start: ReturnType<typeof frameOf>;
  calm: boolean;
  onGone: () => void;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [on, setOn] = useState(true);
  const gone = useRef(onGone);

  useInsertionEffect(() => {
    gone.current = onGone;
  });

  const [box, setBox] = useState(start);

  const fit = useCallback(() => {
    const rect = fromRef.current!.getBoundingClientRect();
    const ratio = rect.width / rect.height;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const pad = vw < 600 ? 10 : 40;
    const width = Math.min(vw - 2 * pad, (vh - 2 * Math.max(pad, 64)) * ratio, 1600);

    return {
      left: (vw - width) / 2,
      top: (vh - width / ratio) / 2,
      width,
      height: width / ratio,
      borderRadius: corner(16),
    };
  }, [fromRef]);

  useIsoLayoutEffect(() => {
    const element = layer.current!;
    if (element.showPopover && !element.matches(':popover-open')) element.showPopover();
    setBox(fit());
    close.current?.focus({ preventScroll: true });
    const size = () => setBox(fit());
    addEventListener('resize', size);
    return () => removeEventListener('resize', size);
  }, [fit]);

  const shut = useCallback(() => {
    setOn(false);
    setBox(frameOf(fromRef.current!));
  }, [fromRef]);

  useEffect(() => {
    const element = layer.current!;

    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        shut();
      }

      if (event.key === 'Tab') {
        event.preventDefault();
        close.current?.focus();
      }
    };

    const still = (event: Event) => {
      if (
        !(event as TouchEvent).touches ||
        ((event as TouchEvent).touches.length < 2 && (window.visualViewport?.scale ?? 1) <= 1.01)
      )
        event.preventDefault();
    };

    /* two fingers may zoom */
    addEventListener('keydown', key, true);

    element.addEventListener('wheel', still, { passive: false });
    element.addEventListener('touchmove', still, { passive: false });

    return () => {
      removeEventListener('keydown', key, true);
      element.removeEventListener('wheel', still);
      element.removeEventListener('touchmove', still);
    };
  }, [shut]);

  const flow = calm ? { duration: 0 } : glide;

  return (
    <div
      ref={layer}
      className="pkm-pic-layer"
      popover="manual"
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onClick={shut}
    >
      <motion.div
        className="pkm-pic-dim"
        initial={{ opacity: 0 }}
        animate={{ opacity: on ? 1 : 0 }}
        transition={{ duration: calm ? 0 : 0.25 }}
      />
      <motion.img
        ref={img}
        src={picture.src}
        alt={alt}
        draggable={false}
        initial={start}
        animate={box}
        transition={flow}
        onAnimationComplete={() => {
          if (!on) gone.current();
        }}
      />
      <motion.button
        ref={close}
        type="button"
        aria-label="Close"
        initial={{ scale: 0.2, opacity: 0 }}
        animate={on ? { scale: 1, opacity: 1 } : { scale: 0.2, opacity: 0 }}
        transition={flow}
      >
        <Ink shape="cross" size={20} weight={1.6} />
      </motion.button>
    </div>
  );
}
