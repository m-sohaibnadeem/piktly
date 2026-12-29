import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cx, useChange, useSize } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink, type InkShape } from '../../foundation/ink';
import { createSprings, type SpringSet } from '../../foundation/springs-set';
import { allSteps, END, layOut, lineOf, type FlowPlace, type FlowState, type FlowStep } from './layout';
import './workflow-canvas.css';

export { allSteps, putIn, takeOut } from './layout';
export type { FlowPath, FlowPlace, FlowState, FlowStep } from './layout';

const SHAPE: Record<FlowState, InkShape | null> = {
  idle: null,
  run: 'loop',
  ask: 'ask',
  done: 'check',
  fail: 'cross',
  skip: 'rest',
};

const WORDS = {
  run: 'at work',
  ask: 'waits for you',
  done: 'done',
  fail: 'went wrong',
  skip: 'not needed',
  add: 'Put a step here',
  way: 'If it is: {way}.',
  end: 'The end',
};

export type WorkflowCanvasProps = {
  steps: FlowStep[];
  /** What it is, for those who can’t see it. */
  label: string;
  /** All of it is finished. */
  over?: boolean;
  /** The step that is chosen, or that the pointer is on somewhere else. */
  chosen?: string | null;
  onChoose?: (id: string) => void;
  /** The pointer is on a step, or has left it. */
  onPoint?: (id: string | null) => void;
  /** Steps can be put in. You get the place: `putIn(steps, place, step)`. */
  onAdd?: (place: FlowPlace) => void;
  /** Where a step can be put in. Everywhere, if you leave it out. */
  canAdd?: (place: FlowPlace) => boolean;
  /** Where a new step comes from: the top left corner of its title, in the window. Otherwise from the step before it. */
  born?: (id: string) => { x: number; y: number } | null | undefined;
  /** How wide a step is, if there is room. */
  stepWidth?: number;
  words?: Partial<typeof WORDS>;
  className?: string;
};

function Step({
  step,
  chosen,
  onChoose,
  onPoint,
  onHeight,
  way,
  gone,
  text,
}: {
  step: FlowStep;
  chosen: boolean;
  onChoose?: (id: string) => void;
  onPoint?: (id: string | null) => void;
  onHeight: (id: string, h: number) => void;
  way?: string;
  gone?: boolean;
  text: typeof WORDS;
}) {
  const inner = useRef<HTMLDivElement>(null);
  const { h } = useSize(inner);
  const { id, state = 'idle' } = step;

  useIsoLayoutEffect(() => {
    if (h) onHeight(id, h);
  }, [h, id, onHeight]);

  const head: ReactNode = (
    <>
      {step.mark && (
        <span className="pkm-flow-mark" aria-hidden="true">
          {step.mark}
        </span>
      )}
      <span className="pkm-flow-text">
        {way && <span className="pkm-sr">{text.way.replace('{way}', way)} </span>}
        <b data-title>{step.title}</b>
        {step.note && <small>{step.note}</small>}
      </span>
      <span className="pkm-flow-state">
        <Ink shape={SHAPE[state]} size={18} weight={1.6} />
        {state !== 'idle' && <span className="pkm-sr">, {text[state]}</span>}
      </span>
    </>
  );

  return (
    <li
      className="pkm-flow-step"
      data-step={id}
      data-state={state}
      data-chosen={chosen || undefined}
      data-gone={gone || undefined}
      inert={gone}
      onPointerEnter={() => onPoint?.(id)}
      onPointerLeave={() => onPoint?.(null)}
    >
      <div ref={inner}>
        {onChoose ? (
          <button
            type="button"
            className="pkm-flow-head"
            aria-expanded={!!step.children}
            onClick={() => onChoose(id)}
          >
            {head}
          </button>
        ) : (
          <div className="pkm-flow-head">{head}</div>
        )}
        {step.children && <div className="pkm-flow-more">{step.children}</div>}
      </div>
    </li>
  );
}

/**
 * A workflow as people read it: from top to bottom, with ways that part and meet again. Every step has its
 * place by itself.
 */
