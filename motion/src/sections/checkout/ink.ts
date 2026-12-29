import { along, long, pathOf, signature, type Dot } from '../../components/signature/line';

/**
 * One line of ink from the field that you are in to its place on the receipt. It is the underline of the
 * field, runs through the perforation and ends at the pen.
 */
const COUNT = 150;

type Wave = { k: number; line: string; text: string };
type Phase = 'write' | 'sign' | 'wait' | 'tear' | 'land' | 'gone';

export function createInk(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(query: string) => root.querySelector<T>(query);
  const path = $<SVGPathElement>('[data-ink]')!;
  const pen = $<SVGCircleElement>('[data-pen]')!;
  const slip = $('[data-slip]')!;
  const form = $('[data-form]')!;
  let still = false;
  let raf = 0;
  let last = 0;
  let phase: Phase = 'write';
  let t = 0;
  let dead = false;
  let first = true;
  let field = '';
  let line = '';
  let wrong = 0;
  let grow = 0;
  const dots: Dot[] = Array.from({ length: COUNT }, () => ({ x: 0, y: 0 }));
  const list: Dot[] = dots.map(() => ({ x: 0, y: 0 }));
  let to: Dot[] = dots.map((otherDot) => ({ ...otherDot }));
  const waves: Wave[] = [];
  const dot = { x: 0, y: 0, vx: 0, vy: 0 };
  let track: Dot[] = [];
  let from = 0;
  let ends = 0;
  let name = '';
  let after: (() => void) | null = null;
  let context: CanvasRenderingContext2D | null = null;
  const rtl = () => getComputedStyle(root).direction === 'rtl';

  const place = (element: Element) => {
    const rect = element.getBoundingClientRect();
    const bounds = root.getBoundingClientRect();

    return {
      l: rect.left - bounds.left,
      r: rect.right - bounds.left,
      t: rect.top - bounds.top,
      b: rect.bottom - bounds.top,
      w: rect.width,
      h: rect.height,
    };
  };

  const small = () => {
    const rect = form.getBoundingClientRect();
    const bounds = slip.getBoundingClientRect();
    return bounds.left < rect.right - 40 && bounds.right > rect.left + 40;
  };

  const box = (key: string) => $(`[data-field="${key}"]`);
  const val = (key: string) => $(`[data-line="${key}"] [data-val]`);

  /** Where the ink of a field begins, and how far the words in it go. */
  const under = () => {
    const element = box(field);
    if (!element) return null;
    const target = element.matches('input') ? element : (element.querySelector('[data-on]') ?? element);
    const size = place(target);
    return { e: target, r: size };
  };

  const aim = () => {
    const item = under();
    const element = $(`[data-line="${line}"]`);
    if (!item || !element || !element.offsetParent) return false;
    const target = val(line)!;
    const size = place(target);
    const back = rtl();
    const s = back ? -1 : 1;
    const start = (entry: { l: number; r: number }) => (back ? entry.r : entry.l);
    const end = (entry: { l: number; r: number }) => (back ? entry.l : entry.r);
    const wide = Math.min(size.w - 6, textOf(target));
    const px = start(size) + s * (wide + (wide ? 4 : 0));
    const y = size.b - 1;
    const { r: otherSize } = item;
    const yb = otherSize.b - 0.75;

    const otherDots: Dot[] = [
      { x: start(otherSize), y: yb },
      { x: end(otherSize), y: yb },
    ];

    if (small() && yb < place(slip).b + 4) {
      /* The field has gone under the receipt: the pen stays in its line. */
      otherDots.length = 0;

      otherDots.push({ x: end(size), y }, { x: px, y });
    } else if (small()) {
      const nextSize = place(form);
      const g = end(nextSize) - s * 9;
      const c = 10;

      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * (Math.PI / 2);
        otherDots.push({ x: g - s * (c - Math.sin(a) * c), y: yb - c + Math.cos(a) * c });
      }

      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * (Math.PI / 2);
        otherDots.push({ x: g - s * (c - Math.cos(a) * c), y: y + c - Math.sin(a) * c });
      }

      otherDots.push({ x: end(size), y }, { x: px, y });
    } else {
      const a = end(otherSize);
      const nextSize = place(form);
      const x0 = Math.max(s * a, s * end(nextSize) - 44) * s;
      otherDots.push({ x: x0, y: yb });
      const x1 = start(place(element)) - s * 6;

      for (let i = 1; i < 16; i++) {
        const k = i / 16;
        const m = 1 - k;
        const h = (x1 - x0) * 0.62;

        otherDots.push({
          x: m * m * m * x0 + 3 * m * m * k * (x0 + h) + 3 * m * k * k * (x1 - h) + k * k * k * x1,
          y: yb * (m * m * m + 3 * m * m * k) + y * (3 * m * k * k + k * k * k),
        });
      }

      otherDots.push({ x: x1, y }, { x: px, y });
    }

    to = along(otherDots, COUNT);
    return true;
  };

  /** How wide the words are, however little room they have. */
  const textOf = (element: HTMLElement) => {
    const target = element.firstElementChild as HTMLElement | null;
    return target ? target.getBoundingClientRect().width : 0;
  };

  const write = (key: string, text: string) => {
    const element = val(key)?.firstElementChild;
    if (element && element.textContent !== text) element.textContent = text;
  };

  const show = () => {
    const back = rtl();
    const element = val(line);
    const tip = dots[COUNT - 1];

    if (element && phase === 'write') {
      const otherSize = place(element);
      const x = back ? otherSize.r - tip.x : tip.x - otherSize.l;
      const all = textOf(element);
      const busy = Math.abs(tip.y - (otherSize.b - 1)) < 14 && x < all - 1 && !first;
      const cut = `inset(-4px ${back ? 0 : Math.max(0, otherSize.w - x)}px -4px ${back ? Math.max(0, otherSize.w - x) : 0}px)`;
      element.style.clipPath = busy ? cut : '';
    }

    const shake = wrong > 0 ? Math.sin(wrong * 34) * 5 * wrong : 0;
    const size = waves.length ? long(dots) : 0;

    const pts =
      waves.length || shake
        ? dots.map((otherDot, i) => {
            const previousPoint = dots[Math.max(0, i - 1)];
            const b = dots[Math.min(COUNT - 1, i + 1)];
            const distance = Math.hypot(b.x - previousPoint.x, b.y - previousPoint.y) || 1;
            let o = 0;
            const g = shake * Math.sin((i / COUNT) * Math.PI * 9) * (i / COUNT < 0.45 ? 1 : 0.2);

            for (const wave of waves) {
              const z = ((i / (COUNT - 1) - wave.k) * size) / 15;
              if (Math.abs(z) < 3) o += -6.5 * Math.exp(-z * z) * Math.min(1, (1 - wave.k) * 9);
            }

            o = Math.max(-8.5, o) + g;

            return {
              x: otherDot.x - ((b.y - previousPoint.y) / distance) * o,
              y: otherDot.y + ((b.x - previousPoint.x) / distance) * o,
            };
          })
        : dots;

    const cut = Math.max(2, Math.round(COUNT * grow));

    path.setAttribute(
      'd',
      phase === 'write' || phase === 'sign' ? pathOf(grow < 1 ? pts.slice(0, cut) : pts) : '',
    );

    const nextDot = phase === 'write' || phase === 'sign' ? (grow < 1 ? pts[cut - 1] : tip) : dot;
    pen.setAttribute('cx', nextDot.x.toFixed(1));
    pen.setAttribute('cy', nextDot.y.toFixed(1));
    pen.style.opacity = phase === 'gone' ? '0' : '';

    if (phase === 'write' || phase === 'sign') {
      dot.x = nextDot.x;
      dot.y = nextDot.y;
      dot.vx = dot.vy = 0;
    }
  };

  const seam = () => {
    const size = place(slip);
    const otherSize = place(form);
    const back = rtl();

    return small()
      ? { a: { x: back ? size.l : size.r, y: otherSize.t }, b: { x: back ? size.r : size.l, y: otherSize.t } }
      : {
          a: { x: back ? size.r : size.l, y: Math.max(size.b, otherSize.b) },
          b: { x: back ? size.r : size.l, y: size.t },
        };
  };

  let gap = seam;

  const signBox = () => {
    const element = $('[data-sign]')!;
    const size = place(element);
    return { ...size, e: element };
  };

  const step = (dt: number) => {
    let busy = false;

    if (grow < 1) {
      grow = Math.min(1, grow + dt / 1.1);
      busy = true;
    }

    if (wrong > 0) {
      wrong = Math.max(0, wrong - dt * 1.9);
      busy = true;
    }

    for (const wave of waves) wave.k += dt * 2.9;

    while (waves.length && waves[0].k >= 1) {
      const wave = waves.shift()!;
      write(wave.line, wave.text);
      aim();
    }

    if (waves.length) busy = true;
    if (phase === 'write') {
      for (let i = 0; i < COUNT; i++) {
        const k = 210 + 60 * Math.sin(i * 0.05);

        for (const text of ['x', 'y'] as const) {
          list[i][text] += ((to[i][text] - dots[i][text]) * k - list[i][text] * 25) * dt;
          dots[i][text] += list[i][text] * dt;
          if (Math.abs(to[i][text] - dots[i][text]) > 0.08 || Math.abs(list[i][text]) > 2) busy = true;
        }
      }
    } else if (phase === 'sign') {
      busy = true;
      t += dt / 1.35;
      const k = Math.min(1, t);
      const e = k * k * (3 - 2 * k);
      const all = long(track);

      for (let i = 0; i < COUNT; i++) {
        const u = i / (COUNT - 1);
        at(track, (from * u * (1 - e) + (ends + (all - ends) * u) * e) / all, dots[i]);
      }

      if (k >= 1) {
        const size = signBox();
        size.e.querySelector('path')?.setAttribute('d', pathOf(signature(name, size.w, size.h, rtl())));
        phase = 'wait';
        t = 0;
        dot.x = dots[COUNT - 1].x;
        dot.y = dots[COUNT - 1].y;
      }
    } else if (phase === 'wait') {
      busy = true;

      if (after) {
        const callback = after;
        after = null;
        callback();
      } else {
        t += dt;
        const size = signBox();
        const k = 0.5 + 0.5 * Math.cos(t * 2.6);
        const x = size.l + 6 + (size.w - 12) * k;
        pull(x, size.b + 3 - Math.sin(t * 5.2) * 2, 90, dt);
      }
    } else if (phase === 'tear') {
      busy = true;
      t += dt / 0.95;
      const item = gap();
      const k = Math.max(0, Math.min(1, (t - 0.28) / 0.72));
      const e = k * k * (3 - 2 * k);

      pull(
        item.a.x + (item.b.x - item.a.x) * e,
        item.a.y + (item.b.y - item.a.y) * e,
        t < 0.28 ? 260 : 900,
        dt,
      );

      const back = rtl() ? -1 : 1;
      const thin = small();

      slip.style.transformOrigin = thin
        ? back > 0
          ? 'left top'
          : 'right top'
        : back > 0
          ? 'left top'
          : 'right top';

      slip.style.transform = `rotate(${(thin ? -1.4 : -2.2) * e * back}deg)`;
      form.style.transformOrigin = back > 0 ? 'right top' : 'left top';
      form.style.transform = thin ? `translateY(${6 * e}px)` : `rotate(${0.7 * e * back}deg)`;

      if (t >= 1) {
        phase = 'land';
        t = 0;
        const callback = after;
        after = null;
        callback?.();
      }
    } else if (phase === 'land') {
      busy = true;
      t += dt;
      const element = $('[data-stop]');

      if (element) {
        const size = place(element);
        pull(size.l + size.w / 2, size.t + size.h / 2, 150, dt);

        if (
          t > 0.7 &&
          Math.hypot(size.l + size.w / 2 - dot.x, size.t + size.h / 2 - dot.y) < 1 &&
          Math.abs(dot.vx) + Math.abs(dot.vy) < 14
        ) {
          element.setAttribute('data-here', '');
          phase = 'gone';
        }
      }
    }

    return busy;
  };

  const pull = (x: number, y: number, k: number, dt: number) => {
    const d = 2 * Math.sqrt(k) * 0.82;
    dot.vx += ((x - dot.x) * k - dot.vx * d) * dt;
    dot.vy += ((y - dot.y) * k - dot.vy * d) * dt;
    dot.x += dot.vx * dt;
    dot.y += dot.vy * dt;
  };

  let marks: number[] = [];

  const at = (otherDots: Dot[], k: number, out: Dot) => {
    const s = k * marks[marks.length - 1];
    let a = 0;
    let b = marks.length - 1;

    while (b - a > 1) {
      const index = (a + b) >> 1;

      if (marks[index] <= s) a = index;
      else b = index;
    }

    const f = Math.max(0, Math.min(1, (s - marks[a]) / (marks[b] - marks[a] || 1)));
    out.x = otherDots[a].x + (otherDots[b].x - otherDots[a].x) * f;
    out.y = otherDots[a].y + (otherDots[b].y - otherDots[a].y) * f;
  };

  const frame = (ms: number) => {
    raf = 0;
    if (dead) return;
    let dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016;
    last = ms;
    if (phase === 'write') aim();
    let busy = dt === 0;
    for (; dt > 0; dt -= 1 / 240) busy = step(Math.min(dt, 1 / 240)) || busy;
    show();

    if (busy) raf = requestAnimationFrame(frame);
    else last = 0;
  };

  const run = () => {
    if (still) {
      while (waves.length) {
        const wave = waves.shift()!;
        write(wave.line, wave.text);
      }

      if (phase === 'write' && aim()) {
        dots.forEach((otherDot, i) => {
          otherDot.x = to[i].x;
          otherDot.y = to[i].y;
          list[i].x = list[i].y = 0;
        });

        grow = 1;
      }

      show();
      return;
    }

    if (!raf && !dead) {
      raf = requestAnimationFrame(frame);
    }
  };

  return {
    fit(calm: boolean) {
      still = calm;

      if (calm) {
        cancelAnimationFrame(raf);
        raf = 0;
        wrong = 0;
      }

      run();
    },

    /** The pen goes to the line of this field. */
    go(value: string, otherLine: string) {
      if (phase !== 'write') return;
      if (otherLine !== line) {
        const element = val(line);
        if (element) element.style.clipPath = '';
      }

      field = value;
      line = otherLine;

      if (first && aim()) {
        first = false;

        dots.forEach((otherDot, i) => {
          otherDot.x = to[i].x;
          otherDot.y = to[i].y;
        });

        grow = still ? 1 : 0;
        path.closest('svg')!.setAttribute('data-on', '');
      }

      run();
    },

    /** These words now stand in a line. They go through the ink if you are writing them. */
    say(value: string, text: string, live: boolean) {
      if (still || !live || phase !== 'write' || value !== line) {
        for (let i = waves.length - 1; i >= 0; i--) if (waves[i].line === value) waves.splice(i, 1);
        write(value, text);
        run();
        return;
      }

      let k = 0;
      const item = under();

      if (item && item.e instanceof HTMLInputElement) {
        context ??= document.createElement('canvas').getContext('2d');

        if (context) {
          context.font = getComputedStyle(item.e).font;
          k = Math.min(0.5, Math.min(item.r.w, context.measureText(item.e.value).width) / (long(to) || 1));
        }
      }

      waves.push({ k: Math.min(k, waves.length ? waves[waves.length - 1].k - 0.001 : 1), line: value, text });
      run();
    },

    no() {
      if (!still) {
        wrong = 1;
        run();
      }
    },

    /** All of the ink goes through the pen and becomes the name. */
    sign(who: string) {
      while (waves.length) {
        const wave = waves.shift()!;
        write(wave.line, wave.text);
      }

      name = who;
      const size = signBox();
      const shape = signature(who, size.w, size.h, rtl());

      if (still) {
        size.e.querySelector('path')?.setAttribute('d', pathOf(shape));
        phase = 'gone';
        show();
        return;
      }

      const items = dots.map((otherDot) => ({ ...otherDot }));
      const to2 = shape.map((otherDot) => ({ x: otherDot.x + size.l, y: otherDot.y + size.t }));
      const lastPoint = items[COUNT - 1];
      const point = to2[0];
      const link: Dot[] = [];

      for (let i = 1; i < 14; i++) {
        const k = i / 14;
        const m = 1 - k;
        const o = (rtl() ? -1 : 1) * Math.min(46, Math.abs(point.x - lastPoint.x) * 0.35 + 6);

        link.push({
          x:
            m * m * m * lastPoint.x +
            3 * m * m * k * (lastPoint.x + o) +
            3 * m * k * k * (point.x - o) +
            k * k * k * point.x,
          y:
            m * m * m * lastPoint.y +
            3 * m * m * k * (lastPoint.y + 10) +
            3 * m * k * k * (point.y - 8) +
            k * k * k * point.y,
        });
      }

      track = [...items, ...link, ...to2];
      marks = [0];

      for (let i = 1; i < track.length; i++)
        marks.push(marks[i - 1] + Math.hypot(track[i].x - track[i - 1].x, track[i].y - track[i - 1].y));

      from = marks[COUNT - 1];
      ends = marks[items.length + link.length];
      t = 0;
      phase = 'sign';
      grow = 1;
      run();
    },

    /** Paid: the pen runs along the perforation, and the receipt is yours. */
    tear(done: () => void) {
      if (still) {
        done();
        $('[data-stop]')?.setAttribute('data-here', '');
        return;
      }

      after = () => {
        gap = (
          (item) => () =>
            item
        )(seam());

        after = done;
        phase = 'tear';
        t = 0;
      };

      run();
    },

    /** Not paid: the pen takes the name away again. */
    back(value: string, otherLine: string) {
      const go = () => {
        $('[data-sign] path')?.setAttribute('d', '');
        $('[data-stop]')?.removeAttribute('data-here');
        slip.style.transform = form.style.transform = '';
        const old = phase;
        phase = 'write';
        field = value;
        line = otherLine;

        if (old !== 'gone' && !still) {
          const size = signBox();

          const shape = along(
            signature(name, size.w, size.h, rtl()).map((otherDot) => ({
              x: otherDot.x + size.l,
              y: otherDot.y + size.t,
            })),
            COUNT,
          );

          dots.forEach((otherDot, i) => {
            otherDot.x = shape[i].x;
            otherDot.y = shape[i].y;
            list[i].x = list[i].y = 0;
          });
        } else if (aim()) {
          dots.forEach((otherDot, i) => {
            otherDot.x = to[i].x;
            otherDot.y = to[i].y;
            list[i].x = list[i].y = 0;
          });

          grow = still ? 1 : 0;
        }

        run();
      };

      if (still || phase === 'gone') go();
      else {
        after = go;
        run();
      }
    },

    end() {
      dead = true;
      cancelAnimationFrame(raf);
    },
  };
}

export type Ink = ReturnType<typeof createInk>;
