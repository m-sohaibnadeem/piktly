import type { ReactNode } from 'react';

/** `ask` waits for a person. `skip` was on a way that was not taken. */
export type FlowState = 'idle' | 'run' | 'ask' | 'done' | 'fail' | 'skip';

export type FlowPath = {
  /** When it goes this way: "Yes", "Over $5,000". */
  label: string;
  /** Without steps, it goes straight on. */
  steps: FlowStep[];
  /** It went this way. */
  taken?: boolean;
};

export type FlowStep = {
  id: string;
  title: string;
  note?: ReactNode;
  mark?: ReactNode;
  state?: FlowState;
  /** What is open in it: its settings, or a question. */
  children?: ReactNode;
  /** The ways from here. They meet again before the next step. */
  paths?: FlowPath[];
};

/** Between two steps of a workflow. `path` is which way, when it is inside of `inside`. */
export type FlowPlace = { inside: string | null; path: number; index: number };

export type Wire = {
  key: string;
  from: string;
  to: string;
  /** Goes past the steps, on a lane of its own. */
  lane?: string;
  turn: 'none' | 'split' | 'merge';
  label?: string;
  /** Something came along here. */
  on: boolean;
};

export const END = 'end';
const GAP = 40;
const SPLIT = 66;
const MERGE = 62;
const LANE = 26;
const BETWEEN = 20;

type Extent = { left: number; right: number };

const passed = (state: FlowState = 'idle') => state !== 'idle' && state !== 'skip';
const isFull = (path: FlowPath) => path.steps.length > 0;

/** One way with steps and one without: the steps stay in line, and the other goes past them. */
const passes = (paths: FlowPath[]) => paths.length === 2 && paths.filter(isFull).length < 2;

function reach(steps: FlowStep[], w: number): Extent {
  let left = w / 2;
  let right = w / 2;
  for (const { paths } of steps) {
    if (!paths) continue;
    const each = paths.map((path) => (isFull(path) ? reach(path.steps, w) : { left: LANE, right: LANE }));
    if (passes(paths)) {
      const full = paths.findIndex(isFull);
      const side = full < 0 ? { left: w / 2, right: w / 2 } : each[full];
      left = Math.max(left, side.left);
      right = Math.max(right, side.right + LANE * 2);
    } else {
      const total = each.reduce((sum, one) => sum + one.left + one.right, 0) + BETWEEN * (paths.length - 1);
      left = Math.max(left, total / 2);
      right = Math.max(right, total / 2);
    }
  }
  return { left, right };
}

export type FlowLayout = {
  w: number;
  h: number;
  /** Where the middle of the top of each step is. Lanes only have an `x`. */
  at: Record<string, { x: number; y: number }>;
  wires: Wire[];
  /** Where a step can be put in. It follows the step or the lane. */
  gaps: { key: string; place: FlowPlace; x: string; from?: string; to?: string; by: number }[];
  /** Whom a new step comes out of. */
  before: Record<string, string>;
  /** On which way a step is, in words. */
  way: Record<string, string>;
};

/** Every step has its place, and nothing has to be moved by hand. */
export function layOut(
  steps: FlowStep[],
  width: number,
  most: number,
  heightOf: (id: string) => number,
  over: boolean,
): FlowLayout {
  let w = most;
  while (w > 120 && reach(steps, w).left + reach(steps, w).right > width) w -= 4;

  const out: FlowLayout = { w, h: 0, at: {}, wires: [], gaps: [], before: {}, way: {} };

  /* What leads to the next step. */
  type Loose = { from: string; lane?: string; label?: string; on: boolean; key: string };

  const put = (list: FlowStep[], axis: number, y: number, inside: string | null, path: number) => {
    let loose: Loose[] = [];
    let last: string | null = null;

    const join = (to: string, on: boolean, index: number) => {
      const many = loose.length > 1;
      for (const one of loose)
        out.wires.push({
          key: one.key,
          from: one.from,
          to,
          lane: one.lane,
          turn: many ? 'merge' : 'none',
          label: one.label,
          on: one.on && on,
        });
      if (last) out.before[to] = last;
      if (many) out.gaps.push({ key: `to:${to}`, place: { inside, path, index }, x: to, to, by: -15 });
      else if (last && !loose[0].lane)
        out.gaps.push({
          key: `${loose[0].key}+`,
          place: { inside, path, index },
          x: last,
          from: last,
          to,
          by: 0,
        });
    };

    list.forEach((step, index) => {
      out.at[step.id] = { x: axis, y };
      if (loose.length) join(step.id, passed(step.state), index);
      last = step.id;
      const bottom = y + heightOf(step.id);
      if (!step.paths) {
        loose = [{ from: step.id, on: step.state === 'done', key: `${step.id}>` }];
        y = bottom + GAP;
        return;
      }

      const { paths } = step;
      const top = bottom + SPLIT;
      const each = paths.map((one) => (isFull(one) ? reach(one.steps, w) : { left: LANE, right: LANE }));
      let xs: number[];
      if (passes(paths)) {
        const full = paths.findIndex(isFull);
        const right = full < 0 ? w / 2 : each[full].right;
        xs = paths.map((_, i) => (i === (full < 0 ? 0 : full) ? axis : axis + right + LANE));
      } else {
        const total = each.reduce((sum, one) => sum + one.left + one.right, 0) + BETWEEN * (paths.length - 1);
        let x = axis - total / 2;
        xs = each.map((one) => {
          const at = x + one.left;
          x += one.left + one.right + BETWEEN;
          return at;
        });
      }

      let deepest = bottom + 40;
      const ends: Loose[] = [];
      paths.forEach((one, i) => {
        const key = `${step.id}/${i}`;
        if (!isFull(one)) {
          out.at[`lane:${key}`] = { x: xs[i], y: 0 };
          ends.push({ from: step.id, lane: `lane:${key}`, label: one.label, on: !!one.taken, key });
          out.gaps.push({
            key: `${key}+`,
            place: { inside: step.id, path: i, index: 0 },
            x: `lane:${key}`,
            from: step.id,
            by: 74,
          });
          deepest = Math.max(deepest, bottom + 56);
          return;
        }
        out.wires.push({
          key,
          from: step.id,
          to: one.steps[0].id,
          turn: 'split',
          label: one.label,
          on: !!one.taken,
        });
        out.before[one.steps[0].id] = step.id;
        for (const inner of one.steps) out.way[inner.id] = one.label;
        const inner = put(one.steps, xs[i], top, step.id, i);
        deepest = Math.max(deepest, inner.y);
        ends.push(...inner.loose.map((end) => ({ ...end, on: end.on && !!one.taken })));
        out.gaps.push({
          key: `${key}+`,
          place: { inside: step.id, path: i, index: one.steps.length },
          x: one.steps[one.steps.length - 1].id,
          from: one.steps[one.steps.length - 1].id,
          by: 15,
        });
      });
      loose = ends;
      y = deepest + MERGE;
    });

    /* The way back is counted from the end of the last step. */
    const plain = !list[list.length - 1]?.paths;
    return { loose, y: plain ? y - GAP : y - MERGE, end: y, join };
  };

  const { left, right } = reach(steps, w);
  const axis = Math.max(left, Math.min(width - right, width / 2 - (right - left) / 2));
  const { end, join } = put(steps, axis, 0, null, 0);
  if (steps.length) {
    out.at[END] = { x: axis, y: end };
    join(END, over, steps.length);
    out.h = end + 28;
  }
  return out;
}

