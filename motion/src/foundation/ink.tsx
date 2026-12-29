import { useEffect } from 'react';
import { LOOP, Thread, points } from './thread';
import './ink.css';

/** Ink: icons made of one thread. Change `shape` and one is pulled into the next. */
export const SHAPES = {
  wave: 'M3 12C4.5 12 4.5 8.5 6 8.5S7.5 16.5 9 16.5S10.5 4.5 12 4.5S13.5 19.5 15 19.5S16.5 9 18 9S19.5 12 21 12',
  check: 'M4.75 12.75L9.75 17.75L19.25 6.75',
  cross: 'M6.5 6.5L17.5 17.5L12 12L17.5 6.5L6.5 17.5',
  rest: 'M5 12H19',
  stop: 'M12 6.75H15.75A1.5 1.5 0 0 1 17.25 8.25V15.75A1.5 1.5 0 0 1 15.75 17.25H8.25A1.5 1.5 0 0 1 6.75 15.75V8.25A1.5 1.5 0 0 1 8.25 6.75H12',
  plus: 'M12 5V19V12H5H19',
  search: 'M20 20L15.67 15.67A6.75 6.75 0 1 0 6.13 6.13A6.75 6.75 0 1 0 15.67 15.67',
  page: 'M18.25 8.5H14.75A1.25 1.25 0 0 1 13.5 7.25V3.75H7.5A1.75 1.75 0 0 0 5.75 5.5V18.5A1.75 1.75 0 0 0 7.5 20.25H16.5A1.75 1.75 0 0 0 18.25 18.5V8.5L13.5 3.75',
  pencil: 'M4.5 19.5L5.5 15.3L16.2 4.6A1.9 1.9 0 0 1 18.9 4.6L19.4 5.1A1.9 1.9 0 0 1 19.4 7.8L8.7 18.5Z',
  ask: 'M8.25 8.75A3.75 3.75 0 1 1 13.9 11.95C12.6 12.75 12 13.5 12 15.25',
  /** A thread that comes in from above, ties itself into a tick, and leaves below. */
  knot: 'M12 0C12 5 3.2 5.4 4.75 12.4L9.5 17.25L18.75 6.5C21.2 3.7 24 6.6 22.8 11C21 17.5 12 16.5 12 24',

  /** The same thread with nothing to tie. */
  pass: 'M12 0V24',

  /** The same thread wound up. */
  spool:
    'M12 0C12 4 19 3.5 19 6.5C19 9.5 5 7.5 5 10.5C5 13.5 19 10.5 19 13.5C19 16.5 5 14.5 5 17.5C5 20.5 12 20 12 24',
  copy: 'M15 15H17.5A2 2 0 0 0 19.5 13V6.5A2 2 0 0 0 17.5 4.5H11A2 2 0 0 0 9 6.5V9H13A2 2 0 0 1 15 11V17.5A2 2 0 0 1 13 19.5H6.5A2 2 0 0 1 4.5 17.5V11A2 2 0 0 1 6.5 9H9',
  again: 'M18.9 13.2A7 7 0 1 1 17.2 7.3L19 9.25V4.75V9.25H14.5',
  good: 'M8.25 10.5V19.25H4.25V10.5H8.25L11.4 4.25C12.6 4.25 13.4 5.4 13.1 7L12.6 9.75H17.6A1.9 1.9 0 0 1 19.45 12.1L18.1 17.7A2 2 0 0 1 16.15 19.25H8.25',
  bad: 'M8.25 13.5V4.75H4.25V13.5H8.25L11.4 19.75C12.6 19.75 13.4 18.6 13.1 17L12.6 14.25H17.6A1.9 1.9 0 0 0 19.45 11.9L18.1 6.3A2 2 0 0 0 16.15 4.75H8.25',
  mail: 'M3.75 7.5V17A1.75 1.75 0 0 0 5.5 18.75H18.5A1.75 1.75 0 0 0 20.25 17V7A1.75 1.75 0 0 0 18.5 5.25H5.5A1.75 1.75 0 0 0 3.75 7L10.9 12.7A1.75 1.75 0 0 0 13.1 12.7L20.25 7',
  card: 'M3.75 10H20.25V7A1.75 1.75 0 0 0 18.5 5.25H5.5A1.75 1.75 0 0 0 3.75 7V17A1.75 1.75 0 0 0 5.5 18.75H18.5A1.75 1.75 0 0 0 20.25 17V10',
  bin: 'M9 7V5.5A1 1 0 0 1 10 4.5H14A1 1 0 0 1 15 5.5V7H19H5H6.25L7 18A1.75 1.75 0 0 0 8.75 19.5H15.25A1.75 1.75 0 0 0 17 18L17.75 7',
  back: 'M8.5 4.75L4.5 8.75L8.5 12.75L4.5 8.75H14.25A5.25 5.25 0 0 1 14.25 19.25H9',
  folder:
    'M3.75 9.5H20.25V17A1.75 1.75 0 0 1 18.5 18.75H5.5A1.75 1.75 0 0 1 3.75 17V7A1.75 1.75 0 0 1 5.5 5.25H9.1A1.75 1.75 0 0 1 10.4 5.85L11.85 7.5H18.5A1.75 1.75 0 0 1 20.25 9.25V9.5',
  person: 'M5 19.5C5 16.2 8 14.25 12 14.25A4 4 0 1 1 12 6.25A4 4 0 1 1 12 14.25C16 14.25 19 16.2 19 19.5',
  at: 'M15.75 12A3.75 3.75 0 1 0 8.25 12A3.75 3.75 0 1 0 15.75 12V13.4A2.3 2.3 0 0 0 20.35 13.4V12A8.35 8.35 0 1 0 16.6 19',
  star: 'M12 4.25L14.35 9.05L19.65 9.8L15.8 13.5L16.75 18.8L12 16.25L7.25 18.8L8.2 13.5L4.35 9.8L9.65 9.05L12 4.25',
  up: 'M12 19V5L6.5 10.5L12 5L17.5 10.5',
  down: 'M12 5V19L6.5 13.5L12 19L17.5 13.5',
  save: 'M12 4.5V14.5L7.75 10.25L12 14.5L16.25 10.25L12 14.5V19.25H5H19',
  dot: 'M8.75 12A3.25 3.25 0 1 1 15.25 12A3.25 3.25 0 1 1 8.75 12',
  warn: 'M12 4.4C12.6 4.4 13 4.7 13.3 5.2L20.1 17.1C20.8 18.4 20 19.5 18.7 19.5H5.3C4 19.5 3.2 18.4 3.9 17.1L10.7 5.2C11 4.7 11.4 4.4 12 4.4',
  more: 'M6.5 9.75L12 15.25L17.5 9.75',
  less: 'M6.5 14.25L12 8.75L17.5 14.25',
  eye: 'M3.25 12C5.4 8.1 8.5 6 12 6S18.6 8.1 20.75 12C18.6 15.9 15.5 18 12 18S5.4 15.9 3.25 12',
  shut: 'M3.25 10.5C5.4 14.4 8.5 16.25 12 16.25S18.6 14.4 20.75 10.5',
  slash: 'M9.25 18.5L14.75 5.5',
  clock: 'M12 4A8 8 0 1 1 12 20A8 8 0 1 1 12 4',
  left: 'M14.25 6.5L8.75 12L14.25 17.5',
  calendar:
    'M4.25 9.75H19.75V7.25A1.75 1.75 0 0 0 18 5.5H15.75V3.75V5.5H8.25V3.75V5.5H6A1.75 1.75 0 0 0 4.25 7.25V18A1.75 1.75 0 0 0 6 19.75H18A1.75 1.75 0 0 0 19.75 18V9.75',
  sun: 'M12 7.9A4.1 4.1 0 1 1 12 16.1A4.1 4.1 0 1 1 12 7.9',
  moon: 'M19.6 14.1A8.1 8.1 0 1 1 9.9 4.4A6.5 6.5 0 0 0 19.6 14.1',
  right: 'M9.75 6.5L15.25 12L9.75 17.5',
} as const;

