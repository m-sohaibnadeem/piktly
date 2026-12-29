import { useEffect, useId, useInsertionEffect, useRef, useState, type ReactNode } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { DropdownMenu } from '../dropdown-menu/dropdown-menu';
import { useIsoLayoutEffect, useNow } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { Fit } from '../../foundation/written';
import { glide, snap } from '../../foundation/springs';
import { useChange } from '../../foundation/base';
import { createVoiceString, type StringMood } from './string';
import './voice-mode.css';

export type VoiceState = 'off' | 'connecting' | 'listening' | 'thinking' | 'speaking' | 'failed';

export type VoiceModeProps = {
  state: VoiceState;
  /** How loud the person is right now, from 0 to 1. Read on every frame. `useMicrophone` gives you one. */
  level?: () => number;
  /** The same for the voice that answers. `loudnessOf(audio)` gives you one. */
  voice?: () => number;
  /** What was heard so far. */
  heard?: string;
  /** How many of its letters are certain. The rest is written softly. */
  sure?: number;
  /** What it says. */
  said?: string;
  /** How many letters of it have been spoken. Leave it out if you don't know. */
  spoken?: number;
  onStart: () => void;
  onEnd: () => void;
  /** The person wants to talk while it is speaking. */
  onInterrupt?: () => void;
  muted?: boolean;
  onMute?: (muted: boolean) => void;
  /** Show the words. */
  captions?: boolean;
  voices?: { id: string; name: string; note?: string }[];
  voiceId?: string;
  onVoice?: (id: string) => void;
  /** Why it failed. */
  error?: string;
  onRetry?: () => void;
  /** The words in the button, before. */
  label?: string;
};

const PILL = 52;
const TOP = 142;
const LINE = 28;

const clock = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  return Math.floor(seconds / 60) + (seconds % 60) / 100;
};

