import { createEye } from '../../foundation/eye';
import { feel } from '../../foundation/springs';
import { routeTo, WAYS, type Plan } from './lay';

const f = (value: number) => +value.toFixed(3);

/** A line through the middle of the cells, as far as `long` of them, with round corners. */
export function lineOf(route: number[], w: number, long = route.length - 1) {
  const spot = (i: number) => ({ x: (route[i] % w) + 0.5, y: Math.floor(route[i] / w) + 0.5 });
  const whole = Math.min(route.length - 1, Math.floor(long));
  const dots = Array.from({ length: whole + 1 }, (_, i) => spot(i));
  const last = dots[whole];

  if (whole < route.length - 1) {
    const next = spot(whole + 1);
    const k = long - whole;
    dots.push({ x: last.x + (next.x - last.x) * k, y: last.y + (next.y - last.y) * k });
  }

  const end = dots[dots.length - 1];
  let d = `M${f(dots[0].x)} ${f(dots[0].y)}`;
  const round = 0.3;

  for (let i = 1; i < dots.length - 1; i++) {
    const [a, b, c] = [dots[i - 1], dots[i], dots[i + 1]];
    if ((a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y)) continue;
    const near = (one: { x: number; y: number }) => {
      const far = Math.hypot(one.x - b.x, one.y - b.y) || 1;
      const k = Math.min(round, far) / far;
      return `${f(b.x + (one.x - b.x) * k)} ${f(b.y + (one.y - b.y) * k)}`;
    };
    d += `L${near(a)}Q${f(b.x)} ${f(b.y)} ${near(c)}`;
  }

  return { d: `${d}L${f(end.x)} ${f(end.y)}`, end };
}

/** The point on its way through the maze. It pays out its thread, and takes it in again when it goes back. */
export function createWalk(
  svg: SVGSVGElement,
  plan: Plan,
  { onOut, calm }: { onOut: (exit: number) => void; calm: boolean },
) {
  const thread = svg.querySelector('.pkm-maze-thread')!;
  const point = svg.querySelector('.pkm-maze-point')!;
  const eye = createEye(svg);
  const { w, h, open, start, exits } = plan;
  /** Where it has got to, and the thread that is drawn. */
  let cell = start;
  let goal = [start];
  let drawn = [start];
  let long = 0;
  let leaves = -1;
  /** How far it has gone through the door. */
  let through = 0;
  let running = false;
  let last = 0;
  let quick = 0;

  const set = () => {
    const { d, end } = lineOf(drawn, w, long);
    thread.setAttribute('d', d + (through ? `V${f(end.y + through)}` : ''));
    point.setAttribute('transform', `translate(${f(end.x)} ${f(end.y + through)})`);
  };

  const tick = (now: number) => {
    const dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016) * feel().pace;
    last = now;
    let same = 0;
    while (same < drawn.length && drawn[same] === goal[same]) same++;
    same--;
    const back = drawn !== goal && long > same;
    const to = back ? same : goal.length - 1;
    const far = Math.abs(to - long) + (back ? goal.length - 1 - same : 0);
    /* The more it has before it, the quicker it goes. */
    const pace = Math.max(quick, 9 + far * 7) * dt;

    if (!back && drawn !== goal) drawn = goal;
    if (calm) {
      drawn = goal;
      long = goal.length - 1;
    } else if (Math.abs(to - long) <= pace) long = to;
    else long += Math.sign(to - long) * pace;

    const there = drawn === goal && long === goal.length - 1;

    if (there && leaves >= 0) {
      through = calm ? 1 : Math.min(1, through + dt * 5);

      if (through === 1) {
        set();
        running = false;
        const out = leaves;
        leaves = -1;
        onOut(out);
        return;
      }
    }

    set();
    if (there && leaves < 0) running = false;
    else eye.next(tick);
  };

  const wake = () => {
    if (running) return;
    running = true;
    last = 0;
    eye.next(tick);
  };

  const to = (next: number, out = -1) => {
    if (next === cell && out < 0) return;
    cell = next;
    goal = routeTo(plan, cell);
    through = 0;
    leaves = out;
    wake();
  };

  return {
    /** The hand pulls it, and it comes as far as the walls let it. */
    pull(event: { clientX: number; clientY: number }) {
      const box = svg.getBoundingClientRect();
      const x = ((event.clientX - box.left) / box.width) * w - 0.5;
      const y = ((event.clientY - box.top) / box.height) * h - 0.5;
      quick = 26;

      /* Not further than eight cells away: it cannot see through the whole maze for you. */
      const near = new Map([[cell, 0]]);
      let best = cell;
      let least = Infinity;

      for (const [one, steps] of near) {
        const [cx, cy] = [one % w, Math.floor(one / w)];
        const far = Math.hypot(cx - x, cy - y) + steps * 0.02;
        if (far < least) [least, best] = [far, one];
        if (steps === 8) continue;

        WAYS.forEach(([dx, dy], d) => {
          const other = one + dx + dy * w;
          if (open[one] & (1 << d) && !near.has(other)) near.set(other, steps + 1);
        });
      }

      const exit = exits.indexOf(best);
      to(best, exit >= 0 && y > h - 0.35 ? exit : -1);
    },

    /** One of the four ways, and on up to where there is something to decide. */
    go(way: number) {
      quick = 0;
      let at = cell;
      const exit = exits.indexOf(at);
      if (way === 2 && exit >= 0) {
        to(at, exit);
        return true;
      }

      if (!(open[at] & (1 << way))) return false;

      /* Around every bend, as long as there is only one way on. */
      for (let to = way; ;) {
        at += WAYS[to][0] + WAYS[to][1] * w;
        const ways = [0, 1, 2, 3].filter((d) => open[at] & (1 << d) && d !== (to + 2) % 4);
        if (ways.length !== 1 || exits.includes(at)) break;
        to = ways[0];
      }

      to(at);
      return true;
    },

    /** All the way to one of the doors, and out. */
    show(exit: number) {
      quick = 0;
      to(exits[exit], exit);
    },

    get cell() {
      return cell;
    },

    end: eye.end,
  };
}
