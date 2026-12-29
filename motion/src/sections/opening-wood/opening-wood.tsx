import { useRef, type ReactNode, type Ref, type RefObject } from 'react';
import { Forest, type ForestHandle } from '../../backgrounds/forest/forest';
import { cx } from '../../foundation/base';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import './opening-wood.css';

export type OpeningWoodProps = OpeningWords & {
  heading?: 1 | 2;
  /** From 0 to 1. Change it when you like. */
  wind?: number;
  /** How many fireflies, from 0 to 1. */
  fireflies?: number;
  owl?: boolean;
  /** What stands under the words, in front of the wood. */
  front?: ReactNode;
  /** The fireflies come and sit around what stands in front. */
  gather?: boolean;
  /** How loud it is right now, from 0 to 1. They shine with it. */
  sound?: () => number;
  /** What else hides the wood, such as your navigation. */
  behind?: RefObject<HTMLElement | null>[];
  ref?: Ref<ForestHandle>;
  className?: string;
};

/**
 * Words over a wood at night. The full stop of the title flies off as the first firefly, and the others come
 * to listen when something plays.
 */
export function OpeningWood({
  heading,
  wind = 0.3,
  fireflies = 0.7,
  owl,
  front,
  gather = false,
  sound,
  behind = [],
  ref,
  className,
  ...rest
}: OpeningWoodProps) {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);

  return (
    <Forest
      ref={ref}
      className={cx('pkm-open-wood', className)}
      from={stop}
      wind={wind}
      fireflies={fireflies}
      owl={owl}
      gather={gather ? page : null}
      sound={sound}
      level={0.4}
      around={[words, more]}
      behind={[page, ...behind]}
      part={0}
    >
      <Opening {...rest} heading={heading} stop={stop} words={words} more={more} />
      {front && (
        <div ref={page} className="pkm-open-wood-front">
          {front}
        </div>
      )}
    </Forest>
  );
}