/** A conversation on one string. */
export function VoiceMode({
  state,
  level,
  voice,
  heard = '',
  sure = heard.length,
  said = '',
  spoken,
  onStart,
  onEnd,
  onInterrupt,
  muted: given,
  onMute,
  captions: start = true,
  voices = [],
  voiceId,
  onVoice,
  error = 'The microphone couldn’t be started',
  onRetry,
  label = 'Talk',
}: VoiceModeProps) {
  const on = state !== 'off';
  const live = on && state !== 'connecting' && state !== 'failed';
  const [own, setOwn] = useState(false);
  const muted = given ?? own;
  const [captions, setCaptions] = useState(start);
  const [voiceOwn, setVoiceOwn] = useState(voices[0]?.id);
  const chosen = voices.find((item) => item.id === (voiceId ?? voiceOwn));
  const box = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLSpanElement>(null);
  const line = useRef<SVGPathElement>(null);
  const blur = useRef<SVGPathElement>(null);
  const meter = useRef<SVGRectElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const string = useRef<ReturnType<typeof createVoiceString>>(null);
  const read = useRef({ level, voice, muted });

  useInsertionEffect(() => {
    read.current = { level, voice, muted };
  });

  const trigger = useRef<HTMLButtonElement>(null);
  const end = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [room, setRoom] = useState(0);
  const [pill, setPill] = useState(0);
  const size = useRef({ room, pill });

  useInsertionEffect(() => {
    size.current = { room, pill };
  });

  const wide = Math.min(420, room || 420);

  /* How long it has lasted, and afterwards for a moment how long it was. */
  const [began, setBegan] = useState<number | null>(null);

  const [lasted, setLasted] = useState<number | null>(null);
  const now = useNow(live);
  const was = useRef(on);

  if (live && began === null && now !== null) setBegan(now);

  useChange(on, () => {
    if (on) {
      setLasted(null);
      setOwn(false);
    } else {
      setLasted(began === null ? null : Date.now() - began);
      setBegan(null);
    }
  });

  useEffect(() => {
    if (on === was.current) return;
    was.current = on;

    if (!on) {
      if (box.current?.contains(document.activeElement) || document.activeElement === document.body)
        trigger.current?.focus({ preventScroll: true });
    }
  }, [on]);

  useEffect(() => {
    if (lasted === null) return;
    const timer = setTimeout(() => setLasted(null), 3200);
    return () => clearTimeout(timer);
  }, [lasted]);

  useEffect(() => {
    if (on && document.activeElement === trigger.current) end.current?.focus({ preventScroll: true });
  }, [on]);

  useIsoLayoutEffect(() => {
    const element = box.current!;

    const look = () => {
      setRoom(element.clientWidth);
      setPill(words.current!.offsetWidth + 20 + 9 + 44);
    };

    look();
    const resizeObserver = new ResizeObserver(look);
    resizeObserver.observe(element);
    resizeObserver.observe(words.current!);
    return () => resizeObserver.disconnect();
  }, []);

  useIsoLayoutEffect(() => {
    string.current = createVoiceString({
      line: line.current!,
      blur: blur.current!,
      you: () => (read.current.muted ? 0 : (read.current.level?.() ?? 0)),
      it: () => read.current.voice?.() ?? 0,
      place: () => {
        const w = Math.min(420, size.current.room);

        return {
          pill: { x: -size.current.pill / 2 + 32, y: PILL / 2 },
          stage: { x: 0, y: TOP },
          wide: Math.min(316, w - 60),
        };
      },
    });

    return () => string.current?.end();
  }, []);

  useEffect(() => {
    if (state !== 'listening') {
      meter.current?.setAttribute('height', '0');
      return;
    }

    let raf = 0;

    const look = () => {
      const currentRead = read.current;
      const v = currentRead.muted ? 0 : Math.max(0, Math.min(1, currentRead.level?.() || 0));
      meter.current?.setAttribute('height', (v * 11).toFixed(1));
      meter.current?.setAttribute('y', (14.25 - v * 11).toFixed(1));
      raf = requestAnimationFrame(look);
    };

    look();
    return () => cancelAnimationFrame(raf);
  }, [state]);

  const mood: StringMood = {
    off: 'off',
    connecting: 'slack',
    failed: 'slack',
    listening: muted ? 'cut' : 'you',
    thinking: 'think',
    speaking: 'it',
  }[state] as StringMood;

  useIsoLayoutEffect(() => {
    string.current?.set(mood);
  }, [mood]);

  useIsoLayoutEffect(() => {
    string.current?.moved();
  }, [pill, room]);

  const mute = () => {
    setOwn(!muted);
    onMute?.(!muted);
  };

  const text =
    lasted !== null
      ? `Talked for ${Math.floor(lasted / 60000)}:${String(Math.floor(lasted / 1000) % 60).padStart(2, '0')}`
      : label;

  const quiet =
    state === 'connecting'
      ? 'Connecting'
      : state === 'thinking'
        ? 'Thinking'
        : state === 'listening'
          ? muted
            ? 'You’re muted'
            : 'I’m listening'
          : '';

  const tall = captions || state === 'failed' ? 452 : 366;

  return (
    <MotionConfig reducedMotion="user">
      <div ref={box} className="pkm-voice" data-state={state}>
        <motion.div
          className="pkm-voice-body"
          role={on ? 'group' : undefined}
          aria-label={on ? 'Voice conversation' : undefined}
          initial={false}
          animate={{
            width: on ? wide : pill || 'auto',
            height: on ? tall : PILL,
            '--_c': on ? 34 : PILL / 2,
          }}
          transition={glide}
        >
          <button ref={trigger} type="button" className="pkm-voice-start" inert={on} onClick={onStart}>
            <span ref={words} className="pkm-voice-words">
              {text}
            </span>
          </button>
          <span
            className="pkm-voice-label"
            aria-hidden="true"
            data-on={!on || undefined}
            style={{ left: `calc(50% - ${pill / 2 - 51}px)` }}
          >
            <Fit text={text} />
          </span>
          <svg className="pkm-voice-string" data-mood={mood} aria-hidden="true">
            <path ref={blur} className="pkm-voice-blur" />
            <path ref={line} className="pkm-voice-line" />
          </svg>
          <div
            className="pkm-voice-in"
            style={{ width: wide, height: tall }}
            data-on={on || undefined}
            inert={!on}
          >
            <div className="pkm-voice-top">
              {voices.length > 1 && chosen ? (
                <DropdownMenu
                  label={chosen.name}
                  items={[
                    {
                      type: 'choice',
                      id: 'voice',
                      label: 'Voice',
                      value: chosen.id,
                      options: voices.map((item) => ({ value: item.id, label: item.name, note: item.note })),
                      onChange: (value) => {
                        setVoiceOwn(value);
                        onVoice?.(value);
                      },
                    },
                  ]}
                />
              ) : (
                <span />
              )}
              {began !== null && now !== null && (
                <span className="pkm-voice-time">
                  <Figures value={clock(now - began)} decimals={2} point=":" size={16} weight={1.45} />
                </span>
              )}
            </div>
            <button
              type="button"
              className="pkm-voice-stop"
              aria-label="Interrupt"
              tabIndex={state === 'speaking' && onInterrupt ? 0 : -1}
              aria-hidden={state !== 'speaking' || undefined}
              data-on={(state === 'speaking' && !!onInterrupt) || undefined}
              onClick={() => state === 'speaking' && onInterrupt?.()}
            >
              <span>Interrupt</span>
            </button>
            <div className="pkm-voice-say" data-hidden={(!captions && state !== 'failed') || undefined}>
              {state === 'failed' ? (
                <p className="pkm-voice-quiet" data-bad="">
                  {error}
                </p>
              ) : state === 'listening' && heard ? (
                <Words key="you" text={heard} sure={sure} layer={layer} to={state} />
              ) : state === 'speaking' && said ? (
                <Words
                  key="it"
                  text={said}
                  sure={spoken ?? said.length}
                  follow={spoken !== undefined}
                  layer={layer}
                  to={state}
                />
              ) : (
                quiet && (
                  <p key={quiet} className="pkm-voice-quiet" data-late={state === 'thinking' || undefined}>
                    {quiet}
                  </p>
                )
              )}
            </div>
            <div className="pkm-voice-keys">
              {state === 'failed' ? (
                onRetry && (
                  <Key label="Try again" onClick={onRetry}>
                    <Ink shape="again" size={24} weight={1.8} />
                  </Key>
                )
              ) : (
                <Key label={muted ? 'Unmute' : 'Mute'} pressed={muted} onClick={mute}>
                  <svg
                    viewBox="0 0 24 24"
                    width="24"
                    height="24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  >
                    <defs>
                      <clipPath id={id + 'c'}>
                        <rect x="8.75" y="3" width="6.5" height="11.5" rx="3.25" />
                      </clipPath>
                    </defs>
                    <rect
                      ref={meter}
                      x="8"
                      width="8"
                      y="14"
                      height="0"
                      clipPath={`url(#${id}c)`}
                      className="pkm-voice-meter"
                    />
                    <rect x="8.75" y="3" width="6.5" height="11.5" rx="3.25" />
                    <path d="M5.5 11.25a6.5 6.5 0 0 0 13 0M12 17.75V21" />
                    <motion.path
                      className="pkm-voice-slashed"
                      d="M4 3.5L20 19.5"
                      initial={false}
                      animate={{ pathLength: muted ? 1 : 0, opacity: muted ? 1 : 0 }}
                      transition={{ ...snap, opacity: { duration: 0.05, delay: muted ? 0 : 0.12 } }}
                    />
                    <motion.path
                      d="M4 3.5L20 19.5"
                      initial={false}
                      animate={{ pathLength: muted ? 1 : 0, opacity: muted ? 1 : 0 }}
                      transition={{ ...snap, opacity: { duration: 0.05, delay: muted ? 0 : 0.12 } }}
                    />
                  </svg>
                </Key>
              )}
              <Key ref={end} label={state === 'failed' ? 'Close' : 'End'} tone="end" onClick={onEnd}>
                <Ink shape="cross" size={24} weight={1.9} />
              </Key>
              {state !== 'failed' && (
                <Key label={captions ? 'Hide words' : 'Show words'} onClick={() => setCaptions(!captions)}>
                  <svg
                    viewBox="0 0 24 24"
                    width="24"
                    height="24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  >
                    {[
                      ['M4.5 7H19.5', 0],
                      ['M4.5 12H15', 0.04],
                      ['M4.5 17H11', 0.08],
                    ].map(([d, delay]) => (
                      <motion.path
                        key={d}
                        d={d as string}
                        initial={false}
                        animate={{ pathLength: captions ? 1 : 0.02 }}
                        transition={{ ...glide, delay: delay as number }}
                      />
                    ))}
                  </svg>
                </Key>
              )}
            </div>
          </div>
          <div ref={layer} className="pkm-voice-layer" aria-hidden="true" />
        </motion.div>
        <span className="pkm-sr pkm-voice-status" role="status">
          {
            {
              off: '',
              connecting: 'Connecting',
              listening: muted ? 'You’re muted' : 'Listening',
              thinking: 'Thinking',
              speaking: 'Speaking',
              failed: error,
            }[state]
          }
        </span>
      </div>
    </MotionConfig>
  );
}

