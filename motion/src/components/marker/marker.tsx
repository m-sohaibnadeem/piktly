import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { clamp, cx, say, useCalm, useValue } from '../../foundation/base';
import { dice } from '../../foundation/bath';
import { Ink } from '../../foundation/ink';
import { glide, spring } from '../../foundation/springs';
import { letterAt, linesOf, offsetOf, rangeOf, whole, type Line } from './text';
import './marker.css';

export type Mark = {
  id: string;
  /** Where it begins and ends, counted in letters from the beginning of the text. */
  start: number;
  end: number;
  note?: string;
};

export type MarkerProps = {
  /** The text. Anything can be in it. */
  children: ReactNode;
  value?: Mark[];
  defaultValue?: Mark[];
  onChange?: (marks: Mark[]) => void;
  /** People can write something to a mark: true. */
  notes?: boolean;
  labels?: Partial<typeof LABELS>;
  className?: string;
};

const LABELS = {
  tools: 'The words that you have chosen',
  mark: 'Mark',
  note: 'Note',
  copy: 'Copy',
  copied: 'Copied',
  rub: 'Rub out',
  keep: 'Keep',
  write: 'What do you think?',
  marked: 'Marked: {text}',
};

/** Pixels in a second. Nobody marks faster than that. */
const QUICK = 1150;

type Tool = { mark: Mark; fresh: boolean; x: number; y: number; under: boolean };

/** The tools come out of the words: above them, or under them when there is no room. */
function toolFor(root: HTMLElement, page: HTMLElement, mark: Mark, fresh: boolean): Tool | null {
  const range = rangeOf(page, mark);
  const lines = range ? linesOf(root, range) : [];
  if (!lines.length) return null;
  const under = root.getBoundingClientRect().top + lines[0].y < 130;
  const line = under ? lines.at(-1)! : lines[0];

  return {
    mark,
    fresh,
    x: clamp(under ? line.x + line.w : line.x + line.w / 2, 0, root.offsetWidth),
    y: under ? line.y + line.h + 10 : line.y - 10,
    under,
  };
}

/**
 * A pen for marking what matters. Choose some words, and the pen goes over them line by line, as a hand
 * does. Press a mark to write something to it, or to rub it out: then the pen goes back.
 */