/** `loop` never lands: the thread keeps running, for "thinking". */
export type InkShape = keyof typeof SHAPES | 'loop';

/**
 * `weight` is in pixels on screen, like the strokes of the letters next to it. `shape={null}` is not drawn
 * yet. `still` is for a button that waits to be pressed: only what is at work moves.
 */
export function Ink({
  shape,
  size = 16,
  weight = 1.35,
  delay,
  time,
  still,
  className,
}: {
  shape: InkShape | null;
  size?: number;
  weight?: number;
  delay?: number;
  time?: number;
  still?: boolean;
  className?: string;
}) {
  useEffect(() => {
    const timer = setTimeout(() => Object.values(SHAPES).forEach(points), 60);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Thread
      d={shape === 'loop' ? LOOP : shape ? SHAPES[shape] : ''}
      act={shape ?? undefined}
      delay={delay}
      time={time}
      width={size}
      height={size}
      stroke={(weight * 24) / size}
      className={'pkm-ink' + (still ? ' pkm-ink-still' : '') + (className ? ' ' + className : '')}
      roams={!still && (shape === 'search' || shape === 'pencil' || shape === 'page' || shape === 'ask')}
    >
      {shape === 'page' && (
        <path className="pkm-ink-read" d="M9.25 12.5H14.75M9.25 16H12.75" pathLength={1} />
      )}
      {shape === 'pencil' && <path className="pkm-ink-write" d="M13 20.25H20" pathLength={1} />}
      {shape === 'eye' && (
        <path
          className="pkm-ink-read"
          d="M12 9.4A2.6 2.6 0 1 1 12 14.6A2.6 2.6 0 1 1 12 9.4"
          pathLength={1}
        />
      )}
      {shape === 'warn' && (
        <>
          <path className="pkm-ink-read" d="M12 9.75V13.25" pathLength={1} />
          <path className="pkm-ink-dot" d="M12 16.2V16.25" />
        </>
      )}
      {shape === 'sun' && (
        <path
          className="pkm-ink-read"
          d="M12 5L12 3.1M16.95 7.05L18.29 5.71M19 12L20.9 12M16.95 16.95L18.29 18.29M12 19L12 20.9M7.05 16.95L5.71 18.29M5 12L3.1 12M7.05 7.05L5.71 5.71"
          pathLength={1}
        />
      )}
      {shape === 'clock' && <path className="pkm-ink-read" d="M12 7.75V12L15 13.9" pathLength={1} />}
      {shape === 'ask' && <path className="pkm-ink-dot" d="M12 18.75V18.8" />}
      {shape === 'knot' && <path className="pkm-ink-tick" d="M4.75 12.4L9.5 17.25L18.75 6.5" />}
    </Thread>
  );
}
