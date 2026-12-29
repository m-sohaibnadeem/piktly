import { useId, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { Ink, type InkShape } from '../../foundation/ink';
import { safeLink } from '../../foundation/link';
import { RunMap, type MapState, type RunMapProps } from '../../components/run-map/run-map';
import './run-window.css';

export type WindowStep = {
  id: string;
  title: string;
  state: MapState;
  /** What came of it, in a few words. */
  said?: ReactNode;
  time?: ReactNode;
  /** Opens under it: a question, for example. */
  more?: ReactNode;
};

export type RunWindowProps = {
  logo: ReactNode;
  /** The pages of your app, at the side. */
  pages: { id: string; label: string; href: string; mark: ReactNode; count?: number }[];
  here: string;
  title: string;
  /** Where the run is right now, in two or three words. */
  status: ReactNode;
  state: MapState;
  /** What can be done with it. */
  actions?: ReactNode;
  map: RunMapProps;
  steps: WindowStep[];
  /** What it works on. */
  paper?: ReactNode;
  className?: string;
};

const SHAPE: Record<MapState, InkShape | null> = {
  idle: null,
  run: 'loop',
  ask: 'ask',
  done: 'check',
  fail: 'cross',
  skip: 'rest',
};

/** Your app in a window, with one run open: where it is, what came of each step, and what it works on. */
export function RunWindow({
  logo,
  pages,
  here,
  title,
  status,
  state,
  actions,
  map,
  steps,
  paper,
  className,
}: RunWindowProps) {
  const id = useId();

  return (
    <div className={cx('pkm-base pkm-win', className)} role="group" aria-labelledby={id}>
      <div className="pkm-win-in">
        <nav className="pkm-win-side" aria-label={title}>
          <div className="pkm-win-logo">{logo}</div>
          {pages.map((page) => (
            <a key={page.id} href={safeLink(page.href)} data-here={page.id === here || undefined}>
              <span aria-hidden="true">{page.mark}</span>
              {page.label}
              {!!page.count && <i>{page.count}</i>}
            </a>
          ))}
        </nav>
        <div className="pkm-win-main">
          <header>
            <h2 id={id}>{title}</h2>
            <span className="pkm-win-status" data-state={state} role="status">
              {status}
            </span>
            <span className="pkm-win-do">{actions}</span>
          </header>
          <RunMap {...map} />
          <div className="pkm-win-two">
            <ol role="list" className="pkm-win-steps">
              {steps.map((step) => (
                <li key={step.id} data-state={step.state} data-open={!!step.more || undefined}>
                  <span className="pkm-win-mark">
                    <Ink shape={SHAPE[step.state]} size={16} weight={1.7} />
                  </span>
                  <span className="pkm-win-name">
                    <b>{step.title}</b>
                    <span>{step.said}</span>
                  </span>
                  <span className="pkm-win-time">{step.time}</span>
                  <Fold open={!!step.more} className="pkm-win-more">
                    {step.more}
                  </Fold>
                </li>
              ))}
            </ol>
            {paper && <div className="pkm-win-paper">{paper}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
