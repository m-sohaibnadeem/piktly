import { useEffect, useId, useRef, useState, type ElementType, type KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { motion, useReducedMotion } from 'motion/react';
import { cx, isPromise, messageOf, say, useValue } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import { glide } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import './edit-in-place.css';

const WORDS = {
  edit: 'Change {label}',
  save: 'Save',
  cancel: 'Leave it as it was',
  saving: 'Saving',
  saved: 'Saved',
  failed: 'That didn’t work. Your words are still here.',
  empty: 'This can’t be empty',
};

export type EditInPlaceProps = {
  value?: string;
  defaultValue?: string;
  /** Return a promise to save it. When it fails, the words stay in the field. */
  onSave?: (value: string) => unknown;
  label: string;
  placeholder?: string;
  /** Several lines. Enter is a new line, and Ctrl or ⌘ with Enter saves. */
  lines?: boolean;
  /** May be left empty. */
  optional?: boolean;
  maxLength?: number;
  /** The element that the words are in, such as "h2". */
  as?: ElementType;
  disabled?: boolean;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/**
 * The words lie on a line. Press them and the line becomes the pen's: you write on it, and nothing else
 * moves.
 */
export function EditInPlace({
  value,
  defaultValue = '',
  onSave,
  label,
  placeholder = 'Nothing yet',
  lines,
  optional,
  maxLength,
  as: As = 'span',
  disabled,
  words,
  className,
}: EditInPlaceProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [current, set] = useValue(value, defaultValue);
  const [text, setText] = useState<string | null>(null);
  const [state, setState] = useState<'rest' | 'busy' | 'saved'>('rest');
  const [problem, setProblem] = useState('');
  const field = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const open = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const run = useRef(0);
  const on = text !== null;
  const shown = text ?? current;

  useEffect(
    () => () => {
      run.current = -1;
    },
    [],
  );

  useEffect(() => {
    if (run.current < 0) run.current = 0;
    if (state !== 'saved') return;
    const timer = setTimeout(() => setState('rest'), 1400);
    return () => clearTimeout(timer);
  }, [state]);

  const start = (at?: number) => {
    if (disabled || on || state === 'busy') return;

    flushSync(() => {
      setText(current);
      setState('rest');
      setProblem('');
    });

    const el = field.current!;
    el.focus({ preventScroll: true });

    if (at === undefined) el.select();
    else el.setSelectionRange(at, at);
  };

  const close = (back = true) => {
    setText(null);
    setProblem('');
    if (back) requestAnimationFrame(() => open.current?.focus({ preventScroll: true }));
  };

  const save = (back = true) => {
    if (text === null || state === 'busy') return;
    const next = lines ? text.trim() : text.trim().replace(/\s+/g, ' ');

    if (!next && !optional) {
      setProblem(labels.empty);
      field.current?.focus();
      return;
    }

    if (next === current) {
      close(back);
      return;
    }

    const mine = ++run.current;

    const good = () => {
      if (run.current !== mine) return;
      set(next);
      setState('saved');
      close(back);
    };

    const wrong = (reason: unknown) => {
      if (run.current !== mine) return;
      setState('rest');
      setProblem(messageOf(reason, labels.failed));
      field.current?.focus({ preventScroll: true });
    };

    let result: unknown;

    try {
      result = onSave?.(next);
    } catch (reason) {
      wrong(reason);
      return;
    }

    if (!isPromise(result)) {
      good();
      return;
    }

    setState('busy');
    setProblem('');
    result.then(good, wrong);
  };

  const keys = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter' && (!lines || event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      save();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (state !== 'busy') close();
    }
  };

  const spot = (event: React.MouseEvent) => {
    const d = document as Document & {
      caretPositionFromPoint?: (x: number, y: number) => { offset: number } | null;
      caretRangeFromPoint?: (x: number, y: number) => Range | null;
    };

    const at = event.detail
      ? (d.caretPositionFromPoint?.(event.clientX, event.clientY)?.offset ??
        d.caretRangeFromPoint?.(event.clientX, event.clientY)?.startOffset)
      : undefined;

    start(event.detail && current ? Math.min(current.length, at ?? current.length) : undefined);
  };

  const Field = (lines ? 'textarea' : 'input') as 'input';

  return (
    <div
      ref={root}
      className={cx('pkm-base pkm-put', className)}
      data-on={on || undefined}
      data-busy={state === 'busy' || undefined}
      data-bad={!!problem || undefined}
      data-lines={lines || undefined}
      onBlur={(event) => {
        if (
          on &&
          state !== 'busy' &&
          event.relatedTarget &&
          !root.current?.contains(event.relatedTarget as Node)
        ) {
          if (text!.trim() || optional) save(false);
          else close(false);
        }
      }}
    >
      <span className="pkm-put-row">
        <As className="pkm-put-words">
          <span
            className="pkm-put-face"
            data-empty={!shown || undefined}
            aria-hidden={on || undefined}
            onClick={on ? undefined : spot}
          >
            {(shown || placeholder) + (lines && on ? '\u200b' : '')}
          </span>
          {on && (
            <Field
              ref={field}
              id={id}
              {...((lines ? { rows: 1 } : {}) as object)}
              aria-label={label}
              aria-invalid={!!problem || undefined}
              aria-describedby={id + 's'}
              placeholder={placeholder}
              value={text}
              maxLength={maxLength}
              readOnly={state === 'busy'}
              onChange={(event) => {
                setText(event.target.value);
                setProblem('');
              }}
              onKeyDown={keys}
            />
          )}
          <i className="pkm-put-under" aria-hidden="true" />
        </As>
        <span className="pkm-put-tools">
          <button
            ref={open}
            type="button"
            className="pkm-tap"
            disabled={disabled}
            aria-label={on ? labels.save : say(labels.edit, { label })}
            onPointerDown={(event) => {
              if (on) event.preventDefault();
            }}
            onClick={() => (on ? save() : start())}
          >
            <Ink
              shape={state === 'busy' ? 'loop' : on || state === 'saved' ? 'check' : 'pencil'}
              size={18}
              weight={1.5}
              time={0.4}
            />
          </button>
          <motion.span
            className="pkm-put-no"
            initial={false}
            animate={{ width: on && state !== 'busy' ? 32 : 0, opacity: on && state !== 'busy' ? 1 : 0 }}
            transition={calm ? { duration: 0 } : { ...glide, opacity: { duration: 0.14 } }}
            inert={!on || state === 'busy'}
          >
            <button
              type="button"
              className="pkm-tap"
              aria-label={labels.cancel}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => close()}
            >
              <Ink shape="cross" size={18} weight={1.5} />
            </button>
          </motion.span>
        </span>
      </span>
      {problem && (
        <span className="pkm-put-problem" aria-hidden="true">
          <Fit text={problem} />
        </span>
      )}
      <span className="pkm-sr" id={id + 's'} role="status">
        {problem || (state === 'busy' ? labels.saving : state === 'saved' ? labels.saved : '')}
      </span>
    </div>
  );
}
