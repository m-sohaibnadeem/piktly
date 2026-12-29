import { useImperativeHandle, useRef, type ReactNode, type Ref } from 'react';
import { cx } from '../../foundation/base';
import './job-text.css';

/** Some of the words, from one letter to another, and what was made of them. */
export type TextPart = { id: string; from: number; to: number };

export type JobTextHandle = {
  focus: () => void;
  /** Where these words are in the window right now. */
  placeOf: (id: string) => { x: number; y: number } | null;
};

export type JobTextProps = {
  value: string;
  onChange?: (value: string) => void;
  label: string;
  placeholder?: string;
  /** Which words were understood, and as what. They may not overlap. */
  parts?: TextPart[];
  /** The part that is pointed at, here or somewhere else. */
  active?: string | null;
  /** The caret is in a part, or in none. */
  onActive?: (id: string | null) => void;
  /** Ctrl or Command and Enter. */
  onDone?: () => void;
  maxLength?: number;
  /** Under the text, on the same sheet. */
  children?: ReactNode;
  ref?: Ref<JobTextHandle>;
  className?: string;
};

/** A field for a job in your own words. What was understood of it has a line under it. */
export function JobText({
  value,
  onChange,
  label,
  placeholder,
  parts = [],
  active,
  onActive,
  onDone,
  maxLength = 600,
  children,
  ref,
  className,
}: JobTextProps) {
  const field = useRef<HTMLTextAreaElement>(null);
  const back = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    focus: () => field.current?.focus(),
    placeOf: (id) => {
      const [box] = back.current?.querySelector(`[data-part="${CSS.escape(id)}"]`)?.getClientRects() ?? [];
      return box ? { x: box.left, y: box.top } : null;
    },
  }));

  const caret = () => {
    const at = field.current?.selectionStart ?? -1;
    onActive?.(parts.find((part) => at >= part.from && at <= part.to)?.id ?? null);
  };

  const pieces: ReactNode[] = [];
  let read = 0;
  for (const part of [...parts].sort((a, b) => a.from - b.from)) {
    if (part.from < read || part.to > value.length) continue;
    pieces.push(value.slice(read, part.from));
    pieces.push(
      <mark key={part.id} data-part={part.id} data-active={part.id === active || undefined}>
        {value.slice(part.from, part.to)}
      </mark>,
    );
    read = part.to;
  }

  return (
    <div className={cx('pkm-base pkm-job', className)}>
      <div className="pkm-job-sheet">
        <div ref={back} aria-hidden="true">
          {pieces}
          {value.slice(read)}
          {/* The last line counts, also when it is empty. */}
          {'\u200b'}
        </div>
        <textarea
          ref={field}
          aria-label={label}
          placeholder={placeholder}
          value={value}
          rows={1}
          maxLength={maxLength}
          readOnly={!onChange}
          onChange={(event) => onChange?.(event.target.value)}
          onSelect={caret}
          onBlur={() => onActive?.(null)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              onDone?.();
            }
          }}
        />
      </div>
      {children && <div className="pkm-job-foot">{children}</div>}
    </div>
  );
}
