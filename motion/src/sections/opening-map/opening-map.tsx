import { useRef } from 'react';
import { Contours } from '../../backgrounds/contours/contours';
import { cx } from '../../foundation/base';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import './opening-map.css';

export type OpeningMapProps = OpeningWords & { heading?: 1 | 2; className?: string };

/** Words over a map that stands up. The full stop of the title falls on it and goes for a walk. */
export function OpeningMap({ heading, className, ...rest }: OpeningMapProps) {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);

  return (
    <Contours
      className={cx('pkm-open-map', className)}
      from={stop}
      around={[words, more]}
      level={0.7}
      part={0}
    >
      <Opening {...rest} heading={heading} stop={stop} words={words} more={more} />
    </Contours>
  );
}
