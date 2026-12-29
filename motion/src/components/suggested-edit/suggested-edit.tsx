import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useInsertionEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { MotionConfig, motion } from 'motion/react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { Fit, Written } from '../../foundation/written';
import { glide } from '../../foundation/springs';
import { compare, compose, tokens, type Compared, type Hunk, type Token } from './compare';
import { createPen, rowsOf, type Spot, type Stroke } from '../../foundation/pen';
import { travel } from '../../foundation/point';
import './suggested-edit.css';

export type EditRequest = {
  /** What the person asked for. */
  ask: string;
  /** The words to change: the selected ones, or all of them. */
  text: string;
  /** What stands around them. Don't send it back. */
  before: string;
  after: string;
  signal: AbortSignal;
};

export type EditAsk = {
  id: string;
  label: string;
  /** What to send, if it is more than the label. */
  ask?: string;
  /** What to say while it is at work. */
  doing?: string;
};

export type SuggestedEditProps = {
  value?: string;
  defaultValue?: string;
  /** The person typed, kept an edit, or took one back. */
  onChange?: (text: string) => void;
  /** Gives the new words, all at once or as they are written. */
  suggest: (request: EditRequest) => Promise<string> | AsyncIterable<string>;
  asks?: EditAsk[];
  label?: string;
  placeholder?: string;
  askPlaceholder?: string;
};

type Job = {
  n: number;
  old: Token[];
  pre: Token[];
  post: Token[];
  before: string;
  after: string;
  doing: string;
  ask: string;
  got: Compared;
  done: boolean;
};

const ASKS: EditAsk[] = [
  { id: 'short', label: 'Shorter', ask: 'Make it shorter', doing: 'Making it shorter' },
  { id: 'warm', label: 'Friendlier', ask: 'Make it friendlier', doing: 'Making it friendlier' },
  { id: 'fix', label: 'Fix mistakes', ask: 'Fix spelling and grammar', doing: 'Fixing mistakes' },
];

const said = (list: Token[]) =>
  list
    .map((token) => (token.w === '\n' ? ' ' : token.w))
    .join(' ')
    .replace(/ +/g, ' ')
    .trim();

const EASE = 'cubic-bezier(.3, .85, .25, 1)';

