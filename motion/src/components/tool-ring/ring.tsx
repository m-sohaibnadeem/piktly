import type { ComponentProps, CSSProperties, ReactNode, Ref } from 'react';
import { motion, type MotionValue } from 'motion/react';
import { cx } from '../../foundation/base';
import { PEG, spot, TAU } from './band';
import './tool-ring.css';

export type RingItem = {
  id: string;
  name: string;
  /** Drawn at 22px. */
  mark: ReactNode;
};

type RingProps = Omit<ComponentProps<'div'>, 'role'> & {
  /** Clockwise, from the top. */
  tools: RingItem[];
  label: string;
  role: 'radiogroup' | 'group';
  /** The band. */
  d: MotionValue<string>;
  /** Whether the band is around this one. */
  holds: (id: string) => boolean;
  /** What the button of a tool does. */
  button: (tool: RingItem) => ComponentProps<'button'>;
  picture?: Ref<SVGSVGElement>;
  list?: Ref<HTMLUListElement>;
};

/** Tools in a circle, a peg for each of them, and a band around what stands in the middle. */
export function Ring({
  tools,
  label,
  role,
  d,
  holds,
  button,
  picture,
  list,
  children,
  className,
  onKeyDown,
  ...rest
}: RingProps) {
  return (
    <div {...rest} className={cx('pkm-base pkm-tring', className)}>
      <svg ref={picture} viewBox="0 0 720 720" aria-hidden="true">
        <motion.path d={d} />
        {tools.map((tool, i) => {
          const { x, y } = spot((i * TAU) / tools.length, PEG);
          return <circle key={tool.id} cx={x} cy={y} r="4" data-in={holds(tool.id) || undefined} />;
        })}
      </svg>
      <ul ref={list} role={role} aria-label={label} onKeyDown={(event) => onKeyDown?.(event as never)}>
        {tools.map((tool, i) => (
          <li
            key={tool.id}
            role="none"
            data-left={i > tools.length / 2 || undefined}
            style={{ '--_at': `${(i * 360) / tools.length - 90}deg` } as CSSProperties}
          >
            <button type="button" data-in={holds(tool.id) || undefined} {...button(tool)}>
              <span aria-hidden="true">{tool.mark}</span>
              <b>{tool.name}</b>
            </button>
          </li>
        ))}
      </ul>
      <div className="pkm-tring-words">{children}</div>
    </div>
  );
}
