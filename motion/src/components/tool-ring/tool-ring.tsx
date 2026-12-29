import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { animate, useMotionValue, useTransform } from 'motion/react';
import { useCalm, useSeen } from '../../foundation/base';
import { glide, settle, snap } from '../../foundation/springs';
import { band, HOLD, PEG, REST, spot, TAU } from './band';
import { Ring, type RingItem } from './ring';

export type RingTool = RingItem & {
  /** Something real that it is used for. The words for the tools stand in brackets: “When a [contract] is signed, …” */
  text: string;
  /** The tools for it, in the order of the work. This one is among them. */
  uses: [string, string] | [string, string, string];
};

export type ToolRingProps = {
  /** Clockwise, from the top. */
  tools: RingTool[];
  label: string;
  /** The one that is shown first. */
  defaultTool?: string;
  /** Where it goes once by itself if nobody has touched it, so that people see that it moves. */
  thenTool?: string;
  /** Under the words, such as a link that opens it. */
  action?: (text: string) => ReactNode;
  className?: string;
};

/** Where one end of the band is. It lets go when it leaves, and reaches out only when it gets there. */
const end = (angle: number, to: number, step: number) => {
  const far = Math.min(1, Math.abs(to - angle) / step);
  return spot(angle, REST - HOLD + (PEG - REST + HOLD) * (1 - far) ** 2);
};

/** The same direction, but on the way that is the shortest from here. */
const near = (angle: number, from: number) => angle + Math.round((from - angle) / TAU) * TAU;

/**
 * The tools that it works with, in a circle around something that they do together. The words lie in a
 * rubber band.
 */
export function ToolRing({ tools, label, defaultTool, thenTool, action, className }: ToolRingProps) {
  const root = useRef<HTMLDivElement>(null);
  const picture = useRef<SVGSVGElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const calm = useCalm();
  const seen = useSeen(root, 0.35);
  const step = TAU / tools.length;
  const [on, setOn] = useState(defaultTool ?? tools[0].id);
  const [used, setUsed] = useState(false);
  const now = tools.find((tool) => tool.id === on) ?? tools[0];
  const [first, second, third = second] = now.uses.map((id) => tools.findIndex((tool) => tool.id === id));

  const pick = (id: string) => {
    setUsed(true);
    setOn(id);
  };

  useEffect(() => {
    if (!seen || used || calm || !thenTool) return;
    const timer = setTimeout(() => setOn(thenTool), 2600);
    return () => clearTimeout(timer);
  }, [seen, used, calm, thenTool]);

  /* Three ends, each with the place that it is on its way to. Before anybody has seen it, the band is a circle. */
  const a = useMotionValue(first * step);
  const b = useMotionValue(second * step);
  const c = useMotionValue(third * step);
  const toA = useMotionValue(first * step + step);
  const toB = useMotionValue(second * step + step);
  const toC = useMotionValue(third * step + step);
  const d = useTransform([a, toA, b, toB, c, toC], ([one, one2, two, two2, three, three2]: number[]) =>
    band([end(one, one2, step), end(two, two2, step), end(three, three2, step)]),
  );

  useEffect(() => {
    if (!seen) return;

    /* The tool that comes first is the quickest, and the others follow. All of them go on from where they are. */
    const moves = (
      [
        [a, toA, first, snap],
        [b, toB, second, glide],
        [c, toC, third, settle],
      ] as const
    ).map(([value, goal, i, spring]) => {
      /* At the very beginning it comes from next to the peg, and not from its place. */
      if (goal.get() === value.get() + step) value.set(value.get() - step);
      const to = near(i * step, value.get());
      goal.set(to);
      return animate(value, to, calm ? { duration: 0 } : spring);
    });

    return () => moves.forEach((move) => move.stop());
  }, [seen, calm, first, second, third, step, a, b, c, toA, toB, toC]);

  /* Not only the words: every place on the ring belongs to the tool that is nearest. In the middle nothing changes. */
  const point = (event: PointerEvent<HTMLDivElement>) => {
    const box = picture.current!.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    const r = (Math.hypot(x, y) / box.width) * 720;
    if (r < REST || r > 372) return;
    const i = Math.round(Math.atan2(x, -y) / step + tools.length) % tools.length;
    pick(tools[i].id);
  };

  const keys = (event: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const i = (tools.indexOf(now) + by + tools.length) % tools.length;
    pick(tools[i].id);
    list.current?.querySelectorAll<HTMLElement>('[role=radio]')[i]?.focus();
  };

  return (
    <Ring
      ref={root}
      tools={tools}
      label={label}
      role="radiogroup"
      d={d}
      picture={picture}
      list={list}
      holds={(id) => now.uses.includes(id)}
      button={(tool) => ({
        role: 'radio',
        'aria-checked': tool.id === now.id,
        tabIndex: tool.id === now.id ? 0 : -1,
        onFocus: () => pick(tool.id),
        onClick: () => pick(tool.id),
      })}
      onKeyDown={keys}
      onPointerMove={point}
      onPointerDown={point}
      className={className}
    >
      <p key={now.id} aria-live={used ? 'polite' : undefined}>
        {now.text.split(/\[(.+?)\]/).map((part, i) => (i % 2 ? <u key={i}>{part}</u> : part))}
      </p>
      {action?.(now.text.replace(/[[\]]/g, ''))}
    </Ring>
  );
}