/** Text that an AI can edit in front of you, one change at a time, and you have the last word on each. */
export function SuggestedEdit({
  value,
  defaultValue = '',
  onChange,
  suggest,
  asks = ASKS,
  label = 'Text',
  placeholder = 'Write something',
  askPlaceholder = 'Say what to change',
}: SuggestedEditProps) {
  const [own, setOwn] = useState(defaultValue);
  const text = value ?? own;
  const [job, setJob] = useState<Job | null>(null);
  const [phase, setPhase] = useState<'write' | 'busy' | 'review'>('write');
  const [front, setFront] = useState(0);
  const [striking, setStriking] = useState(false);
  const [back, setBack] = useState<Record<string, true>>({});
  const [before, setBefore] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [near, setNear] = useState<string | null>(null);
  const [ask, setAsk] = useState('');
  const [word, setWord] = useState<{ text: string; bad?: boolean } | null>(null);
  const [undo, setUndo] = useState<{ from: string; to: string } | null>(null);
  const [range, setRange] = useState<[number, number] | null>(null);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState(false);
  const [room, setRoom] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const air = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const pen = useRef<ReturnType<typeof createPen>>(null);
  const ctrl = useRef<AbortController | null>(null);
  const count = useRef(0);
  const latest = useRef({ ask: '', doing: '' });
  const alive = useRef(true);
  const id = useId();
  const calm = useRef(false);

  const write = (letters: string) => {
    setOwn(letters);
    onChange?.(letters);
  };

  /* The chosen words, always whole ones. */
  const scope = useMemo(() => {
    if (!range || job) return null;
    let [a, b] = range;
    if (a >= b || b > text.length) return null;
    while (a < b && /\s/.test(text[a])) a++;
    while (b > a && /\s/.test(text[b - 1])) b--;
    if (a >= b) return null;
    while (a > 0 && /\S/.test(text[a - 1])) a--;
    while (b < text.length && /\S/.test(text[b])) b++;
    return a === 0 && b === text.trimEnd().length ? null : ([a, b] as const);
  }, [range, text, job]);

  const cutUp = useMemo(() => {
    if (job) return job;
    const [a, b] = scope ?? [0, text.length];
    const old = tokens(text.slice(a, b));

    return {
      pre: tokens(text.slice(0, a)),
      old,
      post: tokens(text.slice(b)),
      got: { hunks: old.length ? [{ id: 's0', same: true, at: 0, old, now: old }] : [], read: 0 } as Compared,
    };
  }, [job, scope, text]);

  const hunks = cutUp.got.hunks;
  const changes = useMemo(() => (job ? hunks.filter((hunk) => !hunk.same) : []), [job, hunks]);
  const order = new Map(changes.map((change, i) => [change.id, i]));
  const isNew = (hunk: Hunk) => !leaving && !before && order.get(hunk.id)! < front && !back[hunk.id];
  const kept = changes.filter((change) => !back[change.id]).length;
  const busy = phase === 'busy';
  const review = phase === 'review';
  const arrived = !!job && (job.done || changes.length > 0 || job.got.read > 1);

  /* The pen goes from change to change: strike, then turn. It hurries when a lot is waiting. */
  useEffect(() => {
    if (!busy || front >= changes.length) {
      if (busy && job?.done) {
        setPhase('review');
      }

      return;
    }

    if (calm.current) {
      setFront(changes.length);
      return;
    }

    const pace = Math.max(0.28, Math.min(1, 5 / (changes.length - front)));

    if (striking) {
      const timer = setTimeout(() => {
        setStriking(false);
        setFront(front + 1);
      }, 200 * pace);

      return () => clearTimeout(timer);
    }

    const next = changes[front];

    const t = setTimeout(
      () => (next.old.length ? setStriking(true) : setFront(front + 1)),
      (front ? 130 : 40) * pace,
    );

    return () => clearTimeout(t);
  }, [busy, front, changes, striking, job?.done]);

  useEffect(() => {
    if (phase === 'review' && !changes.length) {
      finish();
      setWord({ text: 'Nothing to change here' });
    }
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!word) return;
    const timer = setTimeout(() => setWord(null), word.bad ? 9000 : 3000);
    return () => clearTimeout(timer);
  }, [word]);

  useEffect(() => {
    alive.current = true;
    calm.current = matchMedia('(prefers-reduced-motion: reduce)').matches;

    return () => {
      alive.current = false;
      ctrl.current?.abort();
    };
  }, []);

  useEffect(() => {
    const look = () => {
      const element = area.current;

      if (element)
        setChosen(
          document.activeElement === element &&
            /\S/.test(element.value.slice(element.selectionStart, element.selectionEnd)) &&
            element.selectionEnd - element.selectionStart < element.value.trim().length,
        );
    };

    document.addEventListener('selectionchange', look);
    return () => document.removeEventListener('selectionchange', look);
  }, []);

  useEffect(() => {
    if (!leaving) return;

    const timer = setTimeout(
      () => {
        setLeaving(false);
        setJob(null);
      },
      calm.current ? 0 : 520,
    );

    return () => clearTimeout(timer);
  }, [leaving]);

  useEffect(() => {
    if (
      job &&
      !leaving &&
      job.before + job.old.map((token) => token.w + token.s).join('') + job.after !== text
    ) {
      ctrl.current?.abort();
      count.current++;
      finish();
    }
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  function finish() {
    setPhase('write');
    setJob(null);
    setFront(0);
    setStriking(false);
    setBack({});
    setBefore(false);
    setNear(null);
    setLeaving(false);
  }

  async function run(what: string, doing: string) {
    if (!what.trim() || !text.trim()) return;
    const turn = ++count.current;
    const controller = new AbortController();
    ctrl.current = controller;
    latest.current = { ask: what, doing };
    const [a, b] = job ? [job.before.length, text.length - job.after.length] : (scope ?? [0, text.length]);
    const mine = text.slice(a, b);
    const old = tokens(mine);

    const first: Job = {
      n: turn,
      old,
      pre: tokens(text.slice(0, a)),
      post: tokens(text.slice(b)),
      before: text.slice(0, a),
      after: text.slice(b),
      doing,
      ask: what,
      got: { hunks: [{ id: 's0', same: true, at: 0, old, now: old }], read: 0 },
      done: false,
    };

    setOpen(false);
    setWord(null);
    setUndo(null);
    setBack({});
    setBefore(false);
    setNear(null);
    setFront(0);
    setStriking(false);
    setLeaving(false);
    setJob(first);
    setPhase('busy');
    let full = '';
    let due = 0;
    const live = () => alive.current && count.current === turn;

    const show = (done: boolean) => {
      cancelAnimationFrame(due);
      due = 0;

      if (live())
        setJob((previous) =>
          previous
            ? {
                ...previous,
                got: compare(old, tokens(done ? full.trim() : full.replace(/\S+$/, '').trimStart()), done),
                done,
              }
            : previous,
        );
    }; // the last word may not be whole yet

    controller.signal.addEventListener('abort', () => {
      if (live()) setJob((previous) => (previous ? { ...previous, done: true } : previous));
      count.current += live() ? 1 : 0;
      cancelAnimationFrame(due);
    });

    try {
      const r = suggest({
        ask: what,
        text: mine,
        before: first.before,
        after: first.after,
        signal: controller.signal,
      });

      if (Symbol.asyncIterator in r) {
        for await (const bit of r) {
          if (!live()) return;
          full += bit;
          due ||= requestAnimationFrame(() => show(false));
        }
      } else full = await r;

      if (!live()) return;
      if (!full.trim()) throw new Error('Nothing came back. Your text is as it was.');
      setAsk('');
      show(true);
    } catch (reason) {
      cancelAnimationFrame(due);
      if (!live()) return;
      finish();

      setWord({
        text:
          reason instanceof Error && reason.message
            ? reason.message
            : 'That didn’t work. Your text is as it was.',
        bad: true,
      });
    }
  }

  const stop = () => {
    ctrl.current?.abort();
    if (!changes.length) finish();
  };

  const keep = () => {
    if (!job) return;
    const next = job.before + compose(hunks, (hunk) => !hunk.same && !back[hunk.id]) + job.after;

    if (next !== text) {
      setUndo({ from: next, to: text });
      write(next);
    }

    setRange(null);
    finish();
  };

  const drop = () => {
    setPhase('write');
    setBefore(false);
    setLeaving(true);
  };

  const again = () => {
    const { ask: letters, doing } = latest.current;
    void run(letters, doing);
  };

  const takeBack = () => {
    if (!undo) return;
    write(undo.to);
    setUndo(null);
  };

  useEffect(() => {
    if (undo && undo.from !== text) setUndo(null);
  }, [text, undo]);

  const flip = (hunk: Hunk) => {
    if (before) setBefore(false);

    setBack((previous) => {
      const { [hunk.id]: had, ...rest } = previous;
      return had ? rest : { ...rest, [hunk.id]: true };
    });

    requestAnimationFrame(() => pen.current?.pluck(hunk.id));
  };

  /* Every word knows where it was, so it can walk to where it is now. */
  const was = useRef(new Map<string, { x: number; y: number; w: string }>());

  const going = useRef(new Map<string, { el: HTMLElement; a: Animation }>());
  const shown = useRef(false);
  const strokes = useRef<(at: Map<string, { x: number; y: number }>) => Stroke[]>(() => []);

  /* Home is the middle of the point. */
  const home = useCallback((): Spot => {
    const rect = main.current!.getBoundingClientRect();
    const box = page.current!.getBoundingClientRect();
    const left = css(page.current!).direction === 'rtl';
    return { x: (left ? rect.left + 24 : rect.right - 24) - box.left, y: rect.bottom - 24 - box.top };
  }, []);

  const nibAt = useRef<(list: Stroke[]) => Spot | string | null>(() => null);
  const measured = !!job || !!scope;

  const lay = useCallback(
    (jump: boolean) => {
      /* The words stay ordinary text, so that they lie exactly on the text you typed. */
      const box = words.current!;

      page.current!.style.height = `${box.offsetHeight}px`;
      const now = new Map<string, { x: number; y: number; w: string }>();
      const list = [...box.querySelectorAll<HTMLElement>('[data-k]')];
      const style = css(box);
      const off = new Map<string, [number, number]>();

      going.current.forEach(({ el: element, a: animation }, otherKey) => {
        if (animation.playState !== 'running' || !element.isConnected) {
          going.current.delete(otherKey);
          return;
        }

        const otherStyle = css(element);
        off.set(otherKey, [parseFloat(otherStyle.left) || 0, parseFloat(otherStyle.top) || 0]);
      });

      for (const element of list) {
        const otherKey = element.dataset.k!;
        const [x, y] = off.get(otherKey) ?? [0, 0];
        now.set(otherKey, { x: element.offsetLeft - x, y: element.offsetTop - y, w: element.textContent! });
      }

      const copy = (
        otherBox: { x: number; y: number; w: string },
        frames: Keyframe[],
        timing: KeyframeAnimationOptions,
      ) => {
        const element = document.createElement('span');
        element.textContent = otherBox.w;
        element.style.cssText = `left:${otherBox.x}px;top:${otherBox.y}px;font:${style.font};letter-spacing:${style.letterSpacing};line-height:normal`;
        air.current!.append(element);
        const animation = element.animate(frames, { fill: 'both', ...timing });
        animation.onfinish = animation.oncancel = () => element.remove();
      };

      if (shown.current && measured && !jump && !calm.current) {
        const place = new Map(now);

        if (going.current.size)
          off.forEach((_, otherKey) => {
            if (!now.has(otherKey)) going.current.delete(otherKey);
          });

        for (const element of list) {
          const otherKey = element.dataset.k!;
          const otherBox = place.get(otherKey)!;
          const nextBox = was.current.get(otherKey);
          if (otherKey[0] === 'l') continue;
          if (!nextBox) {
            if (air.current!.childElementCount < 120) {
              copy(
                otherBox,
                [
                  { transform: 'scaleY(0)', opacity: 0.2 },
                  { transform: 'scaleY(1.08)', opacity: 1, offset: 0.7 },
                  { transform: 'none', opacity: 1 },
                ],
                { duration: 300, delay: 70, easing: 'ease-out' },
              );

              element.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 368 });
            }

            continue;
          }

          const [x, y] = off.get(otherKey) ?? [0, 0];
          const dx = nextBox.x - otherBox.x;
          const dy = nextBox.y - otherBox.y;
          if (Math.abs(dx) + Math.abs(dy) < 0.5) continue;
          const from = { left: `${dx + x}px`, top: `${dy + y}px` };
          const to = { left: '0px', top: '0px' };
          const rows = Math.abs(dy) > 8;
          going.current.get(otherKey)?.a.cancel();

          const animation = element.animate(
            rows
              ? [
                  { ...from, opacity: 1 },
                  { opacity: 0, offset: 0.3 },
                  { opacity: 0, offset: 0.5 },
                  { ...to, opacity: 1 },
                ]
              : [from, to],
            { duration: rows ? 480 : 400, easing: EASE },
          );

          going.current.set(otherKey, { el: element, a: animation });
        }

        was.current.forEach((otherBox, otherKey) => {
          if (!now.has(otherKey) && otherKey[0] !== 'l' && air.current!.childElementCount < 120)
            copy(
              otherBox,
              [
                { transform: 'none', opacity: 1, transformOrigin: '50% 56%' },
                { transform: 'scaleY(.04) translateY(4px)', opacity: 0.5, transformOrigin: '50% 56%' },
              ],
              { duration: 130, easing: 'ease-in' },
            );
        });
      }

      was.current = now;
      shown.current = measured;
      const list2 = strokes.current(now);
      pen.current?.set(list2, { rtl: style.direction === 'rtl', jump, home, nib: nibAt.current(list2) });
    },
    [measured, home],
  );

  useInsertionEffect(() => {
    strokes.current = (at) => {
      const box = words.current!;
      const list: Stroke[] = [];

      const rows = (els: Iterable<HTMLElement>, strike = false) =>
        rowsOf(
          els,
          box,
          (element) => (strike ? 0.56 : element.dataset.k![0] === 'l' ? 0.83 : 0.95),
          (element) => at.get(element.dataset.k!),
        );

      if (!job && scope)
        list.push({ id: 'scope', look: 'scope', rows: rows(box.querySelectorAll<HTMLElement>('[data-in]')) });
      if (busy && !leaving) {
        const from = arrived ? Math.min(job!.got.read, changes[front]?.at ?? Infinity) : 0;

        const unread = [...box.querySelectorAll<HTMLElement>('[data-at]')].filter(
          (element) => +element.dataset.at! >= from,
        );

        if (unread.length && !(job!.done && !changes.length))
          list.push({ id: 'scope', look: 'wait', rows: rows(unread) });
      }

      if (!leaving)
        for (const change of changes) {
          const i = order.get(change.id)!;
          if (i > front || (i === front && !striking)) continue;
          const element = box.querySelector(`[data-h="${change.id}"]`);
          if (!element) continue;
          const strike = i === front;
          const lines = rows(element.querySelectorAll<HTMLElement>('[data-k]'), strike);
          const fresh = isNew(change);
          const empty = !(strike || !fresh ? change.old : change.now).some((token) => token.w !== '\n');

          if (lines.length)
            list.push({
              id: change.id,
              look: strike ? 'strike' : empty ? 'loop' : fresh ? 'under' : 'soft',
              rows: lines,
            });
        }

      return list;
    };

    nibAt.current = (list) => {
      if (!busy || leaving) return !job && scope && open ? 'scope' : null;
      if (striking && changes[front]) return changes[front].id;
      const wait = list.find((stroke) => stroke.look === 'wait')?.rows;
      const rtl = css(page.current!).direction === 'rtl';

      return wait?.length
        ? { x: rtl ? wait[0].b + 3 : wait[0].a - 3, y: wait[0].y }
        : (changes[front - 1]?.id ?? null);
    };
  });

  useIsoLayoutEffect(() => {
    pen.current = createPen(svg.current!, 'pkm-mark-pen');
    return () => pen.current?.end();
  }, []);

  const first = useRef(true);

  useIsoLayoutEffect(() => {
    lay(first.current || !shown.current);
    first.current = false;
  }, [job, hunks, front, striking, back, before, leaving, scope, phase, text, open, lay]);

  useEffect(() => {
    let w = page.current!.clientWidth;

    const resizeObserver = new ResizeObserver(() => {
      if (!page.current) return;
      const next = page.current.clientWidth;

      if (next !== w || page.current!.style.height !== `${words.current!.offsetHeight}px`) {
        w = next;
        lay(true);
      }

      setRoom(foot.current!.clientWidth);
    });

    resizeObserver.observe(page.current!);
    resizeObserver.observe(words.current!);

    /* another width, or another font */
    void document.fonts?.ready.then(() => alive.current && lay(true));

    return () => resizeObserver.disconnect();
  }, [lay]);

  const say = (hunk: Hunk): string => {
    const option = said(hunk.old);
    const name = said(hunk.now);

    return !back[hunk.id]
      ? option
        ? name
          ? `Was “${option}”`
          : `Took out “${option}”`
        : 'New'
      : name
        ? option
          ? `Instead of “${name}”`
          : `Left out “${name}”`
        : `Kept “${option}”`;
  };

  const pointed = review && !before ? changes.find((change) => change.id === near) : undefined;

  const status = before
    ? 'This is how it was'
    : pointed
      ? say(pointed)
      : kept === changes.length
        ? kept === 1
          ? '1 change, tap to undo'
          : `${kept} changes, tap to undo`
        : `${kept} of ${changes.length} changes`;

  /* One surface: a point, a point with a few words next to it, or open. */
  const mode = busy
    ? 'line'
    : review
      ? 'review'
      : word
        ? 'line'
        : open
          ? 'ask'
          : scope || chosen || undo
            ? 'line'
            : 'point';

  const short = busy
    ? job!.doing
    : (word?.text ?? (scope || chosen ? 'Change these words' : undo ? 'Undo' : ''));

  const undoing = short === 'Undo';
  const [line, setLine] = useState(short);
  if (short && short !== line) setLine(short);
  const big = mode === 'ask' || mode === 'review';

  const mainWords = review
    ? kept === 0
      ? 'Leave it'
      : kept === changes.length
        ? 'Keep'
        : `Keep ${kept}`
    : '';

  const canAsk = !!ask.trim() && !!text.trim();
  const turned = useRef(0);

  useEffect(() => {
    if (phase === 'review') turned.current = performance.now();
  }, [phase]); // a press meant for Stop must not land on Keep

  const show = (keys: boolean) => {
    if (!text.trim()) return;
    setWord(null);
    setOpen(true);

    if (keys || matchMedia('(pointer: fine)').matches)
      requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  };

  const shut = () => {
    setOpen(false);
    setRange(null);
    main.current?.focus({ preventScroll: true });
  };

  const press = (keys = false) => {
    if (busy) stop();
    else if (review) {
      if (performance.now() - turned.current > 450) keep();
    } else if (word?.bad) again();
    else if (!open) show(keys);
    else if (canAsk) void run(ask, 'Rewriting');
    else shut();
  };

  useEffect(() => {
    if (!open || ask.trim()) return;

    const away = (event: PointerEvent) => {
      if (!foot.current?.contains(event.target as Node)) {
        setOpen(false);
        if (!root.current?.contains(event.target as Node)) setRange(null);
      }
    };

    addEventListener('pointerdown', away);
    return () => removeEventListener('pointerdown', away);
  }, [open, ask]);

  const pick = (editAsk: EditAsk) => {
    main.current?.focus({ preventScroll: true });
    void run(editAsk.ask ?? editAsk.label, editAsk.doing ?? editAsk.label);
  };

  const key = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape' && word && phase === 'write') {
      event.preventDefault();
      event.stopPropagation();
      setWord(null);
    } else if (event.key === 'Escape' && open && phase === 'write') {
      event.preventDefault();
      event.stopPropagation();
      shut();
    } else if (event.key === 'Escape' && phase !== 'write') {
      event.preventDefault();
      event.stopPropagation();

      if (busy) stop();
      else {
        main.current?.focus({ preventScroll: true });
        drop();
      }
    } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && review) {
      event.preventDefault();
      main.current?.focus({ preventScroll: true });
      keep();
    }
  };

  const plain = (list: Token[], key: string, more: Record<string, unknown> = {}, from = 0): ReactNode =>
    list.map((token, i) => (
      <Fragment key={key + (from + i)}>
        {token.w === '\n'
          ? '\n'
          : pieces(token.w).map((part, index) => (
              <span
                key={index}
                className="pkm-mark-w"
                data-k={`${key}${from + i}.${index}`}
                data-at={key === 'o' ? from + i : undefined}
                {...more}
              >
                {part}
              </span>
            ))}
        {i < list.length - 1 || !more.last ? token.s : ''}
      </Fragment>
    ));

  return (
    <MotionConfig reducedMotion="user">
      <div ref={root} className="pkm-mark" data-phase={phase} onKeyDown={key}>
        <div ref={page} className="pkm-mark-page" data-words={measured || undefined}>
          <div
            ref={words}
            className="pkm-mark-words"
            aria-hidden={!job || leaving || undefined}
            data-scoped={(measured && (cutUp.pre.length > 0 || cutUp.post.length > 0)) || undefined}
          >
            {plain(cutUp.pre, 'p', { 'data-soft': '' })}
            {hunks.map((hunk) => {
              const next = hunks[hunks.indexOf(hunk) + 1];
              const after = next && (isNew(next) ? next.now : next.old)[0]?.w;

              if (hunk.same)
                return (
                  <Fragment key={hunk.id}>
                    {plain(hunk.old, 'o', { 'data-in': '' }, hunk.at)}
                    {after && after !== '\n' && !hunk.old.at(-1)!.s && !/^\n?$/.test(hunk.old.at(-1)!.w)
                      ? ' '
                      : ''}
                  </Fragment>
                );

              const fresh = isNew(hunk);
              const list = fresh ? hunk.now : hunk.old;
              const end = (fresh ? hunk.now : hunk.old).at(-1)?.s;
              const empty = !list.length;
              const can = review && !leaving;

              const gap = !next
                ? (job?.old.at(-1)?.s ?? '')
                : end || (list.at(-1)?.w === '\n' || after === '\n' ? '' : ' ');

              return (
                <Fragment key={hunk.id}>
                  <span
                    className="pkm-mark-change"
                    data-h={hunk.id}
                    data-back={(can && !!back[hunk.id]) || undefined}
                    {...(can
                      ? ({
                          role: 'button',
                          tabIndex: before ? -1 : 0,
                          'aria-pressed': !back[hunk.id],
                          'aria-label': `${say(hunk)}${list.length ? `, now “${said(list)}”` : ''}`,
                          onClick: () => flip(hunk),
                          onPointerEnter: (event) => event.pointerType === 'mouse' && setNear(hunk.id),
                          onPointerLeave: () => setNear(null),
                          onFocus: () => setNear(hunk.id),
                          onBlur: () => setNear(null),
                          onKeyDown: (event: KeyboardEvent) => {
                            if (
                              event.key === ' ' ||
                              (event.key === 'Enter' && !event.metaKey && !event.ctrlKey)
                            ) {
                              event.preventDefault();
                              flip(hunk);
                            }
                          },
                        } as React.HTMLAttributes<HTMLSpanElement>)
                      : {})}
                  >
                    {empty ? (
                      order.get(hunk.id)! < front || !hunk.old.length ? (
                        <span
                          className="pkm-mark-slot"
                          data-k={'l' + hunk.id}
                          data-empty={order.get(hunk.id)! >= front || leaving || before || undefined}
                        >
                          {'\u200b'}
                        </span>
                      ) : null
                    ) : (
                      plain(
                        list,
                        fresh ? `n${hunk.id}-` : 'o',
                        { last: '1', 'data-in': '' },
                        fresh ? 0 : hunk.at,
                      )
                    )}
                  </span>
                  {empty ? '' : gap}
                </Fragment>
              );
            })}
            {plain(cutUp.post, 'q', { 'data-soft': '' })}
            {'\u200b'}
          </div>
          <textarea
            ref={area}
            className="pkm-mark-area"
            aria-label={label}
            placeholder={placeholder}
            value={text}
            inert={phase !== 'write'}
            spellCheck={phase === 'write'}
            onChange={(event) => {
              write(event.target.value);
              setRange(null);
              if (word) setWord(null);
              if (leaving) finish();
            }}
            onFocus={() => {
              setRange(null);
              setOpen(false);
            }}
            onBlur={(event) => {
              setChosen(false);
              setRange([event.target.selectionStart, event.target.selectionEnd]);
            }}
            onPointerDown={() => {
              setRange(null);
              setWord(null);
            }}
          />
          <svg ref={svg} className="pkm-mark-pens" aria-hidden="true" />
          <div ref={air} className="pkm-mark-air" aria-hidden="true" />
        </div>
        <motion.div
          ref={foot}
          className="pkm-mark-foot"
          initial={false}
          animate={{ height: big ? 108 : 48 }}
          transition={glide}
        >
          <Blob mode={mode} room={room} bad={!!word?.bad && mode === 'line'} late={review}>
            <Layer on={mode === 'line'} late={0} className="pkm-mark-line" text={line} wide={room}>
              <button
                type="button"
                data-i
                className="pkm-mark-short"
                data-press={(!busy && !word) || undefined}
                tabIndex={undoing ? 0 : -1}
                aria-label={line}
                onClick={() => {
                  if (busy || word) return;
                  if (undoing) {
                    main.current?.focus({ preventScroll: true });
                    takeBack();
                  } else show(false);
                }}
              >
                {undoing && <Ink shape="back" size={18} weight={1.6} />}
                <Fit text={line} />
              </button>
            </Layer>
            <Layer on={mode === 'ask'} late={0.02} className="pkm-mark-open">
              <div className="pkm-mark-asks" role="group" aria-label="Quick changes">
                {asks.map((editAsk) => (
                  <motion.button
                    key={editAsk.id}
                    data-i
                    type="button"
                    className="pkm-mark-chip"
                    onClick={() => pick(editAsk)}
                  >
                    {editAsk.label}
                  </motion.button>
                ))}
              </div>
              <form
                className="pkm-mark-row"
                data-i
                onSubmit={(event) => {
                  event.preventDefault();

                  if (canAsk) {
                    main.current?.focus({ preventScroll: true });
                    void run(ask, 'Rewriting');
                  }
                }}
              >
                <input
                  ref={field}
                  className="pkm-mark-ask"
                  aria-label={askPlaceholder}
                  placeholder={scope ? 'Change these words' : askPlaceholder}
                  value={ask}
                  onChange={(event) => setAsk(event.target.value)}
                  enterKeyHint="send"
                  autoComplete="off"
                />
              </form>
            </Layer>
            <Layer on={mode === 'review'} late={0.2} className="pkm-mark-open">
              <div className="pkm-mark-say" data-i>
                <Written text={review ? status : ''} />
              </div>
              <button
                type="button"
                data-i
                className="pkm-mark-link"
                aria-pressed={before}
                aria-label={before ? 'See after' : 'See before'}
                onClick={() => setBefore(!before)}
              >
                <Fit text={before ? 'See after' : 'See before'} />
              </button>
              <div className="pkm-mark-two">
                <button
                  type="button"
                  data-i
                  className="pkm-mark-soft"
                  onClick={() => {
                    main.current?.focus({ preventScroll: true });
                    drop();
                  }}
                >
                  <Ink shape="back" size={18} weight={1.6} />
                  Put back
                </button>
                <button
                  type="button"
                  data-i
                  className="pkm-mark-soft"
                  aria-label="Try again"
                  onClick={() => {
                    main.current?.focus({ preventScroll: true });
                    again();
                  }}
                >
                  <Ink shape="again" size={18} weight={1.6} />
                  <span>Try again</span>
                </button>
              </div>
            </Layer>
            <Main
              ref={main}
              words={mainWords}
              name={
                busy
                  ? 'Stop'
                  : review
                    ? mainWords
                    : word?.bad
                      ? 'Try again'
                      : open
                        ? canAsk
                          ? 'Change it'
                          : 'Close'
                        : scope || chosen
                          ? 'Change these words'
                          : 'Change with AI'
              }
              shape={
                busy
                  ? 'stop'
                  : review
                    ? 'check'
                    : word
                      ? word.bad
                        ? 'again'
                        : 'check'
                      : open
                        ? canAsk
                          ? 'up'
                          : 'cross'
                        : 'pencil'
              }
              off={!text.trim()}
              open={
                mode === 'point' || mode === 'line'
                  ? busy || word
                    ? undefined
                    : false
                  : mode === 'ask'
                    ? true
                    : undefined
              }
              onClick={press}
            />
          </Blob>
        </motion.div>
        <span id={id} className="pkm-sr" role="status">
          {busy
            ? job!.doing
            : review
              ? `${changes.length} ${changes.length === 1 ? 'change' : 'changes'}`
              : (word?.text ?? '')}
        </span>
      </div>
    </MotionConfig>
  );
}

