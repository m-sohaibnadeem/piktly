import { useRef, type ReactNode, type Ref } from 'react';
import { cx } from '../../foundation/base';
import { Opening, type OpeningWords } from '../../components/opening/opening';
import { Whale, type WhaleHandle, type WhaleProps } from '../../backgrounds/whale/whale';
import './opening-whale.css';

export type OpeningWhaleProps = OpeningWords &
  Pick<WhaleProps, 'size' | 'line' | 'fade'> & {
    /** What is written all over it, again and again, and what the whale is made of. */
    story?: string;
    heading?: 1 | 2;
    /** What comes after the words, in the same picture. The letters leave room for what is marked with `data-stone`. */
    front?: ReactNode;
    ref?: Ref<WhaleHandle>;
    className?: string;
  };

/** Words at the foot of a page that is written all over, and a whale swims through what is written. */
export function OpeningWhale({
  story,
  size,
  line,
  fade = 0,
  heading,
  front,
  ref,
  className,
  ...rest
}: OpeningWhaleProps) {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const more = useRef<HTMLDivElement>(null);

  return (
    <Whale
      ref={ref}
      className={cx('pkm-open-whale', className)}
      from={stop}
      around={[words, more]}
      text={story}
      size={size}
      line={line}
      fade={fade}
      part={0}
    >
      <Opening {...rest} heading={heading} lay="side" stop={stop} words={words} more={more} />
      {front}
    </Whale>
  );
}
