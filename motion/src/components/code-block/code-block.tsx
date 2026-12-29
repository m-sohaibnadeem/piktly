import { useEffect, useId, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { cx, useChange, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Fold } from '../../foundation/fold';
import { highlight } from '../../foundation/highlight';
import { Ink } from '../../foundation/ink';
import { Tabs } from '../tabs/tabs';
import { keep } from './keep';
import './code-block.css';

const WORDS = {
  copy: 'Copy',
  copied: 'Copied',
  failed: 'Your browser doesn’t allow copying here',
  files: 'Files',
  code: 'Code',
};

export type CodeFile = {
  name: string;
  code: string;
  lang?: string;
  /** Lines to point at, from 1. */
  mark?: number[];
};

export type CodeBlockProps = {
  files: CodeFile[];
  file?: string;
  defaultFile?: string;
  onFile?: (name: string) => void;
  label?: string;
  /** Numbers in front of the lines. */
  numbers?: boolean;
  onCopy?: (code: string) => void;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** Change the tab, and only what is different changes. Every word that both have walks to its new place. */
export function CodeBlock({
  files,
  file,
  defaultFile = files[0]?.name,
  onFile,
  label,
  numbers,
  onCopy,
  words,
  className,
}: CodeBlockProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [at, setAt] = useValue<string>(file, defaultFile, onFile);
  const now = files.find((codeFile) => codeFile.name === at) ?? files[0];
  const code = now.code.replace(/\n+$/, '');
  const [state, setState] = useState<'rest' | 'done' | 'failed'>('rest');
  const pre = useRef<HTMLPreElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const shown = useRef<string | null>(null);
  const key = now.name + '\0' + code;

  const [lines, setLines] = useState(() => keep(undefined, highlight(code, now.lang ?? '')));

  useChange(key, () => {
    setLines(keep(lines, highlight(code, now.lang ?? '')));
    setState('rest');
  });

  const seen = useRef(new Map<string, { x: number; y: number; el: HTMLElement }>());

  useIsoLayoutEffect(() => {
    const box = pre.current!;
    const was = seen.current;
    const next = new Map<string, { x: number; y: number; el: HTMLElement }>();
    const all = [...box.querySelectorAll<HTMLElement>('[data-id]')];

    for (const element of all)
      next.set(element.dataset.id!, {
        x: element.offsetLeft,
        y: element.offsetTop,
        el: element.cloneNode(true) as HTMLElement,
      });

    const changed = shown.current !== null && shown.current !== key;
    shown.current = key;
    seen.current = next;
    layer.current!.textContent = '';
    if (!changed || calm || all.length > 600) return;
    const how = { duration: 420, easing: 'cubic-bezier(.3, .1, .2, 1)', fill: 'backwards' as const };

    for (const element of all) {
      const point = was.get(element.dataset.id!);
      element.getAnimations().forEach((animation) => animation.cancel());

      if (!point) {
        element.animate(
          [
            { opacity: 0, transform: 'translateY(5px)' },
            { opacity: 1, transform: 'none' },
          ],
          { ...how, duration: 240, delay: 170 },
        );

        continue;
      }

      const x = point.x - element.offsetLeft;
      const y = point.y - element.offsetTop;
      if (x || y) element.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], how);
    }

    for (const [value, point] of was)
      if (!next.has(value)) {
        point.el.removeAttribute('data-id');
        point.el.style.cssText = `position:absolute;left:${point.x}px;top:${point.y}px`;
        layer.current!.append(point.el);

        point.el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-4px)' }], {
          duration: 150,
          fill: 'forwards',
        }).onfinish = () => point.el.remove();
      }
  }, [key, lines, calm]);

  useEffect(() => {
    if (state === 'rest') return;
    const timer = setTimeout(() => setState('rest'), 1800);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setState('done');
      onCopy?.(code);
    } catch {
      setState('failed');
      const selection = getSelection();
      if (selection && pre.current) selection.selectAllChildren(pre.current.querySelector('code')!);
    }
  };

  const one = lines.length === 1;

  const button = (
    <button
      type="button"
      className="pkm-tap"
      aria-label={state === 'done' ? labels.copied : labels.copy}
      onClick={() => void copy()}
    >
      <Ink shape={state === 'done' ? 'check' : state === 'failed' ? 'warn' : 'copy'} size={18} weight={1.5} />
    </button>
  );

  return (
    <div
      className={cx('pkm-base pkm-plane pkm-snip', className)}
      data-one={one || undefined}
      data-bare={files.length < 2 || undefined}
    >
      {files.length > 1 && (
        <div className="pkm-snip-top">
          <Tabs
            label={label ?? labels.files}
            items={files.map((codeFile) => ({ id: codeFile.name, label: codeFile.name }))}
            value={now.name}
            onChange={setAt}
          />
          {button}
        </div>
      )}
      <Fold>
        <div className="pkm-snip-body">
          <pre
            ref={pre}
            tabIndex={0}
            role="region"
            aria-label={label ? `${label}: ${now.name}` : now.name || labels.code}
          >
            <code className="pkm-tokens">
              {lines.map((line, i) => (
                <span
                  key={i}
                  className="pkm-snip-line"
                  data-mark={now.mark?.includes(i + 1) || undefined}
                  data-n={numbers ? i + 1 : undefined}
                >
                  {line.map((piece) =>
                    piece.s.trim() ? (
                      <span key={piece.id} data-id={piece.id} data-k={piece.k}>
                        {piece.s}
                      </span>
                    ) : (
                      piece.s
                    ),
                  )}
                  {i < lines.length - 1 ? '\n' : ''}
                </span>
              ))}
            </code>
            <div ref={layer} className="pkm-snip-gone pkm-tokens" aria-hidden="true" />
          </pre>
          {files.length < 2 && button}
        </div>
      </Fold>
      <span className="pkm-sr" role="status" id={id}>
        {state === 'done' ? labels.copied : state === 'failed' ? labels.failed : ''}
      </span>
      {state === 'failed' && (
        <p className="pkm-snip-problem" aria-hidden="true">
          {labels.failed}
        </p>
      )}
    </div>
  );
}