const css = (element: Element) => getComputedStyle(element);

/** A line can break after a dash, so a word with one is two pieces. */
const pieces = (word: string) => word.split(/(?<=[^\s–—-][-–—])(?=\p{L})/u);

/** The surface. It is the point, and it is what the point opens into. */
function Blob({
  mode,
  room,
  bad,
  late,
  children,
}: {
  mode: 'point' | 'line' | 'ask' | 'review';
  room: number;
  bad: boolean;
  late: boolean;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState(0);

  useIsoLayoutEffect(() => {
    const element = box.current!.querySelector<HTMLElement>('.pkm-mark-short')!;
    const look = () => setLine(element.offsetWidth);
    look();
    const resizeObserver = new ResizeObserver(look);
    resizeObserver.observe(element);
    return () => resizeObserver.disconnect();
  }, []);

  const big = mode === 'ask' || mode === 'review';

  return (
    <motion.div
      ref={box}
      className="pkm-mark-blob"
      data-mode={mode}
      data-bad={bad || undefined}
      initial={false}
      animate={{
        width: big ? room || '100%' : mode === 'line' ? Math.min(room || 1e4, line + 48) : 48,
        height: big ? 108 : 48,
      }}
      transition={{ ...glide, delay: late ? 0.16 : 0 }}
    >
      {children}
    </motion.div>
  );
}

/** What belongs to one shape of the surface. It comes out of the point and goes back into it. */
function Layer({
  on,
  late,
  className,
  text,
  wide,
  children,
}: {
  on: boolean;
  late: number;
  className: string;
  text?: string;
  wide?: number;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  useIsoLayoutEffect(() => {
    const element = box.current!;
    const left = css(element).direction === 'rtl';

    travel(
      element.querySelectorAll<HTMLElement>('[data-i]'),
      element,
      { x: left ? 24 : element.clientWidth - 24, y: element.clientHeight - 24 },
      on,
      { delay: on ? late : 0, still: first.current },
    );

    first.current = false;
  }, [on]);

  return (
    <div
      ref={box}
      className={className}
      data-on={on || undefined}
      inert={!on}
      data-text={text ? '' : undefined}
      style={wide ? { maxWidth: wide } : undefined}
    >
      {children}
    </div>
  );
}

/** The point: open, close, send, stop, again, keep. It only changes its shape. */
function Main({
  words,
  name,
  shape,
  off,
  open,
  onClick,
  ref,
}: {
  words: string;
  name: string;
  shape: 'pencil' | 'cross' | 'up' | 'stop' | 'check' | 'again';
  off: boolean;
  open?: boolean;
  onClick: (keys: boolean) => void;
  ref: React.Ref<HTMLButtonElement>;
}) {
  const size = useRef<HTMLSpanElement>(null);
  const [wide, setWide] = useState(0);

  useIsoLayoutEffect(() => {
    setWide(words ? size.current!.offsetWidth : 0);
  }, [words]);

  const [last, setLast] = useState(words);
  if (words && words !== last) setLast(words);

  return (
    <motion.button
      ref={ref}
      type="button"
      className="pkm-mark-main"
      aria-label={name}
      aria-expanded={open}
      aria-disabled={off || undefined}
      data-off={off || undefined}
      initial={false}
      animate={{ width: words ? wide + 58 : 48 }}
      whileTap={off ? undefined : { scale: 0.94 }}
      transition={{ ...glide, delay: words ? 0.16 : 0 }}
      onClick={(event) => !off && onClick(event.detail === 0)}
    >
      <span className="pkm-mark-mark">
        <Ink shape={shape} size={20} weight={1.8} />
      </span>
      <span ref={size} className="pkm-mark-size" aria-hidden="true">
        {words}
      </span>
      <span className="pkm-mark-name" data-on={!!words || undefined} aria-hidden="true">
        <Fit text={last} />
      </span>
    </motion.button>
  );
}
