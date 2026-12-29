import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { feel, glide } from '../../foundation/springs';
import { Line, type Mode } from './line';
import { PAD, ROW, frame, jump, strip, type Option } from './place';
import './select.css';

export type SelectOption = Option;

const WORDS = {
  find: 'Find',
  nothing: (query: string) => `Nothing for “${query}”`,
  clear: 'Clear',
  of: 'of',
};

export type SelectWords = Partial<typeof WORDS>;

type Common = {
  options: (Option | string)[];
  /** What is chosen here. Shown until something is. */
  label: string;
  /** A field to type in, for long lists. */
  filter?: boolean;
  /** As wide as the place it is in. */
  full?: boolean;
  disabled?: boolean;
  /** Shows that something is wrong with it. */
  invalid?: boolean;
  /** For forms. */
  name?: string;
  required?: boolean;
  words?: SelectWords;
  className?: string;
};

export type SelectProps = Common & {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
};

export type MultiSelectProps = Common & {
  value?: string[];
  defaultValue?: string[];
  onChange?: (value: string[]) => void;
  /** How many can be chosen. */
  most?: number;
};

const Letters = ({ text, at }: { text: string; at?: number[] }) => {
  if (!at?.length) return <>{text}</>;
  const on = new Set(at);
  return <>{[...text].map((letter, i) => (on.has(i) ? <b key={i}>{letter}</b> : letter))}</>;
};

/**
 * The field is a window onto the list, one row high. It opens around the word that is chosen, which stays
 * where it is, and closes in on the next.
 */
export function Select({ value, defaultValue = '', onChange, ...rest }: SelectProps) {
  const [own, setOwn] = useState(defaultValue);
  const now = value ?? own;
  const chosen = useMemo(() => [now], [now]);

  return (
    <Picker
      {...rest}
      chosen={chosen}
      choose={([entry = '']) => {
        if (entry !== now) {
          setOwn(entry);
          onChange?.(entry);
        }
      }}
    />
  );
}

/** The same for more than one. Each word goes from its row up to the line, and back again. */
export function MultiSelect({ value, defaultValue = [], onChange, ...rest }: MultiSelectProps) {
  const [own, setOwn] = useState(defaultValue);

  return (
    <Picker
      {...rest}
      many
      chosen={value ?? own}
      choose={(texts) => {
        setOwn(texts);
        onChange?.(texts);
      }}
    />
  );
}

