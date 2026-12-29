import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx, useChange } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { createFlight } from './flight';
import './paper-plane.css';

export type PaperPlaneProps = {
  /**
   * `here`: it lies in the page and can be written on. `away`: it is on its way, for as long as that
   * takes. `sent`: it has arrived.
   */
  state: 'here' | 'away' | 'sent';
  /** What is on the paper. */
  children: ReactNode;
  /** What is there when it has gone. Put `data-land` on something in it, and that is where the plane goes. */
  after?: ReactNode;
  /** It has gone, and `after` is there. */
  onSent?: () => void;
  className?: string;
};

/** A sheet of paper that folds itself. What you put on it is folded with it, words and all. */
export function PaperPlane({ state, children, after, onSent, className }: PaperPlaneProps) {
  const sheet = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const rest = useRef<HTMLDivElement>(null);
  const flight = useRef<ReturnType<typeof createFlight> | null>(null);
  const sent = useRef(onSent);
  const [held, setHeld] = useState(state === 'sent');
  const [landed, setLanded] = useState(state === 'sent');

  useChange(state, () => {
    if (state === 'here') setLanded(false);
  });

  useIsoLayoutEffect(() => {
    sent.current = onSent;
  });

  useEffect(() => {
    const made = createFlight(sheet.current!, canvas.current!, {
      land: () => {
        const element = rest.current?.querySelector('[data-land]') ?? rest.current;
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      },
      onHold: setHeld,
      onLand: () => {
        setLanded(true);
        sent.current?.();
      },
    });

    flight.current = made;
    return () => made.end();
  }, []);

  useEffect(() => {
    if (state === 'away') flight.current?.send();
    else if (state === 'sent') flight.current?.leave();
    else {
      flight.current?.open();
    }
  }, [state]);

  return (
    <div className={cx('pkm-base pkm-dart', className)} data-held={held || undefined}>
      <div ref={sheet} className="pkm-dart-sheet" inert={held || state !== 'here'}>
        {children}
      </div>
      <div ref={rest} className="pkm-dart-after" data-on={landed || undefined} inert={!landed}>
        {after}
      </div>
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
