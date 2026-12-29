import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { cx, messageOf } from '../../foundation/base';
import { safeLink } from '../../foundation/link';
import { PaperPlane } from '../../components/paper-plane/paper-plane';
import { SectionTitle } from '../../components/section-title/section-title';
import './contact.css';

export type Letter = { name: string; email: string; topic?: string; message: string };

export type ContactProps = {
  title: string;
  text?: ReactNode;
  heading?: 1 | 2 | 3;
  /** Sends it. The plane flies for as long as this takes, and comes back when it throws: people read the message of the error. */
  onSend: (letter: Letter) => Promise<unknown>;
  /** What it can be about. */
  topics?: string[];
  /** Other ways to reach you: an address with `mailto:` or `tel:`, a page, or only words. */
  ways?: { label: string; text: ReactNode; href?: string }[];
  /** Something small beside the button, such as when you answer. */
  note?: ReactNode;
  /** What is there when it has been sent. */
  sent?: { title: string; text?: ReactNode };
  words?: Partial<typeof WORDS>;
  className?: string;
};

const WORDS = {
  topics: 'It is about',
  message: 'What you want to say',
  name: 'Your name',
  email: 'Your email',
  send: 'Send',
  again: 'Write another',
  empty: 'Still empty',
  address: 'Not an address yet',
  failed: 'It came back. Try once more.',
};

const LOOKS_RIGHT = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * A letter to you. Send it, and the sheet folds itself into a plane, with the words inside. It flies for
 * as long as the sending takes, and arrives as the full stop of your thanks.
 */
export function Contact({
  title,
  text,
  heading = 2,
  onSend,
  topics = [],
  ways = [],
  note,
  sent = { title: 'On its way' },
  words,
  className,
}: ContactProps) {
  const t = { ...WORDS, ...words };
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const thanks = useRef<HTMLHeadingElement>(null);
  const [state, setState] = useState<'here' | 'away' | 'sent'>('here');
  const [wrong, setWrong] = useState<{ message?: string; name?: string; email?: string }>({});
  const [problem, setProblem] = useState('');

  const read = (): Letter => {
    const data = new FormData(form.current!);
    const get = (key: string) => String(data.get(key) ?? '').trim();

    return {
      name: get('name'),
      email: get('email'),
      message: get('message'),
      ...(topics.length ? { topic: get('topic') } : {}),
    };
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (state !== 'here') return;
    const letter = read();

    const found = {
      ...(letter.message ? {} : { message: t.empty }),
      ...(letter.name ? {} : { name: t.empty }),
      ...(letter.email ? (LOOKS_RIGHT.test(letter.email) ? {} : { email: t.address }) : { email: t.empty }),
    };

    setWrong(found);
    setProblem('');
    const first = Object.keys(found)[0];

    if (first) {
      form.current!.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setState('away');

    try {
      await onSend(letter);
      setState('sent');
    } catch (reason) {
      setProblem(messageOf(reason, t.failed));
      setState('here');
    }
  };

  const again = () => {
    const field = form.current!.querySelector<HTMLTextAreaElement>('[name="message"]')!;
    field.value = '';
    setState('here');
  };

  const field = (name: 'message' | 'name' | 'email', what: ReactNode) => (
    <label className="pkm-write-field" data-wrong={wrong[name] ? '' : undefined}>
      <span>{t[name]}</span>
      {what}
      {wrong[name] && <em id={id + name}>{wrong[name]}</em>}
      <i aria-hidden="true" />
    </label>
  );

  const about = (name: 'message' | 'name' | 'email') => ({
    name,
    'aria-invalid': !!wrong[name] || undefined,
    'aria-describedby': wrong[name] ? id + name : undefined,
    onInput: () => wrong[name] && setWrong({ ...wrong, [name]: undefined }),
  });

  return (
    <div className={cx('pkm-base pkm-write', className)}>
      <div className="pkm-write-grid">
        <div>
          <SectionTitle title={title} text={text} heading={heading} />
          {ways.length > 0 && (
            <ul className="pkm-write-ways">
              {ways.map((way) => (
                <li key={way.label}>
                  <small>{way.label}</small>
                  {safeLink(way.href) ? <a href={safeLink(way.href)}>{way.text}</a> : <span>{way.text}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
        <PaperPlane
          state={state}
          onSent={() => thanks.current?.focus({ preventScroll: true })}
          after={
            <div className="pkm-write-sent">
              <h3 ref={thanks} tabIndex={-1}>
                <span>{sent.title.replace(/\.\s*$/, '')}</span>
                <i data-land aria-hidden="true" />
              </h3>
              {sent.text && <p>{sent.text}</p>}
              <button type="button" className="pkm-pill" onClick={again}>
                {t.again}
              </button>
            </div>
          }
        >
          <form ref={form} onSubmit={send} noValidate>
            {topics.length > 0 && (
              <fieldset>
                <legend>{t.topics}</legend>
                <div className="pkm-write-topics">
                  {topics.map((topic, i) => (
                    <label key={topic}>
                      <input type="radio" name="topic" value={topic} defaultChecked={!i} />
                      <span>{topic}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {field('message', <textarea rows={4} {...about('message')} />)}
            <div className="pkm-write-pair">
              {field('name', <input autoComplete="name" {...about('name')} />)}
              {field('email', <input type="email" autoComplete="email" {...about('email')} />)}
            </div>
            <div className="pkm-write-end">
              <p data-wrong={problem ? '' : undefined} role={problem ? 'alert' : undefined}>
                {problem || note}
              </p>
              <button type="submit" className="pkm-pill" data-strong>
                {t.send}
              </button>
            </div>
          </form>
        </PaperPlane>
      </div>
    </div>
  );
}
