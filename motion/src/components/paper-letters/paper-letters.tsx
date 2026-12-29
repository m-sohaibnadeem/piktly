import {
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { animate, motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'motion/react';
import { clamp, cx, useCalm, useSeen, useServed } from '../../foundation/base';
import { settle } from '../../foundation/springs';
import { useLook, type Look } from '../paper-eyes/look';
import { Eyes, type Mood } from '../paper-eyes/paper-eyes';
import { canWrite, facesOf, letterOf } from './alphabet';
import './paper-letters.css';

/** How tall a letter is when nobody pulls it, and how tall it can be. It is 100 wide. */
const REST = 150;
const MOST = 226;

export type PaperLetterProps = {
  /** A to Z, 0 to 9, a full stop or a hyphen. */
  char: string;
  /** The colour of the paper. */
  color: string;
  /** How tall it is, where 100 is its width. */
  tall?: number | MotionValue<number>;
  mood?: Mood;
  /** Where the eyes go. Without eyes: null. */
  look?: Look | null;
  /** In pixels, or any other width. */
  size?: number | string;
  className?: string;
};

/** A letter folded from one strip of paper. Make it taller, and the paper only gets longer: it is always as wide. A picture. */
export function PaperLetter({
  char,
  color,
  tall = REST,
  mood = 'waits',
  look = 'pointer',
  size = 100,
  className,
}: PaperLetterProps) {
  const svg = useRef<SVGSVGElement>(null);
  const fixed = useMotionValue(typeof tall === 'number' ? tall : REST);
  const height = typeof tall === 'number' ? fixed : tall;
  const letter = letterOf(char);
  const wide = letter?.wide ?? 100;
  const flat = useTransform(height, (value) => (letter ? facesOf(letter, value).flat : ''));
  const up = useTransform(height, (value) => (letter ? facesOf(letter, value).up : ''));
  const slant = useTransform(height, (value) => (letter ? facesOf(letter, value).slant : ''));
  const head = useTransform(height, (value) => -value);
  const style = useLook(svg, look ?? [0, 0], [0.5, 0.12]);

  useEffect(() => {
    if (typeof tall === 'number') fixed.set(tall);
  }, [fixed, tall]);

  if (!letter) return null;

  return (
    <svg
      ref={svg}
      viewBox={`0 ${-REST} ${wide} ${REST}`}
      aria-hidden="true"
      className={cx('pkm-letter', className)}
      style={{ ...style, width: size, '--_paper': color } as CSSProperties}
    >
      <motion.path d={up} data-face="up" />
      <motion.path d={slant} data-face="slant" />
      <motion.path d={flat} data-face="flat" />
      {look && (
        <motion.g style={{ y: head }}>
          <Eyes mood={mood} at={letter.eyes} size={0.72} />
        </motion.g>
      )}
    </svg>
  );
}

export type PaperWordProps = {
  /** Your name. In any alphabet but A to Z, it is written in your own font. */
  text: string;
  /** The colours of the paper, one after the other. */
  colors: string[];
  mood?: Mood;
  /** Without it, the letters have no eyes. */
  eyes?: boolean;
  className?: string;
};

/**
 * A name in folded paper, as wide as there is room. Its letters look at you, and stretch towards your
 * hand. Press one, and all of them jump.
 */
export function PaperWord({ text, colors, mood, eyes = true, className }: PaperWordProps) {
  const root = useRef<HTMLDivElement>(null);
  const pulls = useRef(new Map<number, MotionValue<number>>());
  const seen = useSeen(root, 0.4);
  const calm = useCalm();
  const chars = [...text];

  const join = useCallback((at: number, pull: MotionValue<number>) => {
    const all = pulls.current;
    all.set(at, pull);
    return () => void all.delete(at);
  }, []);

  /** The letter that is touched is as tall as the hand is high, and its neighbours come along. */
  const pull = (event: PointerEvent<HTMLDivElement>) => {
    if (calm) return;
    const letters = [...event.currentTarget.querySelectorAll<HTMLElement>('.pkm-word-letter')];
    const boxes = letters.map((one) => one.getBoundingClientRect());
    boxes.forEach((box, index) => {
      const scale = box.height / REST;
      const high = clamp((box.bottom - event.clientY) / scale + 14, REST, MOST);
      const far = (event.clientX - box.left - box.width / 2) / (scale * 100);
      pulls.current
        .get(Number(letters[index].dataset.at))
        ?.set(REST + (high - REST) * Math.exp(-far * far * 1.3));
    });
  };

  const release = () => pulls.current.forEach((one) => one.set(REST));

  const jump = (event: MouseEvent) => {
    if (calm) return;
    const from = Number((event.target as Element).closest<HTMLElement>('.pkm-word-letter')?.dataset.at ?? 0);
    pulls.current.forEach((one, index) => {
      animate(one, [one.get(), 108, 206, REST], {
        duration: 0.62,
        times: [0, 0.2, 0.5, 1],
        delay: Math.abs(index - from) * 0.055,
      });
    });
  };

  return (
    <div className={cx('pkm-base pkm-word', className)} ref={root} dir="ltr">
      <span className="pkm-sr">{text}</span>
      {canWrite(text) ? (
        <div
          aria-hidden="true"
          onPointerMove={pull}
          onPointerLeave={release}
          onPointerUp={(event) => event.pointerType !== 'mouse' && release()}
          onPointerCancel={release}
          onClick={jump}
        >
          {chars.map((char, index) =>
            char === ' ' ? (
              <span key={index} className="pkm-word-space" />
            ) : (
              <Pulled key={index} at={index} onJoin={join} char={char} seen={seen}>
                {(tall) => (
                  <PaperLetter
                    char={char}
                    color={colors[index % colors.length]}
                    tall={tall}
                    mood={mood}
                    look={eyes ? 'pointer' : null}
                    size="100%"
                  />
                )}
              </Pulled>
            ),
          )}
        </div>
      ) : (
        <b aria-hidden="true" style={{ color: colors[0] }}>
          {text}
        </b>
      )}
    </div>
  );
}

type PulledProps = {
  at: number;
  char: string;
  seen: boolean;
  onJoin: (at: number, pull: MotionValue<number>) => () => void;
  children: (tall: MotionValue<number>) => ReactNode;
};

/** One letter, on its own spring. It comes up from under the floor when somebody sees the word. */
function Pulled({ at, char, seen, onJoin, children }: PulledProps) {
  const calm = useCalm();
  const served = useServed();
  const aim = useMotionValue(REST);
  const tall = useSpring(aim, settle);

  useEffect(() => onJoin(at, aim), [aim, at, onJoin]);

  return (
    <motion.span
      className="pkm-word-letter"
      data-at={at}
      style={{ flexGrow: letterOf(char)?.wide ?? 100 }}
      initial={served ? false : { y: '104%' }}
      animate={{ y: seen || calm ? 0 : '104%' }}
      transition={calm ? { duration: 0 } : { ...settle, delay: at * 0.06 }}
    >
      {children(tall)}
    </motion.span>
  );
}
