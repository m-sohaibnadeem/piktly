import { glide } from './springs';

type One = { at: number; to: number; speed: number; from: number };

/**
 * Many numbers that move together, each on the same spring: `weight`, or glide. `paint` is called once a
 * frame with all of them, and not at all while everything rests.
 */
export function createSprings(
  paint: (at: (key: string) => number) => void,
  weight: { stiffness: number; damping: number } = glide,
) {
  const all = new Map<string, One>();
  const at = (key: string) => all.get(key)?.at ?? 0;
  let raf = 0;
  let last = 0;

  const frame = (ms: number) => {
    let dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.008;
    last = ms;
    const { stiffness, damping } = weight;
    let busy = false;

    for (; dt > 0; dt -= 0.004)
      for (const one of all.values()) {
        if (ms < one.from) continue;
        one.speed += ((one.to - one.at) * stiffness - one.speed * damping) * 0.004;
        one.at += one.speed * 0.004;
      }

    for (const one of all.values())
      if (ms < one.from) busy = true;
      else if (Math.abs(one.to - one.at) < 0.05 && Math.abs(one.speed) < 2) {
        one.at = one.to;
        one.speed = 0;
      } else busy = true;

    paint(at);
    raf = busy ? requestAnimationFrame(frame) : 0;
    if (!busy) last = 0;
  };

  return {
    at,
    has: (key: string) => all.has(key),
    /** Goes there, from where it is or from `start`, after `wait` milliseconds. `now` jumps. */
    to(key: string, to: number, how: { start?: number; wait?: number; now?: boolean } = {}) {
      const was = all.get(key);
      const begin = how.now ? to : (was?.at ?? how.start ?? to);
      all.set(key, {
        at: begin,
        to,
        speed: how.now ? 0 : (was?.speed ?? 0),
        from: was && (!how.wait || was.to === to) ? was.from : performance.now() + (how.wait ?? 0),
      });
    },
    drop: (key: string) => all.delete(key),
    go: () => {
      if (!raf) raf = requestAnimationFrame(frame);
    },
    end: () => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    },
  };
}

export type SpringSet = ReturnType<typeof createSprings>;
