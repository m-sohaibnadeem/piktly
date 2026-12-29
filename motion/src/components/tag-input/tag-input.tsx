import { useId, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { cx, say, useValue } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { match, plain } from '../../foundation/match';
import { glide } from '../../foundation/springs';
import { Fit } from '../../foundation/written';
import './tag-input.css';

const WORDS = {
  remove: 'Remove {tag}',
  added: '{tag} added',
  removed: '{tag} removed',
  twice: '{tag} is already there',
  full: 'No more than {n}',
  wrong: '{tag} can’t be used',
  again: 'Press Backspace again to change {tag}',
};

export type TagInputProps = {
  value?: string[];
  defaultValue?: string[];
  onChange?: (tags: string[]) => void;
  label: string;
  placeholder?: string;
  suggestions?: string[];
  max?: number;
  /** Say `false`, or in words why it can't be used. */
  check?: (tag: string) => boolean | string;
  name?: string;
  disabled?: boolean;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/**
 * Type a word and press Enter: a line is drawn round it, and it has become a tag, right where it was. Take
 * the line away and it is a word again.
 */
export function TagInput({
  value,
  defaultValue = [],
  onChange,
  label,
  placeholder,
  suggestions = [],
  max = Infinity,
  check,
  name,
  disabled,
  words,
  className,
}: TagInputProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [tags, set] = useValue(value, defaultValue, onChange);
  const [text, setText] = useState('');
  const [armed, setArmed] = useState(false);
  const [shake, setShake] = useState<{ tag: string; n: number } | null>(null);
  const [told, tell] = useState('');
  const [problem, setProblem] = useState('');
  const [focus, setFocus] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const [fresh, setFresh] = useState<string[]>([]);

  const add = (list: string[]) => {
    const next = [...tags];
    let wrong = '';
    let left = '';

    for (const raw of list) {
      const letters = raw.trim().replace(/\s+/g, ' ');
      if (!letters) continue;
      const same = next.find((candidate) => plain(candidate) === plain(letters));

      if (same) {
        setShake((previous) => ({ tag: same, n: (previous?.n ?? 0) + 1 }));
        wrong = say(labels.twice, { tag: same });
        continue;
      }

      if (next.length >= max) {
        wrong = say(labels.full, { n: max });
        left ||= letters;
        continue;
      }

      const good = check?.(letters) ?? true;

      if (good !== true) {
        wrong = good || say(labels.wrong, { tag: letters });
        left ||= letters;
        continue;
      }

      next.push(letters);
    }

    setFresh((previous) => [...previous, ...next.slice(tags.length)]);
    setProblem(wrong);
    setText(left);
    setArmed(false);

    if (next.length !== tags.length) {
      set(next);

      tell(
        next
          .slice(tags.length)
          .map((tag) => say(labels.added, { tag }))
          .join('. '),
      );
    }
  };

  const drop = (tag: string, back = false) => {
    set(tags.filter((candidate) => candidate !== tag));
    setArmed(false);
    setProblem('');
    tell(say(labels.removed, { tag }));
    if (back) setText(tag);
    field.current?.focus({ preventScroll: true });
  };

  const keys = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if ((event.key === 'Enter' || event.key === ',') && text.trim()) {
      event.preventDefault();
      add([text]);
      return;
    }

    if (event.key === ',' || (event.key === 'Enter' && armed)) {
      event.preventDefault();
      return;
    }

    if (event.key === 'Backspace' && !text && tags.length) {
      event.preventDefault();
      if (event.repeat) return;
      const last = tags[tags.length - 1];

      if (armed) drop(last, true);
      else {
        setArmed(true);
        tell(say(labels.again, { tag: last }));
      }

      return;
    }

    if (armed && event.key !== 'Shift') setArmed(false);
    if (event.key === 'Escape' && text) {
      event.stopPropagation();
      setText('');
      setProblem('');
    }
  };

  const paste = (event: ClipboardEvent) => {
    const data = event.clipboardData.getData('text');
    if (!/[,;\n\t]/.test(data)) return;
    event.preventDefault();
    add((text + data).split(/[,;\n\t]+/));
  };

  const more = text.trim()
    ? suggestions
        .filter((suggestion) => !tags.some((tag) => plain(tag) === plain(suggestion)))
        .map((suggestion) => ({ s: suggestion, m: match(text, suggestion) }))
        .filter((suggestion) => suggestion.m && plain(suggestion.s) !== plain(text.trim()))
        .sort((a, b) => b.m!.score - a.m!.score)
        .slice(0, 4)
    : [];

  return (
    <div className={cx('pkm-base pkm-tag', className)} data-off={disabled || undefined}>
      <label htmlFor={id}>{label}</label>
      <div
        className="pkm-tag-box pkm-plane"
        onPointerDown={(event) => {
          if (!(event.target as Element).closest('button, input')) {
            event.preventDefault();
            field.current?.focus();
          }
        }}
      >
        <ul aria-label={label}>
          <AnimatePresence initial={false} mode="popLayout">
            {tags.map((tag, i) => (
              <motion.li
                key={tag}
                layout={calm ? false : 'position'}
                className="pkm-tag-one"
                data-new={fresh.includes(tag) || undefined}
                data-armed={(armed && i === tags.length - 1) || undefined}
                exit={
                  calm
                    ? { opacity: 0, transition: { duration: 0 } }
                    : { opacity: 0, scale: 0.4, transition: { duration: 0.14 } }
                }
                transition={glide}
              >
                <span key={shake?.tag === tag ? shake.n : 0} data-no={shake?.tag === tag || undefined}>
                  <svg aria-hidden="true">
                    <rect width="100%" height="100%" pathLength={1} />
                  </svg>
                  <span>{tag}</span>
                  <button
                    type="button"
                    disabled={disabled}
                    tabIndex={-1}
                    aria-label={say(labels.remove, { tag: tag })}
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => drop(tag)}
                  >
                    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                      <path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" />
                    </svg>
                  </button>
                </span>
              </motion.li>
            ))}
            <motion.li
              key=" field"
              layout={calm ? false : 'position'}
              transition={glide}
              className="pkm-tag-type"
            >
              <span aria-hidden="true">{text || (tags.length ? '' : placeholder)}</span>
              <input
                ref={field}
                id={id}
                type="text"
                autoComplete="off"
                autoCapitalize="off"
                enterKeyHint="enter"
                disabled={disabled}
                value={text}
                placeholder={tags.length ? undefined : placeholder}
                aria-describedby={id + 'p'}
                aria-invalid={!!problem || undefined}
                onChange={(event) => {
                  const entry = event.target.value;

                  if (entry.endsWith(',')) {
                    add([entry.slice(0, -1)]);
                    return;
                  }

                  setText(entry);
                  setProblem('');
                  setArmed(false);
                }}
                onKeyDown={keys}
                onPaste={paste}
                onFocus={() => setFocus(true)}
                onBlur={() => {
                  setFocus(false);
                  setArmed(false);
                  if (text.trim()) add([text]);
                }}
              />
            </motion.li>
          </AnimatePresence>
        </ul>
        <Fold open={focus && more.length > 0}>
          <div className="pkm-tag-more">
            {more.map(({ s: letters, m: otherMatch }) => (
              <button
                key={letters}
                type="button"
                className="pkm-pill"
                data-small
                data-quiet
                tabIndex={-1}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => add([letters])}
              >
                <span>
                  {[...letters].map((letter, i) =>
                    otherMatch!.at.includes(i) ? <b key={i}>{letter}</b> : letter,
                  )}
                </span>
              </button>
            ))}
          </div>
        </Fold>
      </div>
      <span id={id + 'p'} className="pkm-tag-problem" role="alert">
        {problem && <Fit text={problem} />}
        <span className="pkm-sr">{problem}</span>
      </span>
      <span className="pkm-sr" role="status">
        {told}
      </span>
      {name && tags.map((tag) => <input key={tag} type="hidden" name={name} value={tag} />)}
    </div>
  );
}
