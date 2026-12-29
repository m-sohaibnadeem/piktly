import { useRef, type ReactNode, type Ref } from 'react';
import { cx } from '../../foundation/base';
import { Pins, type PinsHandle } from '../../backgrounds/pins/pins';
import './opening-pins.css';

export type OpeningPinsProps = {
  /** One word or two: “Hello”. A line break makes two lines. The pins come up for it. */
  title: string;
  text?: ReactNode;
  /** Buttons. */
  children?: ReactNode;
  heading?: 1 | 2;
  gap?: number;
  ref?: Ref<PinsHandle>;
  className?: string;
};

/**
 * The first word of a page, said by thousands of pins that come up for it. What is written under it stands
 * on the bare plate.
 */
export function OpeningPins({ title, text, children, heading = 1, gap, ref, className }: OpeningPinsProps) {
  const Heading = `h${heading}` as 'h1';
  const more = useRef<HTMLDivElement>(null);

  return (
    <Pins
      ref={ref}
      className={cx('pkm-open-pins', className)}
      say={title}
      at={0.36}
      quiet
      gap={gap}
      around={[more]}
    >
      <Heading className="pkm-sr">{title}</Heading>
      <div className="pkm-open-pins-low">
        <div ref={more}>
          {text && <p>{text}</p>}
          {children && <div>{children}</div>}
        </div>
      </div>
    </Pins>
  );
}
