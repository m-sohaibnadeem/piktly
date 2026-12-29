import { useEffect, useInsertionEffect, useRef } from 'react';
import { createString } from '../../foundation/string';
import { createEye } from '../../foundation/eye';
import { feel } from '../../foundation/springs';

/**
 * The line that a file stands on. It is coloured as far as the file has really been sent, and it is
 * plucked by every piece that leaves: when nothing moves, nothing is sent.
 */
export type LineState = 'none' | 'wait' | 'going' | 'unknown' | 'done' | 'failed';

export function RowLine({
  state,
  value,
  label,
  gather = 66,
}: {
  state: LineState;
  value: number;
  label: string;
  /** How far from the end the tick is. */
  gather?: number;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const now = useRef({ state, value });
  const api = useRef<{ change: (was: LineState, by: number) => void }>(null);
  const was = useRef(state);
  const old = useRef(value);

  useInsertionEffect(() => {
    now.current = { state, value };
  });

  useEffect(() => {
    const element = svg.current!;
    const [rest, pen] = element.querySelectorAll('path');
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const str = createString(36, { speed: 330, damp: 7 });
    let w = element.clientWidth;
    let raf = 0;
    const eye = createEye(element);
    let last = 0;
    let t = 0;
    let reach = 0;
    let reachSpeed = 0;
    let a = 0;
    let b = 0;
    let startSpeed = 0;
    let endSpeed = 0;
    let full = false;
    let spare = 0;
    const first = now.current.state;

    const line = (from: number, to: number) => {
      if (to - from < 0.5) return '';
      let d = '';
      const points = Math.max(2, Math.ceil((to - from) / 6));

      for (let i = 0; i <= points; i++) {
        const x = from + ((to - from) * i) / points;
        d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + (9 + str.at(x / w)).toFixed(2);
      }

      return d;
    };

    const paint = () => {
      if (!w) return;
      rest.setAttribute('d', line(0, reach * w));
      pen.setAttribute('d', line(Math.max(0, a) * w, Math.min(1, b) * w));
    };

    const aims = (): [number, number] => {
      const currentNow = now.current;
      const end = 1 - gather / w;
      if (currentNow.state !== 'done') full = false;
      if (currentNow.state === 'going') return [0, Math.max(0, Math.min(1, currentNow.value))];
      if (currentNow.state === 'unknown') {
        const swell = 0.5 - Math.cos(t * 1.9) / 2;
        return [swell * 0.78, swell * 0.78 + 0.22];
      }

      if (currentNow.state === 'done') {
        full ||= b > 0.985;
        return full ? [end, end] : [0, 1];
      }

      return [0, 0];
    };

    const frame = (ms: number) => {
      raf = 0;
      const dt = Math.min(0.034, last ? ((ms - last) / 1000) * feel().pace : 0.016);
      last = ms;
      t += dt;
      const drawn = now.current.state === 'none' ? 0 : 1;

      for (spare += dt; spare >= 0.002; spare -= 0.002) {
        const h = 0.002;
        const [x, y] = aims();
        reachSpeed += ((drawn - reach) * 190 - reachSpeed * 28) * h;
        reach += reachSpeed * h;
        startSpeed += ((x - a) * 240 - startSpeed * 32) * h;
        a += startSpeed * h;
        endSpeed += ((y - b) * 240 - endSpeed * 32) * h;
        b += endSpeed * h;
        str.step(h);
      }

      paint();
      const [x, y] = aims();

      if (
        now.current.state === 'unknown' ||
        Math.abs(drawn - reach) > 0.001 ||
        Math.abs(x - a) + Math.abs(y - b) > 0.002 ||
        Math.abs(startSpeed) + Math.abs(endSpeed) > 0.01 ||
        !str.still
      )
        raf = eye.next(frame);
      else last = 0;
    };

    const go = () => {
      if (calm.matches) {
        const currentNow = now.current;
        reach = currentNow.state === 'none' ? 0 : 1;
        a = 0;
        b = currentNow.state === 'going' ? currentNow.value : currentNow.state === 'unknown' ? 0.22 : 0;
        paint();
      } else if (!raf) {
        last = 0;
        raf = eye.next(frame);
      }
    };

    api.current = {
      change: (from, by) => {
        const text = now.current.state;
        if (from === 'none' && text !== 'none') str.kick(0.09, 330);
        if (text === 'failed' && from !== text)
          for (let i = 1; i < 6; i++) str.kick(i / 6, (i % 2 ? 1 : -1) * 420);
        if (text === 'going' && by > 0)
          str.kick(b, Math.min(150, 55 + by * 700) * (Math.round(t * 20) % 2 ? 1 : -1));

        go();
      },
    };

    if (first !== 'none') {
      reach = 1;
      const [x, y] = aims();
      a = x;
      b = first === 'done' ? 0 : y;

      if (first === 'done') {
        full = true;
        a = b = 1 - gather / Math.max(1, w);
      }
    }

    const resizeObserver = new ResizeObserver(() => {
      w = element.clientWidth;

      if (!raf) {
        if (now.current.state === 'done') a = b = 1 - gather / Math.max(1, w);
        paint();
      }
    });

    resizeObserver.observe(element);
    go();

    return () => {
      eye.end();
      resizeObserver.disconnect();
    };
  }, [gather]);

  useEffect(() => {
    const from = was.current;
    const by = value - old.current;
    was.current = state;
    old.current = value;
    if (from !== state || by) api.current?.change(from, by);
  }, [state, value]);

  const busy = state === 'going' || state === 'unknown';

  return (
    <svg
      ref={svg}
      className="pkm-up-line"
      data-bad={state === 'failed' || undefined}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...(busy
        ? {
            role: 'progressbar',
            'aria-label': label,
            'aria-valuemin': 0,
            'aria-valuemax': 100,
            'aria-valuenow': state === 'going' ? Math.round(value * 100) : undefined,
          }
        : { 'aria-hidden': true })}
    >
      <path strokeWidth="1.5" />
      <path strokeWidth="2" />
    </svg>
  );
}