export type Point = [number, number];

/** A line through these points, with round corners. */
export function bend(points: Point[], radius = 14) {
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [ax, ay] = points[i - 1];
    const [x, y] = points[i];
    const [bx, by] = points[i + 1];
    const a = Math.hypot(ax - x, ay - y);
    const b = Math.hypot(bx - x, by - y);
    if (a < 1 || b < 1) continue;
    const r = Math.min(radius, a / 2, b / 2);
    d += `L${(x + ((ax - x) * r) / a).toFixed(1)} ${(y + ((ay - y) * r) / a).toFixed(1)}`;
    d += `Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + ((bx - x) * r) / b).toFixed(1)} ${(y + ((by - y) * r) / b).toFixed(1)}`;
  }
  const [x, y] = points[points.length - 1];
  return `${d}L${x.toFixed(1)} ${y.toFixed(1)}`;
}

/** The line of one wire, wherever its two ends are at the moment. */
export function lineOf(turn: Wire['turn'], a: Point, b: Point, lane?: number) {
  const [ax, ay] = a;
  const [bx, by] = b;
  if (by - ay < 24) {
    const pull = Math.max(24, Math.abs(by - ay) / 2);
    return `M${ax.toFixed(1)} ${ay.toFixed(1)}C${ax.toFixed(1)} ${(ay + pull).toFixed(1)} ${bx.toFixed(1)} ${(by - pull).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
  }
  if (lane !== undefined) return bend([a, [ax, ay + 18], [lane, ay + 18], [lane, by - 32], [bx, by - 32], b]);
  if (Math.abs(ax - bx) < 0.5) return bend([a, b]);
  const y = turn === 'merge' ? by - 32 : turn === 'split' ? ay + 18 : (ay + by) / 2;
  return bend([a, [ax, y], [bx, y], b]);
}

/** All steps, also the ones on the ways. */
export const allSteps = (steps: FlowStep[]): FlowStep[] =>
  steps.flatMap((step) => [step, ...(step.paths ?? []).flatMap((path) => allSteps(path.steps))]);

/** The steps with one more at this place. */
export function putIn<T extends { id: string; paths?: { steps: T[] }[] }>(
  steps: T[],
  place: FlowPlace,
  step: T,
): T[] {
  if (place.inside === null) return [...steps.slice(0, place.index), step, ...steps.slice(place.index)];
  return steps.map((one) =>
    one.paths
      ? {
          ...one,
          paths: one.paths.map((path, i) => ({
            ...path,
            steps:
              one.id === place.inside && i === place.path
                ? [...path.steps.slice(0, place.index), step, ...path.steps.slice(place.index)]
                : putIn(path.steps, place, step),
          })),
        }
      : one,
  );
}

/** The steps without this one. */
export const takeOut = <T extends { id: string; paths?: { steps: T[] }[] }>(steps: T[], id: string): T[] =>
  steps
    .filter((one) => one.id !== id)
    .map((one) =>
      one.paths
        ? { ...one, paths: one.paths.map((path) => ({ ...path, steps: takeOut(path.steps, id) })) }
        : one,
    );
