/** Every word knows where it stood. */
export type Place = { x: number; y: number; w: number; h: number };

type Word = Place & {
  el: HTMLElement;
  id?: string;
  dx: number;
  dy: number;
  s: number;
  o: number;
  vx: number;
  vy: number;
  vs: number;
  wait: number;
};

export const placeIn = (element: HTMLElement, box: HTMLElement): Place => {
  let x = 0;
  let y = 0;
  let target: HTMLElement | null = element;

  while (target && target !== box) {
    x += target.offsetLeft;
    y += target.offsetTop;
    target = target.offsetParent as HTMLElement | null;
  }

  return { x, y, w: element.offsetWidth, h: element.offsetHeight };
};

export function createWords(root: HTMLElement, layer: HTMLElement) {
  let words = new Map<string, Word>();
  let raf = 0;
  let last = 0;
  let wide = 0;

  const paint = (word: Word) => {
    const rest = word.dx === 0 && word.dy === 0 && word.s === 1 && word.o === 1;

    word.el.style.transform = rest
      ? ''
      : `translate(${word.dx.toFixed(2)}px, ${word.dy.toFixed(2)}px) scale(${word.s.toFixed(4)})`;

    word.el.style.opacity = word.o === 1 ? '' : word.o.toFixed(3);
  };

  const settle = (word: Word) => {
    word.dx = word.dy = word.vx = word.vy = word.vs = word.wait = 0;
    word.s = word.o = 1;
    paint(word);
  };

  const frame = (ms: number) => {
    const real = Math.min(0.04, last ? (ms - last) / 1000 : 0.012);
    last = ms;
    let busy = false;

    for (const word of words.values()) {
      if (word.dx === 0 && word.dy === 0 && word.s === 1 && word.o === 1) continue;
      busy = true;

      if (word.wait > 0) {
        word.wait -= real;
        continue;
      }

      for (let dt = real; dt > 0; dt -= 0.004) {
        const h = Math.min(dt, 0.004);
        word.vx += (-word.dx * 330 - word.vx * 31) * h;
        word.vy += (-word.dy * 330 - word.vy * 31) * h;
        word.vs += ((1 - word.s) * 330 - word.vs * 31) * h;
        word.dx += word.vx * h;
        word.dy += word.vy * h;
        word.s += word.vs * h;
        word.o = Math.min(1, word.o + h * 6);
      }

      if (
        Math.abs(word.dx) + Math.abs(word.dy) < 0.12 &&
        Math.abs(1 - word.s) < 0.002 &&
        word.o === 1 &&
        Math.abs(word.vx) + Math.abs(word.vy) < 3
      )
        settle(word);
      else paint(word);
    }

    if (busy) raf = requestAnimationFrame(frame);
    else {
      raf = 0;
      last = 0;
    }
  };

  /** A word that is no longer said: it goes into the one that is nearest, or into the line. */
  const leave = (word: Word, to: Place | null) => {
    const element = word.el.cloneNode(true) as HTMLElement;
    element.removeAttribute('data-k');
    element.querySelectorAll('[id]').forEach((target) => target.removeAttribute('id'));
    const x = word.x + word.dx;
    const y = word.y + word.dy;

    Object.assign(element.style, {
      position: 'absolute',
      left: `${x}px`,
      top: `${y}px`,
      width: `${word.w}px`,
      margin: '0',
      transform: '',
      opacity: '',
    });

    layer.append(element);

    const by = to
      ? [(to.x + to.w / 2 - x - word.w / 2) * 0.5, (to.y + to.h / 2 - y - word.h / 2) * 0.5]
      : [0, word.h * 0.45];

    const animation = element.animate(
      [
        { transform: `scale(${word.s})`, opacity: word.o },
        { transform: `translate(${by[0]}px, ${by[1]}px) scale(${to ? 0.5 : 0.7})`, opacity: 0 },
      ],
      { duration: 170, easing: 'cubic-bezier(.4, 0, .8, .6)', fill: 'forwards' },
    );

    animation.onfinish = animation.oncancel = () => element.remove();
  };

  return {
    /** Call it after every change. `still` puts everything where it belongs at once. */
    read(still: boolean) {
      const now = new Map<string, Word>();
      const fresh: Word[] = [];
      const w = root.offsetWidth;
      const calm = still || w !== wide;
      wide = w;

      for (const element of root.querySelectorAll<HTMLElement>('[data-k]')) {
        const key = element.dataset.k!;
        const place = placeIn(element, root);
        const id = element.dataset.of;
        const was = words.get(key);

        if (!was) {
          const word: Word = {
            ...place,
            el: element,
            id,
            dx: 0,
            dy: 0,
            s: 1,
            o: 1,
            vx: 0,
            vy: 0,
            vs: 0,
            wait: 0,
          };

          now.set(key, word);
          fresh.push(word);
          continue;
        }

        const otherWord: Word = { ...was, ...place, el: element, id };
        otherWord.dx = was.x + was.dx - place.x;
        otherWord.dy = was.y + was.dy - place.y;
        if (Math.abs(was.h - place.h) > 1) otherWord.s = (was.s * was.h) / place.h;
        if (was.el !== element) {
          was.el.style.transform = '';
          was.el.style.opacity = '';
        }

        now.set(key, otherWord);
      }

      const said = [...now.values()].filter((word) => word.id && !fresh.includes(word));

      const near = (place: Place, id?: string) => {
        let best: Place | null = null;
        let most = Infinity;

        for (const word of said) {
          const d =
            Math.hypot(
              word.x + word.w / 2 - place.x - place.w / 2,
              (word.y + word.h / 2 - place.y - place.h / 2) * 1.6,
            ) + (id && word.id !== id ? 1e5 : 0);

          if (d < most) {
            most = d;
            best = word;
          }
        }

        return id && most >= 1e5 ? null : best;
      };

      if (!calm) {
        for (const [key, word] of words)
          if (!now.has(key))
            leave(word, word.id && word.el.dataset.line === undefined ? near(word, word.id) : null);

        for (const word of fresh) {
          const place = word.id && word.el.dataset.line === undefined ? near(word, word.id) : null;
          word.o = 0;
          word.s = place ? 0.5 : 0.72;
          word.dx = place ? place.x + place.w / 2 - word.x - word.w * 0.25 : 0;
          word.dy = place ? place.y + place.h - word.y - word.h * 0.5 : word.h * 0.5;
          word.wait = place ? Math.min(0.16, Math.hypot(word.dx, word.dy) / 3200) : 0.04;
        }
      }

      words = now;

      for (const word of words.values())
        if (calm) settle(word);
        else paint(word);

      if (!calm && !raf) raf = requestAnimationFrame(frame);
    },

    /** Where a word stands, without how it got there. */
    at: (key: string) => words.get(key),

    end() {
      cancelAnimationFrame(raf);
      raf = 0;
      layer.textContent = '';
    },
  };
}
