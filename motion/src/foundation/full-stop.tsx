import { useRef, type ReactNode } from 'react';
import { useIsoLayoutEffect } from './clock';
import { stand } from './stop';
import './full-stop.css';

/**
 * The words of a title, with a full stop that is drawn. Put it into the heading. Where the title asks, the
 * point is the one under the question mark.
 */
export function FullStop({ children }: { children: string }) {
  const word = useRef<HTMLSpanElement>(null);
  const dot = useRef<HTMLElement>(null);
  const cut = children.replace(/\.\s*$/, '');
  const asks = /[?!]$/.test(cut);
  const at = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf('\n')) + 1;
  useIsoLayoutEffect(() => stand(dot.current!, word.current!, word.current!.parentElement!), []);
  const stop: ReactNode = <i ref={dot} aria-hidden="true" />;

  return (
    <>
      {cut.slice(0, at)}
      <span ref={word} className="pkm-stop">
        {asks ? (
          <>
            {cut.slice(at, -1)}
            <span className="pkm-stop-asks">
              <span>{cut.slice(-1)}</span>
              {stop}
            </span>
          </>
        ) : (
          <>
            {cut.slice(at)}
            <span className="pkm-sr">.</span>
            {stop}
          </>
        )}
      </span>
    </>
  );
}
