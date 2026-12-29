import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { cx, say, useCalm } from '../../foundation/base';
import { safeLink } from '../../foundation/link';
import { glide } from '../../foundation/springs';
import './app-frame.css';

export type AppPage = {
  id: string;
  label: string;
  href: string;
  mark: ReactNode;
  /** How many things wait there for a person. */
  waits?: number;
};

const WORDS = { pages: 'Pages', waits: '{n} wait for you', skip: 'To the content' };

export type AppFrameProps = {
  logo: ReactNode;
  pages: AppPage[];
  here: string;
  /** The most important thing to do, at the top of the side. */
  action?: ReactNode;
  /** At the bottom of the side: who is signed in, and settings. */
  foot?: ReactNode;
  children: ReactNode;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** What stands around the pages of an app: beside them on a desk, and under the thumb on a phone. */
export function AppFrame({ logo, pages, here, action, foot, children, words, className }: AppFrameProps) {
  const text = { ...WORDS, ...words };
  const calm = useCalm();

  return (
    <div className={cx('pkm-base pkm-app', className)}>
      <a className="pkm-app-skip" href="#content">
        {text.skip}
      </a>
      <aside>
        <div className="pkm-app-logo">{logo}</div>
        {action && <div className="pkm-app-do">{action}</div>}
        <nav aria-label={text.pages}>
          {pages.map((page) => (
            <a key={page.id} href={safeLink(page.href)} aria-current={page.id === here ? 'page' : undefined}>
              {page.id === here && (
                <motion.i
                  layoutId="pkm-app-here"
                  transition={calm ? { duration: 0 } : glide}
                  aria-hidden="true"
                />
              )}
              <span aria-hidden="true">{page.mark}</span>
              <b>{page.label}</b>
              {!!page.waits && (
                <em>
                  <span aria-hidden="true">{page.waits}</span>
                  <span className="pkm-sr">, {say(text.waits, { n: page.waits })}</span>
                </em>
              )}
            </a>
          ))}
        </nav>
        {foot && <div className="pkm-app-foot">{foot}</div>}
      </aside>
      <main id="content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
