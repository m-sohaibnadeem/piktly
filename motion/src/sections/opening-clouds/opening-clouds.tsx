import { useRef, type ReactNode, type Ref } from 'react';
import { cx } from '../../foundation/base';
import { Clouds, type CloudsHandle, type CloudsProps } from '../../backgrounds/clouds/clouds';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import './opening-clouds.css';

export type OpeningCloudsProps = OpeningWords &
  Pick<CloudsProps, 'cover' | 'wind' | 'gap' | 'fade'> & {
    heading?: 1 | 2;
    /** What comes after the words, in the same picture. The dots leave room for what is marked with `data-stone`. */
    front?: ReactNode;
    ref?: Ref<CloudsHandle>;
    className?: string;
  };

/** Words in a printed sky. The full stop of the title falls, all dots come out of it, and then it goes up and is the sun. */
export function OpeningClouds({
  heading,
  cover,
  wind,
  gap,
  fade,
  front,
  ref,
  className,
  ...rest
}: OpeningCloudsProps) {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);

  return (
    <Clouds
      ref={ref}
      className={cx('pkm-open-clouds', className)}
      from={stop}
      around={[words, more]}
      cover={cover}
      wind={wind}
      gap={gap}
      fade={fade}
      part={0}
    >
      <Opening {...rest} heading={heading} stop={stop} words={words} more={more} />
      {front}
    </Clouds>
  );
}
