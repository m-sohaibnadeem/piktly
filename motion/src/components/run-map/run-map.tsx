import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { Ink, type InkShape } from '../../foundation/ink';
import './run-map.css';

export type MapState = 'idle' | 'run' | 'ask' | 'done' | 'fail' | 'skip';
export type MapStep = { id: string; label: string; state: MapState; time?: ReactNode };

const SHAPE: Record<MapState, InkShape | null> = {
  idle: null,
  run: 'loop',
  ask: 'ask',
  done: 'check',
  fail: 'cross',
  skip: 'rest',
};

export type RunMapProps = {
  steps: MapStep[];
  label: string;
  /** The way that it takes when it does not need some of the steps. */
  around?: { from: string; to: string; label: string; taken?: boolean };
  className?: string;
};

/** Where a run is: its steps on one line, and the line as far as it has come. */
export function RunMap({ steps, label, around, className }: RunMapProps) {
  const at = (id: string) => steps.findIndex((step) => step.id === id);
  const from = around ? at(around.from) : -1;
  const to = around ? at(around.to) : -1;

  return (
    <div className={cx('pkm-base pkm-rmap', className)}>
      <ol
        role="list"
        aria-label={label}
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      >
        {steps.map((step) => (
          <li key={step.id} data-state={step.state}>
            <span className="pkm-rmap-state">
              <Ink shape={SHAPE[step.state]} size={15} weight={1.7} />
            </span>
            <b>{step.label}</b>
            <span className="pkm-rmap-time">{step.time}</span>
          </li>
        ))}
        {around && from >= 0 && to > from && (
          <li
            className="pkm-rmap-around"
            data-taken={around.taken || undefined}
            style={{
              gridColumn: `${from + 1} / ${to + 2}`,
              marginInline: `calc((100% - ${to - from} * var(--_gap)) / ${2 * (to - from + 1)})`,
            }}
          >
            <span>{around.label}</span>
          </li>
        )}
      </ol>
    </div>
  );
}
