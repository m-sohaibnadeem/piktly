import { feel } from './springs';

/**
 * One point for the whole page. It is the full stop of the title you are reading. Read on, and it jumps
 * off the end of that word, falls down the page, and lands at the end of the next title.
 */
type Place = {
  /**
   * The full stop. It stays, in the colour of the words. The point is its ::after, and goes where --_at
   * says.
   */
  dot: HTMLElement;
  /** The last word. It is what the point stands on, and it gives way. */
  word: HTMLElement;
  dip: number;
  v: number;
  x: number;
  y: number;
  vy: number;
  /** How wide the word is, and to which side it reads. Measured when it begins to give way. */
  wide: number;
};

const all = new Set<Place>();
let here: Place | null = null;
let read: Place | null = null;
let raf = 0;
let last = 0;
let soon = 0;

let fly: {
  from: Place | null;
  to: Place;
  wait: number;
  t: number;
  up: number;
  down: number;
  top: number;
  x: number;
  big: number;
} | null = null;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const HEAVY = 4400; // px/s²

const light = (place: Place | null) => {
  if (here && here !== place) here.dot.removeAttribute('data-lit');
  here = place;
  place?.dot.setAttribute('data-lit', '');
};

const paint = (place: Place, stretch = 0, turn = 0, size = 1) => {
  if (Math.abs(place.dip) > 0.02) {
    place.wide ||=
      (place.word.offsetWidth || 1) * (getComputedStyle(place.word).direction === 'rtl' ? -1 : 1);

    place.word.style.transform = `rotate(${Math.atan2(place.dip * Math.sign(place.wide), Math.abs(place.wide)).toFixed(5)}rad)`;
  } else {
    place.wide = 0;
    if (place.word.style.transform) place.word.style.transform = '';
  }

  place.dot.style.setProperty(
    '--_at',
    place.x || place.y || size !== 1
      ? `translate(${place.x.toFixed(2)}px, ${place.y.toFixed(2)}px) rotate(${turn.toFixed(3)}rad) scale(${(size * (1 + stretch)).toFixed(3)}, ${(size * (1 - stretch * 0.45)).toFixed(3)}) rotate(${(-turn).toFixed(3)}rad)`
      : 'none',
  );
};

function frame(ms: number) {
  const dt = Math.min(0.04, last ? (ms - last) / 1000 : 0.016) * feel().pace;
  last = ms;
  let busy = false;
  const soft = 1 - 0.5 * feel().bounce;

  if (fly) {
    busy = true;
    const item = fly;
    const place = item.to;

    if (item.wait > 0) {
      item.wait -= dt;
      if (item.from) item.from.v += (item.from.dip < 5 ? 900 : 0) * dt * 6;
      if (item.wait <= 0) {
        if (item.from) item.from.v = -190;
        light(place);
        place.dot.setAttribute('data-fly', '');
      }
    }

    if (item.wait <= 0) {
      item.t += dt;
      const whole = item.up + item.down;

      if (item.t >= whole) {
        const hit = HEAVY * item.down;
        place.x = place.y = 0;
        place.v += Math.min(250, hit * 0.1);
        place.vy = -Math.min(430, hit * 0.2);
        place.dot.removeAttribute('data-fly');
        fly = null;
        paint(place);
      } else {
        const falling = item.t - item.up;
        place.y = item.top + (HEAVY / 2) * falling * falling;
        place.x = item.x * (1 - item.t / whole);
        const vy = HEAVY * falling;
        const vx = -item.x / whole;

        paint(
          place,
          Math.min(0.55, Math.hypot(vx, vy) / 4600),
          Math.atan2(vy, vx),
          1 + item.big * Math.sin((Math.PI * item.t) / whole),
        );
      }
    }
  }

  for (const place of all) {
    if (fly && fly.to === place && fly.wait <= 0 && !place.dip && !place.v) continue;
    if (!place.dip && !place.v && !place.vy && !place.y) continue;

    for (let left = dt; left > 0; left -= 0.004) {
      const h = Math.min(left, 0.004);
      place.v += (-place.dip * 620 - place.v * 15 * soft) * h;
      place.dip += place.v * h;

      if (place.vy || place.y < 0) {
        if (fly?.to !== place) {
          place.vy += HEAVY * h;
          place.y += place.vy * h;

          if (place.y >= 0) {
            place.y = 0;
            const speed = place.vy;
            place.vy = speed > 130 ? -speed * (0.36 + 0.3 * feel().bounce) : 0;
            place.v += speed * 0.09;
          }
        }
      }
    }

    if (Math.abs(place.dip) < 0.03 && Math.abs(place.v) < 1.5 && !place.vy && fly?.to !== place) {
      place.dip = place.v = place.y = 0;
    } else busy = true;
    if (fly?.to !== place || fly.wait > 0) paint(place);
  }

  if (busy) raf = requestAnimationFrame(frame);
  else {
    raf = 0;
    last = 0;
  }
}

