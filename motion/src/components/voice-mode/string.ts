/**
 * One string that is your voice, a thought, and an answer. It keeps its length and bends: straight while
 * you talk, closed into a ring while the other side has it.
 */
import { feel } from '../../foundation/springs';

export type StringMood = 'off' | 'slack' | 'you' | 'cut' | 'think' | 'it';
type Spot = { x: number; y: number };

export type StringParts = {
  line: SVGPathElement;
  blur: SVGPathElement;
  /**
   * Where the middle of the string belongs, and how wide it may be, in pixels from the top middle of the
   * surface.
   */
  place: () => { pill: Spot; stage: Spot; wide: number };
  you: () => number;
  it: () => number;
};

const COUNT = 168;
const RATE = 120;
const RING = 68;
const GLYPH = 20;
type Spring = { v: number; s: number };

const pull = (spring: Spring, to: number, k: number, c: number, dt: number) => {
  spring.s += ((to - spring.v) * k - spring.s * c) * dt;
  spring.v += spring.s * dt;
};

export function createVoiceString({ line, blur, place, you, it: run }: StringParts) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const past = new Float32Array(RATE * 2);
  let head = 0;
  let owed = 0;
  let loud = 0;
  let mood: StringMood = 'off';
  let raf = 0;
  let last = 0;
  let t = 0;
  let started = false;
  const bend: Spring = { v: 0, s: 0 };
  const slack: Spring = { v: 0, s: 0 };
  const wide: Spring = { v: GLYPH, s: 0 };
  const x: Spring = { v: 0, s: 0 };
  const y: Spring = { v: 0, s: 0 };
  const gap: Spring = { v: 0, s: 0 };
  let think = 0;
  let twang = 0;
  let since = 9;

  const step = (dt: number) => {
    const item = place();
    const off = mood === 'off';
    const to = off ? item.pill : item.stage;
    const ring = mood === 'think' || mood === 'it';
    pull(x, to.x, 210, 25, dt);
    pull(y, to.y, 210, 25, dt);
    pull(wide, off ? GLYPH : item.wide, off ? 300 : 150, off ? 31 : 21, dt);
    pull(bend, ring ? 1 : 0, ring ? 95 : 170, ring ? 18.5 : 19, dt);
    pull(slack, mood === 'slack' ? 1 : 0, mood === 'slack' ? 60 : 420, mood === 'slack' ? 9 : 13, dt);
    pull(gap, mood === 'cut' ? 1 : 0, 320, 24, dt);
    think += ((mood === 'think' ? 1 : 0) - think) * Math.min(1, dt * 5);
    since += dt;
    const now = mood === 'you' ? you() : mood === 'it' ? run() : 0;
    const goal = Math.max(0, Math.min(1, Number.isFinite(now) ? now : 0));
    loud += (goal - loud) * Math.min(1, dt * (goal > loud ? 38 : 16)); // quick to rise, slower to fall, like an ear
    owed += dt * RATE;

    while (owed >= 1) {
      owed--;
      head = (head + 1) % past.length;
      past[head] = loud;
    }
  };

  const paint = () => {
    const k = Math.max(0, Math.min(1, bend.v));
    const small = Math.max(0, Math.min(1, 1 - (wide.v - GLYPH) / 90));
    const round = 2 * Math.PI * (RING + Math.max(0, bend.v - 1) * 60);
    const L = Math.max(4, wide.v + (round - wide.v) * k);
    const turn = 2 * Math.PI * k;
    const curve = turn / L;
    const end = turn / 2;
    const drop = curve > 1e-5 ? (1 - Math.cos(Math.min(end, Math.PI))) / curve / 2 : 0;
    const quiet = calm.matches ? 0.35 : 1;
    const room = 44 - 14 * k;
    let d = '';
    let up = '';
    const down: string[] = [];
    const cut = Math.max(0, gap.v) * 15;
    const ringing = twang * Math.exp(-since * 5.5) * quiet;
    let open = true;

    for (let i = 0; i <= COUNT; i++) {
      const u = i / COUNT - 0.5;
      const s = u * L;
      const a = u * turn;
      const far = Math.sqrt(s * s + 90) - 9.5;
      const edge = Math.min(1, (L / 2 - Math.abs(s)) / Math.min(34, L / 3));
      const hold = edge + (1 - edge) * k; // the ends of a string don't move, a ring has none
      let px = curve > 1e-5 ? Math.sin(a) / curve : s;
      let py = curve > 1e-5 ? (1 - Math.cos(a)) / curve - drop : 0;
      const lag = (far / (300 + 220 * k)) * RATE;
      const j = Math.floor(lag);
      const f = lag - j;
      const count = past.length;
      const h = past[(head - j + count) % count] * (1 - f) + past[(head - j - 1 + 2 * count) % count] * f;
      const A = h * room * hold * Math.exp(-far / (L * (0.5 + 0.7 * k))) * quiet * (1 - small);
      let off = A * (0.72 * Math.sin(far * 0.135 - t * 21) + 0.42 * Math.sin(far * 0.061 - t * 11.5 + 1.1));

      if (think > 0.01)
        off +=
          think *
          quiet *
          (4.6 * Math.sin(3 * (u * 2 * Math.PI) - t * 3.1) * Math.sin(2 * (u * 2 * Math.PI) + t * 1.7) +
            2.4 * Math.sin(5 * (u * 2 * Math.PI) + t * 2.3)) *
          hold;

      if (ringing > 0.05) off += ringing * hold * Math.cos(Math.PI * u) * Math.cos(since * 44);
      if (small > 0.01) off += small * 7.6 * Math.exp(-(s * s) / 34) * Math.cos(s * 0.92);
      const nx = Math.sin(a);
      const ny = -Math.cos(a);
      py += slack.v * 40 * (1 - 4 * u * u) * (1 - k);
      px *= 1 - 0.07 * Math.max(0, slack.v);
      if (cut > 0.2) py += Math.max(0, gap.v) * 11 * Math.exp(-Math.max(0, Math.abs(s) - cut) / 20);
      const X = x.v + px;
      const Y = y.v + py;
      const hidden = cut > 0.2 && Math.abs(s) < cut;

      if (hidden) open = true;
      else {
        d += (open ? 'M' : 'L') + (X + nx * off).toFixed(1) + ' ' + (Y + ny * off).toFixed(1);
        open = false;
      }

      up += (i ? 'L' : 'M') + (X + nx * A).toFixed(1) + ' ' + (Y + ny * A).toFixed(1);
      down.push((X - nx * A).toFixed(1) + ' ' + (Y - ny * A).toFixed(1));
    }

    line.setAttribute('d', d + (k > 0.985 ? 'Z' : ''));
    blur.setAttribute('d', up + 'L' + down.reverse().join('L') + 'Z');
  };

  const frame = (ms: number) => {
    let dt = Math.min(0.05, last ? ((ms - last) / 1000) * feel().pace : 0.016);
    last = ms;
    t += dt;
    for (; dt > 0; dt -= 0.004) step(Math.min(dt, 0.004));
    paint();
    const spot = place().pill;

    if (
      mood === 'off' &&
      Math.abs(wide.v - GLYPH) + Math.abs(x.v - spot.x) + Math.abs(y.v - spot.y) < 0.2 &&
      Math.abs(wide.s) + Math.abs(x.s) + Math.abs(y.s) < 1 &&
      Math.abs(bend.v) < 0.002
    ) {
      rest();
      return;
    }

    raf = requestAnimationFrame(frame);
  };

  const rest = () => {
    const spot = place().pill;
    Object.assign(x, { v: spot.x, s: 0 });
    Object.assign(y, { v: spot.y, s: 0 });
    Object.assign(wide, { v: GLYPH, s: 0 });
    bend.v = bend.s = slack.v = slack.s = gap.v = gap.s = think = loud = 0;
    past.fill(0);
    paint();
    raf = 0;
    last = 0;
  };

  return {
    set(next: StringMood) {
      const before = mood;
      mood = next;

      if (!started) {
        started = true;

        if (next === 'off') {
          rest();
          return;
        }

        const item = place();
        Object.assign(x, { v: item.stage.x, s: 0 });
        Object.assign(y, { v: item.stage.y, s: 0 });
        wide.v = item.wide;
        bend.v = next === 'think' || next === 'it' ? 1 : 0;
        slack.v = next === 'slack' ? 1 : 0;
      }

      if (before !== next) {
        if (next === 'you' && before !== 'off') {
          twang = before === 'slack' ? 12 : 9;
          since = 0;
        }

        if (next === 'cut') past.fill(0);
      }

      if (calm.matches && before !== next) {
        bend.v = next === 'think' || next === 'it' ? 1 : 0;
        slack.v = next === 'slack' ? 1 : 0;
        bend.s = slack.s = 0;
      }

      if (!raf) raf = requestAnimationFrame(frame);
    },

    /** The surface has another size: be in the right place at once if nothing is moving. */
    moved() {
      if (!raf && mood === 'off') rest();
    },

    end() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
