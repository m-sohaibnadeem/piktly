import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as Key,
  type PointerEvent,
} from 'react';
import { AnimatePresence, MotionConfig, animate, motion, useReducedMotion } from 'motion/react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { travel } from '../../foundation/point';
import { feel, glide, settle } from '../../foundation/springs';
import { Fit, Written } from '../../foundation/written';
import {
  addMonths,
  colOf,
  dateOf,
  dayAt,
  firstOf,
  fromText,
  monthOf,
  readRange,
  rowOf,
  say,
  sayCount,
  sayNear,
  sayNumber,
  sayRange,
  todayIs,
  toText,
  weekStart,
  type Day,
} from './days';
import { Leaf } from './leaf';
import { createRoll, ROW, type Roll } from './roll';
import './date-picker.css';

const WORDS = {
  choose: 'Choose a date',
  chooseRange: 'Choose dates',
  type: 'Pick a day or type it',
  typeRange: 'Pick two days or type them',
  previous: 'Previous',
  next: 'Next',
  months: 'Choose a month',
  years: 'Choose a year',
  today: 'Today',
  clear: 'Clear',
  done: 'Done',
  lost: 'I can’t read that as a date',
  taken: 'Not available',
  end: 'Now the last day',
};

export type DateWords = typeof WORDS;

type Shared = {
  /** What the date is for: "Arrival". Read out, and shown while nothing is chosen. */
  label?: string;
  /** The first and the last day that can be chosen, as "2026-12-24". */
  min?: string;
  max?: string;
  /** Days that can't be chosen. A range doesn't go over them. */
  closed?: (day: string) => boolean;
  /** 0 is Sunday. Without it, what is usual for the `locale`. */
  weekStart?: number;
  locale?: string;
  /** As wide as the place it is in. */
  full?: boolean;
  disabled?: boolean;
  /** For forms. */
  name?: string;
  words?: Partial<DateWords>;
  className?: string;
};

export type DatePickerProps = Shared & {
  /** "2026-12-24", or an empty text. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Buttons under the days. Without it there is one for today. */
  presets?: { label: string; value: string }[];
};

export type DateRange = { from: string; to: string };

export type DateRangePickerProps = Shared & {
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  onChange?: (value: DateRange | null) => void;
  presets?: { label: string; value: DateRange }[];
  /** The most days in a range. */
  longest?: number;
};

type Pair = [Day, Day];

type Base = Shared & {
  range: boolean;
  pair: Pair | null;
  onPick: (p: Pair | null) => void;
  quick?: { label: string; pair: Pair | null }[];
  longest?: number;
};

const HEAD = 66;
const BAR = 44;
const DOW = 24;
const GRID = ROW * 6;
const CELL = 44;
const EDGE = 12;
const SPAN = [1, 1, 12] as const;

