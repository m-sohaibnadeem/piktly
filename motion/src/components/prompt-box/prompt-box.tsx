import {
  useCallback,
  useEffect,
  useId,
  useInsertionEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue } from 'motion/react';
import { Ink, type InkShape } from '../../foundation/ink';
import { Strand, type Mood } from '../../foundation/strand';
import { glide, settle, snap } from '../../foundation/springs';
import { Thread } from '../../foundation/thread';
import { StringSlider } from '../../foundation/string-slider';
import { Fit, Written } from '../../foundation/written';
import { useChange } from '../../foundation/base';
import './prompt-box.css';

export type Tool = { id: string; label: string; short: string; icon: ReactNode };

export type Model = {
  id: string;
  name: string;
  note: string;
  /** This model always thinks the same amount. */
  fixed?: boolean;
};

export type Effort = { id: string; name: string; note: string };

/** Starts listening. Call `heard` with everything heard so far, each time there is more. */
export type Listen = (heard: (text: string) => void) => { level: () => number; stop: () => void };

export type Sent = {
  text: string;
  files: File[];
  tools: string[];
  model?: string;
  effort?: string;
  /** Where the words were on screen, to move them from. */
  origin: DOMRect;
};

type Draft = { text: string; files: Item[]; tools: string[] };
type Item = { id: number; file: File; url?: string };

export type PromptBoxProps = {
  /** Give several and they take turns while the box is empty. */
  placeholder?: string | string[];
  tools?: Tool[];
  models?: Model[];
  defaultModel?: string;
  /** From least to most. */
  efforts?: Effort[];
  defaultEffort?: string;
  voice?: { icon: ReactNode; listen: Listen };
  /** What is happening right now. Leave empty when nothing is. */
  activity?: { shape: InkShape; label: string } | null;
  /** Something went wrong: the message is shown and the words come back. */
  error?: string | null;
  onSend: (message: Sent) => void;
  onStop?: () => void;
  /** The person closed the error. */
  onDismiss?: () => void;
  accept?: string;
  attachIcon?: ReactNode;
  autoFocus?: boolean;
};

const LINE = 24;
const BASE = 60;
const MAX_TEXT = LINE * 8;
const ROW = 44;
const SHELF = 46;
const FILES = 86;
const MODEL = 56;
const EFFORT = 100;

const kb = (count: number) =>
  count < 1e6 ? `${Math.max(1, Math.round(count / 1e3))} KB` : `${(count / 1e6).toFixed(1)} MB`;

const MOOD: Partial<Record<InkShape, Mood>> = {
  loop: 'think',
  search: 'search',
  page: 'read',
  pencil: 'write',
  cross: 'error',
};

let nextId = 1;

/** The effort, as the string you set it with: more turns, taller turns. */
const mark = (effort: number) => {
  const turns = 1 + effort * 1.5;
  const tall = 2.5 + effort * 5;
  let d = '';

  for (let i = 0; i <= 60; i++) {
    const x = i / 60;

    d +=
      (i ? 'L' : 'M') +
      (3 + x * 18).toFixed(2) +
      ' ' +
      (
        12 -
        Math.sin(x * Math.PI * 2 * turns) * tall * Math.sin(Math.PI * Math.min(1, 0.12 + x * 0.88)) ** 0.5
      ).toFixed(2);
  }

  return d;
};

