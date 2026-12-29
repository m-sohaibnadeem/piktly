import { useEffect, useRef, useState, type ReactNode } from 'react';
import { animate, motionValue, useTransform } from 'motion/react';
import { useCalm } from '../../foundation/base';
import { settle, snap } from '../../foundation/springs';
import { band, HOLD, PEG, REST, spot, TAU } from '../tool-ring/band';
import { Ring, type RingItem } from '../tool-ring/ring';

export type RingPickerProps = {
  /** Clockwise, from the top. */
  tools: RingItem[];
  label: string;
  value: string[];
  onChange: (ids: string[]) => void;
  /** In the middle, such as what is ready for the tools that are held. */
  children?: ReactNode;
  className?: string;
};

/** Say what you use. Every tool that you press is caught by the band, and pressed once more, it is let go. */
export function RingPicker({ tools, label, value, onChange, children, className }: RingPickerProps) {
  const calm = useCalm();
  /* How far the band reaches out to each of them: 0 is in the middle, 1 is around its peg. */
  const [reach] = useState(() => tools.map((tool) => motionValue(value.includes(tool.id) ? 1 : 0)));
  const d = useTransform(reach, (far: number[]) =>
    band(far.map((part, i) => spot((i * TAU) / far.length, REST - HOLD + (PEG - REST + HOLD) * part))),
  );

  const held = tools.map((tool) => (value.includes(tool.id) ? 1 : 0)).join('');
  const before = useRef(held);

  useEffect(() => {
    const was = before.current;
    before.current = held;
    /* Each goes on from where it is. Catching is quick, letting go is slower. */
    reach.forEach((part, i) => {
      if (was[i] === held[i]) return;
      const on = held[i] === '1';
      animate(part, on ? 1 : 0, calm ? { duration: 0 } : on ? snap : settle);
    });
  }, [held, reach, calm]);

  useEffect(() => () => reach.forEach((part) => part.stop()), [reach]);

  return (
    <Ring
      tools={tools}
      label={label}
      role="group"
      d={d}
      holds={(id) => value.includes(id)}
      button={({ id }) => ({
        'aria-pressed': value.includes(id),
        onClick: () => onChange(value.includes(id) ? value.filter((one) => one !== id) : [...value, id]),
      })}
      className={className}
    >
      {children}
    </Ring>
  );
}
