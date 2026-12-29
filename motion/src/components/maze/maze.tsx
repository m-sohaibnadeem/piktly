import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
} from 'react';
import { cx, useCalm, useSize } from '../../foundation/base';
import { safeLink } from '../../foundation/link';
import { layMaze, routeTo, type Plan } from './lay';
import { createWalk, lineOf } from './walk';
import './maze.css';

export type MazeExit = { label: string; note?: string; href?: string };

export type MazeHandle = {
  /** Draws the way to one of the exits, and goes out there. */
  show: (exit: number) => void;
};

export type MazeProps = {
  /** Up to four digits. They stand in the walls. */
  text?: string;
  /** The same words make the same maze, on the server too. */
  seed?: string;
  /** Up to four ways out, from the left. Each is a real link, so nobody has to play. */
  exits: MazeExit[];
  /** The point has gone out here. Without it, the link is opened. */
  onOut?: (exit: MazeExit, i: number) => void;
  words?: Partial<typeof WORDS>;
  ref?: Ref<MazeHandle>;
  className?: string;
};

const WORDS = {
  maze: 'A maze in the shape of {text}. Use the arrow keys, or take one of the links below.',
};

const KEYS = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];

/**
 * A number that is a maze. The point is in the middle of it: pull it, or use the arrow keys, and it pays out a thread, so
 * that you always see how you came. Every way out is a link.
 */
export function Maze({ text = '404', seed = '', exits: given, onOut, words, ref, className }: MazeProps) {
  const t = { ...WORDS, ...words };
  const exits = given.slice(0, 4);
  const n = Math.min(4, given.length);
  const box = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const walk = useRef<ReturnType<typeof createWalk> | null>(null);
  const { w: width } = useSize(box);
  const calm = useCalm();
  const fine = width && width <= 620 ? 1 : 2;
  const plans = useMemo(
    () => ({ 1: layMaze(text, seed, n, 1), 2: layMaze(text, seed, n, 2) }),
    [text, seed, n],
  );
  const plan = plans[fine];
  const [out, setOut] = useState(-1);
  const [hint, setHint] = useState<{ d: string; on: boolean }>({ d: '', on: false });

  const leave = (i: number) => {
    setOut(i);
    setHint((now) => ({ ...now, on: false }));
    if (onOut) onOut(exits[i], i);
    else list.current?.querySelectorAll('a')[i]?.click();
  };

  const latest = useRef(leave);

  useEffect(() => {
    latest.current = leave;
  });

  useEffect(() => {
    const svg = area.current!.querySelector<SVGSVGElement>(`svg[data-fine='${fine}']`)!;
    const one = createWalk(svg, plan, { onOut: (exit) => latest.current(exit), calm });
    walk.current = one;
    return () => one.end();
  }, [plan, fine, calm]);

  useImperativeHandle(ref, () => ({ show: (exit) => walk.current?.show(exit) }), []);

  /** Dots along the way, while somebody only looks. */
  const point = (i: number) => {
    if (i < 0) setHint((now) => ({ ...now, on: false }));
    else setHint({ d: lineOf(routeTo(plan, plan.exits[i], walk.current?.cell), plan.w).d, on: true });
  };

  const take = (event: PointerEvent<SVGGElement>) => {
    if (event.button) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    walk.current?.pull(event);
  };

  const press = (event: KeyboardEvent) => {
    const way = KEYS.indexOf(event.key);
    if (way < 0 || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    walk.current?.go(way);
  };

  const draw = (one: Plan, size: number) => {
    const home = lineOf([one.start], one.w);

    return (
      <svg
        key={size}
        data-fine={size}
        viewBox={`0 0 ${one.w} ${one.h}`}
        style={{ aspectRatio: `${one.w} / ${one.h}` }}
        aria-hidden="true"
      >
        <path className="pkm-maze-ground" d={one.ground} />
        <path className="pkm-maze-light" d={one.light} />
        <path className="pkm-maze-dark" d={one.dark} />
        <path
          className="pkm-maze-hint"
          data-on={(hint.on && size === fine) || undefined}
          d={size === fine ? hint.d : ''}
        />
        <path className="pkm-maze-thread" d={home.d} />
        <g
          className="pkm-maze-point"
          transform={`translate(${home.end.x} ${home.end.y})`}
          onPointerDown={take}
          onPointerMove={(event) => event.buttons && walk.current?.pull(event)}
        >
          <circle r={size === 1 ? 1.5 : 1} />
          <circle r={size === 1 ? 0.34 : 0.28} />
        </g>
      </svg>
    );
  };

  return (
    <div ref={box} className={cx('pkm-base pkm-maze', className)} style={{ '--n': n } as React.CSSProperties}>
      <div
        ref={area}
        className="pkm-maze-box"
        role="application"
        aria-label={t.maze.replace('{text}', text)}
        tabIndex={0}
        dir="ltr"
        onKeyDown={press}
      >
        {draw(plans[1], 1)}
        {draw(plans[2], 2)}
      </div>
      <ul ref={list} dir="ltr">
        {exits.map((exit, i) => (
          <li key={exit.label} data-out={out === i || undefined}>
            <a
              href={safeLink(exit.href) ?? '/'}
              dir="auto"
              onPointerEnter={(event) => event.pointerType !== 'touch' && point(i)}
              onPointerLeave={() => point(-1)}
              onFocus={() => point(i)}
              onBlur={() => point(-1)}
            >
              <strong>{exit.label}</strong>
              {exit.note && <small>{exit.note}</small>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
