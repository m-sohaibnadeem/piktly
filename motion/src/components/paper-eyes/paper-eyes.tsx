import { useId, useRef } from 'react';
import { motion } from 'motion/react';
import { cx, useCalm } from '../../foundation/base';
import { settle } from '../../foundation/springs';
import { useLook, type Look } from './look';
import { eye, mouth, type Mood } from './moods';
import './paper-eyes.css';

export type { Look } from './look';
export type { Mood } from './moods';

export type EyesProps = {
  mood: Mood;
  /** The middle of each eye. */
  at: [number, number][];
  /** 1 is 23 wide. */
  size?: number;
  /** The middle of the mouth. Without it, there is none. */
  mouthAt?: [number, number];
};

/** Eyes for inside another drawing. That drawing says where they look, with `useLook`. */
export function Eyes({ mood, at, size = 1, mouthAt }: EyesProps) {
  const id = useId();
  const calm = useCalm();
  const move = calm ? { duration: 0 } : settle;

  return (
    <g className="pkm-eyes" data-mood={mood}>
      <clipPath id={id}>
        <motion.path initial={false} animate={{ d: eye(mood) }} transition={move} />
      </clipPath>
      {at.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
          <g clipPath={`url(#${id})`}>
            <rect x="-14" y="-18" width="28" height="36" fill="#fffdf8" />
            <g className="pkm-eyes-look">
              <circle r="6.8" fill="#1b1712" />
              <circle cx="2.2" cy="-2.6" r="2.1" fill="#fffdf8" />
            </g>
          </g>
        </g>
      ))}
      {mouthAt && (
        <g transform={`translate(${mouthAt[0]} ${mouthAt[1]}) scale(${size})`}>
          <motion.path
            className="pkm-eyes-mouth"
            initial={false}
            animate={{ d: mouth(mood) }}
            transition={move}
          />
        </g>
      )}
    </g>
  );
}

export type PaperEyesProps = {
  mood?: Mood;
  look?: Look;
  /** With a mouth under them. */
  mouth?: boolean;
  /** In pixels, or any other width. */
  size?: number | string;
  className?: string;
};

/** A pair of eyes to put on anything: a card, a button, your logo. A picture, so nothing is read out. */
export function PaperEyes({
  mood = 'waits',
  look = 'pointer',
  mouth = false,
  size = 60,
  className,
}: PaperEyesProps) {
  const svg = useRef<SVGSVGElement>(null);
  const style = useLook(svg, look, [0.5, mouth ? 0.32 : 0.5]);

  return (
    <svg
      ref={svg}
      viewBox={`-30 -16 60 ${mouth ? 56 : 32}`}
      aria-hidden="true"
      className={cx('pkm-base pkm-eyes-own', className)}
      style={{ ...style, width: size }}
    >
      <Eyes
        mood={mood}
        at={[
          [-17, 0],
          [17, 0],
        ]}
        mouthAt={mouth ? [0, 25] : undefined}
      />
    </svg>
  );
}
