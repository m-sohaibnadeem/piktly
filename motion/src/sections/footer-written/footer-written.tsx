import { useRef, type ReactNode } from 'react';
import { cx, useSeen, useServed, useSize } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { createEye } from '../../foundation/eye';
import { FootLinks, type FootColumn } from '../../foundation/foot-links';
import { feel } from '../../foundation/springs';
import { DOWN, UP, knows, widthOf, write } from '../../foundation/hand';
import './footer-written.css';

export type FooterWrittenProps = {
  /** It is written by hand when it has only letters from a to z, and set in your font otherwise. */
  name: string;
  /** Columns of links, each with a title. */
  links?: FootColumn[];
  /** The last small line. */
  note?: ReactNode;
  /** The words of the link to the top. Empty, and there is none. */
  top?: string;
  className?: string;
};

const TURN = 14;

/**
 * The end of a page, written with one pen. The line writes your name, turns around, and lies down over the links. Go to
 * one of them, and the end of the line runs there and under it.
 */
export function FooterWritten({ name, links = [], note, top, className }: FooterWrittenProps) {
  const root = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const more = useRef<SVGGElement>(null);
  const tip = useRef<SVGCircleElement>(null);
  const { w, rtl } = useSize(sheet);
  const seen = useSeen(sheet, 0.6);
  const served = useServed();
  const hand = knows(name);
  const kept = useRef({ written: 0, at: 0, drop: 0, under: 0 });

  useIsoLayoutEffect(() => {
    if (!w || !hand || !seen) return;
    const live = kept.current;
    const footer = root.current!;
    const paper = sheet.current!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const eye = createEye(footer);
    const { offsetTop, offsetLeft, offsetHeight: h } = paper;
    const size = h / (UP + DOWN);
    const { line: knots, extra } = write(name, size, offsetTop + UP * size);
    const wide = widthOf(name) * size;
    /* In a language that runs to the left, it still is written to the right, but stands on the right side. */
    const left = offsetLeft + (rtl ? w - wide : 0);
    const sums = [0];
    for (let i = 0; i < knots.length; i += 2) knots[i] += left;

    for (let i = 2; i < knots.length; i += 2)
      sums.push(sums[i / 2 - 1] + Math.hypot(knots[i] - knots[i - 2], knots[i + 1] - knots[i - 1]));

    const all = sums[sums.length - 1];
    const [endX, endY] = knots.slice(-2);
    const rail = list.current!.offsetTop + 22;
    const right = offsetLeft + w;
    let target: { x: number; drop: number; under: number } | null = null;
    let raf = 0;
    let last = 0;

    const word = knots.reduce(
      (path, value, i) => path + (i % 2 ? ` ${value.toFixed(1)}` : `${i ? 'L' : 'M'}${value.toFixed(1)}`),
      '',
    );

    const marks = [...more.current!.children] as SVGElement[];

    extra.forEach((one, i) => {
      if ('dot' in one) {
        marks[i].setAttribute('cx', String(one.dot[0] + left));
        marks[i].setAttribute('cy', String(one.dot[1]));
      } else {
        const [x1, y1, x2, y2] = one.bar;
        marks[i].setAttribute('d', `M${x1 + left} ${y1}L${x2 + left} ${y2}`);
      }
    });

    /** From the end of the name around the bend, and back over the links as far as it goes. */
    const tail = () => {
      const x = right - live.at;
      const bend = right - 2;
      const turn = Math.min(TURN, live.drop / 2);
      const start = `C${Math.min(endX + 24, right)} ${endY - 14} ${bend} ${endY - 6} ${bend} ${(endY + rail) / 2}S${bend - 34} ${rail} ${Math.max(x + turn, bend - 74)} ${rail}`;
      if (live.drop < 1) return { d: `${start}H${x}`, x, y: rail };
      const low = rail + live.drop;

      return {
        d: `${start}H${x + turn}Q${x} ${rail} ${x} ${rail + turn}V${low - turn}Q${x} ${low} ${x + turn} ${low}H${x + turn + live.under}`,
        x: x + turn + live.under,
        y: low,
      };
    };

    const paint = () => {
      const pen = line.current!;
      const done = live.written >= 1;
      const share = live.written * (sums.length - 1);
      const i = Math.min(sums.length - 2, Math.floor(share));
      let end = { d: '', x: 0, y: 0 };
      if (done) end = tail();
      else
        for (const [k, key] of (['x', 'y'] as const).entries())
          end[key] = knots[i * 2 + k] + (knots[i * 2 + 2 + k] - knots[i * 2 + k]) * (share - i);

      pen.setAttribute('d', word + end.d);
      const drawn = sums[i] + (sums[i + 1] - sums[i]) * (share - i);
      pen.style.strokeDasharray = done ? 'none' : `${drawn} ${all + 9}`;
      tip.current!.setAttribute('cx', end.x.toFixed(1));
      tip.current!.setAttribute('cy', end.y.toFixed(1));
      extra.forEach((one, n) => marks[n].toggleAttribute('data-on', live.written > one.at));
    };

    const step = (dt: number) => {
      /* The hand is slow in a bend and quick on the way out of it. */
      if (live.written < 1) {
        live.written = Math.min(1, live.written + dt / (0.5 + name.length * 0.13));
        return true;
      }

      const near = (value: number, to: number, rate: number) => {
        const next = value + (to - value) * (1 - Math.exp(-dt * rate));
        return Math.abs(to - next) < 0.3 ? to : next;
      };

      /* It only goes where there is no text: along the top, down beside a row, and under the words. */
      const at = target ? target.x : w;
      const same = Math.abs(live.at - at) < 1.5;
      const low = target?.drop ?? 0;
      const under = target && same && Math.abs(live.drop - low) < 2 ? target.under : 0;
      const drop = same
        ? live.under < 6 || live.drop === low
          ? low
          : live.drop
        : live.under < 6
          ? 0
          : live.drop;
      const next = live.drop < 2 ? at : live.at;
      const old = live.at + live.drop + live.under;
      live.under = near(live.under, under, under ? 17 : 40);
      live.drop = near(live.drop, drop, 24);
      live.at = near(live.at, next, 11);
      return (
        old !== live.at + live.drop + live.under ||
        live.at !== at ||
        live.drop !== low ||
        live.under !== under
      );
    };

    const frame = (ms: number) => {
      const dt = Math.min(0.04, last ? ((ms - last) / 1000) * feel().pace : 0.016);
      last = ms;
      const busy = step(dt);
      paint();

      if (busy) raf = eye.next(frame);
      else {
        raf = 0;
        last = 0;
      }
    };

    const wake = () => {
      if (calm) {
        Object.assign(live, {
          written: 1,
          at: target?.x ?? w,
          drop: target?.drop ?? 0,
          under: target?.under ?? 0,
        });
        paint();
      } else if (!raf) raf = eye.next(frame) || 1;
    };

    const look = (event: Event) => {
      const link = event.type === 'pointerleave' ? null : (event.target as Element).closest('a');
      const box = footer.getBoundingClientRect();

      if (link) {
        const spot = link.getBoundingClientRect();
        const pad = parseFloat(getComputedStyle(link).paddingBottom);

        target = {
          x: right - (spot.left - box.left - TURN),
          drop: spot.bottom - pad - box.top - rail + 1,
          under: spot.width,
        };
      } else if (event.type !== 'pointerover') target = null;

      wake();
    };

    if (served) Object.assign(live, { written: 1, at: w });
    for (const type of ['pointerover', 'pointerleave', 'focusin', 'focusout'])
      footer.addEventListener(type, look);
    paint();
    wake();

    return () => {
      eye.end();
      for (const type of ['pointerover', 'pointerleave', 'focusin', 'focusout'])
        footer.removeEventListener(type, look);
    };
  }, [w, rtl, name, hand, seen, served]);

  const marks = hand ? write(name, 1, 0).extra : [];

  return (
    <footer ref={root} className={cx('pkm-base pkm-fwritten', className)}>
      <div
        ref={sheet}
        className="pkm-fwritten-name"
        style={hand ? { aspectRatio: `${widthOf(name).toFixed(2)} / ${(UP + DOWN).toFixed(1)}` } : undefined}
      >
        <strong className={hand ? 'pkm-sr' : undefined}>{name}</strong>
      </div>
      <div ref={list} className="pkm-fwritten-list">
        <FootLinks links={links} note={note} top={top} />
      </div>
      {hand && (
        <svg aria-hidden="true">
          <path ref={line} />
          <g ref={more}>
            {marks.map((mark, i) =>
              'dot' in mark ? <circle key={i} r="4" /> : <path key={i} pathLength={1} />,
            )}
          </g>
          <circle ref={tip} className="pkm-fwritten-tip" r="5" cx="-20" />
        </svg>
      )}
    </footer>
  );
}
