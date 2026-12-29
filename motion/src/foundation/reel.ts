/**
 * A line that comes out of a bin, runs through words, and can pull them in.
 * It is one line: with several rows it turns round at the end of each and goes on through the next.
 */
import { feel } from './springs';

type Row = { s: number; x: number; y: number; dir: 1 | -1 };
type Piece = { el: HTMLElement; s: number; w: number; h: number };

export type ReelParts = {
  layer: HTMLElement;
  line: SVGPathElement;
  bin: Element;
  lid: SVGElement;
  words: () => HTMLElement[];
};

export type ReelCalls = {
  hold: () => number;
  full: () => void;
  taken: () => void;
  /** Every letter is back in its place. */
  given: () => void;
  /** The line is back in the bin too. */
  rest: () => void;
};

const JOINED =
  /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Thaana}\p{Script=Mongolian}]/u; // letters that hold hands are pulled word by word

const cut = (text: string) => {
  if (JOINED.test(text) || !('Segmenter' in Intl)) return text.match(/\s+|\S+/g) ?? [];
  return Array.from(new Intl.Segmenter().segment(text), (segmentData) => segmentData.segment);
};

export function createReel({ layer, line, bin, lid, words }: ReelParts, call: ReelCalls) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let mode: 'rest' | 'hold' | 'back' | 'take' | 'in' | 'give' = 'rest';
  let position = 0;
  let drawn = 0;
  let v = 0;
  let t = 0;
  let loose = 0;
  let looseEnd = 0;
  let looseSpeed = 0;
  let raf = 0;
  let last = 0;
  let values: number[] = [];
  let total = 0;
  let rows: Row[] = [];
  let marks: { p: number; s: number }[] = [];
  let pieces: Piece[] = [];
  let hidden: HTMLElement[] = [];

  const at = (s: number) => {
    const segments = values.length / 2 - 1;
    const i = Math.max(0, Math.min(segments - 1, Math.floor(s / 2)));
    const share = Math.min(1, Math.max(0, s / 2 - i));
    const x0 = values[i * 2];
    const y0 = values[i * 2 + 1];
    const x1 = values[i * 2 + 2];
    const y1 = values[i * 2 + 3];
    return { x: x0 + (x1 - x0) * share, y: y0 + (y1 - y0) * share, a: Math.atan2(y1 - y0, x1 - x0) };
  };

  const reach = (progress: number) => {
    for (let i = 1; i < marks.length; i++)
      if (progress <= marks[i].p) {
        const previousMark = marks[i - 1];
        const mark = marks[i];

        return (
          previousMark.s +
          ((mark.s - previousMark.s) * (progress - previousMark.p)) / (mark.p - previousMark.p || 1)
        );
      }

    return total;
  };

  function measure() {
    const rect = layer.getBoundingClientRect();
    const bounds = bin.getBoundingClientRect();
    const mx = bounds.left + bounds.width / 2 - rect.left;
    const my = bounds.top + bounds.height * 0.2 - rect.top;

    /* The lines of text, as they really broke. */
    const lines: { x0: number; x1: number; y: number }[] = [];

    for (const element of words()) {
      const range = document.createRange();
      range.selectNodeContents(element);
      const box = element.getBoundingClientRect();

      for (const otherRect of range.getClientRects()) {
        const x0 = Math.max(otherRect.left, box.left) - rect.left;
        const x1 = Math.min(otherRect.right, box.right) - rect.left;
        if (x1 - x0 < 1) continue;
        const y = otherRect.top + otherRect.height * 0.54 - rect.top;
        const same = lines.find((item) => Math.abs(item.y - y) < otherRect.height * 0.5);

        if (same) {
          same.x0 = Math.min(same.x0, x0);
          same.x1 = Math.max(same.x1, x1);
        } else lines.push({ x0, x1, y });
      }
    }

    lines.sort((first, second) => second.y - first.y);
    const raw: number[] = [mx, my];
    rows = [];
    const text: [number, number][] = []; // the nearest line first

    const curve = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
      const x0 = raw[raw.length - 2];
      const y0 = raw[raw.length - 1];

      for (let i = 1; i <= 28; i++) {
        const along = i / 28;
        const w = 1 - along;

        raw.push(
          w * w * w * x0 + 3 * w * w * along * x1 + 3 * w * along * along * x2 + along * along * along * x3,
          w * w * w * y0 + 3 * w * w * along * y1 + 3 * w * along * along * y2 + along * along * along * y3,
        );
      }
    };

    lines.forEach((item, i) => {
      const before = lines[i - 1];
      const dir: 1 | -1 = before ? (rows[i - 1].dir === 1 ? -1 : 1) : mx > (item.x0 + item.x1) / 2 ? -1 : 1;
      const x = dir < 0 ? item.x1 + 5 : item.x0 - 5;
      const end = dir < 0 ? item.x0 - 5 : item.x1 + 5;

      if (!before) {
        const up = Math.max(16, (my - item.y) * 0.6);
        const far = Math.min(46, Math.max(22, Math.abs(mx - x) * 0.55));
        const past = (x - mx) * -dir;

        if (past > -24)
          curve(
            mx - dir * (Math.max(0, past) * 0.7 + 12),
            my - up * 0.35,
            x - dir * 30,
            item.y,
            x,
            item.y,
          ); /* the row starts beyond the bin: swing out and come back */
        else curve(mx, my - up, x - dir * far, item.y, x, item.y);
      } else {
        const px = raw[raw.length - 2];
        const h = before.y - item.y;
        const out = (dir < 0 ? Math.max(px, x) : Math.min(px, x)) - dir * Math.min(19, h * 0.62);
        curve(out, before.y, out, item.y, x, item.y);
      }

      const from = raw.length / 2 - 1;
      rows.push({ s: 0, x, y: item.y, dir });
      raw.push(end, item.y);
      text.push([from, raw.length / 2 - 1]);
    });

    /* Points at every second pixel, so a place on the line is a look-up. */
    const count = raw.length / 2;

    const list = [0];

    for (let i = 1; i < count; i++)
      list.push(list[i - 1] + Math.hypot(raw[i * 2] - raw[i * 2 - 2], raw[i * 2 + 1] - raw[i * 2 - 1]));

    total = list[count - 1];
    values = [];
    let j = 1;

    for (let d = 0; d <= total + 2; d += 2) {
      const goal = Math.min(d, total);
      while (j < count - 1 && list[j] < goal) j++;
      const share = (goal - list[j - 1]) / (list[j] - list[j - 1] || 1);

      values.push(
        raw[j * 2 - 2] + (raw[j * 2] - raw[j * 2 - 2]) * share,
        raw[j * 2 - 1] + (raw[j * 2 + 1] - raw[j * 2 - 1]) * share,
      );
    }

    /* Most of the time is spent on the words, not on the way to them. */
    marks = [{ p: 0, s: 0 }];

    let w = 0;

    text.forEach(([a, z], i) => {
      rows[i].s = list[a];
      w += (list[a] - marks[marks.length - 1].s) * 0.3;
      marks.push({ p: w, s: list[a] });
      w += list[z] - list[a];
      marks.push({ p: w, s: list[z] });
    });

    marks.forEach((mark) => (mark.p /= w || 1));
  }

  /* The letters are cut loose a few at a time while the line runs, so nothing stalls when it has them all. */
  let work: Generator<void> | null = null;

  let bag: HTMLElement | null = null;

  function* loosen() {
    const rect = layer.getBoundingClientRect();
    const into = document.createElement('div');
    into.style.visibility = 'hidden';
    layer.append(into);
    bag = into;

    for (const element of words()) {
      const css = getComputedStyle(element);
      const font = css.font;
      const color = css.color;
      const box = element.getBoundingClientRect();
      const walk = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let node: Text | null;

      while ((node = walk.nextNode() as Text | null)) {
        let i = 0;

        for (const value of cut(node.data)) {
          const range = document.createRange();
          range.setStart(node, i);
          i += value.length;
          range.setEnd(node, i);
          if (!value.trim() || pieces.length > 400) continue;
          const bounds = range.getBoundingClientRect();
          if (!bounds.width || bounds.left > box.right - 2 || bounds.right < box.left + 2) continue;
          const y = bounds.top + bounds.height * 0.54 - rect.top;

          const row = rows.reduce(
            (result, b) => (Math.abs(b.y - y) < Math.abs(result.y - y) ? b : result),
            rows[0],
          );

          if (!row) continue;
          const target = document.createElement('span');
          target.textContent = value;
          target.style.cssText = `position:absolute;left:0;top:0;white-space:pre;font:${font};line-height:${bounds.height}px;letter-spacing:0;color:${color}`;
          into.append(target);

          pieces.push({
            el: target,
            s: row.s + Math.abs(bounds.left + bounds.width / 2 - rect.left - row.x),
            w: bounds.width,
            h: bounds.height,
          });

          yield;
        }
      }
    }
  }

  function lift() {
    if (!bag) work = loosen();
    while (work && !work.next().done);
    work = null;
    hidden = words();
    hidden.forEach((element) => (element.style.visibility = 'hidden'));
    if (bag) bag.style.visibility = '';
  }

  const drop = () => {
    work = null;
    bag?.remove();
    bag = null;
    pieces = [];
    hidden.forEach((element) => (element.style.visibility = ''));
    hidden = [];
  };

  function paint() {
    const end = mode === 'take' || mode === 'give' || mode === 'in' ? total - drawn : reach(position);
    const speed = Math.min(1, Math.abs(v) / 1400);
    const count = Math.floor(end / 2);

    const wave = (along: number) => {
      const near = Math.min(1, along / 30);

      return (
        near *
        (speed * 3 * Math.sin(along * 0.045 - t * 16) * (mode === 'take' || mode === 'give' ? 1 : 0) +
          loose * 5 * Math.sin(along * 0.055 + t * 20) * Math.min(1, (end - along) / 40 + 0.4))
      );
    };

    let d = '';

    if (end > 1) {
      for (let i = 0; i <= count; i++) {
        const along = i * 2;
        const point = at(along);
        const w = wave(along);

        d +=
          (i ? 'L' : 'M') +
          (point.x - Math.sin(point.a) * w).toFixed(1) +
          ' ' +
          (point.y + Math.cos(point.a) * w).toFixed(1);
      }

      const spot = at(end);
      const w = wave(end);

      d +=
        'L' + (spot.x - Math.sin(spot.a) * w).toFixed(1) + ' ' + (spot.y + Math.cos(spot.a) * w).toFixed(1);
    }

    line.setAttribute('d', d);

    if (mode !== 'hold')
      for (const piece of pieces) {
        const along = piece.s - drawn;

        if (along <= 0) {
          piece.el.style.transform = 'scale(0)';
          continue;
        }

        const point = at(along);
        const w = wave(along);
        let a = point.a - at(piece.s).a;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        const scale = Math.min(1, 0.25 + along / 44);
        piece.el.style.transform = `translate(${(point.x - Math.sin(point.a) * w - piece.w / 2).toFixed(2)}px,${(point.y + Math.cos(point.a) * w - piece.h * 0.54).toFixed(2)}px) rotate(${a.toFixed(3)}rad) scale(${scale.toFixed(3)})`;
      }

    lid.style.transform = `translate(0,${(-looseEnd * 1.6).toFixed(2)}px) rotate(${(looseEnd * 42).toFixed(2)}deg)`;
  }

  function step(dt: number) {
    if (mode === 'hold') {
      position = Math.min(1, position + (dt * 1000) / call.hold());
      loose += (0 - loose) * Math.min(1, dt * 18);

      if (position > 0.15 && !calm.matches) {
        work ??= bag ? null : loosen();
        for (let i = 0; work && i < 3; i++) if (work.next().done) work = null;
      }

      if (position >= 1) {
        go();
        return;
      }
    } else if (mode === 'back') {
      v += (-position * 130 - v * 23) * dt;
      position = Math.max(0, position + v * dt);
      loose += ((calm.matches ? 0 : Math.min(1, position * 1.6)) - loose) * Math.min(1, dt * 22);

      if (position < 0.004) {
        position = 0;
        v = 0;
        loose = 0;
        mode = 'rest';
        call.rest();
      }
    } else if (mode === 'take') {
      const top = Math.max(820, total * 2.6);
      v = Math.min(top, v + top * 4.2 * dt);
      drawn += v * dt;

      if (drawn >= total) {
        drawn = total;
        v = 0;
        mode = 'in';
        looseSpeed = 4;
        call.taken();
      }
    } else if (mode === 'give') {
      v += (-drawn * 90 - v * 19) * dt;
      drawn += v * dt;

      if (drawn < 0.6) {
        drawn = 0;
        v = 0;
        drop();
        position = 1;
        mode = 'back';
        call.given();
      }
    }

    const open =
      mode === 'hold'
        ? Math.min(1, position * 5)
        : mode === 'back'
          ? Math.min(1, position * 5)
          : mode === 'take' || mode === 'give'
            ? 1.25
            : 0;

    looseSpeed += ((open - looseEnd) * 520 - looseSpeed * 24) * dt;
    looseEnd += looseSpeed * dt;

    if (looseEnd < 0 && open === 0) {
      looseEnd = 0;
      looseSpeed = -looseSpeed * 0.35;
    } // the lid falls shut and bounces once
  }

  function frame(ms: number) {
    let dt = Math.min(0.05, last ? ((ms - last) / 1000) * feel().pace : 0.016);
    last = ms;
    t += dt;

    if (mode === 'hold') {
      step(dt);
      dt = 0;
    }

    for (; dt > 0; dt -= 0.004) step(Math.min(dt, 0.004));
    paint();

    if ((mode === 'rest' || mode === 'in') && Math.abs(looseEnd) + Math.abs(looseSpeed) < 0.02) {
      looseEnd = looseSpeed = 0;
      paint();
      raf = 0;
      last = 0;

      if (mode === 'rest') delete layer.dataset.on;
      else layer.dataset.on = 'in';

      return;
    }

    raf = requestAnimationFrame(frame);
  }

  const wake = () => {
    layer.dataset.on = '';

    if (!raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };

  function go() {
    position = 1;
    loose = 0;
    v = 0;
    drawn = 0;
    call.full();

    if (calm.matches) {
      hidden = words();
      hidden.forEach((element) => (element.style.visibility = 'hidden'));
      drawn = total;
      mode = 'in';
      wake();
      call.taken();
    } else {
      lift();
      mode = 'take';
      wake();
    }
  }

  return {
    /** Start, or go on from where the line is now. */
    press() {
      if (mode !== 'rest' && mode !== 'back') return false;
      if (position < 0.02) position = 0;
      drop();
      measure();
      v = 0;
      mode = 'hold';
      wake();
      return true;
    },

    /** Let go. The line slips back. */
    release() {
      if (mode === 'hold') {
        drop();
        mode = 'back';
        v = 0;
      }
    },

    /** All at once, for those who press twice instead of holding. */
    all() {
      if (mode !== 'rest' && mode !== 'back') return;
      drop();
      measure();
      go();
    },

    /** Everything comes back out. */
    give() {
      if (mode !== 'in' && mode !== 'take') return;
      const from = mode;
      drop();
      measure();

      if (calm.matches) {
        drawn = 0;
        position = 0;
        mode = 'rest';
        wake();
        call.given();
        call.rest();
        return;
      }

      lift();
      if (from === 'in') drawn = total;
      v = 0;
      mode = 'give';
      wake();
    },

    /** How far, 0 to 1. */
    far: () => position,

    end() {
      cancelAnimationFrame(raf);
      raf = 0;
      drop();
    },
  };
}