function Picker({
  label,
  min: least,
  max: most,
  closed,
  weekStart: given,
  locale = 'en-US',
  full,
  disabled,
  name,
  words,
  className,
  range,
  pair,
  onPick,
  quick,
  longest = Infinity,
}: Base) {
  const labels = { ...WORDS, ...words };
  const calm = !!useReducedMotion();
  const [open, setOpen] = useState(false);
  const [alive, setAlive] = useState(false);
  const [today, setToday] = useState<Day>(0);
  const [at, setAt] = useState<Day>(0);
  const [level, setLevel] = useState<0 | 1 | 2>(0);
  const [anchor, setAnchor] = useState<Day | null>(null);
  const [over, setOver] = useState<Day | null>(null);
  const [pulled, setPulled] = useState<Pair | null>(null);
  const [typed, setTyped] = useState<string | null>(null);
  const [remark, setRemark] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const size = useRef<HTMLSpanElement>(null);

  /* Drag an end of the line, a line between two days, or the whole roll. */
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    day: Day;
    mode: '' | 'end' | 'new' | 'roll';
    fixed: Day;
    t: number;
    v: number;
    last: number;
  } | null>(null);

  const quiet = useRef(false);
  const palm = useRef<HTMLElement>(null);

  const act = useRef({ escape: () => {}, leave: () => {} });
  const turn = useRef<(count: number) => void>(() => {});
  const grid = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const wash = useRef<SVGPathElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const roll = useRef<Roll>(null);
  const timer = useRef(0);
  const later = useRef(0);
  const start = given ?? (alive ? weekStart(locale) : 0);
  const min = fromText(least) ?? -Infinity;
  const max = fromText(most) ?? Infinity;
  const outside = (d: Day) => d < min || d > max;
  const shut = (d: Day) => outside(d) || !!closed?.(toText(d));
  const page = monthOf(at);
  const top = rowOf(firstOf(page), start);

  /* As far as it goes from one day to another without a day that is taken. */
  const reach = (a: Day, b: Day) => {
    const direction = Math.sign(b - a);
    let d = a;
    if (Math.abs(b - a) > 3700) b = a + direction * 3700;
    while (d !== b && Math.abs(d - a) + 1 < longest && !shut(d + direction)) d += direction;
    return d;
  };

  const order = (a: Day, b: Day): Pair => (a < b ? [a, b] : [b, a]);

  const heard =
    typed === null || !typed.trim() ? null : readRange(typed, locale, today, { min, max, near: at });

  const fits = (otherPair: Pair) =>
    !shut(otherPair[0]) &&
    reach(otherPair[0], otherPair[1]) === otherPair[1] &&
    (range || otherPair[0] === otherPair[1]);

  const typedPair = heard && fits(heard) ? heard : null;

  const shown: Pair | null =
    typedPair ?? pulled ?? (anchor !== null ? order(anchor, reach(anchor, over ?? anchor)) : pair);

  const loose = !typedPair && !pulled && anchor !== null;
  const text = pair ? (range ? sayRange(pair[0], pair[1], locale) : say(pair[0], locale)) : '';

  const live =
    shown && !typedPair && (loose || pulled)
      ? range
        ? sayRange(shown[0], shown[1], locale)
        : say(shown[0], locale)
      : text;

  const empty = label ?? (range ? labels.chooseRange : labels.choose);

  const note =
    remark ||
    (typed?.trim() && !heard
      ? ''
      : typed?.trim() && !typedPair
        ? labels.taken
        : shown && today
          ? range
            ? loose && shown[0] === shown[1]
              ? labels.end
              : sayCount(shown[1] - shown[0] + 1, locale)
            : sayNear(shown[0], today, locale)
          : range
            ? labels.typeRange
            : labels.type);

  /* The leaf shows the day that would be written if you let go now. */
  const leaf = shown
    ? range && anchor !== null && over !== null
      ? over < anchor
        ? shown[0]
        : shown[1]
      : shown[0]
    : null;

  const [rtl, setRtl] = useState(false);
  const [box, setBox] = useState({ text: 0, root: 0, vw: 0, vh: 0, foot: 0 });
  const [spot, setSpot] = useState({ end: false, x: 0, y: 0 });

  useIsoLayoutEffect(() => {
    const read = () =>
      setBox((previous) => {
        const item = {
          text: size.current!.offsetWidth,
          root: root.current!.offsetWidth,
          vw: document.documentElement.clientWidth,
          vh: innerHeight,
          foot: foot.current?.offsetHeight ?? previous.foot,
        };

        return (Object.keys(item) as (keyof typeof item)[]).every((key) => item[key] === previous[key])
          ? previous
          : item;
      });

    read();
    const resizeObserver = new ResizeObserver(read);
    resizeObserver.observe(size.current!);
    resizeObserver.observe(root.current!);
    if (foot.current) resizeObserver.observe(foot.current);
    addEventListener('resize', read);

    return () => {
      resizeObserver.disconnect();
      removeEventListener('resize', read);
    };
  }, [alive]);

  const first = !box.vw;
  const cell = Math.min(CELL, Math.floor(((box.vw || 400) - 2 * EDGE - 16) / 7));
  const wide = cell * 7 + 2 * EDGE;
  const tall = HEAD + BAR + DOW + GRID + box.foot;
  const pill = full ? box.root : Math.min(44 + box.text + 20, (box.vw || 999) - 16);

  /* Only the weeks that can be seen are there. While the roll turns, also those that come by. */
  const [seen, setSeen] = useState<Pair>([0, 0]);

  const stop = useRef(top);
  const [turning, setTurning] = useState(false);

  if (alive && !turning && (seen[0] !== top || seen[1] !== top + 5)) {
    setSeen([Math.min(seen[1] ? seen[0] : top, top), Math.max(seen[1] ? seen[1] : top + 5, top + 5)]);
    setTurning(true);
  } else if (alive && (seen[0] > top || seen[1] < top + 5))
    setSeen([Math.min(seen[0], top), Math.max(seen[1], top + 5)]);

  const many = seen[1] - seen[0] > 20;
  const rows: number[] = [];

  if (alive) {
    if (many) for (let r = top - 7; r <= top + 12; r++) rows.push(r);
    else for (let r = seen[0]; r <= seen[1]; r++) rows.push(r);
  }

  const base = rows[0] ?? top;
  const rest = useRef(() => {});

  useIsoLayoutEffect(() => {
    rest.current = () => {
      if (drag.current?.mode === 'roll') return;
      setSeen([stop.current, stop.current + 5]);
      setTurning(false);
    };
  });

  useIsoLayoutEffect(() => {
    if (!alive) return;
    const item = createRoll(strip.current!, line.current!, wash.current!, () => rest.current());
    roll.current = item;

    return () => {
      item.stop();
      roll.current = null;
    };
  }, [alive]);

  const fresh = useRef(true);

  useIsoLayoutEffect(() => {
    if (!alive) fresh.current = true;
  }, [alive]);

  useIsoLayoutEffect(() => {
    const currentRoll = roll.current;
    if (!currentRoll) return;
    const far = top - currentRoll.top;
    stop.current = top;

    if (fresh.current) currentRoll.leap(top);
    else if (Math.abs(far) > 14) currentRoll.leap(top - Math.sign(far) * 6);

    currentRoll.from(base);
    const zero = dayAt(0, 0, start);

    currentRoll.go(
      { top, from: (shown?.[0] ?? 0) - zero, to: (shown?.[1] ?? 0) - zero, on: !!shown, cell },
      calm,
    );

    fresh.current = false;
  }, [alive, top, base, shown?.[0], shown?.[1], start, cell, calm]);

  /* Opening, on the place of its button. */
  const go = (d: Day) => setAt(Math.max(min, Math.min(max, d)));

  const aim = useRef(false);
  const [, setPoke] = useState(0);

  const show = () => {
    if (disabled) return;
    setRtl(getComputedStyle(root.current!).direction === 'rtl');
    clearTimeout(timer.current);
    const rect = root.current!.getBoundingClientRect();
    const t = todayIs();
    setToday(t);
    setAt(Math.max(min, Math.min(max, pair?.[0] ?? t)));
    setLevel(0);
    setAnchor(null);
    setOver(null);
    setPulled(null);
    setTyped(null);
    setRemark('');
    setSpot({ end: rect.left + wide > document.documentElement.clientWidth - 8, x: rect.left, y: rect.top });
    const element = card.current!;

    if (element.showPopover && !element.matches(':popover-open')) {
      element.setAttribute('popover', 'manual');
      element.showPopover();
    }

    setAlive(true);
    setOpen(true);
    aim.current = true;
  };

  const hide = useCallback((back = true) => {
    setOpen(false);
    setAnchor(null);
    setOver(null);
    setPulled(null);
    setTyped(null);
    setRemark('');
    clearTimeout(later.current);
    clearTimeout(timer.current);
    if (back) requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));

    timer.current = window.setTimeout(() => {
      const element = card.current;
      const on = document.activeElement === opener.current;
      if (element?.matches(':popover-open')) element.hidePopover();
      element?.removeAttribute('popover');
      if (on) opener.current?.focus({ preventScroll: true });
      setAlive(false);
    }, 520);
  }, []);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(later.current);
    },
    [],
  );

  const items = () => card.current!.querySelectorAll<HTMLElement>('[data-item]');
  const been = useRef(false);

  useIsoLayoutEffect(() => {
    if (!alive) return;
    if (open || been.current)
      travel(
        items(),
        card.current!,
        {
          x: getComputedStyle(root.current!).direction === 'rtl' ? card.current!.offsetWidth - 22 : 22,
          y: 22,
        },
        open,
        { gap: 0 },
      );

    been.current = open;
  }, [open, alive]);

  useEffect(() => {
    if (!open) return;

    const pin = () => {
      const rect = root.current!.getBoundingClientRect();

      setSpot((previous) =>
        previous.x === rect.left && previous.y === rect.top
          ? previous
          : { ...previous, x: rect.left, y: rect.top },
      );
    };

    const away = (event: Event) => {
      if (!card.current?.contains(event.target as Node)) act.current.leave();
    };

    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        act.current.escape();
      }
    };

    addEventListener('keydown', key, true);
    addEventListener('pointerdown', away, true);
    addEventListener('focusin', away);
    addEventListener('scroll', pin, true);
    addEventListener('resize', pin);

    return () => {
      removeEventListener('keydown', key, true);
      removeEventListener('pointerdown', away, true);
      removeEventListener('focusin', away);
      removeEventListener('scroll', pin, true);
      removeEventListener('resize', pin);
    };
  }, [open]);

  useIsoLayoutEffect(() => {
    if (!aim.current || !open) return;

    const element = grid.current?.querySelector<HTMLElement>(
      level ? `[data-level="${level}"] [tabindex="0"]` : `[data-day="${at}"]`,
    );

    if (element) {
      element.focus({ preventScroll: true });
      aim.current = false;
    }
  });

  /* The number that you choose goes up to its place in the words. */
  const flying = useRef<{ day: Day; x: number; y: number }[]>([]);

  const send = (...days: Day[]) => {
    if (calm || !card.current) return;
    const rect = card.current.getBoundingClientRect();

    flying.current = days.flatMap((day) => {
      const element = grid.current?.querySelector<HTMLElement>(`[data-day="${day}"]`);
      if (!element) return [];
      const bounds = element.getBoundingClientRect();

      return [
        { day, x: bounds.left + bounds.width / 2 - rect.left, y: bounds.top + bounds.height / 2 - rect.top },
      ];
    });
  };

  useIsoLayoutEffect(() => {
    const list = flying.current;
    flying.current = [];
    const box1 = card.current;
    const node = box1?.querySelector('.pkm-date-text .pkm-fit > span')?.firstChild;
    if (!list.length || !box1 || !node?.textContent) return;
    const rect = box1.getBoundingClientRect();
    const said = node.textContent;

    list.forEach(({ day, x, y }, i) => {
      const value = sayNumber(dateOf(day), locale);
      const places = [...said.matchAll(/\p{Nd}+/gu)].filter((match) => match[0] === value);
      const otherMatch = i ? places.at(-1) : places[0];
      if (!otherMatch) return;
      const otherRange = document.createRange();
      otherRange.setStart(node, otherMatch.index);
      otherRange.setEnd(node, otherMatch.index + value.length);
      const bounds = otherRange.getBoundingClientRect();
      const element = document.createElement('b');
      element.className = 'pkm-date-fly';
      element.textContent = value;
      element.ariaHidden = 'true';
      element.style.left = `${bounds.left - rect.left}px`;
      element.style.top = `${bounds.top - rect.top}px`;
      box1.append(element);
      const dx = x - (bounds.left - rect.left + bounds.width / 2);
      const dy = y - (bounds.top - rect.top + bounds.height / 2);

      animate(element, { x: [dx, 0], y: [dy, 0], scale: [1.3, 1] }, { x: settle, y: glide, scale: settle })
        .then(() => animate(element, { opacity: 0 }, { duration: 0.12 }))
        .then(
          () => element.remove(),
          () => element.remove(),
        );
    });
  }, [text]);

  const land = () => {
    clearTimeout(later.current);
    later.current = window.setTimeout(() => hide(), calm ? 0 : 340 / feel().pace);
  };

  const pick = (d: Day) => {
    setTyped(null);

    if (shut(d)) {
      setRemark(labels.taken);
      return;
    }

    setRemark('');
    go(d);

    if (!range) {
      send(d);
      onPick([d, d]);
      land();
      return;
    }

    if (anchor === null) {
      setAnchor(d);
      setOver(null);
      return;
    }

    if (reach(anchor, d) !== d) {
      setAnchor(d);
      setOver(null);
      return;
    }

    send(...order(anchor, d));
    onPick(order(anchor, d));
    setAnchor(null);
    setOver(null);
  };

  const enter = () => {
    if (typed === null) {
      if (!range || pair) hide();
      return;
    }

    if (!typed.trim()) {
      if (pair) onPick(null);
      setTyped(null);
      hide();
      return;
    }

    if (!typedPair) {
      setRemark(heard ? labels.taken : labels.lost);
      return;
    }

    if (range && typedPair[0] === typedPair[1] && !/[–—]|\s(-|to|until)\s/.test(typed)) {
      setAnchor(typedPair[0]);
      setTyped(null);
      aim.current = true;
      go(typedPair[0]);
      return;
    }

    onPick(typedPair);
    setTyped(null);
    land();
  };

  const write = (value: string) => {
    setTyped(value);
    setRemark('');
    setLevel(0);
    setAnchor(null);
    setPulled(null);
    const point = readRange(value, locale, today, { min, max, near: at });
    if (point && !outside(point[0])) go(point[0]);
  };

  const escape = () => {
    if (level) {
      setLevel(0);
      aim.current = true;
    } else if (typed !== null) {
      setTyped(null);
      setRemark('');
      aim.current = true;
    } else if (anchor !== null) {
      setAnchor(null);
      setOver(null);
    } else hide();
  };

  const leave = () => {
    if (typedPair && (!range || typedPair[0] !== typedPair[1])) onPick(typedPair);
    hide(false);
  };

  useIsoLayoutEffect(() => {
    act.current = { escape, leave };
  });

  const keys = (event: Key) => {
    if (!grid.current?.contains(event.target as Node) || event.ctrlKey || event.metaKey || event.altKey)
      return;

    const back = rtl ? -1 : 1;
    const by = level ? SPAN[level] : 0;

    const step = level
      ? (
          {
            ArrowLeft: -back,
            ArrowRight: back,
            ArrowUp: -3,
            ArrowDown: 3,
            PageUp: -12,
            PageDown: 12,
          } as Record<string, number>
        )[event.key]
      : (
          {
            ArrowLeft: -back,
            ArrowRight: back,
            ArrowUp: -7,
            ArrowDown: 7,
            Home: -colOf(at, start),
            End: 6 - colOf(at, start),
          } as Record<string, number>
        )[event.key];

    if (step !== undefined) {
      event.preventDefault();
      const d = level ? addMonths(at, step * by) : at + step;
      go(d);
      if (anchor !== null && !level) setOver(Math.max(min, Math.min(max, d)));
      aim.current = true;
      setRemark('');
    } else if (!level && (event.key === 'PageUp' || event.key === 'PageDown')) {
      event.preventDefault();
      go(addMonths(at, (event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1)));
      aim.current = true;
    } else if (!level && event.key.length === 1 && /[\p{L}\d]/u.test(event.key)) {
      event.preventDefault();
      field.current!.focus({ preventScroll: true });
      write(event.key);
    }
  };

  useEffect(() => {
    const element = grid.current;
    if (!open || !element) return;
    let sum = 0;
    let lastTurn = 0;

    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      const now = event.timeStamp;
      if (now - lastTurn < 170) return;
      sum += event.deltaY;
      if (Math.abs(sum) < 36) return;
      const direction = Math.sign(sum);
      sum = 0;
      lastTurn = now;
      turn.current(direction);
    };

    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, [open]);

  const page1 =
    level === 2
      ? Math.floor(Math.floor(page / 12) / 12) * 144
      : level === 1
        ? Math.floor(page / 12) * 12
        : page;

  const long = level === 2 ? 144 : level === 1 ? 12 : 1;
  const can = (count: number) => (count < 0 ? firstOf(page1) > min : firstOf(page1 + long) <= max);

  const move = (count: number) => {
    if (can(count)) go(addMonths(at, count * long));
  };

  useIsoLayoutEffect(() => {
    turn.current = move;
  });

  const feelFor = (event: PointerEvent) => {
    const element = palm.current;
    if (!element) return;
    const rect = grid.current!.getBoundingClientRect();

    const d =
      event.pointerType === 'mouse' && !drag.current && event.clientY > rect.top + DOW ? under(event) : null;

    const on = d !== null && !shut(d) && !edge(d);

    if (d === null || !on) {
      element.removeAttribute('data-on');
      return;
    }

    const place = `${(rtl ? 6 - colOf(d, start) : colOf(d, start)) * cell + cell / 2}px ${(rowOf(d, start) - top) * ROW + ROW / 2}px`;

    if (!element.hasAttribute('data-on')) {
      element.style.transition = 'none';
      element.style.translate = place;
      void element.offsetWidth;
      element.style.transition = '';
      element.setAttribute('data-on', '');
    } else element.style.translate = place;
  };

  const under = (event: PointerEvent) => {
    const rect = grid.current!.getBoundingClientRect();

    const column = Math.max(
      0,
      Math.min(6, Math.floor((rtl ? rect.right - event.clientX : event.clientX - rect.left) / cell)),
    );

    return dayAt(
      top + Math.max(0, Math.min(5, Math.floor((event.clientY - rect.top - DOW) / ROW))),
      column,
      start,
    );
  };

  const down = (event: PointerEvent) => {
    quiet.current = false;
    if (level || event.button || drag.current) return;
    const day = under(event);
    const end = pair && anchor === null && (day === pair[0] || day === pair[1]);

    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      day,
      mode: end ? 'end' : '',
      fixed: end && range ? (day === pair[0] ? pair[1] : pair[0]) : day,
      t: event.timeStamp,
      v: 0,
      last: event.clientY,
    };
  };

  const track = (event: PointerEvent) => {
    const currentDrag = drag.current;

    if (!currentDrag || currentDrag.id !== event.pointerId) {
      if (anchor !== null && !level && event.pointerType === 'mouse') {
        const d = under(event);
        if (d !== over) setOver(d);
      }

      return;
    }

    if (!quiet.current) {
      if (Math.hypot(event.clientX - currentDrag.x, event.clientY - currentDrag.y) < 7) return;
      quiet.current = true;
      grid.current!.setPointerCapture(event.pointerId);

      if (!currentDrag.mode)
        currentDrag.mode = range && event.pointerType === 'mouse' && !shut(currentDrag.day) ? 'new' : 'roll';
      if (currentDrag.mode === 'roll') {
        setTurning(true);
        setSeen([top - 6, top + 11]);
      } else {
        setAnchor(null);
        setTyped(null);
        setRemark('');
      }
    }

    if (currentDrag.mode === 'roll') {
      currentDrag.v = (event.clientY - currentDrag.last) / Math.max(1, event.timeStamp - currentDrag.t);
      currentDrag.last = event.clientY;
      currentDrag.t = event.timeStamp;
      roll.current?.hold(Math.max(-6, Math.min(6, (event.clientY - currentDrag.y) / ROW)));
      return;
    }

    const d = under(event);

    if (!range) {
      if (!shut(d)) setPulled([d, d]);
      return;
    }

    setPulled(order(currentDrag.fixed, reach(currentDrag.fixed, d)));
  };

  const lift = (event: PointerEvent) => {
    const currentDrag = drag.current;
    if (!currentDrag || currentDrag.id !== event.pointerId) return;
    drag.current = null;
    if (!quiet.current) return;
    if (currentDrag.mode === 'roll') {
      roll.current?.letGo();
      const dy = event.clientY - currentDrag.y;

      const pages =
        event.type === 'pointercancel'
          ? 0
          : Math.abs(dy) > ROW * 1.5 || (Math.abs(currentDrag.v) > 0.4 && Math.abs(dy) > 16)
            ? -Math.sign(dy)
            : 0;

      if (pages && can(pages)) move(pages);
      else {
        const zero = dayAt(0, 0, start);

        roll.current?.go(
          { top, from: (shown?.[0] ?? 0) - zero, to: (shown?.[1] ?? 0) - zero, on: !!shown, cell },
          calm,
        );
      }

      return;
    }

    if (pulled && event.type !== 'pointercancel') {
      onPick(pulled);
      setAt(pulled[currentDrag.fixed === pulled[0] ? 1 : 0]);
      if (!range) land();
    }

    setPulled(null);
  };

  /* Months and years: from far away, a month is one of twelve small places. */
  const [way, setWay] = useState({ out: true, x: 50, y: 50 });

  const zoom = (to: 0 | 1 | 2, from = at) => {
    const up = to > level;
    const big = up ? to : level;

    const i =
      big === 2 ? ((Math.floor(monthOf(from) / 12) % 12) + 12) % 12 : ((monthOf(from) % 12) + 12) % 12;

    setWay({ out: up, x: ((i % 3) + 0.5) * 33.33, y: (Math.floor(i / 3) + 0.5) * 25 });
    setLevel(to);
    aim.current = true;
  };

  const year = Math.floor(page / 12);

  const cells =
    level === 0
      ? []
      : Array.from({ length: 12 }, (_, i) => {
          const month = page1 + i * SPAN[level];
          const d = firstOf(month);

          const mine =
            shown &&
            (level === 1 ? monthOf(shown[0]) === month : Math.floor(monthOf(shown[0]) / 12) === month / 12);

          return {
            m: month,
            i,
            text: level === 1 ? say(d, locale, { month: 'short' }) : say(d, locale, { year: 'numeric' }),
            name: say(d, locale, level === 1 ? { month: 'long', year: 'numeric' } : { year: 'numeric' }),
            off: firstOf(month + SPAN[level]) <= min || d > max,
            here: level === 1 ? page === month : year === month / 12,
            mine,
          };
        });

  const title =
    level === 2
      ? `${say(firstOf(page1), locale, { year: 'numeric' })} – ${say(firstOf(page1 + 132), locale, { year: 'numeric' })}`
      : say(firstOf(page), locale, level ? { year: 'numeric' } : { month: 'long', year: 'numeric' });

  const near = { out: { scale: 1.6, opacity: 0 }, in: { scale: 0.3, opacity: 0 } };
  const flow = calm || first ? { duration: 0 } : glide;
  const w = open ? wide : pill;
  const h = open ? tall : 44;
  const float = open || alive;
  const y = open ? Math.min(0, Math.max(8 - spot.y, box.vh - 8 - tall - spot.y)) : 0;

  const x = open
    ? spot.end
      ? Math.max(8 + wide, Math.min(spot.x + pill, box.vw - 8)) - spot.x - pill
      : Math.max(0, 8 - spot.x)
    : 0;

  const buttons = (quick ?? (range ? [] : [{ label: labels.today, pair: [today, today] as Pair }])).filter(
    (item): item is { label: string; pair: Pair } => !!item.pair && fits(item.pair),
  );

  const edge = (d: Day) => shown && (d === shown[0] || d === shown[1]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={root}
        className={'pkm-date' + (className ? ' ' + className : '')}
        data-full={full || undefined}
        data-rtl={rtl || undefined}
        data-off={disabled || undefined}
        style={{ width: full ? undefined : first ? undefined : pill }}
      >
        <span ref={size} className="pkm-date-size" aria-hidden="true">
          {text || empty}
        </span>
        <motion.div
          ref={card}
          className="pkm-date-card"
          data-open={open || undefined}
          initial={false}
          animate={{ width: first ? '100%' : w, height: h, '--_c': open ? 26 : 22, x, y }}
          transition={flow}
          onKeyDown={open ? keys : undefined}
          style={
            float
              ? {
                  position: 'fixed',
                  top: spot.y,
                  ...(spot.end ? { left: 'auto', right: box.vw - spot.x - pill } : { left: spot.x }),
                }
              : { position: 'absolute', top: 0, left: 0 }
          }
          {...(open ? { role: 'dialog', 'aria-label': empty } : {})}
        >
          <i className="pkm-date-mark">
            <Leaf
              day={leaf}
              text={leaf === null ? '' : sayNumber(dateOf(leaf), locale)}
              calm={calm || first}
            />
          </i>
          <span
            className="pkm-date-text"
            data-empty={!live || undefined}
            data-away={(open && typed !== null) || undefined}
            aria-hidden="true"
          >
            <Fit text={live || empty} />
          </span>
          {alive && (
            <>
              <button
                type="button"
                className="pkm-date-shut"
                tabIndex={-1}
                aria-hidden="true"
                onClick={() => hide()}
              />
              <input
                ref={field}
                className="pkm-date-field"
                data-typed={typed !== null || undefined}
                data-bad={(!!typed?.trim() && !!remark) || undefined}
                inert={!open}
                type="text"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="done"
                aria-label={range ? labels.typeRange : labels.type}
                aria-invalid={(!!typed?.trim() && !!remark) || undefined}
                value={typed ?? text}
                onChange={(event) => write(event.target.value)}
                onFocus={(event) => {
                  if (typed === null) event.target.select();
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    enter();
                  } else if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    aim.current = true;
                    setLevel(0);
                    setPoke((previous) => previous + 1);
                  }
                }}
              />
              <p data-item className="pkm-date-note" data-loud={!!remark || undefined}>
                <Written text={note} />
              </p>
              <div className="pkm-date-body" inert={!open} style={{ width: wide }}>
                <div data-item className="pkm-date-bar">
                  <button
                    type="button"
                    className="pkm-date-title"
                    disabled={level === 2}
                    aria-label={`${title}. ${level ? labels.years : labels.months}`}
                    onClick={() => zoom((level + 1) as 1 | 2)}
                  >
                    <Fit text={title} />
                  </button>
                  <button
                    type="button"
                    className="pkm-date-turn"
                    aria-label={labels.previous}
                    disabled={!can(-1)}
                    onClick={() => move(-1)}
                  >
                    <Ink shape="left" size={18} weight={1.6} />
                  </button>
                  <button
                    type="button"
                    className="pkm-date-turn"
                    aria-label={labels.next}
                    disabled={!can(1)}
                    onClick={() => move(1)}
                  >
                    <Ink shape="right" size={18} weight={1.6} />
                  </button>
                </div>
                <div
                  ref={grid}
                  data-item
                  className="pkm-date-days"
                  data-turning={turning || undefined}
                  data-pulling={!!pulled || undefined}
                  onPointerDown={down}
                  onPointerMove={(event) => {
                    track(event);
                    feelFor(event);
                  }}
                  onPointerUp={lift}
                  onPointerCancel={lift}
                  onPointerLeave={(event) => {
                    palm.current?.removeAttribute('data-on');
                    if (event.pointerType === 'mouse' && !drag.current) setOver(null);
                  }}
                  onClickCapture={(event) => {
                    if (quiet.current) {
                      quiet.current = false;
                      event.stopPropagation();
                      event.preventDefault();
                    }
                  }}
                >
                  <motion.div
                    className="pkm-date-near"
                    role="grid"
                    aria-label={title}
                    aria-multiselectable={range || undefined}
                    inert={level > 0}
                    initial={false}
                    animate={level ? near.in : { scale: 1, opacity: 1 }}
                    transition={{ ...flow, opacity: { duration: calm ? 0 : 0.2 } }}
                    style={{ transformOrigin: `${way.x}% ${way.y}%` }}
                  >
                    <div className="pkm-date-names" role="row">
                      {Array.from({ length: 7 }, (_, column) => (
                        <span
                          key={column}
                          role="columnheader"
                          aria-label={say(dayAt(0, column, start), locale, { weekday: 'long' })}
                        >
                          {say(dayAt(0, column, start), locale, { weekday: 'short' })}
                        </span>
                      ))}
                    </div>
                    <div className="pkm-date-view">
                      <i ref={palm} className="pkm-date-palm" />
                      <div
                        className="pkm-date-line"
                        data-on={!!shown || undefined}
                        data-loose={(loose && shown?.[0] !== shown?.[1]) || undefined}
                      >
                        <svg aria-hidden="true">
                          <path ref={wash} data-wash />
                          <path ref={line} pathLength={1} />
                        </svg>
                      </div>
                      <div ref={strip} className="pkm-date-strip" role="presentation">
                        {rows.map((row) => (
                          <div
                            key={row}
                            role="row"
                            className="pkm-date-week"
                            style={{ top: (row - base) * ROW }}
                          >
                            {Array.from({ length: 7 }, (_, column) => {
                              const d = dayAt(row, column, start);
                              const off = shut(d);
                              const mine = !!shown && d >= shown[0] && d <= shown[1];

                              return (
                                <button
                                  key={column}
                                  type="button"
                                  role="gridcell"
                                  data-day={d}
                                  tabIndex={d === at ? 0 : -1}
                                  data-far={monthOf(d) !== page || undefined}
                                  data-off={off || undefined}
                                  data-shut={(off && !outside(d)) || undefined}
                                  data-in={mine || undefined}
                                  data-edge={edge(d) || undefined}
                                  aria-selected={mine}
                                  aria-disabled={off || undefined}
                                  aria-current={d === today ? 'date' : undefined}
                                  aria-label={say(d, locale, {
                                    weekday: 'long',
                                    day: 'numeric',
                                    month: 'long',
                                    year: 'numeric',
                                  })}
                                  style={{ width: cell }}
                                  onClick={() => pick(d)}
                                >
                                  {sayNumber(dateOf(d), locale)}
                                </button>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                  <AnimatePresence initial={false} custom={way}>
                    {level > 0 && (
                      <motion.div
                        key={level}
                        className="pkm-date-far"
                        data-level={level}
                        role="group"
                        aria-label={title}
                        custom={way}
                        variants={{
                          from: (point: typeof way) => ({
                            ...(point.out ? near.out : near.in),
                            transformOrigin: `${point.x}% ${point.y}%`,
                          }),
                          here: { scale: 1, opacity: 1 },
                          gone: (point: typeof way) => ({
                            ...(point.out ? near.in : near.out),
                            transformOrigin: `${point.x}% ${point.y}%`,
                          }),
                        }}
                        initial="from"
                        animate="here"
                        exit="gone"
                        transition={{ ...flow, opacity: { duration: calm ? 0 : 0.2 } }}
                      >
                        {cells.map((item) => (
                          <button
                            key={item.i}
                            type="button"
                            data-cell
                            data-mine={item.mine || undefined}
                            tabIndex={item.here ? 0 : -1}
                            aria-label={item.name}
                            aria-current={item.here || undefined}
                            disabled={item.off}
                            onClick={() => {
                              const d = addMonths(at, item.m - (level === 1 ? page : year * 12));
                              go(d);
                              zoom((level - 1) as 0 | 1, Math.max(min, Math.min(max, d)));
                            }}
                          >
                            <Fit text={item.text} />
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <div ref={foot} className="pkm-date-foot">
                  {buttons.map((item) => (
                    <button
                      key={item.label}
                      data-item
                      type="button"
                      onClick={() => {
                        onPick(item.pair);
                        setAnchor(null);
                        setTyped(null);
                        setRemark('');
                        if (level) zoom(0, item.pair[0]);
                        go(item.pair[0]);
                        if (!range) land();
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                  <span />
                  {pair && (
                    <button
                      data-item
                      type="button"
                      onClick={() => {
                        onPick(null);
                        setAnchor(null);
                        setTyped(null);
                        setRemark('');
                        aim.current = true;
                      }}
                    >
                      {labels.clear}
                    </button>
                  )}
                  {range && (
                    <button data-item data-main type="button" onClick={() => hide()}>
                      {labels.done}
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
          <button
            ref={opener}
            type="button"
            className="pkm-date-open"
            inert={open}
            disabled={disabled}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-label={text ? `${label ? label + ': ' : ''}${text}` : empty}
            onClick={show}
          />
        </motion.div>
        {name &&
          (range ? (
            <>
              <input
                type="hidden"
                name={`${name}-from`}
                value={pair ? toText(pair[0]) : ''}
                disabled={disabled}
              />
              <input
                type="hidden"
                name={`${name}-to`}
                value={pair ? toText(pair[1]) : ''}
                disabled={disabled}
              />
            </>
          ) : (
            <input type="hidden" name={name} value={pair ? toText(pair[0]) : ''} disabled={disabled} />
          ))}
        <span className="pkm-sr" role="status">
          {open ? `${title}. ${note}` : ''}
        </span>
      </div>
    </MotionConfig>
  );
}

const pairOf = (dateRange: DateRange | null | undefined): Pair | null => {
  const a = fromText(dateRange?.from);
  const b = fromText(dateRange?.to);
  return a === null || b === null || a > b ? null : [a, b];
};

/**
 * A date. The button opens into a roll of weeks, and the pen draws a ring around the day. Or type it: "24
 * dec", "friday", "in 3 weeks".
 */
export function DatePicker({ value, defaultValue, onChange, presets, ...rest }: DatePickerProps) {
  const [mine, setMine] = useState(defaultValue ?? '');
  const d = fromText(value ?? mine);

  return (
    <Picker
      {...rest}
      range={false}
      pair={d === null ? null : [d, d]}
      quick={presets?.map((preset) => {
        const read = fromText(preset.value);
        return { label: preset.label, pair: read === null ? null : [read, read] };
      })}
      onPick={(pair) => {
        const text = pair ? toText(pair[0]) : '';
        setMine(text);
        onChange?.(text);
      }}
    />
  );
}

/** Two dates and the days between them, with one line around all of them. */
export function DateRangePicker({ value, defaultValue, onChange, presets, ...rest }: DateRangePickerProps) {
  const [mine, setMine] = useState<DateRange | null>(defaultValue ?? null);

  return (
    <Picker
      {...rest}
      range
      pair={pairOf(value === undefined ? mine : value)}
      quick={presets?.map((preset) => ({ label: preset.label, pair: pairOf(preset.value) }))}
      onPick={(pair) => {
        const item = pair && { from: toText(pair[0]), to: toText(pair[1]) };
        setMine(item);
        onChange?.(item);
      }}
    />
  );
}