function Key({
  label,
  pressed,
  tone,
  onClick,
  children,
  ref,
}: {
  label: string;
  pressed?: boolean;
  tone?: 'end';
  onClick: () => void;
  children: ReactNode;
  ref?: React.Ref<HTMLButtonElement>;
}) {
  return (
    <motion.button
      ref={ref}
      type="button"
      className="pkm-voice-key"
      data-tone={tone}
      data-pressed={pressed || undefined}
      whileTap={{ scale: 0.92 }}
      transition={snap}
      onClick={onClick}
    >
      <i>{children}</i>
      <span>{label}</span>
    </motion.button>
  );
}

/** The words come out of the string. When you have finished, they go into the ring. */
function Words({
  text,
  sure,
  follow,
  layer,
  to,
}: {
  text: string;
  sure: number;
  follow?: boolean;
  layer: { current: HTMLDivElement | null };
  to: VoiceState;
}) {
  const box = useRef<HTMLParagraphElement>(null);
  const [up, setUp] = useState(0);
  const mine = to === 'listening';
  const list = [...text.matchAll(/\S+/g)].map((found) => ({ w: found[0], from: found.index }));

  const current = follow
    ? Math.max(
        0,
        list.findLastIndex((item) => item.from < sure),
      )
    : list.length - 1;

  useIsoLayoutEffect(() => {
    const element = box.current!;
    const word = element.children[current] as HTMLElement | undefined;
    if (!word) return;
    const most = Math.max(0, element.offsetHeight - LINE * 3);
    setUp(Math.min(most, Math.max(0, word.offsetTop - LINE * (follow ? 1 : 2))));
  }, [current, text, follow]);

  useIsoLayoutEffect(() => {
    const born = performance.now();
    const element = box.current!;
    const air = layer.current!;

    return () => {
      if (performance.now() - born < 150 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const rect = air.getBoundingClientRect();
      const view = element.parentElement!.getBoundingClientRect();
      const css = getComputedStyle(element);
      let width = 0;

      for (const target of element.children as unknown as HTMLElement[]) {
        const bounds = target.getBoundingClientRect();
        if (bounds.bottom < view.top + 4 || bounds.top > view.bottom - 4) continue;
        const node = document.createElement('span');
        node.textContent = target.textContent;
        node.style.cssText = `position:absolute;left:${bounds.left - rect.left}px;top:${bounds.top - rect.top}px;font:${css.font};letter-spacing:${css.letterSpacing};color:${getComputedStyle(target).color};white-space:pre`;
        air.append(node);
        const x = rect.width / 2 - (bounds.left - rect.left + bounds.width / 2);
        const y = TOP - (bounds.top - rect.top + bounds.height / 2);

        const go = mine
          ? node.animate(
              [
                { transform: 'none', opacity: 1 },
                { transform: `translate(${x * 0.55}px, ${y * 0.4}px) scale(.8)`, opacity: 1, offset: 0.5 },
                { transform: `translate(${x}px, ${y}px) scale(.15)`, opacity: 0 },
              ],
              { duration: 440, delay: width * 16, easing: 'cubic-bezier(.5, 0, .75, .6)', fill: 'both' },
            )
          : node.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(6px)' }], {
              duration: 160,
              fill: 'both',
            });

        go.onfinish = go.oncancel = () => node.remove();
        width++;
      }
    };
  }, []);

  return (
    <p ref={box} className="pkm-voice-text" style={{ transform: `translateY(${-up}px)` }}>
      {list.map((item, i) => (
        <span
          key={i}
          data-sure={item.from < sure || undefined}
          style={{ animationDelay: `${mine ? 0 : Math.min(i, 24) * 14}ms` }}
        >
          {item.w}{' '}
        </span>
      ))}
    </p>
  );
}
