/** How much a computer can carry. */
/** The most dots that are ever painted: more than that nobody can see. */
const MOST = 4.6e6;

/** What this computer can carry of that, as far as is known. 1 is everything. */
let known = 1;

/** What it could not. */
let ceiling = Infinity;

/** When somebody last did something. */
let touched = 0;

let told = false;

const listen = () => {
  if (told) return;
  told = true;

  const touch = () => {
    touched = performance.now();
  };

  touch();

  for (const name of ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchmove'])
    addEventListener(name, touch, { passive: true, capture: true });
};

/**
 * Some computers have no graphics chip at all. After a while there they all stand still, as a finished
 * picture, and the page stays quick.
 */
let tired = false;

const asleep = new Set<() => void>();
export const isTired = () => tired;

export const whenTired = (callback: () => void) => {
  asleep.add(callback);

  return () => {
    asleep.delete(callback);
  };
};

export type Pace = {
  /** Gives the canvas its size, and says how many dots there are to a pixel of the page. */
  fit: (w: number, h: number) => number;
  /** How long ago the last frame was, in seconds. 0 means that it is too early for another one. */
  beat: (ms: number) => number;
  /** Nothing moves any more. The next beat is a first one. */
  rest: () => void;
  /** Gives back the memory of a picture that is far away. */
  drop: () => void;
};

export function createPace(canvas: HTMLCanvasElement): Pace {
  listen();
  let last = 0;
  let begun = 0;
  let half = false;
  const times: number[] = [];
  let good = 0;
  let worn = 0;
  let stuck = false;
  let tried: { mean: number; known: number } | null = null;

  const judge = (real: number) => {
    if (real > 1000 || ++begun < 3) return;
    times.push(real);
    if (times.length < 9) return;
    const mean = times.sort((a, b) => a - b)[4];
    times.length = 0;

    if (mean > 23 && !(half && mean < 40)) {
      good = 0;

      /* With fewer dots it is no quicker: then it was not the dots, and it gets them back. */
      if (tried && mean > tried.mean * 0.92) {
        known = tried.known;
        tried = null;
        half = stuck = true;
        return;
      }

      /* Late more often than not: it goes straight to what fits, and does not feel its way there. */
      if (known > 0.56 && !stuck) {
        tried = { mean, known };
        ceiling = Math.min(ceiling, known);
        known = Math.max(0.55, known * Math.max(0.6, Math.sqrt(15 / mean)));
      } else if (!half) half = true;
      else if (mean > 50 && ++worn > 2 && !tired) {
        tired = true;

        /* After this frame, which would ask for another one. */
        queueMicrotask(() => {
          for (const callback of asleep) callback();
        });
      }

      return;
    }

    worn = 0;
    tried = null;

    /* Perhaps it was only busy with something else. It is tried again, but never what was too much. */
    if (mean < 19 && ++good > 26 && known < 1) {
      const more = Math.min(1, known * 1.22);
      if (more < ceiling * 0.97) known = more;
      good = 0;
    }
  };

  return {
    fit(w, h) {
      const density =
        Math.min(devicePixelRatio || 1, 2, Math.sqrt(MOST / Math.max(1, w * h))) * (tired ? 1 : known);

      const width = Math.max(1, Math.round(w * density));
      const height = Math.max(1, Math.round(h * density));

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      return density;
    },

    beat(ms) {
      if (!last) {
        last = ms;
        begun = 0;
        times.length = 0;
        return 0.016;
      }

      const real = ms - last;

      /* Sixty frames a second at most, thirty on a slow computer or when nobody has touched anything for a while. */
      if (real < (half || ms - touched > 40000 ? 26 : 11)) return 0;

      last = ms;
      if (ms - touched <= 40000) judge(real);
      return real / 1000;
    },

    rest() {
      last = 0;
    },

    drop() {
      canvas.width = canvas.height = 1;
    },
  };
}
