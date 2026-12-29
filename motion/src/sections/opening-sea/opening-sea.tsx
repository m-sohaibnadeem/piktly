import { useRef, type ReactNode, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { OpenSea } from '../../backgrounds/open-sea/open-sea';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import './opening-sea.css';

export type OpeningSeaProps = OpeningWords & {
  heading?: 1 | 2;
  /** How rough it is, from 0 to 1. Change it when you like. */
  rough?: number;
  /** What comes after the words, in front of the water. */
  front?: ReactNode;
  /** What else hides the water, such as your navigation. */
  behind?: RefObject<HTMLElement | null>[];
  className?: string;
};

/** Words over the sea. The full stop of the title falls into it and comes up as a boat. */
export function OpeningSea({ heading, rough, front, behind = [], className, ...rest }: OpeningSeaProps) {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);

  return (
    <OpenSea
      className={cx('pkm-open-sea', className)}
      stay
      from={stop}
      rough={rough}
      level={0.58}
      around={[words, more]}
      behind={[page, ...behind]}
      part={0}
    >
      <Opening {...rest} heading={heading} stop={stop} words={words} more={more} />
      {front && (
        <div ref={page} className="pkm-open-sea-front">
          {front}
        </div>
      )}
    </OpenSea>
  );
}
