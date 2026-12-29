import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
  type ReactNode,
} from 'react';
import { MotionConfig, motion } from 'motion/react';
import { clamp, cx, say, useChange, useSeen, useServed } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Fold } from '../../foundation/fold';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { glide, snap } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import { lineOf, shorten } from './peaks';
import { createTape, HOME, type Mode, type Mood } from './tape';
import './audio-player.css';
export { peaksFrom, peaksOf } from './peaks';

export type Chapter = {
  /** Seconds from the start. */
  at: number;
  name: string;
  note?: string;
};

export type AudioPlayerHandle = {
  play: () => void;
  pause: () => void;
  /** In seconds. */
  seek: (to: number) => void;
  /** How loud it is right now, from 0 to 1. */
  level: () => number;
  readonly audio: HTMLAudioElement | null;
};

export type AudioPlayerProps = {
  src: string;
  title: string;
  /** Whose it is, or when it was made. */
  by?: ReactNode;
  /**
   * How loud it is, from 0 to 1, many times a second. `peaksOf(src)` gives you that. Without it the line is
   * straight.
   */
  peaks?: readonly number[];
  /** In seconds. Until the file says it itself. */
  duration?: number;
  chapters?: Chapter[];
  /** A small picture of it, for the lock screen of a phone. */
  cover?: string;
  speeds?: number[];
  onPlay?: () => void;
  onPause?: () => void;
  onEnd?: () => void;
  /** About four times a second, in seconds. */
  onTime?: (at: number) => void;
  words?: Partial<Words>;
  ref?: Ref<AudioPlayerHandle>;
  className?: string;
};

const WORDS = {
  play: 'Play',
  pause: 'Pause',
  place: 'Place in the recording',
  of: '{at} of {all}',
  back: '15 seconds back',
  ahead: '30 seconds ahead',
  speed: 'Speed',
  volume: 'Volume',
  chapters: 'Chapters',
  left: 'Show what is left',
  whole: 'Show how long it is',
  failed: 'This couldn’t be loaded.',
  again: 'Try again',
};

type Words = typeof WORDS;

const clock = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds + 1e-6));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

const digits = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds + 1e-6));
  return Math.floor(whole / 60) + (whole % 60) / 100;
};

const spoken = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  return `${minutes ? minutes + ' min ' : ''}${whole % 60} s`;
};

/* Two sounds at once is one too many. */
let playing: HTMLAudioElement | null = null;

const PLAY = ['M9 6.6L13.6 9.3L13.6 14.7L9 17.4Z', 'M13.6 9.3L18.2 12L18.2 12L13.6 14.7Z'];
const PAUSE = ['M8 7L10.6 7L10.6 17L8 17Z', 'M13.4 7L16 7L16 17L13.4 17Z'];

/**
 * A recording as one line on a string. The point runs out of the button and along it; pull the line
 * anywhere, and it goes on from there.
 */
