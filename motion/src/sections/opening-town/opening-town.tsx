import { useRef, type ReactNode, type Ref, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import { Rooftops, type RooftopsHandle } from '../../backgrounds/rooftops/rooftops';
import './opening-town.css';

export type OpeningTownProps = OpeningWords & {
  heading?: 1 | 2;
  /** How many are at home, from 0 to 1. */
  lights?: number;
  cat?: boolean;
  /** What comes after the words, in front of the town. */
  front?: ReactNode;
  /** What else hides the town, such as your navigation. */
  behind?: RefObject<HTMLElement | null>[];
  /** Sends the light to another window. */
  ref?: Ref<RooftopsHandle>;
  className?: string;
};

/** Words over a town in the evening. The full stop of the title goes from window to window. */
export function OpeningTown({
  heading,
  lights = 0.34,
  cat,
  front,
  behind = [],
  ref,
  className,
  ...rest
}: OpeningTownProps) {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);

  return (
    <Rooftops
      ref={ref}
      className={cx('pkm-open-town', className)}
      stay
      from={stop}
      lights={lights}
      cat={cat}
      level={0.5}
      around={[words, more]}
      behind={[page, ...behind]}
      part={0}
    >
      <Opening {...rest} heading={heading} stop={stop} words={words} more={more} />
      {front && (
        <div ref={page} className="pkm-open-town-front">
          {front}
        </div>
      )}
    </Rooftops>
  );
}