export function WorkflowCanvas({
  steps,
  label,
  over = false,
  chosen,
  onChoose,
  onPoint,
  onAdd,
  canAdd = () => true,
  born,
  stepWidth = 272,
  words,
  className,
}: WorkflowCanvasProps) {
  const text = { ...WORDS, ...words };
  const root = useRef<HTMLDivElement>(null);
  const { w: width, rtl } = useSize(root);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [onHeight] = useState(
    () => (id: string, h: number) => setHeights((all) => (all[id] === h ? all : { ...all, [id]: h })),
  );
  const [gone, setGone] = useState<FlowStep[]>([]);

  /* What was taken out folds up first. */
  useChange(steps, (before) => {
    const now = new Set(allSteps(steps).map((step) => step.id));
    const left = allSteps(before).filter((step) => !now.has(step.id));
    setGone((all) => [...all.filter((step) => !now.has(step.id)), ...left]);
  });

  useEffect(() => {
    if (!gone.length) return;
    const timer = setTimeout(() => setGone([]), 360);
    return () => clearTimeout(timer);
  }, [gone]);

  const map = useMemo(
    () => layOut(steps, width || 320, stepWidth, (id) => heights[id] ?? 60, over),
    [steps, width, stepWidth, heights, over],
  );
  const list = allSteps(steps);
  const measured = width > 0 && list.every((step) => heights[step.id]);

  const springs = useRef<SpringSet | null>(null);
  const latest = useRef({ map, rtl, width, born, gone });
  useIsoLayoutEffect(() => {
    latest.current = { map, rtl, width, born, gone };
  });

  useIsoLayoutEffect(() => {
    const element = root.current;
    if (!element) return;

    const set = createSprings((at) => {
      const { map: now, rtl: back, width: room } = latest.current;
      const side = (x: number) => (back ? room - x : x);
      element.style.height = `${at('all.h')}px`;

      for (const one of element.querySelectorAll<HTMLElement>('[data-step]')) {
        const id = one.dataset.step!;
        one.style.transform = `translate(${side(at(`${id}.x`)) - now.w / 2}px, ${at(`${id}.y`)}px)`;
        one.style.height = `${Math.max(0, at(`${id}.h`))}px`;
      }

      const foot = (id: string): [number, number] => [side(at(`${id}.x`)), at(`${id}.y`) + at(`${id}.h`)];
      for (const wire of now.wires) {
        const a = foot(wire.from);
        const b: [number, number] = [side(at(`${wire.to}.x`)), at(`${wire.to}.y`)];
        const lane = wire.lane === undefined ? undefined : side(at(`${wire.lane}.x`));
        const d = lineOf(wire.turn, a, b, lane);
        const group = element.querySelector(`[data-wire="${CSS.escape(wire.key)}"]`);
        for (const path of group?.children ?? []) path.setAttribute('d', d);
        const tag = element.querySelector<HTMLElement>(`[data-tag="${CSS.escape(wire.key)}"]`);
        if (tag) tag.style.transform = `translate(${lane ?? b[0]}px, ${a[1] + 40}px) translate(-50%, -50%)`;
      }

      for (const gap of now.gaps) {
        const button = element.querySelector<HTMLElement>(`[data-gap="${CSS.escape(gap.key)}"]`);
        if (!button) continue;
        const x = side(at(`${gap.x}.x`));
        const from = gap.from ? foot(gap.from)[1] : 0;
        const y =
          gap.from && gap.to
            ? (from + at(`${gap.to}.y`)) / 2
            : gap.to
              ? at(`${gap.to}.y`) + gap.by
              : from + gap.by;
        button.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      }

      const end = element.querySelector<HTMLElement>('.pkm-flow-end');
      if (end)
        end.style.transform = `translate(${side(at(`${END}.x`))}px, ${at(`${END}.y`)}px) translate(-50%, 0)`;
    });

    springs.current = set;
    return () => {
      set.end();
      springs.current = null;
    };
  }, []);

  const placed = useRef(false);
  useIsoLayoutEffect(() => {
    const set = springs.current;
    const element = root.current;
    if (!set || !element || !measured) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const now = calm || (!placed.current && !latest.current.born);
    const box = element.getBoundingClientRect();
    let fresh = 0;

    for (const [id, { x, y }] of Object.entries(map.at)) {
      const lane = id.startsWith('lane:');
      const h = id === END || lane ? 0 : heights[id];
      if (set.has(`${id}.x`)) {
        set.to(`${id}.x`, x, { now });
        set.to(`${id}.y`, y, { now });
        set.to(`${id}.h`, h, { now });
        continue;
      }
      const spot = lane || id === END ? null : latest.current.born?.(id);
      const before = map.before[id];
      const title = element.querySelector<HTMLElement>(`[data-step="${CSS.escape(id)}"] [data-title]`);
      const inset = title ? [title.offsetLeft, title.offsetTop] : [0, 0];
      const start = spot
        ? { x: spot.x - box.left - inset[0] + map.w / 2, y: spot.y - box.top - inset[1], h }
        : before
          ? { x: set.at(`${before}.x`), y: set.at(`${before}.y`) + set.at(`${before}.h`), h: 0 }
          : { x, y: Math.max(0, y - 10), h: 0 };
      const wait = spot ? fresh++ * 85 : 0;
      set.to(`${id}.x`, x, { now, start: start.x, wait });
      set.to(`${id}.y`, y, { now, start: start.y, wait });
      set.to(`${id}.h`, h, { now, start: start.h, wait });
    }

    set.to('all.h', map.h, { now, start: element.offsetHeight });
    placed.current = true;
    set.go();
  }, [map, measured, heights]);

  /* What was taken out goes back into the line, and is forgotten then. */
  useIsoLayoutEffect(() => {
    const set = springs.current;
    if (!set) return;
    for (const { id } of gone) {
      set.to(`${id}.y`, set.at(`${id}.y`) - 8);
      set.to(`${id}.h`, 0);
    }
    if (gone.length) set.go();
    return () => {
      for (const { id } of gone)
        if (!(id in latest.current.map.at)) for (const side of ['x', 'y', 'h']) set.drop(`${id}.${side}`);
    };
  }, [gone]);

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-flow', className)}
      data-ready={measured || undefined}
      style={{ '--_w': `${map.w}px` } as React.CSSProperties}
    >
      <svg className="pkm-flow-wires" aria-hidden="true">
        {map.wires.map((wire) => (
          <g key={wire.key} data-wire={wire.key} data-on={wire.on || undefined}>
            <path />
            <path pathLength={1} />
          </g>
        ))}
      </svg>
      <ol role="list" aria-label={label}>
        {list.map((step) => (
          <Step
            key={step.id}
            step={step}
            chosen={chosen === step.id}
            onChoose={onChoose}
            onPoint={onPoint}
            onHeight={onHeight}
            way={map.way[step.id]}
            text={text}
          />
        ))}
        {gone.map((step) => (
          <Step
            key={step.id}
            step={{ ...step, children: undefined }}
            chosen={false}
            onHeight={() => {}}
            gone
            text={text}
          />
        ))}
      </ol>
      {map.wires.map(
        (wire) =>
          wire.label && (
            <span
              key={wire.key}
              className="pkm-flow-tag"
              data-tag={wire.key}
              data-on={wire.on || undefined}
              aria-hidden="true"
            >
              {wire.label}
            </span>
          ),
      )}
      {onAdd &&
        map.gaps
          .filter((gap) => canAdd(gap.place))
          .map((gap) => (
            <button
              key={gap.key}
              type="button"
              className="pkm-flow-gap"
              data-gap={gap.key}
              aria-label={text.add}
              onClick={() => onAdd(gap.place)}
            >
              <Ink shape="plus" size={14} weight={1.6} still />
            </button>
          ))}
      {list.length > 0 && (
        <span className="pkm-flow-end" data-over={over || undefined}>
          <Ink shape={over ? 'check' : null} size={14} weight={1.8} />
          <span className="pkm-sr">{text.end}</span>
        </span>
      )}
    </div>
  );
}
