import { mouth } from '../../components/portrait/person';

/**
 * Who talks, and what that does to all of them: one point goes to the mouth, the bubble hangs its tail
 * there, and the words are written as fast as somebody speaks.
 */
type Spring = { x: number; v: number };

type Word = { el: HTMLElement; x: number; y: number };

type Man = {
  x: number;
  top: number;
  face: SVGElement | null;
  head: SVGElement | null;
  lips: SVGElement | null;
  eyes: SVGElement | null;
  brows: SVGElement | null;
  front: SVGElement[];
  box: HTMLElement;
  up: Spring;
  look: Spring;
  say: Spring;
  blink: number;
  on: boolean;
};

const s0 = (x = 0): Spring => ({ x, v: 0 });
const lim = (value: number, a: number, b: number) => Math.max(a, Math.min(b, value));
const round = (x: number) => +x.toFixed(2);

const chance = (i: number) => {
  const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

export type Talk = ReturnType<typeof createTalk>;

export function createTalk(root: HTMLElement) {
  const $ = <T extends Element>(query: string) => root.querySelector<T>(query)!;
  const path = $<SVGPathElement>('.pkm-say-bubble path');
  const ground = $<HTMLElement>('.pkm-say-line');
  const plate = $<HTMLElement>('.pkm-say-name');
  const dot = $<HTMLElement>('.pkm-say-dot');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let men: Man[] = [];

  let quotes: {
    box: HTMLElement;
    words: Word[];
    stop: HTMLElement | null;
    x: number;
    y: number;
    w: number;
    h: number;
    sx: number;
    sy: number;
  }[] = [];

  let W = 0;
  let floor = 0;
  let at = 0;
  let raf = 0;
  let last = 0;
  let t = 0;
  let live = false;
  let begun = false;
  const box = { x: s0(), y: s0(), w: s0(), h: s0(), open: s0(), tail: s0(), tx: s0(), ty: s0() };
  const line = s0();
  const name = s0();
  const pen = { x: s0(), y: s0(), r: s0(), on: false };
  let act: { from: number; to: number; at: number; went: boolean; spoke: number; pace: number } | null = null;

  const pull = (spring: Spring, to: number, k: number, d: number, dt: number) => {
    spring.v += ((to - spring.x) * k - spring.v * d) * dt;
    spring.x += spring.v * dt;
  };

  const put = (spring: Spring, to: number) => {
    spring.x = to;
    spring.v = 0;
  };

  const spot = (element: HTMLElement) => {
    let x = 0;
    let y = 0;

    for (
      let target: HTMLElement | null = element;
      target && target !== root;
      target = target.offsetParent as HTMLElement | null
    ) {
      x += target.offsetLeft;
      y += target.offsetTop;
    }

    return { x, y };
  };

  const read = () => {
    W = root.clientWidth;
    const row = $<HTMLElement>('.pkm-say-row');
    const point = spot(row);
    floor = point.y + row.offsetHeight;

    men = [...row.children].map((element, i) => {
      const target = element as HTMLElement;
      const place = spot(target);
      const svg = target.querySelector<SVGElement>('.pkm-say-man');
      const old = men[i];
      const scale = target.offsetWidth / 100;
      const q = (key: string) => svg?.querySelector<SVGElement>(key) ?? null;

      return {
        x: place.x + target.offsetWidth / 2,
        top: place.y + (svg ? +(svg.dataset.top ?? 12) * scale : 0),
        face: q('[data-face]'),
        head: q('[data-head]'),
        lips: q('[data-mouth]'),
        eyes: q('[data-eyes]'),
        brows: q('[data-brows]'),
        front: svg ? [...svg.querySelectorAll<SVGElement>('[data-front]')] : [],
        box: target.firstElementChild as HTMLElement,
        up: old?.up ?? s0(-1),
        look: old?.look ?? s0(),
        say: old?.say ?? s0(),
        blink: old?.blink ?? -1,
        on: false,
      };
    });

    root.querySelectorAll<HTMLElement>('[data-quote]').forEach((element) => {
      /* Exactly as wide as its longest line. */
      element.style.width = '';

      const style = getComputedStyle(element);
      const range = document.createRange();
      range.selectNodeContents(element);
      const rect = element.getBoundingClientRect();
      const all = [...range.getClientRects()].filter((bounds) => bounds.width > 2);

      if (all.length)
        element.style.width =
          Math.min(
            rect.width,
            Math.ceil(
              Math.max(...all.map((bounds) => bounds.right)) -
                Math.min(...all.map((bounds) => bounds.left)) +
                parseFloat(style.paddingLeft) +
                parseFloat(style.paddingRight) +
                2,
            ),
          ) + 'px';
    });

    quotes = [...root.querySelectorAll<HTMLElement>('[data-quote]')].map((element) => {
      const place = spot(element);

      const words = [...element.querySelectorAll<HTMLElement>('[data-word]')].map((target) => {
        const otherPoint = spot(target);

        return {
          el: target,
          x: otherPoint.x + target.offsetWidth,
          y: otherPoint.y + target.offsetHeight * 0.72,
        };
      });

      const stop = element.querySelector<HTMLElement>('[data-stop]');
      const nextPoint = stop ? spot(stop) : { x: 0, y: 0 };
      const w = element.offsetWidth;

      return {
        box: element,
        words,
        stop,
        x: place.x,
        y: place.y,
        w,
        h: element.offsetHeight,
        sx: nextPoint.x + (stop?.offsetWidth ?? 0) / 2,
        sy: nextPoint.y + (stop?.offsetHeight ?? 0) / 2,
      };
    });
  };

  /** The bubble leans towards the one who speaks, as far as there is room. */
  const lean = (i: number) => {
    const quote = quotes[i];
    const man = men[i];
    return lim((man.x - W / 2) * 0.75, -quote.x, W - quote.x - quote.w);
  };

  const goal = (i: number) => {
    const quote = quotes[i];
    const man = men[i];
    const x = quote.x + lean(i);

    return {
      x,
      y: quote.y,
      w: quote.w,
      h: quote.h,
      tail: lim(man.x + (x + quote.w / 2 - man.x) * 0.16, x + 44, x + quote.w - 44),
      tx: man.x,
      ty: man.top - 9,
    };
  };

  const draw = () => {
    const o = Math.max(0, box.open.x);
    const tx = box.tx.x;
    const ty = box.ty.x;
    const e = lim(o, 0, 1.08);
    const mix = (value: number, to: number) => to + (value - to) * e;
    const l = mix(box.x.x, tx);
    const r = mix(box.x.x + box.w.x, tx);
    const tp = mix(box.y.x, ty);
    const b = mix(box.y.x + box.h.x, ty);
    const R = Math.min(26, (r - l) / 2, (b - tp) / 2);
    const k = R * 0.42;
    const g = Math.min(3, R * 0.12);
    const bx = lim(mix(box.tail.x, tx), l + R + 13 * e, Math.max(l + R + 13 * e, r - R - 13 * e));
    const a = Math.min(12, R * 0.6);
    const my = b + (ty - b) * 0.45;
    const bend = (tx - bx) * 0.12 + box.tx.v * -0.012;
    const mx = (l + r) / 2;
    const cy = (tp + b) / 2;

    /* Short sides are nearly straight. */
    const gs = g * lim((b - tp - 2 * R) / 90, 0, 1);

    path.setAttribute(
      'd',
      e < 0.01
        ? ''
        : `M${round(l + R)} ${round(tp)}Q${round(mx)} ${round(tp - g)} ${round(r - R)} ${round(tp)}C${round(r - k)} ${round(tp)} ${round(r)} ${round(tp + k)} ${round(r)} ${round(tp + R)}Q${round(r + gs)} ${round(cy)} ${round(r)} ${round(b - R)}C${round(r)} ${round(b - k)} ${round(r - k)} ${round(b)} ${round(r - R)} ${round(b)}Q${round((r - R + bx + a) / 2)} ${round(b + g * 0.6)} ${round(bx + a)} ${round(b)}C${round(bx + a * 0.8 + bend)} ${round(my)} ${round(tx + 3)} ${round(ty - 5)} ${round(tx)} ${round(ty)}C${round(tx - 5)} ${round(ty - 8)} ${round(bx - a * 0.9 + bend)} ${round(my)} ${round(bx - a)} ${round(b)}Q${round((bx - a + l + R) / 2)} ${round(b + g * 0.6)} ${round(l + R)} ${round(b)}C${round(l + k)} ${round(b)} ${round(l)} ${round(b - k)} ${round(l)} ${round(b - R)}Q${round(l - gs)} ${round(cy)} ${round(l)} ${round(tp + R)}C${round(l)} ${round(tp + k)} ${round(l + k)} ${round(tp)} ${round(l + R)} ${round(tp)}Z`,
    );

    for (const man of men) {
      const h = man.box.offsetHeight;

      man.box.style.transform =
        man.up.x >= 0.999 && man.up.v === 0
          ? 'none'
          : `translateY(${round(man.up.x < 0 ? h * (0.15 - man.up.x * 0.87) : h * 0.15 * (1 - man.up.x))}px)`;

      const d = man.look.x;
      const nod = man.say.x * 1.1;

      man.head?.setAttribute(
        'transform',
        `translate(${round(d * 0.5)} ${round(-nod)}) rotate(${round(d * 0.9)} 50 70)`,
      );

      man.face?.setAttribute('transform', `translate(${round(d)} 0)`);
      man.front.forEach((element) => element.setAttribute('transform', `translate(${round(d * 0.18)} 0)`));

      man.eyes?.setAttribute(
        'transform',
        `translate(${round(d * 0.3)} ${man.on || Math.abs(d) < 0.4 ? 0 : -0.7})` +
          (man.blink >= 0 && man.blink < 0.14
            ? ` translate(0 ${round(43.5 * (1 - Math.abs(man.blink / 0.07 - 1)) * 0.9)}) scale(1 ${round(1 - (1 - Math.abs(man.blink / 0.07 - 1)) * 0.9)})`
            : ''),
      );

      man.brows?.setAttribute('transform', `translate(0 ${round(-man.say.x * 1.6)})`);
      man.lips?.setAttribute('d', mouth(lim(man.say.x, 0, 1)));
    }

    ground.style.transform = `scaleX(${round(lim(line.x, 0, 1))})`;
    ground.style.transformOrigin = `${round(men[at]?.x ?? W / 2)}px 50%`;
    plate.style.transform = `translateX(${round(name.x)}px)`;
    dot.style.display = pen.on ? '' : 'none';

    if (pen.on) {
      const distance = Math.hypot(pen.x.v, pen.y.v);
      const st = Math.min(0.7, distance / 2600);
      dot.style.transform = `translate(${round(pen.x.x)}px, ${round(pen.y.x)}px) rotate(${round(Math.atan2(pen.y.v, pen.x.v))}rad) scale(${round(pen.r.x * (1 + st))}, ${round(pen.r.x * (1 - st * 0.45))})`;
    }
  };

  const word = (otherWord: Word, p: number) => {
    if (p >= 1) {
      otherWord.el.style.opacity = '';
      otherWord.el.style.transform = '';
    } else {
      const e = 1 - (1 - p) ** 3;
      otherWord.el.style.opacity = String(round(p));
      otherWord.el.style.transform = `translate(${round((1 - e) * -5)}px, ${round((1 - e) * 9)}px)`;
    }
  };

  const stopOn = (i: number, on: boolean) => {
    const element = quotes[i]?.stop;
    if (element) element.dataset.here = on ? '1' : '';
  };

  const who = (i: number) => {
    men.forEach((man, index) => {
      man.on = index === i;
      root.querySelectorAll<HTMLElement>('.pkm-say-row > button')[index].dataset.on = index === i ? '1' : '';
    });

    quotes.forEach((quote, index) => {
      quote.box.style.visibility = index === i ? 'visible' : '';
    });
  };

  const plateAt = () => lim((men[at]?.x ?? 0) - plate.offsetWidth / 2, 0, Math.max(0, W - plate.offsetWidth));

  /** Everything where it ends, at once. */
  const settle = () => {
    act = null;
    pen.on = false;
    who(at);
    const area = goal(at);
    for (const key of ['x', 'y', 'w', 'h', 'tail', 'tx', 'ty'] as const) put(box[key], area[key]);
    put(box.open, 1);
    put(line, 1);
    put(name, plateAt());

    men.forEach((man, i) => {
      put(man.up, i === at ? 1 : 0);
      put(man.look, i === at ? 0 : gaze(i));
      put(man.say, 0);
      man.blink = -1;
    });

    quotes.forEach((quote, i) => {
      quote.box.style.transform = `translateX(${round(lean(i))}px)`;
      quote.box.style.opacity = '';
      quote.words.forEach((otherWord) => word(otherWord, 1));
      stopOn(i, true);
    });

    draw();
  };

  const gaze = (i: number) => lim((men[at].x - men[i].x) / 90, -1, 1) * 4.6;

  const step = (dt: number) => {
    t += dt;
    const area = goal(at);
    const quote = quotes[at];
    let moving = false;
    const item = act;

    if (item) {
      const age = t - item.at;

      if (item.from >= 0 && !item.went) {
        const o = quotes[item.from];
        const p = lim(age / 0.16, 0, 1);

        /* They stay in the bubble, which is on its way already. */
        o.box.style.transform = `translateX(${round(box.x.x - o.x)}px)`;

        o.words.forEach((otherWord) => {
          otherWord.el.style.opacity = String(round(1 - p));
          otherWord.el.style.transform = `translate(${round((box.tail.x - box.x.x + o.x - otherWord.x) * 0.16 * p * p)}px, ${round((o.y + o.h - otherWord.y) * 0.35 * p * p)}px)`;
        });

        if (p >= 1) {
          item.went = true;
          who(at);
          o.words.forEach((otherWord) => word(otherWord, 1));
          quotes[at].words.forEach((otherWord) => word(otherWord, 0));
        }
      } else item.went = true;

      const mx = men[at].x;
      const my = men[at].top + (men[at].lips ? ((57 - 12) * men[at].box.offsetWidth) / 100 : 20);
      const lx = box.x.x - quote.x;

      if (item.spoke < 0) {
        pull(pen.x, mx, 210, 25, dt);
        pull(pen.y, my, 210, 25, dt);
        pull(pen.r, 4, 200, 26, dt);

        if (item.went && Math.hypot(pen.x.x - mx, pen.y.x - my) < 7) {
          item.spoke = t + (item.from < 0 ? 0.24 : 0.06);
          men[at].blink = 0;
        }
      } else {
        const u = (t - item.spoke) / item.pace;
        const i = Math.min(quote.words.length - 1, Math.floor(u));

        quote.words.forEach((otherWord, index) => {
          if (index <= i + 1) word(otherWord, lim((t - item.spoke - index * item.pace) / 0.16, 0, 1));
        });

        const end = u >= quote.words.length;

        const to =
          i < 0
            ? { x: mx, y: my }
            : end && quote.stop
              ? { x: quote.sx + lx, y: quote.sy }
              : {
                  x: quote.words[Math.min(quote.words.length - 1, i + 1)].x + lx + 5,
                  y: quote.words[Math.min(quote.words.length - 1, i + 1)].y,
                };

        const stiff = end ? 420 : 760;
        pull(pen.x, to.x, stiff, 44, dt);
        pull(pen.y, to.y, stiff, 44, dt);
        pull(pen.r, end && !quote.stop ? 0 : quote.stop ? quote.stop.offsetWidth / 2 : 3, 160, 24, dt);

        pull(
          men[at].say,
          end || i < 0 ? 0 : (0.3 + 0.7 * chance(i + at * 9)) * Math.sin(Math.PI * (u % 1)),
          900,
          46,
          dt,
        );

        if (
          end &&
          (quote.stop
            ? Math.hypot(pen.x.x - to.x, pen.y.x - to.y) < 0.7 && Math.hypot(pen.x.v, pen.y.v) < 30
            : pen.r.x < 0.3)
        ) {
          pen.on = false;
          stopOn(at, true);
          quote.words.forEach((otherWord) => word(otherWord, 1));
          act = null;
        }
      }

      moving = true;
    } else pull(men[at].say, 0, 500, 40, dt);

    const still = (spring: Spring, to: number, k: number, d: number, eps = 0.02) => {
      if (Math.abs(to - spring.x) < eps && Math.abs(spring.v) < eps * 12) put(spring, to);
      else {
        pull(spring, to, k, d, dt);
        moving = true;
      }
    };

    still(box.x, area.x, 190, 24);
    still(box.y, area.y, 190, 24);
    still(box.w, area.w, 190, 24);
    still(box.h, area.h, 190, 24);
    still(box.tail, area.tail, 170, 22);
    still(box.tx, area.tx, 230, 21);
    still(box.ty, area.ty, 230, 24);
    const wants = act && act.spoke < 0 && act.from < 0 ? 0 : 1;
    still(box.open, wants, 210, 22, 0.002);
    still(line, 1, 60, 14, 0.001);
    still(name, plateAt(), 190, 24);

    men.forEach((man, i) => {
      const born = t - (0.1 + Math.abs(i - at) * 0.09);

      if (man.up.x < 0 && act && act.from < 0 && born < act.at) moving = true;
      else still(man.up, i === at ? 1 : 0, 170, 19, 0.002);

      still(man.look, i === at ? 0 : gaze(i), 130 - Math.min(60, Math.abs(i - at) * 14), 17);

      if (man.blink >= 0) {
        man.blink += dt;
        if (man.blink > 0.14) man.blink = -1;
        moving = true;
      }
    });

    if (Math.abs(men[at].say.x) > 0.004) moving = true;
    quotes[at].box.style.transform = `translateX(${round(box.x.x - quotes[at].x)}px)`;
    return moving;
  };

  const frame = (ms: number) => {
    raf = 0;
    let dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016;
    last = ms;

    /* Two frames with the same time are not the end of it. */
    let more = dt < 1e-5;

    for (; dt > 1e-6; dt -= 0.006) more = step(Math.min(dt, 0.006));
    draw();

    if (more) raf = requestAnimationFrame(frame);
    else last = 0;
  };

  const go = () => {
    if (!raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };

  return {
    fit() {
      read();

      if (live) {
        if (act) {
          const area = goal(at);
          for (const key of ['x', 'y', 'w', 'h', 'tail', 'tx', 'ty'] as const) put(box[key], area[key]);
          draw();
          go();
        } else if (begun) settle();
      }
    },

    /** Before anybody was there: an empty line. */
    hide(i: number) {
      at = i;
      live = true;
      read();

      quotes.forEach((quote) => {
        quote.box.style.visibility = 'hidden';
        quote.words.forEach((otherWord) => word(otherWord, 0));
        stopOn(quotes.indexOf(quote), false);
      });

      men.forEach((man) => put(man.up, -1));
      put(line, 0);
      put(box.open, 0);
      put(name, plateAt());
      draw();
    },

    begin(i: number, now: boolean) {
      at = i;
      live = true;
      begun = true;
      read();

      if (now || calm.matches) {
        settle();
        return;
      }

      const man = men[i];
      const area = goal(i);
      for (const key of ['x', 'y', 'w', 'h', 'tail', 'tx', 'ty'] as const) put(box[key], area[key]);
      who(i);
      quotes[i].words.forEach((otherWord) => word(otherWord, 0));
      stopOn(i, false);
      Object.assign(pen, { on: true, x: s0(man.x), y: s0(floor), r: s0(0) });
      act = { from: -1, to: i, at: t, went: true, spoke: -1, pace: pace(i) };
      go();
    },

    speak(i: number) {
      if (i === at || !begun) return;
      if (calm.matches) {
        at = i;
        settle();
        return;
      }

      const before = act;
      const from = at;
      const quote = quotes[from];
      const w = before && before.spoke < 0 && before.from >= 0 && !before.went ? before.from : from;

      if (!pen.on)
        Object.assign(pen, {
          on: true,
          x: s0(quote.stop ? quote.sx + lean(from) : men[from].x),
          y: s0(quote.stop ? quote.sy : men[from].top + 40),
          r: s0(quote.stop ? quote.stop.offsetWidth / 2 : 0),
        });

      quotes.forEach((area, index) => {
        if (index !== w && index !== i) {
          area.box.style.visibility = '';
        }

        stopOn(index, false);
      });

      at = i;
      pen.y.v -= 260;
      act = { from: w === i ? -1 : w, to: i, at: t, went: w === i, spoke: -1, pace: pace(i) };

      if (w === i) {
        who(i);
        quotes[i].words.forEach((otherWord) => word(otherWord, 0));
      }

      men.forEach((man, index) => {
        if (index === from || chance(index + t) > 0.6) man.blink = 0;
      });

      go();
    },

    end() {
      cancelAnimationFrame(raf);
    },
  };

  function pace(i: number) {
    return Math.min(0.075, 2.1 / Math.max(1, quotes[i].words.length));
  }
}
