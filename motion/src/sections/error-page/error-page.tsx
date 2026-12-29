import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { FullStop } from '../../foundation/full-stop';
import { Ink } from '../../foundation/ink';
import { TryAgain } from '../../components/try-again/try-again';
import './error-page.css';

export type ErrorPageProps = {
  title: string;
  text?: ReactNode;
  /** Tries it once more, such as `reset` of an error page in Next.js. When it throws, the plug comes out again. */
  onTry: () => unknown;
  /** It worked, and the light is on. */
  onDone?: () => void;
  /** The number or the name under which you find it in your own records. It can be copied. */
  code?: string;
  /** A short word that the cable writes, from a to z. */
  word?: string;
  /** Other ways out of here. */
  children?: ReactNode;
  heading?: 1 | 2;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const WORDS = {
  code: 'If you write to us, tell us this:',
  copy: 'Copy',
  copied: 'Copied',
  again: 'Try again',
  trying: 'Trying',
  works: 'It works again',
  failed: 'Still nothing.',
};

/** The page for when something broke on your side. A plug has come out, and everybody knows what to do about that. */
export function ErrorPage({
  title,
  text,
  onTry,
  onDone,
  code,
  word,
  children,
  heading = 1,
  words,
  className,
}: ErrorPageProps) {
  const t = { ...WORDS, ...words };
  const Heading = `h${heading}` as 'h1';
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code!);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* The browser does not allow it. The code can still be marked by hand. */
    }
  };

  return (
    <div className={cx('pkm-base pkm-broke', className)}>
      <Heading>
        <FullStop>{title}</FullStop>
      </Heading>
      {text && <p className="pkm-broke-text">{text}</p>}
      <TryAgain onTry={onTry} onDone={onDone} word={word} words={t}>
        {children}
      </TryAgain>
      {code && (
        <div className="pkm-broke-more">
          <span>{t.code}</span>
          <code>{code}</code>
          <button type="button" className="pkm-pill" data-quiet data-small onClick={copy}>
            <Ink shape={copied ? 'check' : 'copy'} size={16} weight={1.6} />
            {copied ? t.copied : t.copy}
          </button>
        </div>
      )}
    </div>
  );
}