export function AudioPlayer({
  src,
  title,
  by,
  peaks,
  duration: given = 0,
  chapters = [],
  cover,
  speeds = [0.8, 1, 1.2, 1.5, 2],
  onPlay,
  onPause,
  onEnd,
  onTime,
  words,
  ref,
  className,
}: AudioPlayerProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const past = useRef<SVGPathElement>(null);
  const next = useRef<SVGPathElement>(null);
  const tail = useRef<SVGPathElement>(null);
  const cutA = useRef<SVGRectElement>(null);
  const cutB = useRef<SVGRectElement>(null);
  const point = useRef<HTMLElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const beads = useRef<SVGPathElement>(null);
  const tape = useRef<ReturnType<typeof createTape>>(null);
  const range = useRef<HTMLInputElement>(null);
  const [on, setOn] = useState(false);
  const [begun, setBegun] = useState(false);
  const [wait, setWait] = useState(false);
  const [bad, setBad] = useState(false);
  const [at, setAt] = useState(0);
  const [long, setLong] = useState(given);
  const [mode, setMode] = useState<Mode>('time');
  const [rate, setRate] = useState(1);
  const [vol, setVol] = useState(1);
  const [left, setLeft] = useState(false);
  const [open, setOpen] = useState(false);
  const [scrub, setScrub] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [loudKnob, setKnob] = useState(false);
  const seen = useSeen(root, 0.4);
  const served = useServed();
  const all = long || given || 0;

  const now = useRef({
    all,
    begun,
    mode,
    rate,
    vol,
    scrub: null as number | null,
    peaks,
    on,
    onPlay,
    onPause,
    onEnd,
    onTime,
    speeds,
  });

  useIsoLayoutEffect(() => {
    now.current = {
      ...now.current,
      all,
      begun,
      mode,
      rate,
      vol,
      peaks,
      on,
      onPlay,
      onPause,
      onEnd,
      onTime,
      speeds,
    };
  });

  const shown = scrub ?? at;

  const marks = useMemo(
    () => (all ? chapters.map((chapter) => chapter.at / all).filter((x) => x > 0 && x < 1) : []),
    [chapters, all],
  );

  const place = (seconds: number) => {
    let i = -1;

    chapters.forEach((chapter, j) => {
      if (chapter.at <= seconds + 0.05) i = j;
    });

    return i;
  };

  const here = place(shown);
  const goal = useRef<number | null>(null);

  const level = useCallback(() => {
    const element = audio.current;
    const currentNow = now.current;
    if (!element || element.paused || !currentNow.peaks?.length || !currentNow.all) return 0;
    const x = (element.currentTime / currentNow.all) * currentNow.peaks.length;
    const i = Math.min(currentNow.peaks.length - 1, Math.floor(x));
    const b = currentNow.peaks[Math.min(currentNow.peaks.length - 1, i + 1)];
    return (currentNow.peaks[i] + (b - currentNow.peaks[i]) * (x - i)) * element.volume;
  }, []);

  useIsoLayoutEffect(() => {
    const item = createTape({
      svg: svg.current!,
      past: past.current!,
      next: next.current!,
      tail: tail.current!,
      cutA: cutA.current!,
      cutB: cutB.current!,
      point: point.current!,
      tag: tag.current!,
      beads: beads.current!,
      level,
      at: () => {
        const currentNow = now.current;

        if (currentNow.mode === 'speed') {
          const values = currentNow.speeds;
          let i = values.indexOf(currentNow.rate);
          if (i < 0) i = 0;
          return values.length > 1 ? i / (values.length - 1) : 0;
        }

        if (currentNow.mode === 'volume') return currentNow.vol;

        return currentNow.begun && currentNow.all
          ? clamp((goal.current ?? audio.current?.currentTime ?? 0) / currentNow.all, 0, 1)
          : -1;
      },
    });

    tape.current = item;
    const element = box.current!;
    const look = () => item.size(element.clientWidth);
    look();
    const resizeObserver = new ResizeObserver(look);
    resizeObserver.observe(element);
    if (served) item.enter(true);
    const otherAudio = document.createElement('audio');
    otherAudio.volume = 0.5;
    setKnob(otherAudio.volume === 0.5 && matchMedia('(hover: hover)').matches);

    return () => {
      resizeObserver.disconnect();
      item.end();
    };
  }, []);

  useIsoLayoutEffect(() => {
    tape.current?.sound(peaks, marks);
  }, [peaks, marks]);

  useEffect(() => {
    if (seen) tape.current?.enter();
  }, [seen]);

  const mood: Mood = bad ? 'broken' : wait ? 'wait' : on ? 'on' : 'off';

  useIsoLayoutEffect(() => {
    tape.current?.set(mood);
  }, [mood]);

  useIsoLayoutEffect(() => {
    tape.current?.turn(mode);
  }, [mode]);

  useIsoLayoutEffect(() => {
    tape.current?.wake();
  }, [at, begun, rate, vol, all]);

  /* Another recording starts from nothing. */
  useChange(src, () => {
    setLong(given);
    setAt(0);
    setBegun(false);
    setBad(false);
    setWait(false);
  });

  useEffect(() => {
    goal.current = null;
  }, [src]);

  useEffect(() => {
    const element = audio.current!;

    const got = () => {
      if (Number.isFinite(element.duration) && element.duration > 0) setLong(element.duration);
    };

    got();
    if (element.error) setBad(true);

    return () => {
      if (playing === element) playing = null;
      element.pause();
    };
  }, []);

  const play = useCallback(() => {
    const element = audio.current;
    if (!element) return;
    if (playing && playing !== element) playing.pause();
    playing = element;
    setBegun(true);
    setBad(false);
    if (element.error) element.load();
    if (element.readyState < 3) setWait(true);
    if (goal.current !== null) {
      element.currentTime = goal.current;
    }

    element.playbackRate = now.current.rate;

    element.play().catch((dOMException: DOMException) => {
      if (dOMException.name !== 'AbortError') {
        setWait(false);
        setOn(false);
        if (dOMException.name !== 'NotAllowedError') setBad(true);
      }
    });
  }, [setBegun, setBad, setWait, setOn]);

  const pause = useCallback(() => audio.current?.pause(), []);

  const seek = useCallback(
    (to: number) => {
      const element = audio.current;
      if (!element) return;
      const seconds = clamp(to, 0, now.current.all || 0);
      goal.current = element.readyState ? null : seconds;
      if (element.readyState) element.currentTime = seconds;
      setBegun(true);
      setAt(seconds);
      tape.current?.wake();
    },
    [setBegun, setAt],
  );

  const skip = (by: number) => {
    tape.current?.push(by > 0 ? 260 : -260);
    seek((goal.current ?? audio.current?.currentTime ?? 0) + by);
  };

  useImperativeHandle(
    ref,
    () => ({
      play,
      pause,
      seek,
      level,
      get audio() {
        return audio.current;
      },
    }),
    [play, pause, seek, level],
  );

  /* The buttons on the lock screen and on headphones. */
  useEffect(() => {
    const mediaSession = typeof navigator === 'undefined' ? undefined : navigator.mediaSession;
    if (!on || !mediaSession || typeof MediaMetadata === 'undefined') return;

    mediaSession.metadata = new MediaMetadata({
      title,
      artist: typeof by === 'string' ? by : undefined,
      artwork: cover ? [{ src: cover }] : [],
    });

    const set = (key: MediaSessionAction, mediaSessionActionHandler: MediaSessionActionHandler) => {
      try {
        mediaSession.setActionHandler(key, mediaSessionActionHandler);
      } catch {
        /* This one isn't known here. */
      }
    };

    set('play', play);
    set('pause', pause);
    set('seekbackward', () => seek((audio.current?.currentTime ?? 0) - 15));
    set('seekforward', () => seek((audio.current?.currentTime ?? 0) + 30));

    set('seekto', (previous) => {
      if (previous.seekTime !== undefined) seek(previous.seekTime);
    });
  }, [on, title, by, cover, play, pause, seek]);

  /* What the line measures. After you have let go it is the recording again. */
  const back = useRef(0);

  const later = () => {
    clearTimeout(back.current);
    back.current = window.setTimeout(() => setMode('time'), 900);
  };

  useEffect(() => () => clearTimeout(back.current), []);

  const swap = (message: Mode, byKey = false) => {
    clearTimeout(back.current);
    const to = mode === message ? 'time' : message;
    setMode(to);

    if (byKey) delete box.current!.dataset.pointer;
    else box.current!.dataset.pointer = '';
    if (to !== 'time') range.current?.focus({ preventScroll: true });
  };

  const speed = (x: number) => {
    const nextSpeed = speeds[Math.round(clamp(x, 0, 1) * (speeds.length - 1))];
    setRate(nextSpeed);
    if (audio.current) audio.current.playbackRate = nextSpeed;
  };

  const loud = (x: number) => {
    const volume = Math.round(clamp(x, 0, 1) * 20) / 20;
    setVol(volume);
    if (audio.current) audio.current.volume = volume;
  };

  const pointOf = (event: PointerEvent) => {
    const rect = box.current!.getBoundingClientRect();

    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      k: clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1),
    };
  };

  const drag = useRef(false);

  const drop = (event: PointerEvent) => {
    if (!drag.current) return;
    drag.current = false;
    const scrubbed = now.current.scrub;

    if (mode === 'time' && scrubbed !== null && event.type !== 'pointercancel') {
      goal.current = scrubbed;
      seek(scrubbed);
    }

    now.current.scrub = null;
    setScrub(null);
    tape.current?.let();
    if (mode !== 'time') later();
  };

  const pullTo = (event: PointerEvent) => {
    const { x, y, k: ratio } = pointOf(event);
    tape.current?.hold(x, y);

    if (mode === 'speed') speed(ratio);
    else if (mode === 'volume') loud(ratio);
    else {
      const seconds = ratio * all;
      now.current.scrub = seconds;
      setScrub(seconds);
    }
  };

  const keys = (event: KeyboardEvent) => {
    delete box.current!.dataset.pointer;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key;
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6 }[key];

    if (mode !== 'time' && (key === 'Escape' || key === 'Enter')) {
      event.preventDefault();
      event.stopPropagation();
      setMode('time');
      return;
    }

    if (key === ' ') {
      event.preventDefault();

      if (on) pause();
      else play();

      return;
    }

    if (by === undefined && key !== 'Home' && key !== 'End') return;
    event.preventDefault();

    if (mode === 'speed') {
      const i = clamp(
        key === 'Home' ? 0 : key === 'End' ? speeds.length - 1 : speeds.indexOf(rate) + Math.sign(by!),
        0,
        speeds.length - 1,
      );

      speed(i / Math.max(1, speeds.length - 1));
      tape.current?.push(140 * Math.sign(by ?? 1));
    } else if (mode === 'volume') loud(key === 'Home' ? 0 : key === 'End' ? 1 : vol + by! * 0.05);
    else if (key === 'Home') seek(0);
    else if (key === 'End') seek(all);
    else skip(by! * (event.shiftKey ? 30 : 5));
  };

  const label = mode === 'speed' ? labels.speed : mode === 'volume' ? labels.volume : labels.place;

  const value =
    mode === 'speed' ? speeds.indexOf(rate) : mode === 'volume' ? Math.round(vol * 100) : Math.floor(shown);

  const text =
    mode === 'speed'
      ? `${rate}×`
      : mode === 'volume'
        ? `${Math.round(vol * 100)}%`
        : say(labels.of, { at: spoken(shown), all: spoken(all) }) +
          (chapters[here] ? `, ${chapters[here].name}` : '');

  const peek = scrub ?? (over !== null ? over * all : null);
  const peekAt = peek === null ? -1 : place(peek);

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={root}
        role="group"
        aria-label={title}
        className={cx('pkm-base pkm-plane pkm-tape', className)}
        data-mode={mode}
        data-on={on || undefined}
      >
        <audio
          ref={audio}
          src={src}
          preload="metadata"
          onLoadedMetadata={(event) => {
            const target = event.currentTarget;
            if (Number.isFinite(target.duration)) setLong(target.duration);
            if (goal.current !== null) {
              target.currentTime = goal.current;
              goal.current = null;
            }
          }}
          onDurationChange={(event) => {
            const d = event.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setLong(d);
          }}
          onPlay={() => {
            setOn(true);
            now.current.onPlay?.();
          }}
          onPlaying={() => {
            setWait(false);
            setOn(true);
          }}
          onWaiting={() => setWait(true)}
          onCanPlay={() => setWait(false)}
          onPause={() => {
            setOn(false);
            setWait(false);
            now.current.onPause?.();
          }}
          onTimeUpdate={(event) => {
            const seconds = event.currentTarget.currentTime;
            setAt(seconds);
            now.current.onTime?.(seconds);
          }}
          onEnded={(event) => {
            event.currentTarget.currentTime = 0;
            setAt(0);
            setBegun(false);
            setOn(false);
            now.current.onEnd?.();
          }}
          onError={() => {
            if (now.current.begun) {
              setBad(true);
              setWait(false);
              setOn(false);
            }
          }}
        />
        <header>
          <div>
            <b>{title}</b>
            {by && <small>{by}</small>}
          </div>
          <button
            type="button"
            className="pkm-tape-time"
            aria-label={left ? labels.whole : labels.left}
            onClick={() => setLeft(!left)}
          >
            <Figures
              value={digits(shown)}
              decimals={2}
              point=":"
              size={17}
              weight={1.6}
              live={scrub !== null}
            />
            <i aria-hidden="true">/</i>
            <Figures
              value={-1 * (left ? digits(Math.max(0, Math.ceil(all - shown - 1e-6))) : -digits(all))}
              decimals={2}
              point=":"
              size={17}
              weight={1.35}
              live={scrub !== null}
            />
          </button>
        </header>
        <div className="pkm-tape-row">
          <button
            type="button"
            className="pkm-tape-play"
            aria-label={on ? labels.pause : labels.play}
            aria-busy={wait || undefined}
            onClick={() => (on || wait ? pause() : play())}
          >
            <svg
              viewBox="0 0 24 24"
              width={28}
              height={28}
              aria-hidden="true"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth={1.3}
              strokeLinejoin="round"
            >
              {[0, 1].map((i) => (
                <motion.path
                  key={i}
                  initial={false}
                  animate={{ d: (on || wait ? PAUSE : PLAY)[i] }}
                  transition={snap}
                />
              ))}
            </svg>
          </button>
          <div
            ref={box}
            className="pkm-tape-line"
            onPointerDown={(event) => {
              if (event.button || !all || bad) return;
              clearTimeout(back.current);
              drag.current = true;
              box.current!.dataset.pointer = '';
              event.currentTarget.setPointerCapture(event.pointerId);
              pullTo(event);
              range.current?.focus({ preventScroll: true });
              event.preventDefault();
            }}
            onPointerMove={(event) => {
              if (drag.current) {
                pullTo(event);
                return;
              }

              if (event.pointerType === 'mouse' && mode === 'time' && all) {
                const { x, k: ratio } = pointOf(event);
                tape.current?.hover(clamp(x, 0, box.current!.clientWidth));
                setOver(ratio);
              }
            }}
            onPointerUp={drop}
            onPointerCancel={drop}
            onLostPointerCapture={drop}
            onPointerLeave={() => {
              tape.current?.leave();
              setOver(null);
            }}
          >
            <input
              ref={range}
              type="range"
              min={0}
              max={
                mode === 'speed' ? speeds.length - 1 : mode === 'volume' ? 100 : Math.max(1, Math.floor(all))
              }
              value={value}
              onChange={(event) => {
                const v = +event.target.value;

                if (mode === 'speed') speed(v / Math.max(1, speeds.length - 1));
                else if (mode === 'volume') loud(v / 100);
                else seek(v);
              }}
              onKeyDown={keys}
              onBlur={() => {
                if (!drag.current && mode !== 'time') later();
              }}
              aria-label={label}
              aria-valuetext={text}
            />
            <svg ref={svg} aria-hidden="true">
              <defs>
                <clipPath id={id + 'a'}>
                  <rect ref={cutA} x={-40} y={-60} width={0} height={220} />
                </clipPath>
                <clipPath id={id + 'b'}>
                  <rect ref={cutB} x={0} y={-60} width={6000} height={220} />
                </clipPath>
              </defs>
              <path ref={tail} className="pkm-tape-tail" />
              <g clipPath={`url(#${id}b)`}>
                <path ref={next} className="pkm-tape-next" />
              </g>
              <g clipPath={`url(#${id}a)`}>
                <path ref={past} className="pkm-tape-past" />
              </g>
              <path ref={beads} className="pkm-tape-beads" />
            </svg>
            <i
              ref={point}
              className="pkm-tape-point"
              aria-hidden="true"
              style={{ transform: `translate(${HOME}px, 40px)` }}
            />
            <div
              ref={tag}
              className="pkm-tape-tag"
              aria-hidden="true"
              data-on={(peek !== null && mode === 'time') || undefined}
            >
              <span
                data-side={
                  peek !== null && all
                    ? peek / all < 0.2
                      ? 'start'
                      : peek / all > 0.8
                        ? 'end'
                        : undefined
                    : undefined
                }
              >
                {peek !== null && clock(peek)}
                {peekAt >= 0 && <em>{chapters[peekAt].name}</em>}
              </span>
            </div>
            {speeds.map((stopSpeed, i) => (
              <motion.span
                key={stopSpeed}
                className="pkm-tape-stop"
                aria-hidden="true"
                data-now={stopSpeed === rate || undefined}
                initial={false}
                animate={
                  mode === 'speed'
                    ? { left: `${(i / Math.max(1, speeds.length - 1)) * 100}%`, opacity: 1 }
                    : {
                        left: `${(speeds.indexOf(rate) / Math.max(1, speeds.length - 1)) * 100}%`,
                        opacity: 0,
                      }
                }
                transition={{ ...glide, opacity: { duration: 0.14, delay: mode === 'speed' ? 0.06 : 0 } }}
              >
                {stopSpeed}×
              </motion.span>
            ))}
          </div>
        </div>
        <footer>
          <button
            type="button"
            className="pkm-pill"
            data-small
            data-quiet
            aria-label={labels.back}
            onClick={() => skip(-15)}
          >
            <Ink shape="left" size={16} />
            15
          </button>
          <button
            type="button"
            className="pkm-pill"
            data-small
            data-quiet
            aria-label={labels.ahead}
            onClick={() => skip(30)}
          >
            30
            <Ink shape="right" size={16} />
          </button>
          <div className="pkm-tape-now" role={bad ? 'alert' : undefined}>
            {bad ? (
              <>
                <span>{labels.failed}</span>
                <button type="button" className="pkm-pill" data-small onClick={play}>
                  {labels.again}
                </button>
              </>
            ) : (
              chapters.length > 0 && (
                <button
                  type="button"
                  className="pkm-pill"
                  data-small
                  data-quiet
                  aria-expanded={open}
                  aria-controls={id + 'list'}
                  aria-label={`${labels.chapters}: ${chapters[Math.max(0, here)].name}`}
                  onClick={() => setOpen(!open)}
                >
                  <Fit text={chapters[Math.max(0, here)].name} />
                  <Ink shape={open ? 'less' : 'more'} size={16} />
                </button>
              )
            )}
          </div>
          <button
            type="button"
            className="pkm-pill pkm-tape-rate"
            data-small
            data-quiet
            aria-pressed={mode === 'speed'}
            aria-label={`${labels.speed}: ${rate}×`}
            onPointerDown={(event) => event.preventDefault()}
            onClick={(event) => swap('speed', !event.detail)}
          >
            <Fit text={`${rate}×`} />
          </button>
          {loudKnob && (
            <button
              type="button"
              className="pkm-tap"
              aria-pressed={mode === 'volume'}
              aria-label={`${labels.volume}: ${Math.round(vol * 100)}%`}
              onPointerDown={(event) => event.preventDefault()}
              onClick={(event) => swap('volume', !event.detail)}
            >
              <svg
                viewBox="0 0 24 24"
                width={19}
                height={19}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.7}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M13 5.25V18.75L8.25 14.75H4.5V9.25H8.25L13 5.25" />
                {['M16.4 9.4C17.7 11 17.7 13 16.4 14.6', 'M18.9 6.8C21.5 9.8 21.5 14.2 18.9 17.2'].map(
                  (d, i) => (
                    <motion.path
                      key={d}
                      d={d}
                      initial={false}
                      animate={{ pathLength: vol > i * 0.5 ? 1 : 0, opacity: vol > i * 0.5 ? 1 : 0 }}
                      transition={snap}
                    />
                  ),
                )}
              </svg>
            </button>
          )}
        </footer>
        {chapters.length > 0 && (
          <Fold open={open}>
            <ol id={id + 'list'} className="pkm-tape-list">
              {chapters.map((chapter, i) => {
                const end = chapters[i + 1]?.at ?? all;
                const heard = clamp((shown - chapter.at) / Math.max(0.1, end - chapter.at), 0, 1);

                return (
                  <li key={chapter.at + chapter.name}>
                    <button
                      type="button"
                      aria-current={i === here && begun ? 'true' : undefined}
                      onClick={() => {
                        goal.current = null;
                        seek(chapter.at);
                        if (!on) play();
                      }}
                    >
                      <span className="pkm-tape-when">{clock(chapter.at)}</span>
                      <span className="pkm-tape-name">
                        {chapter.name}
                        {chapter.note && <small>{chapter.note}</small>}
                      </span>
                      <Slice
                        peaks={peaks}
                        a={all ? chapter.at / all : 0}
                        b={all ? end / all : 1}
                        k={begun ? heard : 0}
                      />
                    </button>
                  </li>
                );
              })}
            </ol>
          </Fold>
        )}
      </div>
    </MotionConfig>
  );
}

/** The piece of the line that belongs to a chapter. */
function Slice({ peaks, a, b, k: share }: { peaks?: readonly number[]; a: number; b: number; k: number }) {
  const d = useMemo(() => {
    const columns = 27;
    const values = shorten(peaks, columns, a, b);

    return lineOf(
      Array.from({ length: columns }, (_, i) => (i / (columns - 1)) * 92),
      Array.from(values, (value, i) => 14 + (i % 2 ? 1 : -1) * (i && i < columns - 1 ? 0.6 + value * 11 : 0)),
      columns,
    );
  }, [peaks, a, b]);

  return (
    <svg className="pkm-tape-slice" viewBox="0 0 92 28" width={92} height={28} aria-hidden="true">
      <path d={d} />
      <path
        d={d}
        data-past=""
        style={{ clipPath: `inset(-4px ${((1 - share) * 100).toFixed(1)}% -4px 0)` }}
      />
    </svg>
  );
}
