import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import './step-marks.css';

export type StepMark = {
  id: string;
  mark: ReactNode;
  /** Here it waits for a person. */
  ask?: boolean;
};

/** What a workflow is made of, as a row of marks on one line. */
export function StepMarks({
  marks,
  label,
  className,
}: {
  marks: StepMark[];
  label: string;
  className?: string;
}) {
  return (
    <span className={cx('pkm-base pkm-marks', className)} role="img" aria-label={label}>
      {marks.map((one) => (
        <span key={one.id} data-ask={one.ask || undefined}>
          {one.mark}
        </span>
      ))}
    </span>
  );
}
