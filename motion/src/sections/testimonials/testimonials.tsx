import { useId, useInsertionEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { cx, useServed, useSize } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Face } from '../../foundation/face';
import { Fit } from '../../foundation/written';
import { guess, type Person } from '../../components/portrait/person';
import { Portrait } from '../../components/portrait/drawing';
import { createTalk, type Talk } from './talk';
import './testimonials.css';

export type { Person } from '../../components/portrait/person';

export type Testimonial = {
  text: string;
  name: string;
  role?: string;
  /** A photo. It stands on the line in place of the drawing. */
  src?: string;
  /**
   * What they look like in the drawing. Without it their hair and clothes come from the name, and that says
   * nothing about the person.
   */
  look?: Person;
};

export type TestimonialsProps = {
  label: string;
  items: Testimonial[];
  defaultIndex?: number;
  onChange?: (index: number) => void;
  className?: string;
};

/**
 * People behind a line, drawn with a pen. Press one of them: they stand up, the others look at them, and one
 * point writes down what they say.
 */
export function Testimonials({ label, items, defaultIndex = 0, onChange, className }: TestimonialsProps) {
  const id = useId();
  const [at, setAt] = useState(defaultIndex);
  const root = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const talk = useRef<Talk | null>(null);
  const served = useServed();
  const [ready, setReady] = useState(false);
  const { rtl } = useSize(root);
  const now = useRef(at);

  useInsertionEffect(() => {
    now.current = at;
  });

  const list = useMemo(
    () =>
      items.map((item) => {
        const match = /^([\s\S]*?)([.。])$/.exec(item.text.trim());

        return {
          ...item,
          stop: match?.[2],
          words: (match?.[1] ?? item.text.trim()).split(/(\s+)/),
          look: item.look ?? guess(item.name),
        };
      }),
    [items],
  );

  const key = JSON.stringify(items.map((item) => [item.text, item.name, item.src]));

  useIsoLayoutEffect(() => {
    const element = root.current!;
    const item = createTalk(element);
    talk.current = item;
    setReady(true);
    const rect = element.getBoundingClientRect();

    const seen =
      (served && rect.top < innerHeight && rect.bottom > 0) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches;

    let begun = seen;

    if (seen) item.begin(now.current, true);
    else item.hide(now.current);

    const viewObserver = new IntersectionObserver(
      (values) => {
        const entry = values[values.length - 1];

        if (
          !begun &&
          (entry.intersectionRatio > 0.55 || entry.intersectionRect.height > innerHeight * 0.45)
        ) {
          begun = true;
          item.begin(now.current, false);
        }
      },
      { threshold: [0.3, 0.56, 0.8] },
    );

    viewObserver.observe(element);
    const resizeObserver = new ResizeObserver(() => item.fit());
    resizeObserver.observe(element);
    void document.fonts?.ready.then(() => talk.current === item && item.fit());

    return () => {
      item.end();
      viewObserver.disconnect();
      resizeObserver.disconnect();
      talk.current = null;
    };
  }, [key]);

  const pick = (i: number) => {
    if (i === at) return;
    setAt(i);
    onChange?.(i);
    talk.current?.speak(i);
  };

  const keys = (event: KeyboardEvent) => {
    const d = rtl ? -1 : 1;
    const target = { ArrowRight: at + d, ArrowLeft: at - d, Home: 0, End: items.length - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const i = (target + items.length) % items.length;
    pick(i);
    (row.current!.children[i] as HTMLElement).focus({ preventScroll: true });
  };

  const testimonial = items[at] ?? items[0];

  return (
    <div ref={root} className={cx('pkm-base pkm-say', className)} data-ready={ready || undefined}>
      <svg className="pkm-say-bubble" aria-hidden="true">
        <path />
      </svg>
      <div className="pkm-say-said">
        {list.map((item, i) => (
          <figure key={i} role="tabpanel" id={`${id}${i}p`} aria-labelledby={`${id}${i}t`} inert={i !== at}>
            <blockquote data-quote={i} data-first={i === defaultIndex || undefined}>
              {item.words.map((word, index) =>
                word.trim() ? (
                  index === item.words.length - 1 && item.stop ? (
                    <span key={index} className="pkm-say-last">
                      <span data-word="">{word}</span>
                      <span className="pkm-sr">{item.stop}</span>
                      <i data-stop="" data-here="1" aria-hidden="true" />
                    </span>
                  ) : (
                    <span key={index} data-word="">
                      {word}
                    </span>
                  )
                ) : (
                  word
                ),
              )}
            </blockquote>
          </figure>
        ))}
      </div>
      <div ref={row} className="pkm-say-row" role="tablist" aria-label={label} onKeyDown={keys}>
        {list.map((item, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            id={`${id}${i}t`}
            data-on={i === defaultIndex ? '1' : ''}
            aria-selected={i === at}
            aria-controls={`${id}${i}p`}
            aria-label={item.name + (item.role ? `, ${item.role}` : '')}
            tabIndex={i === at ? 0 : -1}
            onClick={() => pick(i)}
          >
            {item.src ? (
              <span className="pkm-say-photo">
                <Face name={item.name} src={item.src} size={64} />
              </span>
            ) : (
              <span className="pkm-say-stand">
                <Portrait person={item.look} />
              </span>
            )}
          </button>
        ))}
      </div>
      <span className="pkm-say-line" aria-hidden="true" />
      <div className="pkm-say-foot" aria-hidden="true">
        <div className="pkm-say-name">
          <b>
            <Fit text={testimonial.name} />
          </b>
          {testimonial.role && (
            <small>
              <Fit text={testimonial.role} />
            </small>
          )}
        </div>
      </div>
      <span className="pkm-say-dot" aria-hidden="true" style={{ display: 'none' }} />
    </div>
  );
}
