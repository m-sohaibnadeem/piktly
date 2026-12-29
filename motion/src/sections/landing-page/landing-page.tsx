import { useRef, type ReactNode, type RefObject } from 'react';
import { cx } from '../../foundation/base';
import { NavigationBar, type NavigationBarProps } from '../navigation-bar/navigation-bar';
import { SectionTitle } from '../../components/section-title/section-title';
import './landing-page.css';

export type LandingPageProps = {
  nav: NavigationBarProps;
  /** The first screen. Any opening, a hero, or your product itself. */
  opening: ReactNode;
  /** The sections, in the order they are read. */
  children?: ReactNode;
  /** The last word, with the links at the foot of the page. */
  closing?: ReactNode;
  /** The element around the navigation, for an opening that has to stay clear of it. */
  navRef?: RefObject<HTMLDivElement | null>;
  /** Puts something under the whole page, such as one bed of sand. */
  ground?: (page: ReactNode) => ReactNode;
  className?: string;
};

/** The frame of a page. You hand it an opening and the sections you want, so nothing else is loaded. */
export function LandingPage({
  nav,
  opening,
  children,
  closing,
  navRef,
  ground,
  className,
}: LandingPageProps) {
  const ownRef = useRef<HTMLDivElement>(null);

  const page = (
    <>
      <div ref={navRef ?? ownRef} className="pkm-land-nav">
        <NavigationBar {...nav} />
      </div>
      <main>
        <div id="top" className="pkm-land-first">
          {opening}
        </div>
        {children}
      </main>
      {closing}
    </>
  );

  return <div className={cx('pkm-base pkm-land', className)}>{ground ? ground(page) : page}</div>;
}

export type LandingSectionProps = {
  /** What links in the navigation point to. */
  id?: string;
  /** Leave it out when what is inside has a title of its own. */
  title?: string;
  text?: ReactNode;
  /**
   * `slim` for text that is read, `beside` for the title next to what it is about, `sheet` for a white
   * sheet.
   */
  layout?: 'slim' | 'beside' | 'sheet';
  children: ReactNode;
};

/** One part of the page: a title, and what it is about. */
export function LandingSection({ id, title, text, layout, children }: LandingSectionProps) {
  return (
    <section id={id} className="pkm-land-section" data-layout={layout} data-stone>
      {title && <SectionTitle title={title} text={text} />}
      {layout === 'beside' ? <div>{children}</div> : children}
    </section>
  );
}