export function PromptBox({
  placeholder = 'Ask anything',
  tools = [],
  models = [],
  defaultModel,
  efforts = [],
  defaultEffort,
  voice,
  activity,
  error,
  onSend,
  onStop,
  onDismiss,
  accept,
  attachIcon,
  autoFocus,
}: PromptBoxProps) {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<Item[]>([]);
  const [on, setOn] = useState<string[]>([]);
  const [panel, setPanel] = useState<'add' | 'model' | null>(null);
  const tray = panel === 'add';
  const choosing = panel === 'model';
  const [tall, setTall] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [textH, setTextH] = useState(LINE);
  const [ended, setEnded] = useState<{ label: string; ok: boolean } | null>(null);
  const [turn, setTurn] = useState(0);
  const [hot, setHot] = useState<number | null>(null);
  const [near, setNear] = useState<number | null>(null);

  const [model, setModel] = useState(
    Math.max(
      0,
      models.findIndex((candidate) => candidate.id === defaultModel),
    ),
  );

  const [effort, setEffort] = useState(
    Math.max(
      0,
      efforts.findIndex((candidate) => candidate.id === defaultEffort),
    ),
  );

  const [queue, setQueue] = useState<Draft | null>(null);
  const [mic, setMic] = useState<ReturnType<Listen> | null>(null);
  const [side, setSide] = useState(96);
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const plus = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const picks = useRef<HTMLDivElement>(null);
  const chooser = useRef<HTMLButtonElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const typed = useRef('');
  const [flights, setFlights] = useState<Record<string, { x: number; y: number }>>({});
  const draft = useRef<Draft | null>(null);
  const drags = useRef(0);
  const stopped = useRef(false);
  const trayId = useId();

  const hints = Array.isArray(placeholder) ? placeholder : [placeholder];
  const hint = hints[turn % hints.length];

  useEffect(() => {
    if (hints.length < 2 || text) return;
    const timer = setInterval(() => setTurn((previous) => previous + 1), 3600);
    return () => clearInterval(timer);
  }, [hints.length, text]);

  const busy = !!activity;
  const ready = !!(text.trim() || files.length);
  const halt = busy && !ready; // with new words in the field, the button sends those next
  const open = tall || !!panel || !!mic || files.length > 0 || on.length > 0 || !!queue;
  const shelf = busy || !!error || !!ended || !!mic;
  const chosen: Model | undefined = models[model];
  const level = chosen?.fixed ? 0 : effort;
  const force = efforts.length > 1 ? level / (efforts.length - 1) : 0;
  const head = (shelf ? SHELF : 0) + (files.length ? FILES : 0) + 18 + textH; // where the words end

  const wants = tray
    ? (tools.length + 1) * ROW + 6
    : choosing
      ? models.length * MODEL + (efforts.length > 1 ? EFFORT : 0) + 6
      : 0;

  const trayH = Math.min(
    wants,
    Math.max(120, (typeof window === 'undefined' ? 900 : innerHeight) - head - 94),
  ); // never taller than the screen

  const goal = Math.max(open ? head + 10 + trayH + BASE : head - 18 - textH + BASE, dropping ? 132 : 0);

  /* The surface: one height, one corner, one weight. */
  const height = useMotionValue(goal);

  const y = useMotionValue(0);
  const born = useRef(false);
  const calm = useRef(false);

  useEffect(() => {
    calm.current = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useLayoutEffect(() => {
    if (!born.current || calm.current) {
      born.current = true;
      height.set(goal);
      return;
    }

    const timeline = animate(height, goal, glide);
    return () => timeline.stop();
  }, [goal, height]);

  const nudge = useCallback(
    (value: number) => {
      if (!calm.current) animate(y, 0, { ...settle, velocity: value });
    },
    [y],
  );

  /* The field grows with its words. */
  const measure = useCallback(() => {
    const area = field.current;
    if (!area) return;
    area.style.height = '0px';
    const h = area.scrollHeight;
    area.style.height = Math.min(h, MAX_TEXT) + 'px';
    area.style.overflowY = h > MAX_TEXT ? 'auto' : 'hidden';
    area.toggleAttribute('data-long', h > MAX_TEXT);
    setTextH(Math.min(h, MAX_TEXT));

    if (!area.value) setTall(false);
    else if (h > LINE) setTall(true);
  }, []);

  useLayoutEffect(measure, [text, open, measure]);

  useEffect(() => {
    let w = 0;

    const resizeObserver = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width !== w) {
        w = entry.contentRect.width;
        measure();
      }
    });

    resizeObserver.observe(box.current!);
    return () => resizeObserver.disconnect();
  }, [measure]);

  useEffect(() => {
    const resizeObserver = new ResizeObserver(() => {
      setSide(end.current!.offsetWidth);
    });

    resizeObserver.observe(end.current!);
    return () => resizeObserver.disconnect();
  }, []);

  useLayoutEffect(measure, [side, measure]);

  /* A tick, then the shelf folds away. */
  const wasBusy = useRef(false);

  const began = useRef(0);

  useEffect(() => {
    if (busy && !wasBusy.current) {
      began.current = Date.now();
      setEnded(null);
    }

    if (!busy && wasBusy.current && !error) {
      setEnded(
        stopped.current
          ? { label: 'Stopped', ok: false }
          : { label: `Done in ${Math.max(1, Math.round((Date.now() - began.current) / 1000))}s`, ok: true },
      );
    }

    wasBusy.current = busy;
    if (!busy) stopped.current = false;
  }, [busy, error]);

  useEffect(() => {
    if (!ended) return;
    const timer = setTimeout(() => setEnded(null), 1700);
    return () => clearTimeout(timer);
  }, [ended]);

  /* Nobody should lose their words to a bad connection. */
  useEffect(() => {
    if (!error || !draft.current) return;
    const currentDraft = draft.current;
    draft.current = null;
    typed.current = '';
    setText((previous) => previous || currentDraft.text);
    setFiles((previous) => (previous.length ? previous : currentDraft.files));
    setOn((previous) => (previous.length ? previous : currentDraft.tools));
    nudge(-140);
  }, [error, nudge]);

  const add = useCallback((list: Iterable<File>) => {
    const next = [...list].map((file) => ({
      id: nextId++,
      file,
      url: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
    }));

    if (next.length) {
      setFiles((previous) => [...previous, ...next]);
      setPanel(null);
      field.current?.focus();
    }
  }, []);

  const latest = useRef(files);

  useInsertionEffect(() => {
    latest.current = files;
  });

  useEffect(() => () => latest.current.forEach((item) => item.url && URL.revokeObjectURL(item.url)), []);

  const give = (otherDraft: Draft, origin: DOMRect) => {
    draft.current = otherDraft;

    onSend({
      text: otherDraft.text.trim(),
      files: otherDraft.files.map((file) => file.file),
      tools: otherDraft.tools,
      model: chosen?.id,
      effort: chosen?.fixed ? undefined : efforts[effort]?.id,
      origin,
    });
  };

  const clear = () => {
    setText('');
    setFiles([]);
    setOn([]);
    setPanel(null);
    field.current?.focus();
  };

  const send = () => {
    if (!ready) {
      if (mic) hush();
      return;
    }

    hush();

    if (busy) {
      setQueue((previous) =>
        previous
          ? {
              text: [previous.text, text].filter(Boolean).join('\n'),
              files: [...previous.files, ...files],
              tools: [...new Set([...previous.tools, ...on])],
            }
          : { text, files, tools: on },
      );

      clear();
      return;
    }

    give({ text, files, tools: on }, field.current!.getBoundingClientRect());
    clear();
    nudge(260);
  };

  /* What you added while it was busy goes out by itself once it is done. Stopping gives it back to you. */
  const back = useCallback((otherDraft: Draft) => {
    setQueue(null);
    setText((previous) => [otherDraft.text, previous].filter(Boolean).join('\n'));
    setFiles((previous) => [...otherDraft.files, ...previous]);
    setOn((previous) => [...new Set([...otherDraft.tools, ...previous])]);
    field.current?.focus();
  }, []);

  const go = useRef(give);

  useInsertionEffect(() => {
    go.current = give;
  });

  const halted = useRef(false);

  useEffect(() => {
    if (busy) {
      halted.current = false;
      return;
    }

    if (!queue || error) return;
    if (halted.current) {
      halted.current = false;
      back(queue);
      return;
    }

    const timer = setTimeout(() => {
      const rect =
        next.current?.querySelector('b')?.getBoundingClientRect() ?? field.current!.getBoundingClientRect();

      setQueue(null);
      go.current(queue, rect);
      nudge(260);
    }, 900);

    return () => clearTimeout(timer);
  }, [busy, queue, error, back, nudge]);

  /* Speaking types for you. What was there before stays in front. */
  const live = useRef(mic);

  useInsertionEffect(() => {
    live.current = mic;
  });

  useEffect(() => () => live.current?.stop(), []);

  function hush() {
    if (!live.current) return;
    live.current.stop();
    live.current = null;
    setMic(null);
  }

  const speak = () => {
    if (mic) {
      hush();
      field.current?.focus();
      return;
    }

    if (busy || !voice) return;
    setPanel(null);
    setEnded(null);
    const start = text.trim() ? text.trimEnd() + ' ' : '';
    typed.current = text;
    const item = voice.listen((value) => setText(start + value));
    live.current = item;
    setMic(item);
  };

  const stop = () => {
    stopped.current = true;
    halted.current = true;
    onStop?.();
    field.current?.focus();
  };

  /* A tool keeps its icon: it travels from its row to its place by the plus. */
  const pick = (id: string, element: HTMLElement) => {
    if (on.includes(id)) {
      setOn((previous) => previous.filter((value) => value !== id));
      return;
    }

    const rect = element.querySelector('svg')!.getBoundingClientRect();
    const bounds = box.current!.getBoundingClientRect();
    const from = { x: rect.left - bounds.left, y: bounds.bottom - rect.bottom };
    setFlights((previous) => ({ ...previous, [id]: from }));
    setOn((previous) => [...previous, id]);
    setPanel(null);
    field.current?.focus();
  };

  useEffect(() => {
    if (!panel) return;

    const away = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setPanel(null);
    };

    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [panel]);

  const keys = (event: KeyboardEvent) => {
    if (
      event.key !== 'Enter' ||
      event.shiftKey ||
      event.nativeEvent.isComposing ||
      matchMedia('(pointer: coarse)').matches
    )
      return;

    event.preventDefault();
    send();
  };

  const trayKeys = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && mic) {
      event.stopPropagation();
      hush();
      setText(typed.current);
      field.current?.focus();
      return;
    }

    if (event.key === 'Escape' && panel) {
      event.stopPropagation();
      setPanel(null);
      (tray ? plus : chooser).current?.focus();
    }

    if (choosing && (event.target as HTMLElement).matches('input[type=range]')) return;
    if (choosing && event.key.startsWith('Arrow') && picks.current?.contains(event.target as Node)) {
      event.preventDefault();

      const count =
        (model + (event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1) + models.length) %
        models.length;

      setModel(count);
      setNear(null);
      picks.current.querySelectorAll('button')[count].focus();
      return;
    }

    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!step || !tray) return;
    const rows = [...(list.current?.querySelectorAll('button') ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0 && document.activeElement !== plus.current) return;
    event.preventDefault();
    rows[at < 0 ? (step > 0 ? 0 : rows.length - 1) : (at + step + rows.length) % rows.length]?.focus();
  };

  const paste = (event: ClipboardEvent) => {
    if (event.clipboardData.files.length) {
      event.preventDefault();
      add(event.clipboardData.files);
    }
  };

  const drag = (event: DragEvent, d: number) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    drags.current = Math.max(0, drags.current + d);
    setDropping(drags.current > 0);
  };

  const status = mic
    ? { shape: 'wave' as const, label: 'Listening' }
    : error
      ? { shape: 'cross' as const, label: error }
      : (activity ??
        (ended ? { shape: ended.ok ? ('check' as const) : ('rest' as const), label: ended.label } : null));

  /* What the shelf says while it folds. */
  const [shown, setShown] = useState(status);

  useChange(status && `${status.shape} ${status.label}`, () => {
    if (status) setShown(status);
  });

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        ref={box}
        className="pkm-prompt"
        style={{ height, y }}
        data-open={open || undefined}
        data-dropping={dropping || undefined}
        onDragEnter={(event) => drag(event, 1)}
        onDragLeave={(event) => drag(event, -1)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          drags.current = 0;
          setDropping(false);
          add(event.dataTransfer.files);
        }}
        onKeyDown={trayKeys}
        onPointerDown={(event) => {
          if (event.target === event.currentTarget) {
            event.preventDefault();
            field.current?.focus();
          }
        }}
      >
        <motion.div
          className="pkm-shelf"
          initial={false}
          animate={{ opacity: shelf ? 1 : 0, y: shelf ? 0 : -8 }}
          transition={glide}
          data-tone={error ? 'error' : ended?.ok ? 'done' : undefined}
          data-mic={mic ? '' : undefined}
          inert={!shelf}
        >
          <Ink shape={shown?.shape ?? 'loop'} />
          {shown && <Written className="pkm-label" text={shown.label} />}
          {(busy || mic) && <Seconds key={mic ? 'mic' : 'busy'} />}
          {error && !mic && onDismiss && (
            <button
              type="button"
              className="pkm-dismiss"
              onClick={() => {
                onDismiss();
                field.current?.focus();
              }}
            >
              Dismiss
            </button>
          )}
          <Strand
            mood={mic ? 'voice' : status ? (MOOD[status.shape] ?? 'rest') : 'rest'}
            drive={force}
            level={mic?.level}
          />
        </motion.div>
        <span className="pkm-sr" role="status">
          {status?.label ?? ''}
        </span>

        <motion.div
          className="pkm-body"
          initial={false}
          animate={{ y: shelf ? SHELF : 0 }}
          transition={glide}
        >
          <div className="pkm-files" role="list" aria-label="Attached files" hidden={!files.length}>
            <AnimatePresence mode="popLayout" initial={false}>
              {files.map((file, i) => (
                <motion.div
                  key={file.id}
                  role="listitem"
                  layout="position"
                  className="pkm-file"
                  data-image={file.url ? '' : undefined}
                  initial={{ opacity: 0, scale: 0.6, y: 24 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.14 } }}
                  transition={{ ...glide, delay: Math.min(i, 4) * 0.03 }}
                >
                  {file.url ? (
                    <img src={file.url} alt={file.file.name} draggable={false} />
                  ) : (
                    <>
                      <i>
                        <Ink shape="page" size={20} still />
                      </i>
                      <span>
                        <b>{file.file.name}</b>
                        <small>{kb(file.file.size)}</small>
                      </span>
                    </>
                  )}
                  <button
                    type="button"
                    aria-label={`Remove ${file.file.name}`}
                    onClick={() => {
                      setFiles((previous) => previous.filter((item) => item.id !== file.id));
                      field.current?.focus();
                    }}
                  >
                    <Ink shape="cross" size={12} weight={1.4} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <motion.div
            className="pkm-text"
            style={{ width: open ? 'calc(100% - 44px)' : `calc(100% - ${54 + side + 14}px)` }}
            initial={false}
            animate={{ x: open ? 22 : 54, y: files.length ? FILES : 0 }}
            transition={glide}
          >
            {!text && <Written className="pkm-hint" text={mic ? 'Say something' : hint} />}
            <textarea
              ref={field}
              rows={1}
              value={text}
              aria-label={hints[0]}
              autoFocus={autoFocus}
              enterKeyHint="send"
              onChange={(event) => setText(event.target.value)}
              onKeyDown={keys}
              onPaste={paste}
              onFocus={() => setPanel(null)}
            />
          </motion.div>
        </motion.div>

        <motion.div
          className="pkm-tray"
          data-short={wants > trayH || undefined}
          id={trayId}
          inert={!tray}
          initial={false}
          animate={{ top: head + 8 }}
          transition={glide}
        >
          <div ref={list} onPointerLeave={() => setHot(null)} onBlur={() => setHot(null)}>
            <motion.i
              initial={false}
              animate={{ y: (hot ?? 0) * ROW, opacity: hot === null ? 0 : 1 }}
              transition={{ y: snap, opacity: { duration: 0.12 } }}
            />
            {[{ id: '', label: 'Photos and files', short: '', icon: attachIcon }, ...tools].map(
              (tool, i, all) => (
                <motion.button
                  key={tool.id}
                  type="button"
                  initial={false}
                  aria-pressed={tool.id ? on.includes(tool.id) : undefined}
                  onPointerEnter={() => setHot(i)}
                  onFocus={(event) => event.currentTarget.matches(':focus-visible') && setHot(i)}
                  animate={tray ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                  transition={
                    tray ? { ...glide, delay: 0.03 + (all.length - 1 - i) * 0.03 } : { duration: 0.12 }
                  }
                  onClick={(event) =>
                    tool.id ? pick(tool.id, event.currentTarget) : picker.current?.click()
                  }
                >
                  {tool.icon}
                  <span>{tool.label}</span>
                  {on.includes(tool.id) && <Ink shape="check" />}
                </motion.button>
              ),
            )}
          </div>
        </motion.div>

        {models.length > 0 && (
          <motion.div
            className="pkm-tray pkm-choose"
            data-short={wants > trayH || undefined}
            inert={!choosing}
            initial={false}
            animate={{ top: head + 8 }}
            transition={glide}
          >
            <motion.div
              initial={false}
              animate={choosing ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={choosing ? glide : { duration: 0.12 }}
            >
              <div ref={picks} role="radiogroup" aria-label="Model" onPointerLeave={() => setNear(null)}>
                <motion.i initial={false} animate={{ y: (near ?? model) * MODEL }} transition={glide} />
                {models.map((otherModel, i) => (
                  <button
                    key={otherModel.id}
                    type="button"
                    role="radio"
                    aria-checked={i === model}
                    tabIndex={i === model ? 0 : -1}
                    onPointerEnter={() => setNear(i)}
                    onClick={() => setModel(i)}
                  >
                    <span>
                      <b>{otherModel.name}</b>
                      <small>{otherModel.note}</small>
                    </span>
                    <Ink shape={i === model && choosing ? 'check' : null} time={0.36} delay={0.05} />
                  </button>
                ))}
              </div>
              {efforts.length > 1 && (
                <div className="pkm-effort">
                  <p>
                    <b>Effort</b>
                    <Written
                      text={
                        chosen?.fixed
                          ? `${chosen.name} is always quick`
                          : `${efforts[effort].name}: ${efforts[effort].note}`
                      }
                    />
                  </p>
                  <StringSlider
                    min={0}
                    max={efforts.length - 1}
                    value={level}
                    stops
                    label="Effort"
                    text={efforts[effort].name}
                    hum={choosing ? force : 0}
                    disabled={chosen?.fixed}
                    onChange={setEffort}
                  />
                </div>
              )}
            </motion.div>
          </motion.div>
        )}

        <div className="pkm-bar">
          <motion.button
            ref={plus}
            type="button"
            className="pkm-plus"
            aria-label={tray ? 'Close' : 'Add files and tools'}
            aria-expanded={tray}
            aria-controls={trayId}
            whileTap={{ scale: 0.88 }}
            transition={snap}
            onClick={(event) => {
              hush();
              setPanel(tray ? null : 'add');

              if (!tray && event.detail === 0)
                requestAnimationFrame(() => list.current?.querySelector('button')?.focus());
            }}
          >
            <motion.span initial={false} animate={{ rotate: tray ? 135 : 0 }} transition={glide}>
              <Ink shape="plus" size={18} weight={1.5} />
            </motion.span>
          </motion.button>
          <div className="pkm-chips">
            <AnimatePresence mode="popLayout" initial={false}>
              {queue && (
                <motion.button
                  ref={next}
                  key="next"
                  layout="position"
                  type="button"
                  className="pkm-chip pkm-next"
                  aria-label={`Waiting to be sent: ${queue.text || 'files'}. Take it back`}
                  whileTap={{ scale: 0.94 }}
                  initial={{ opacity: 0, y: -34 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.08 } }}
                  transition={glide}
                  onClick={() => back(queue)}
                >
                  <em />
                  <span>Next</span>
                  <b>{queue.text || `${queue.files.length} files`}</b>
                </motion.button>
              )}
              {on.map((id) => {
                const tool = tools.find((candidate) => candidate.id === id);

                return (
                  tool && (
                    <Chip
                      key={id}
                      tool={tool}
                      from={flights[id]}
                      box={box}
                      onRemove={() => {
                        setOn((previous) => previous.filter((value) => value !== id));
                        field.current?.focus();
                      }}
                    />
                  )
                );
              })}
            </AnimatePresence>
          </div>
          <div className="pkm-end" ref={end}>
            {models.length > 0 && (
              <motion.button
                ref={chooser}
                type="button"
                className="pkm-model"
                aria-label={`Model: ${chosen.name}${efforts.length > 1 && !chosen.fixed ? `, ${efforts[effort].name} effort` : ''}`}
                aria-expanded={choosing}
                whileTap={{ scale: 0.95 }}
                transition={snap}
                onClick={(event) => {
                  hush();
                  setPanel(choosing ? null : 'model');

                  if (!choosing && event.detail === 0)
                    requestAnimationFrame(() =>
                      picks.current?.querySelector<HTMLElement>('[aria-checked=true]')?.focus(),
                    );
                }}
              >
                <Fit text={chosen.name} />
                {efforts.length > 1 && <Thread d={mark(force)} width={18} height={18} stroke={1.85} live />}
              </motion.button>
            )}
            {voice && (
              <motion.button
                type="button"
                className="pkm-mic"
                aria-label={mic ? 'Stop listening' : 'Speak'}
                aria-pressed={!!mic}
                aria-disabled={busy}
                whileTap={busy ? undefined : { scale: 0.88 }}
                transition={snap}
                onClick={speak}
              >
                {voice.icon}
              </motion.button>
            )}
            <motion.button
              type="button"
              className="pkm-send"
              aria-label={halt ? 'Stop' : busy ? 'Send next' : 'Send'}
              data-on={busy || ready || undefined}
              aria-disabled={!busy && !ready}
              whileTap={busy || ready ? { scale: 0.86 } : undefined}
              transition={snap}
              onClick={halt ? stop : send}
            >
              <motion.i
                initial={false}
                animate={{ scale: busy || ready ? 1 : 0.4, opacity: busy || ready ? 1 : 0 }}
                transition={busy || ready ? { ...snap, opacity: { duration: 0.08 } } : { duration: 0.16 }}
              />
              <span>
                <AnimatePresence initial={false}>
                  {halt ? (
                    <motion.svg
                      key="stop"
                      viewBox="0 0 18 18"
                      initial={{ y: 26 }}
                      animate={{ y: 0 }}
                      exit={{ scale: 0, transition: { duration: 0.12 } }}
                      transition={{ ...glide, delay: 0.07 }}
                    >
                      <rect x="4" y="4" width="10" height="10" rx="2.25" fill="currentColor" />
                    </motion.svg>
                  ) : (
                    <motion.svg
                      key="go"
                      viewBox="0 0 18 18"
                      initial={{ y: 26 }}
                      animate={{ y: 0 }}
                      exit={{ y: -28, transition: { duration: 0.2, ease: [0.5, -0.4, 0.8, 0.5] } }}
                      transition={glide}
                    >
                      <path
                        d="M9 14.75V3.5M4.25 8.25L9 3.5L13.75 8.25"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.65"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </motion.svg>
                  )}
                </AnimatePresence>
              </span>
            </motion.button>
          </div>
        </div>

        <motion.div
          className="pkm-drop"
          initial={false}
          animate={{ opacity: dropping ? 1 : 0, scale: dropping ? 1 : 0.96 }}
          transition={glide}
          aria-hidden
        >
          <Ink shape={dropping ? 'page' : 'plus'} size={24} weight={1.5} />
          <span>Drop to add</span>
        </motion.div>
        <input
          ref={picker}
          type="file"
          multiple
          hidden
          accept={accept}
          onChange={(event) => {
            add(event.target.files ?? []);
            event.target.value = '';
          }}
        />
      </motion.div>
    </MotionConfig>
  );
}

function Seconds() {
  const [tick, setN] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setN((x) => x + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <time className="pkm-time" aria-hidden>
      {tick}s
    </time>
  );
}

function Chip({
  tool,
  from,
  box,
  onRemove,
  ref,
}: {
  tool: Tool;
  from?: { x: number; y: number };
  box: React.RefObject<HTMLDivElement | null>;
  onRemove: () => void;
  ref?: React.Ref<HTMLButtonElement>;
}) {
  const icon = useRef<HTMLSpanElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  useLayoutEffect(() => {
    if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = icon.current!.getBoundingClientRect();
    const bounds = box.current!.getBoundingClientRect();
    x.set(from.x - (rect.left - bounds.left));
    y.set(bounds.bottom - rect.bottom - from.y);
    const timelines = [animate(x, 0, glide), animate(y, 0, glide)];
    return () => timelines.forEach((timeline) => timeline.stop());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <motion.button
      ref={ref}
      layout="position"
      type="button"
      className="pkm-chip"
      aria-label={`Remove ${tool.label}`}
      whileTap={{ scale: 0.94 }}
      transition={glide}
      exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.12 } }}
      onClick={onRemove}
    >
      <motion.em
        initial={{ opacity: 0, scaleX: 0.4 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ ...glide, delay: 0.08 }}
      />
      <motion.span ref={icon} style={{ x, y }}>
        {tool.icon}
      </motion.span>
      <motion.b
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ ...glide, delay: 0.1 }}
      >
        {tool.short}
      </motion.b>
    </motion.button>
  );
}
