import { useRef, useState, type ReactNode, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { Drawn } from '../../foundation/drawn';
import { NightSky } from '../../backgrounds/night-sky/night-sky';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import './opening-night.css';

export type OpeningNightProps = OpeningWords & {
  heading?: 1 | 2;
  /**
   * What stands under the words. As a function it is given the full stop, for something to come out of, and
   * a way to turn the sky, in degrees.
   */
  front?:
    | ReactNode
    | ((sky: { stop: RefObject<HTMLElement | null>; turn: (degrees: number) => void }) => ReactNode);
  /** What else hides the sky, such as your navigation. */
  behind?: RefObject<HTMLElement | null>[];
  className?: string;
};

/** Words under the stars. The whole sky turns around the full stop of the title. */
export function OpeningNight({ heading, front, behind = [], className, ...rest }: OpeningNightProps) {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [angle, turn] = useState(0);

  return (
    <NightSky
      className={cx('pkm-open-night', className)}
      pole={stop}
      one={typeof front !== 'function'}
      turn={angle}
      around={[words, more]}
      behind={[page, ...behind]}
      fade={0.24}
      part={0}
    >
      <Opening {...rest} heading={heading} stop={stop} words={words} more={more} />
      {front && (
        <div ref={page} className="pkm-open-night-front">
          {typeof front === 'function' ? <Drawn draw={front} with={{ stop, turn }} /> : front}
        </div>
      )}
    </NightSky>
  );
}