export function Marker({
  children,
  value,
  defaultValue = [],
  onChange,
  notes = true,
  labels,
  className,
}: MarkerProps) {
  const text = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const calm = useCalm();
  const [marks, setMarks] = useValue(value, defaultValue, onChange);
  const [lines, setLines] = useState<Record<string, Line[]>>({});
  /** Those that are being rubbed out. */
  const [leaving, setLeaving] = useState<Mark[]>([]);
  /** Drawn now, and not there from the beginning. */
  const [born, setBorn] = useState<string[]>([]);
  const [tool, setTool] = useState<Tool | null>(null);
  const [writes, setWrites] = useState(false);
  const [copied, setCopied] = useState(false);
  const [words, setWords] = useState<Record<string, string>>({});
  /** Those that the pen goes over again, because the new one is longer. */
  const [under, setUnder] = useState<Mark[]>([]);
  const all = [...under, ...marks, ...leaving];
  const key = all.map((mark) => `${mark.id}:${mark.start}:${mark.end}`).join('|');
  const list = useRef(all);

  useLayoutEffect(() => {
    list.current = all;
  });

  useEffect(() => {
    const measure = () => {
      const element = page.current!;
      const next: Record<string, Line[]> = {};
      const said: Record<string, string> = {};

      for (const mark of list.current) {
        const range = rangeOf(element, mark);
        next[mark.id] = range ? linesOf(root.current!, range) : [];
        said[mark.id] = range?.toString() ?? '';
      }

      setLines(next);
      setWords(said);
    };

    const watch = new ResizeObserver(measure);
    watch.observe(page.current!);
    document.fonts?.ready.then(measure);
    return () => watch.disconnect();
  }, [key]);

  const show = (mark: Mark) => {
    setWrites(!!mark.note);
    setCopied(false);
    setTool(toolFor(root.current!, page.current!, mark, false));
  };

  /* Some words have been chosen, with the hand or with the keyboard. */
  useEffect(() => {
    let timer = 0;
    let down = false;

    const look = () => {
      clearTimeout(timer);

      timer = window.setTimeout(() => {
        const chosen = getSelection();
        const element = page.current!;
        if (down || box.current?.contains(document.activeElement)) return;

        if (!chosen || chosen.isCollapsed || !chosen.rangeCount) {
          setTool((now) => (now?.fresh ? null : now));
          return;
        }

        const range = chosen.getRangeAt(0);
        if (!element.contains(range.startContainer) || !element.contains(range.endContainer)) return;

        const { start, end } = whole(element, {
          start: offsetOf(element, range.startContainer, range.startOffset),
          end: offsetOf(element, range.endContainer, range.endOffset),
        });

        if (end - start < 1) return;
        setCopied(false);
        setWrites(false);
        setTool(toolFor(root.current!, element, { id: `m${start}-${end}`, start, end }, true));
      }, 120);
    };

    const press = (event: PointerEvent) => {
      down = true;
      if (!root.current?.contains(event.target as Node)) setTool(null);
    };

    const up = () => {
      down = false;
      look();
    };

    document.addEventListener('selectionchange', look);
    document.addEventListener('pointerdown', press);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('selectionchange', look);
      document.removeEventListener('pointerdown', press);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
    };
  }, []);

  const draw = (mark: Mark, open = false) => {
    /* What it touches becomes a part of it. */
    const near = marks.filter((other) => other.start <= mark.end && other.end >= mark.start);

    const next = {
      ...mark,
      start: Math.min(mark.start, ...near.map((other) => other.start)),
      end: Math.max(mark.end, ...near.map((other) => other.end)),
      note:
        near
          .map((other) => other.note)
          .filter(Boolean)
          .join(' ') || mark.note,
    };

    next.id = `m${next.start}-${next.end}`;
    setBorn((before) => [...before, next.id]);
    if (!calm) setUnder(near.map((mark) => ({ ...mark, id: mark.id + 'under' })));
    setMarks([...marks.filter((other) => !near.includes(other)), next].sort((a, b) => a.start - b.start));
    getSelection()?.removeAllRanges();

    if (open) {
      setTool((now) => now && { ...now, mark: next, fresh: false });
      setWrites(true);
    } else setTool(null);
  };

  const rub = (mark: Mark) => {
    setTool(null);
    setMarks(marks.filter((other) => other.id !== mark.id));
    if (!calm) setLeaving((before) => [...before, mark]);
  };

  const press = (event: React.MouseEvent) => {
    if ((event.target as Element).closest('a, button, input, textarea') || !getSelection()?.isCollapsed)
      return;
    const at = letterAt(page.current!, event.clientX, event.clientY);
    const mark = at === null ? undefined : marks.find((one) => at >= one.start && at <= one.end);
    const rect = root.current!.getBoundingClientRect();
    const [x, y] = [event.clientX - rect.left, event.clientY - rect.top];
    const on =
      mark &&
      lines[mark.id]?.some(
        (line) => x > line.x - 3 && x < line.x + line.w + 3 && y > line.y && y < line.y + line.h,
      );
    if (mark && on) show(mark);
    else setTool(null);
  };

  const close = () => {
    const mark = tool?.mark;
    setTool(null);
    if (mark && !tool.fresh) document.getElementById(id + mark.id)?.focus({ preventScroll: true });
  };

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-marker', className)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && tool) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <svg aria-hidden="true">
        {all.map((mark) => {
          const away = leaving.includes(mark);
          const random = dice(mark.id);
          const parts = lines[mark.id] ?? [];
          const long = parts.reduce((sum, line) => sum + line.w, 0);
          /* A long mark is not slower than a second and a half. */
          const quick = Math.max(QUICK, long / 1.5);
          let so = 0;

          return parts.map((line, i) => {
            const y = line.y + line.h * 0.53;
            const [a, b, c] = [random() - 0.5, random() - 0.5, random() - 0.5].map((n) => n * 2.6);
            const [x0, x1] = [line.x - 3 - random() * 3, line.x + line.w + 3 + random() * 3];
            const time = line.w / quick;
            const wait = away ? (long - so - line.w) / quick : so / quick + i * 0.05;
            so += line.w;

            return (
              <motion.path
                key={mark.id + i}
                d={`M${x0.toFixed(1)} ${(y + a).toFixed(1)}Q${((x0 + x1) / 2).toFixed(1)} ${(y + b).toFixed(1)} ${x1.toFixed(1)} ${(y + c).toFixed(1)}`}
                strokeWidth={Math.min(line.h * 0.74, 27)}
                data-on={tool?.mark.id === mark.id || undefined}
                initial={{ pathLength: born.includes(mark.id) && !calm ? 0 : 1 }}
                animate={{ pathLength: away ? 0 : 1 }}
                transition={
                  calm
                    ? { duration: 0 }
                    : { duration: Math.max(0.12, time), delay: wait, ease: [0.4, 0.1, 0.4, 1] }
                }
                onAnimationComplete={() => {
                  if (!away && i === parts.length - 1 && under.length && !under.includes(mark)) setUnder([]);
                  if (away && i === 0) setLeaving((before) => before.filter((other) => other !== mark));
                }}
              />
            );
          });
        })}
        {marks.map((mark) => {
          const last = mark.note ? lines[mark.id]?.at(-1) : undefined;
          return last && <circle key={mark.id} cx={last.x + last.w + 5} cy={last.y + 4} r="4" />;
        })}
      </svg>
      <div ref={page} onClick={press}>
        {children}
      </div>
      <div className="pkm-sr">
        {marks.map((mark) => (
          <button key={mark.id} id={id + mark.id} type="button" onClick={() => show(mark)}>
            {say(text.marked, { text: words[mark.id] ?? '' })}
          </button>
        ))}
      </div>
      <AnimatePresence>
        {tool && (
          <motion.div
            key={tool.mark.id + tool.fresh}
            ref={box}
            className="pkm-marker-tool"
            style={{ left: tool.x, top: tool.y, '--_up': tool.under ? 0 : 1 } as React.CSSProperties}
            initial={calm ? { opacity: 0 } : { scale: 0.08, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={
              calm
                ? { opacity: 0, transition: { duration: 0 } }
                : { scale: 0.08, opacity: 0, transition: { ...spring(620, 46), opacity: { duration: 0.12 } } }
            }
            transition={{ ...glide, opacity: { duration: 0.1 } }}
          >
            <Tools
              key={tool.mark.id}
              tool={tool}
              text={text}
              notes={notes}
              writes={writes}
              copied={copied}
              wide={root}
              onMark={() => draw(tool.mark)}
              onNote={() => {
                if (tool.fresh) draw(tool.mark, true);
                else setWrites(true);
              }}
              onCopy={() => {
                const said = rangeOf(page.current!, tool.mark)?.toString() ?? '';
                navigator.clipboard?.writeText(said).then(
                  () => setCopied(true),
                  () => {},
                );
              }}
              onRub={() => rub(tool.mark)}
              onKeep={(note) => {
                setMarks(
                  marks.map((mark) =>
                    mark.id === tool.mark.id ? { ...mark, note: note || undefined } : mark,
                  ),
                );
                close();
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** What can be done with the words. */
function Tools({
  tool,
  text,
  notes,
  writes,
  copied,
  wide,
  onMark,
  onNote,
  onCopy,
  onRub,
  onKeep,
}: {
  tool: Tool;
  text: typeof LABELS;
  notes: boolean;
  writes: boolean;
  copied: boolean;
  wide: React.RefObject<HTMLElement | null>;
  onMark: () => void;
  onNote: () => void;
  onCopy: () => void;
  onRub: () => void;
  onKeep: (note: string) => void;
}) {
  const plane = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const [note, setNote] = useState(tool.mark.note ?? '');

  /* It stays over the text, also when the words are at its edge. */
  useLayoutEffect(() => {
    const element = plane.current!;
    const half = element.offsetWidth / 2;
    const room = wide.current!.offsetWidth;
    const by = clamp(tool.x, Math.min(half, room / 2), Math.max(room - half, room / 2)) - tool.x;
    element.style.setProperty('--_by', `${by}px`);
  }, [tool.x, wide, writes]);

  useEffect(() => {
    if (writes) field.current?.focus({ preventScroll: true });
  }, [writes]);

  return (
    <div
      ref={plane}
      className="pkm-plane"
      role="group"
      aria-label={text.tools}
      onPointerDown={(event) => {
        /* The words stay chosen. */
        if ((event.target as Element).tagName !== 'TEXTAREA') event.preventDefault();
      }}
    >
      {writes && (
        <textarea
          ref={field}
          rows={3}
          value={note}
          placeholder={text.write}
          aria-label={text.write}
          onChange={(event) => setNote(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) onKeep(note.trim());
          }}
        />
      )}
      <div>
        {tool.fresh && (
          <button type="button" className="pkm-pill" data-small data-quiet onClick={onMark}>
            <i aria-hidden="true" />
            {text.mark}
          </button>
        )}
        {!tool.fresh && (
          <button type="button" className="pkm-pill" data-small data-quiet onClick={onRub}>
            <Ink shape="cross" size={16} still />
            {text.rub}
          </button>
        )}
        {notes && !writes && (
          <button type="button" className="pkm-pill" data-small data-quiet onClick={onNote}>
            <Ink shape="pencil" size={16} still />
            {text.note}
          </button>
        )}
        <button type="button" className="pkm-pill" data-small data-quiet onClick={onCopy}>
          <Ink shape={copied ? 'check' : 'copy'} size={16} still />
          {copied ? text.copied : text.copy}
        </button>
        {writes && (
          <button
            type="button"
            className="pkm-pill"
            data-small
            data-strong
            onClick={() => onKeep(note.trim())}
          >
            {text.keep}
          </button>
        )}
      </div>
    </div>
  );
}