const run = () => {
  raf ||= requestAnimationFrame(frame);
};

const middle = (element: HTMLElement) => {
  const rect = element.getBoundingClientRect();
  return [rect.x + rect.width / 2, rect.y + rect.height / 2];
};

function go(to: Place) {
  if (!here || calm()) {
    light(to);
    return;
  }

  const from = here;
  let [ax, ay] = middle(from.dot);
  ax += from.x;
  ay += from.y;

  if (fly) {
    fly.to.x = fly.to.y = 0;
    fly.to.dot.removeAttribute('data-fly');
    paint(fly.to);
  }

  const [bx, by] = middle(to.dot);
  const far = innerHeight * 1.05;
  const dy = to === from ? 0 : Math.max(-far, Math.min(far, ay - by));
  const dx = to === from ? 0 : ax - bx;
  const top = Math.min(dy, 0) - 30 - Math.min(44, Math.abs(dx) * 0.08);
  from.vy = from.y = 0;

  fly = {
    from,
    to,
    wait: 0.11,
    t: 0,
    top,
    up: Math.sqrt((2 * (dy - top)) / HEAVY),
    down: Math.sqrt((-2 * top) / HEAVY),
    x: dx,
    big: to === from ? 0.3 : 1.3,
  };

  run();
}

/** The last title that has come far enough up the page to be read. */
function look() {
  soon = 0;
  const end = document.scrollingElement!;
  const line = innerHeight * (end.scrollTop + innerHeight >= end.scrollHeight - 4 ? 1 : 0.6);
  let first: Place | null = null;
  let best: Place | null = null;
  let a = Infinity;
  let b = -Infinity;

  for (const place of all) {
    const rect = place.word.getBoundingClientRect();
    if (!rect.width) continue;
    if (rect.top < a) {
      a = rect.top;
      first = place;
    }

    if (rect.top < line && rect.top > b) {
      b = rect.top;
      best = place;
    }
  }

  if (end.scrollTop < 40 && first && a < innerHeight) best = first;
  best ??= here ?? first;
  if (!best || best === read) return;
  const once = read;
  read = best;

  if (!once || (!all.has(once) && !here)) light(best);
  else if (best !== here) go(best);
}

const later = () => {
  soon ||= requestAnimationFrame(look);
};

/**
 * Gives a title a place in the walk. `dot` is its full stop, `word` the last word with the stop in it. Press
 * the title, and the point comes. Returns how to leave.
 */
export function stand(dot: HTMLElement, word: HTMLElement, title: HTMLElement = word) {
  const place: Place = { dot, word, dip: 0, v: 0, x: 0, y: 0, vy: 0, wide: 0 };

  const press = () => {
    if (!fly) go(place);
  };

  if (!all.size) {
    addEventListener('scroll', later, { passive: true, capture: true });
    addEventListener('resize', later);
  }

  all.add(place);
  title.addEventListener('click', press);
  later();

  return () => {
    all.delete(place);
    title.removeEventListener('click', press);
    if (fly?.to === place || fly?.from === place) fly = null;
    if (read === place) read = null;
    if (here === place) here = null;
    dot.removeAttribute('data-lit');
    later();

    if (!all.size) {
      removeEventListener('scroll', later, { capture: true });
      removeEventListener('resize', later);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(soon);
      raf = soon = last = 0;
      fly = null;
    }
  };
}
