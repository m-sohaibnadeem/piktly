import { useId, useRef, type CSSProperties, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { useLook, type Look } from '../paper-eyes/look';
import { Eyes, type Mood } from '../paper-eyes/paper-eyes';
import { BODIES, type FriendShape } from './shapes';
import './paper-friend.css';

export type { Mood } from '../paper-eyes/paper-eyes';
export type { FriendShape } from './shapes';

export type PaperFriendProps = {
  shape?: FriendShape;
  /** The colour of the paper. */
  color: string;
  mood?: Mood;
  /** Where the eyes go: after the pointer, or always in one direction, from -1 to 1. */
  look?: Look;
  /** Something in the hand, drawn around 0 0, about 60 wide. */
  holds?: ReactNode;
  /** In pixels, or any other width. */
  size?: number | string;
  className?: string;
};

/** Somebody made of folded paper. They look at what you do, and you see how they feel. A picture, so nothing is read out. */
export function PaperFriend({
  shape = 'hill',
  color,
  mood = 'waits',
  look = 'pointer',
  holds,
  size = 120,
  className,
}: PaperFriendProps) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const style = useLook(svg, look);
  const body = BODIES[shape];
  const [x, y] = body.eyes;

  return (
    <svg
      ref={svg}
      viewBox="0 0 120 150"
      aria-hidden="true"
      className={cx('pkm-friend', className)}
      data-mood={mood}
      style={{ ...style, width: size, '--_paper': color } as CSSProperties}
    >
      <clipPath id={id + 'b'}>
        <path d={body.d} />
      </clipPath>
      {holds && (
        <g className="pkm-friend-hold">
          <path d="M92 118Q130 112 124 66" />
          <g transform="translate(126 34) rotate(9)">{holds}</g>
        </g>
      )}
      <g clipPath={`url(#${id}b)`}>
        <path d={body.d} className="pkm-friend-paper" />
        {body.turned && <path d={body.turned} className="pkm-friend-turned" />}
        <path className="pkm-friend-shade" d={`M${body.crease[0]} -4L${body.crease[1]} 154H130V-4Z`} />
        <path className="pkm-friend-crease" d={`M${body.crease[0]} -4L${body.crease[1]} 154`} />
        <Eyes
          mood={mood}
          at={[
            [x - 17, y],
            [x + 17, y],
          ]}
          mouthAt={[x, y + 25]}
        />
      </g>
    </svg>
  );
}
