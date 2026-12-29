import { useId, useLayoutEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';
import { cx, useValue } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import './reply-line.css';

const WORDS = { send: 'Send', stop: 'Stop' };

export type ReplyLineProps = {
  /** What it is for: "Write to Askerby". */
  label: string;
  hint?: string;
  value?: string;
  onChange?: (text: string) => void;
  /** `origin` is where the words stood, so that they can go from there to the conversation. */
  onSend: (text: string, origin: DOMRect) => void;
  /** An answer is on its way: the button stops it. */
  busy?: boolean;
  onStop?: () => void;
  max?: number;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** A line to write in. It grows with what you write, up to five lines. Enter sends it. */
export function ReplyLine({
  label,
  hint,
  value,
  onChange,
  onSend,
  busy,
  onStop,
  max = 2000,
  words,
  className,
}: ReplyLineProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const area = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useValue(value, '', onChange);
  const empty = !text.trim();
  const stops = busy && !!onStop;

  useLayoutEffect(() => {
    const element = area.current!;
    element.style.height = '0';
    element.style.height = `${Math.min(element.scrollHeight, 136)}px`;
  }, [text]);

  const send = (event?: FormEvent) => {
    event?.preventDefault();
    if (stops) return onStop?.();
    if (empty || busy) return;
    onSend(text.trim(), area.current!.getBoundingClientRect());
    setText('');
    area.current!.focus({ preventScroll: true });
  };

  const keys = (event: KeyboardEvent) => {
    /* Enter also chooses a word in Japanese or Chinese: that is not meant for us. */
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (!stops) send();
  };

  return (
    <form className={cx('pkm-base pkm-reply', className)} onSubmit={send}>
      <label className="pkm-sr" htmlFor={id}>
        {label}
      </label>
      <textarea
        ref={area}
        id={id}
        rows={1}
        value={text}
        maxLength={max}
        placeholder={hint ?? label}
        enterKeyHint="send"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={keys}
      />
      <button
        type="submit"
        aria-label={stops ? labels.stop : labels.send}
        aria-disabled={(!stops && (empty || busy)) || undefined}
      >
        <Ink shape={stops ? 'stop' : 'up'} size={20} weight={1.9} />
      </button>
    </form>
  );
}