function Picker({
  options: given,
  label,
  filter,
  full,
  disabled,
  invalid,
  name,
  required,
  words,
  className,
  many,
  most = Infinity,
  chosen,
  choose,
}: Common & { many?: boolean; most?: number; chosen: string[]; choose: (next: string[]) => void }) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const all = useMemo(() => given.map((o) => (typeof o === 'string' ? { value: o, label: o } : o)), [given]);
  const picked = all.filter((option) => chosen.includes(option.value));
  const only = many ? undefined : picked[0];

  /** One of many, without a field: the window opens around the word. */
  const around = !many && !filter;

  const icons = all.some((option) => option.icon);
  const [open, setOpen] = useState(false);
  const [alive, setAlive] = useState(false);
  const [lit, setLit] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [lead, setLead] = useState(false);

  const { rows, tall } = useMemo(
    () => (alive ? strip(all, query, around && lead ? label : undefined) : { rows: [], tall: 0 }),
    [alive, all, query, around, lead, label],
  );

  const can = rows.filter((row) => row.option && !row.option.disabled);
  const mine = rows.find((row) => (only ? row.key === only.value : row.key === ' lead'));
  const light = rows.find((row) => row.key === lit);
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const size = useRef<HTMLSpanElement>(null);
  const timer = useRef(0);
  const wait = useRef(0);

  /* The surface: the field itself, on top of the page while it is open. */
  const [box, setBox] = useState({ w: 0, need: 0, vw: 0, vh: 0 });

  const [spot, setSpot] = useState({ x: 0, y: 0, end: false, rtl: false });
  const [view, setView] = useState({ h: 0, s: 0, t: 0 });
  const [seen, setSeen] = useState(0);
  const first = !box.w;

  useIsoLayoutEffect(() => {
    const visualViewport = window.visualViewport;

    const read = () =>
      setBox((previous) => {
        const item = {
          w: root.current!.offsetWidth,
          need: size.current!.offsetWidth,
          vw: document.documentElement.clientWidth,
          vh: visualViewport?.height ?? innerHeight,
        };

        return item.w === previous.w &&
          item.need === previous.need &&
          item.vw === previous.vw &&
          item.vh === previous.vh
          ? previous
          : item;
      });

    read();
    const resizeObserver = new ResizeObserver(read);
    resizeObserver.observe(root.current!);
    resizeObserver.observe(size.current!);
    addEventListener('resize', read);
    visualViewport?.addEventListener('resize', read);

    return () => {
      resizeObserver.disconnect();
      removeEventListener('resize', read);
      visualViewport?.removeEventListener('resize', read);
    };
  }, []);

  const wide = Math.max(box.w, Math.min(box.need, box.vw - 16));
  const top = around ? 0 : ROW + (many && filter ? ROW : 0);
  const foot = many ? ROW : 0;
  const room = Math.min(320, box.vh - 16 - top - foot);
  const below = Math.max(0, Math.min(tall || (query ? ROW + 8 : 0), room));

  const lift = Math.min(
    0,
    Math.max(8 - spot.y, box.vh - 8 - spot.y - top - foot - Math.min(room, strip(all, '').tall)),
  );

  /* Four things move together, on the same spring. That is why the chosen word doesn't. */
  const cardY = useMotionValue(0);

  const cardH = useMotionValue(ROW);
  const shift = useMotionValue(0);
  const been = useRef(false);
  const at = mine?.y ?? PAD;

  const go = useCallback(
    (motionValue: typeof cardY, to: number) => {
      if (calm) motionValue.jump(to);
      else animate(motionValue, to, glide);
    },
    [calm],
  );

  useIsoLayoutEffect(() => {
    if (!alive) {
      for (const motionValue of [cardY, shift]) motionValue.jump(0);
      cardH.jump(ROW);
      been.current = false;
      return;
    }

    const element = list.current!;
    const born = !been.current;
    been.current = true;

    if (open) {
      if (born) {
        element.scrollTop = view.s;

        if (around) {
          shift.jump(view.s - at);
        }
      }

      if (around) {
        go(shift, 0);
        go(cardY, view.t - spot.y);
        go(cardH, view.h);
      } else {
        go(cardY, lift);
        go(cardH, top + below + foot);
      }
    } else {
      go(cardY, 0);
      go(cardH, ROW);
      if (around) go(shift, element.scrollTop - at);
    }
  }, [alive, open, view, lift, top, below, foot]);

  const show = (letter = '') => {
    clearTimeout(timer.current);
    clearTimeout(wait.current);
    if (open || disabled) return;
    const rect = root.current!.getBoundingClientRect();
    const rtl = getComputedStyle(root.current!).direction === 'rtl';

    setSpot({
      x: rect.left,
      y: rect.top,
      rtl,
      end: rtl ? rect.right - wide >= 8 : rect.left + wide > box.vw - 8,
    });

    const none = around && !only;
    setLead(none);
    const item = strip(all, '', none ? label : undefined);

    const row = item.rows.find((candidate) =>
      none ? candidate.key === ' lead' : candidate.key === (only ?? picked[0])?.value,
    );

    if (around) {
      const entry = frame(item.tall, row?.y ?? PAD, rect.top, box.vh, 400);
      if (alive) entry.s = list.current!.scrollTop;
      setView(entry);
      setSeen(entry.s);
    } else {
      const h = Math.min(item.tall, room);
      const s = row ? Math.max(0, Math.min(item.tall - h, row.y - (h - ROW) / 2)) : 0;
      setView({ h, t: 0, s });
      setSeen(s);
    }

    const element = card.current!;

    if (element.showPopover && !element.matches(':popover-open')) {
      const had = document.activeElement === opener.current;
      element.setAttribute('popover', 'manual');
      element.showPopover();
      if (had) opener.current!.focus({ preventScroll: true });
    }

    setQuery(letter);
    setLit(only?.value ?? null);
    setAlive(true);
    setOpen(true);
    if (filter) requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  };

  const hide = useCallback(
    (back = true) => {
      clearTimeout(wait.current);
      setOpen(false);
      setLit(null);
      clearTimeout(timer.current);
      if (back && filter) opener.current?.focus({ preventScroll: true });

      timer.current = window.setTimeout(() => {
        const element = card.current;
        const on = document.activeElement;
        const inside = element?.contains(on);
        if (element?.matches(':popover-open')) element.hidePopover();
        element?.removeAttribute('popover');
        if (inside) (on as HTMLElement).focus({ preventScroll: true });
        setAlive(false);
        setQuery('');
      }, 520);
    },
    [filter],
  );

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(wait.current);
    },
    [],
  );

  const act = useRef({ hide, open });

  useEffect(() => {
    act.current = { hide, open };
  });

  useEffect(() => {
    if (!alive) return;

    const pin = (event: Event) => {
      if (event.target instanceof Node && card.current?.contains(event.target)) return;
      const rect = root.current!.getBoundingClientRect();

      setSpot((previous) =>
        previous.x === rect.left && previous.y === rect.top
          ? previous
          : { ...previous, x: rect.left, y: rect.top },
      );
    };

    const away = (event: Event) => {
      if (act.current.open && !card.current?.contains(event.target as Node)) act.current.hide(false);
    };

    addEventListener('scroll', pin, true);
    addEventListener('resize', pin);
    addEventListener('pointerdown', away, true);
    addEventListener('focusin', away);

    return () => {
      removeEventListener('scroll', pin, true);
      removeEventListener('resize', pin);
      removeEventListener('pointerdown', away, true);
      removeEventListener('focusin', away);
    };
  }, [alive]);

  /* Choosing. The line runs to the row and is a tick there, and then the window closes. */
  const [flick, setFlick] = useState(0);

  const [from, setFrom] = useState<Record<string, number>>({});

  const place = (value: string) => {
    const row = rows.find((candidate) => candidate.key === value);
    const element = list.current;

    if (!row || !element) return;
    const y = Math.max(top - 20, Math.min(top + below, top + row.y - element.scrollTop));
    setFrom((previous) => ({ ...previous, [value]: y }));
  };

  const take = (option: Option) => {
    if (option.disabled || !open) return;
    place(option.value);
    setLit(option.value);
    if (!chosen.includes(option.value)) setFlick((previous) => previous + 1);
    if (many) {
      if (chosen.includes(option.value)) choose(chosen.filter((value) => value !== option.value));
      else if (picked.length < most)
        choose(
          all
            .map((otherOption) => otherOption.value)
            .filter((value) => value === option.value || chosen.includes(value)),
        );

      return;
    }

    if (only) place(only.value);
    const same = option.value === only?.value;
    choose([option.value]);
    clearTimeout(wait.current);

    wait.current = window.setTimeout(
      () => act.current.hide(),
      same || calm ? 0 : (around ? 300 : 210) / feel().pace,
    );
  };

  const reveal = (key: string) => {
    const row = rows.find((candidate) => candidate.key === key);
    const element = list.current;
    if (!row || !element) return;
    const i = can.indexOf(row);
    const h = element.clientHeight;
    const a = i === 0 ? 0 : row.y - PAD;
    const b = i === can.length - 1 ? tall - h : row.y + row.h + PAD - h;

    if (a < element.scrollTop) element.scrollTo({ top: a, behavior: calm ? 'auto' : 'smooth' });
    else if (b > element.scrollTop) element.scrollTo({ top: b, behavior: calm ? 'auto' : 'smooth' });
  };

  const light1 = (key?: string) => {
    if (key === undefined) return;
    setLit(key);
    reveal(key);
  };

  const typed = useRef({ text: '', at: 0 });

  const letter = (value: string, now: number) => {
    const currentTyped = typed.current;
    currentTyped.text = now - currentTyped.at < 700 ? currentTyped.text + value : value;
    currentTyped.at = now;
    const here = all.findIndex((option) => option.value === (open ? lit : only?.value));

    const i = jump(
      all,
      currentTyped.text,
      Math.max(here, currentTyped.text.length > 1 || here >= 0 ? 0 : -1),
    );

    if (i < 0) return;
    if (open) light1(all[i].value);
    else choose([all[i].value]);
  };

  const keys = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing || disabled) return;
    const key = event.key;
    const plain = key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
    const inField = event.target === field.current;

    const eat = () => {
      event.preventDefault();
      event.stopPropagation();
    };

    if (!open) {
      if (
        key === 'ArrowDown' ||
        key === 'ArrowUp' ||
        key === 'Enter' ||
        (key === ' ' && event.timeStamp - typed.current.at > 700)
      ) {
        eat();
        show();
      } else if (many && key === 'Backspace' && picked.length) {
        eat();
        choose(chosen.filter((value) => value !== picked.at(-1)!.value));
      } else if (plain) {
        eat();

        if (filter) show(key);
        else if (!many) letter(key, event.timeStamp);
        else {
          show();
        }
      }

      return;
    }

    const i = can.findIndex((row) => row.key === lit);
    const count = can.length;

    const step = (d: number) => {
      eat();
      if (count) light1(can[i < 0 ? (d > 0 ? 0 : count - 1) : Math.max(0, Math.min(count - 1, i + d))].key);
    };

    if (key === 'ArrowDown') step(1);
    else if (key === 'ArrowUp') step(-1);
    else if (key === 'PageDown') step(6);
    else if (key === 'PageUp') step(-6);
    else if (key === 'Home' && !query) {
      eat();
      light1(can[0]?.key);
    } else if (key === 'End' && !query) {
      eat();
      light1(can.at(-1)?.key);
    } else if (key === 'Escape') {
      eat();

      if (query) {
        setQuery('');
        setLit(only?.value ?? null);
      } else hide();
    } else if (key === 'Tab') {
      if (event.shiftKey || !many) hide();
    } else if (key === 'Enter' || (key === ' ' && !inField && event.timeStamp - typed.current.at > 700)) {
      if (event.target !== field.current && event.target !== opener.current) return;
      eat();

      if (light?.option) take(light.option);
      else hide();
    } else if (plain && !inField) {
      eat();
      letter(key, event.timeStamp);
    }
  };

  /* Press, hold, let go on another row: the way it works in the menus of a computer. */
  const last = useRef('');

  const held = useRef<{ x: number; y: number; t: number } | null>(null);
  const takeOn = useRef<(value: string) => void>(() => {});

  useEffect(() => {
    takeOn.current = (value) => {
      const option = all.find((candidate) => candidate.value === value);
      if (option) take(option);
    };
  });

  useEffect(() => {
    const up = (event: PointerEvent) => {
      const currentHeld = held.current;
      held.current = null;

      if (
        !currentHeld ||
        (event.timeStamp - currentHeld.t < 300 &&
          Math.hypot(event.clientX - currentHeld.x, event.clientY - currentHeld.y) < 8)
      )
        return;

      const element = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>('[data-value]');

      if (element && card.current?.contains(element)) takeOn.current(element.dataset.value!);
    };

    addEventListener('pointerup', up);
    return () => removeEventListener('pointerup', up);
  }, []);

  const down = (event: React.PointerEvent) => {
    last.current = event.pointerType;
    if (event.pointerType !== 'mouse' || event.button || disabled) return;
    event.preventDefault();

    if (open) {
      hide();
      return;
    }

    opener.current!.focus({ preventScroll: true });
    held.current = { x: event.clientX, y: event.clientY, t: event.timeStamp };
    show();
  };

  const press = (event: React.MouseEvent) => {
    if (event.detail && last.current === 'mouse') return;
    if (open) hide();
    else show();
  };

  /* The line of words, when they are not the window itself. */
  const wideOf = useRef<HTMLSpanElement>(null);

  const [fits, setFits] = useState<{ x: number[]; n: number }>({ x: [], n: 0 });
  const sum = picked.map((option) => option.value).join('\n');
  const inner = (open ? wide : box.w) - 16 - 44;

  useIsoLayoutEffect(() => {
    if (around) return;

    const values = [...(wideOf.current?.children ?? [])].map(
      (element) => (element as HTMLElement).offsetWidth,
    );

    const otherValues: number[] = [];
    let a = 0;
    let n = 0;

    for (let i = 0; i < values.length; i++) {
      otherValues.push(a);
      a += values[i];
      const spare = i < values.length - 1 ? 40 : 0;
      if (n === i && (i === 0 || a + spare <= inner)) n = i + 1;
    }

    setFits((previous) =>
      previous.n === n && previous.x.join() === otherValues.join() ? previous : { x: otherValues, n },
    );
  }, [sum, inner, around]);

  const moreX = fits.n < picked.length ? (fits.x[fits.n] ?? 0) : 0;
  const way = spot.rtl ? -1 : 1;
  const [turn, setTurn] = useState(1);
  const [prev, setPrev] = useState(only?.value);

  if (prev !== only?.value) {
    setPrev(only?.value);

    setTurn(
      all.findIndex((option) => option.value === only?.value) >=
        all.findIndex((option) => option.value === prev)
        ? 1
        : -1,
    );
  }

  const quick = calm || first ? { duration: 0 } : glide;
  const float = open || alive;
  const base = around ? at : (alive ? seen : view.s) - top;
  const says = picked.map((option) => option.label).join(', ');

  const x = open
    ? spot.end
      ? spot.rtl
        ? 0
        : Math.max(8 + wide, Math.min(spot.x + box.w, box.vw - 8)) - spot.x - box.w
      : Math.max(8, Math.min(spot.x, box.vw - 8 - wide)) - spot.x
    : 0;

  /* One line of the pen: the arrow of the field runs under the word at the hand, and on into the tick. */

  const other = open && !!light?.option && (!around || light !== mine);

  const ink: Mode = other ? 'word' : !around ? 'none' : !open ? 'arrow' : only ? 'tick' : 'up';
  const inkRow = other ? light : around ? mine : light;
  const nearby = (y: number) => Math.abs(y - (open ? seen : base)) < 520;

  const longest = useMemo(
    () =>
      [...all]
        .sort(
          (a, b) =>
            Math.max(b.label.length, (b.hint?.length ?? 0) * 0.85) -
            Math.max(a.label.length, (a.hint?.length ?? 0) * 0.85),
        )
        .slice(0, 4),
    [all],
  );

  const [edge, setEdge] = useState('');

  const looks = () => {
    const element = list.current;
    if (!element) return;
    setSeen(element.scrollTop);

    setEdge(
      (element.scrollTop > 2 ? 'a' : '') +
        (element.scrollTop + element.clientHeight < element.scrollHeight - 2 ? 'b' : ''),
    );
  };

  useIsoLayoutEffect(looks, [alive, open, tall, below, view]);

  const face = (option: Option | undefined): ReactNode =>
    option ? (
      <>
        {icons && <i>{option.icon}</i>}
        <span>{option.label}</span>
      </>
    ) : (
      <span data-empty="">{label}</span>
    );

  const name1 = (key: string) => id + key.replace(/\s/g, '_');

  const combo = {
    role: 'combobox' as const,
    'aria-expanded': open,
    'aria-controls': id + 'l',
    'aria-activedescendant': open && light?.option ? name1(light.key) : undefined,
    'aria-invalid': invalid || undefined,
    'aria-required': required || undefined,
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={root}
        className={'pkm-pick' + (className ? ' ' + className : '')}
        data-full={full || undefined}
        data-many={many || undefined}
        data-icons={icons || undefined}
        data-off={disabled || undefined}
        data-bad={invalid || undefined}
        onPointerDownCapture={(event) => event.currentTarget.setAttribute('data-mouse', '')}
        onKeyDownCapture={(event) => event.currentTarget.removeAttribute('data-mouse')}
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
            event.currentTarget.removeAttribute('data-mouse');
        }}
        onKeyDown={keys}
        onKeyUp={(event) => {
          if (event.key === ' ' && event.target === opener.current) event.preventDefault();
        }}
      >
        <span ref={size} className="pkm-pick-size" aria-hidden="true">
          <span>{label}</span>
          {longest.map((option) => (
            <span key={option.value}>
              {option.label}
              {option.hint && <small>{option.hint}</small>}
            </span>
          ))}
        </span>
        {(name || required) && (
          <select
            className="pkm-pick-form"
            name={name}
            required={required}
            multiple={many}
            disabled={disabled}
            tabIndex={-1}
            aria-hidden="true"
            value={many ? chosen : (only?.value ?? '')}
            onFocus={() => opener.current?.focus()}
            onChange={(event) =>
              choose([...event.target.selectedOptions].map((element) => element.value).filter(Boolean))
            }
          >
            {!many && <option value="" />}
            {all.map((otherOption) => (
              <option key={otherOption.value} value={otherOption.value} disabled={otherOption.disabled}>
                {otherOption.label}
              </option>
            ))}
          </select>
        )}
        <motion.div
          ref={card}
          className="pkm-pick-card"
          data-open={open || undefined}
          initial={false}
          animate={{ width: first ? '100%' : open ? wide : box.w, x }}
          transition={quick}
          style={{
            y: cardY,
            height: cardH,
            ...(float
              ? {
                  position: 'fixed',
                  top: spot.y,
                  ...(spot.end ? { left: 'auto', right: box.vw - spot.x - box.w } : { left: spot.x }),
                }
              : { position: 'absolute', top: 0, left: 0 }),
          }}
        >
          <button
            ref={opener}
            type="button"
            className="pkm-pick-open"
            disabled={disabled}
            aria-label={says ? `${label}: ${says}` : label}
            aria-haspopup="listbox"
            {...(filter && open ? { tabIndex: -1 } : combo)}
            onPointerDown={down}
            onClick={press}
          />
          {around ? (
            !alive && (
              <span className="pkm-pick-line" aria-hidden="true">
                <AnimatePresence initial={false} custom={turn}>
                  <motion.span
                    key={only?.value ?? ''}
                    className="pkm-pick-face"
                    custom={turn}
                    variants={{ in: (d: number) => ({ y: d * ROW }), out: (d: number) => ({ y: -d * ROW }) }}
                    initial="in"
                    animate={{ y: 0 }}
                    exit="out"
                    transition={quick}
                  >
                    {face(only)}
                  </motion.span>
                </AnimatePresence>
              </span>
            )
          ) : (
            <span
              className="pkm-pick-line"
              data-dim={(filter && !many && open) || undefined}
              data-gone={(filter && !many && open && !!query) || undefined}
              aria-hidden="true"
            >
              <AnimatePresence initial={false}>
                {!picked.length && (
                  <motion.span
                    key=" none"
                    className="pkm-pick-face"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10, transition: { duration: 0.12 } }}
                    transition={quick}
                  >
                    {face(undefined)}
                  </motion.span>
                )}
                {picked.slice(0, many ? Math.max(1, fits.n) : 1).map((option, i, options) => (
                  <motion.span
                    key={option.value}
                    className="pkm-pick-face"
                    data-word=""
                    initial={{
                      x: 0,
                      y: from[option.value] ?? 12,
                      opacity: option.value in from ? 1 : 0,
                    }}
                    animate={{ x: way * (many ? (fits.x[i] ?? 0) : 0), y: 0, opacity: 1 }}
                    exit={{
                      x: 0,
                      y: from[option.value] ?? -12,
                      opacity: 0,
                      transition: {
                        ...glide,
                        opacity: { duration: 0.16, delay: option.value in from ? 0.1 : 0 },
                      },
                    }}
                    transition={quick}
                  >
                    {many ? (
                      <span>
                        {option.label}
                        {(i < options.length - 1 || options.length < picked.length) && ','}
                      </span>
                    ) : (
                      face(option)
                    )}
                  </motion.span>
                ))}
                {many && fits.n > 0 && picked.length > fits.n && (
                  <motion.span
                    key=" more"
                    className="pkm-pick-face pkm-pick-more"
                    initial={{ opacity: 0, x: way * moreX, y: 10 }}
                    animate={{ opacity: 1, x: way * moreX, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.1 } }}
                    transition={quick}
                  >
                    +<Figures value={picked.length - fits.n} size={15.5} weight={1.45} />
                  </motion.span>
                )}
              </AnimatePresence>
              {many && (
                <span ref={wideOf} className="pkm-pick-measure">
                  {picked.map((option) => (
                    <span key={option.value}>{option.label}, </span>
                  ))}
                </span>
              )}
            </span>
          )}
          {filter && alive && (
            <input
              ref={field}
              className="pkm-pick-field"
              type="text"
              {...combo}
              inert={!open}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-autocomplete="list"
              aria-label={`${labels.find}: ${label}`}
              placeholder={many ? labels.find : undefined}
              value={query}
              onChange={(event) => {
                const value = event.target.value;
                setQuery(value);

                setLit(
                  value.trim()
                    ? (strip(all, value).rows.find((row) => row.option && !row.option.disabled)?.key ?? null)
                    : (only?.value ?? null),
                );

                if (list.current) list.current.scrollTop = 0;
              }}
            />
          )}
          <motion.div className="pkm-pick-strip" style={{ y: shift, top }} data-alive={alive || undefined}>
            {alive && (
              <div
                ref={list}
                className="pkm-pick-list"
                id={id + 'l'}
                role="listbox"
                aria-label={label}
                aria-multiselectable={many || undefined}
                data-edge={(open && edge) || undefined}
                data-lit={(open && !!light) || undefined}
                style={{ height: around ? view.h : below }}
                onScroll={looks}
                onMouseDown={(event) => event.preventDefault()}
              >
                <div style={{ height: tall }} role="presentation">
                  <AnimatePresence initial={!calm}>
                    {rows.map((row) => {
                      const option = row.option;
                      const on = !!option && chosen.includes(option.value);
                      const stay = around && (option ? on : row.key === ' lead' && !only);
                      const fan = nearby(row.y) && !stay;
                      const away = { y: row.y + (fan ? (base - row.y) * 0.4 : 0), opacity: stay ? 1 : 0 };

                      return (
                        <motion.div
                          key={row.key}
                          data-row={row.key}
                          className="pkm-pick-row"
                          data-head={!option || undefined}
                          data-lead={row.key === ' lead' || undefined}
                          data-on={on || undefined}
                          data-lit={(open && row === light) || undefined}
                          data-value={option && !option.disabled ? option.value : undefined}
                          style={{ height: row.h }}
                          initial={away}
                          animate={open ? { y: row.y, opacity: 1 } : away}
                          exit={{ opacity: 0, y: row.y * 0.6, transition: { duration: 0.12 } }}
                          transition={
                            nearby(row.y)
                              ? {
                                  ...quick,
                                  opacity: { duration: calm ? 0 : open ? 0.2 : around ? 0.12 : 0.08 },
                                }
                              : { duration: 0 }
                          }
                          {...(option
                            ? {
                                id: name1(option.value),
                                role: 'option',
                                'aria-selected': on,
                                'aria-disabled':
                                  option.disabled || (many && !on && picked.length >= most) || undefined,
                                onPointerMove: (event: React.PointerEvent) => {
                                  if (
                                    event.pointerType === 'mouse' &&
                                    !option.disabled &&
                                    lit !== option.value
                                  )
                                    setLit(option.value);
                                },
                                onClick: () => take(option),
                              }
                            : { role: 'presentation' })}
                        >
                          {option?.icon && <i>{option.icon}</i>}
                          <span>{option ? <Letters text={option.label} at={row.at} /> : row.head}</span>
                          {option?.hint && <small>{option.hint}</small>}
                          {option && !around && (
                            <span className="pkm-pick-tick">
                              <Ink shape={on ? 'check' : null} size={18} weight={1.7} />
                            </span>
                          )}
                        </motion.div>
                      );
                    })}
                    {!!query.trim() && !rows.length && (
                      <motion.div
                        key=" nothing"
                        className="pkm-pick-row"
                        data-head=""
                        data-lead=""
                        role="presentation"
                        style={{ height: ROW }}
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 4 }}
                        exit={{ opacity: 0, transition: { duration: 0.08 } }}
                        transition={quick}
                      >
                        <span>{labels.nothing(query.trim())}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {/* After the rows: it measures the word it lies under. */}
                  <Line
                    key={around ? 'one' : 'many'}
                    mode={ink}
                    row={inkRow?.key ?? ''}
                    born={around ? 'arrow' : 'none'}
                    y={inkRow?.y ?? PAD}
                    high={inkRow?.h ?? ROW}
                    flick={flick}
                    calm={calm}
                    rtl={spot.rtl}
                  />
                </div>
              </div>
            )}
          </motion.div>
          {!(around && alive) && (
            <span className="pkm-pick-pen">
              <Ink shape={open && !around ? 'less' : 'more'} size={18} weight={1.6} />
            </span>
          )}
          {many && alive && (
            <motion.div
              className="pkm-pick-foot"
              initial={{ opacity: 0 }}
              animate={{ opacity: open ? 1 : 0, y: open ? top + below : ROW * 0.4 }}
              transition={{ ...quick, opacity: { duration: 0.15 } }}
              inert={!open}
            >
              <span aria-hidden="true">
                <Figures value={picked.length} size={14.5} weight={1.3} /> {labels.of}{' '}
                {Number.isFinite(most) ? most : all.length}
              </span>
              <button
                type="button"
                disabled={!picked.length}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  picked.forEach((option) => place(option.value));
                  choose([]);
                }}
              >
                {labels.clear}
              </button>
            </motion.div>
          )}
        </motion.div>
        {filter && (
          <span className="pkm-sr" role="status">
            {open && query.trim() && !rows.length ? labels.nothing(query.trim()) : ''}
          </span>
        )}
      </div>
    </MotionConfig>
  );
}
