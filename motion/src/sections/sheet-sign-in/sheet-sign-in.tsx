import { useEffect, useRef, useState, type ReactNode } from 'react';
import { animate } from 'motion/react';
import { AccountForm, type AccountFormProps } from '../../components/account-form/account-form';
import { cx, useCalm } from '../../foundation/base';
import { settle } from '../../foundation/springs';
import { Glass, type GlassHandle } from '../../backgrounds/glass/glass';
import './sheet-sign-in.css';

export type SheetSignInProps = Omit<AccountFormProps, 'children' | 'after' | 'onDone'> & {
  logo?: ReactNode;
  /** Under the sheet, such as the terms. */
  note?: ReactNode;
  /** Opens your app. The sheet covers the place of its page by then: say where that is with `--pk-into`. */
  onOpen: () => void;
};

const LIGHT = { x: 0.82, y: 0.3 };

/**
 * Signing in, signing up and a new password, on one sheet of paper in front of the glass. When it is right, the sheet
 * grows until it is the page of your app.
 */
export function SheetSignIn({ logo, note, onOpen, className, ...account }: SheetSignInProps) {
  const calm = useCalm();
  const [open, setOpen] = useState(false);
  const glass = useRef<GlassHandle>(null);
  const card = useRef<HTMLDivElement>(null);
  const place = useRef<HTMLElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const opens = useRef(onOpen);

  useEffect(() => {
    opens.current = onOpen;
  });

  useEffect(() => {
    if (!open) return;
    if (calm || !paper.current) {
      opens.current();
      return;
    }
    /* The paper is as large as the window. What is cut away of it goes from around the sheet to around the page. */
    const cut = (element: HTMLElement) => {
      const { top, right, bottom, left } = element.getBoundingClientRect();
      const all = document.documentElement.clientWidth;
      const round = getComputedStyle(element).borderTopLeftRadius;
      return `inset(${top}px ${all - right}px ${innerHeight - bottom}px ${left}px round ${round})`;
    };
    const rect = card.current!.getBoundingClientRect();
    glass.current?.wave({ x: rect.left + rect.width / 2, y: rect.top });
    const move = animate(
      paper.current,
      { clipPath: [cut(card.current!), cut(place.current!)] },
      { ...settle, delay: 0.12, onComplete: () => opens.current() },
    );
    return () => move.stop();
  }, [open, calm]);

  return (
    <div className={cx('pkm-base pkm-ssi', className)} data-open={open || undefined}>
      <Glass ref={glass} one={false} tall={1.2} light={LIGHT}>
        <div className="pkm-ssi-in">
          <main ref={card}>
            <AccountForm {...account} onDone={() => setOpen(true)} />
          </main>
          {note && <div className="pkm-ssi-note">{note}</div>}
        </div>
      </Glass>
      {logo && <div className="pkm-ssi-logo">{logo}</div>}
      <div className="pkm-ssi-app" aria-hidden="true">
        <i ref={place} />
      </div>
      <div ref={paper} className="pkm-ssi-paper" aria-hidden="true" />
    </div>
  );
}
