import type { ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { FootLinks, type FootColumn } from '../../foundation/foot-links';
import { PaperWord, type PaperWordProps } from '../../components/paper-letters/paper-letters';
import './footer-paper.css';

export type FooterPaperProps = {
  /** Your name: it stands on the floor of the page. */
  name: string;
  logo: ReactNode;
  /** One sentence about what you do. */
  text?: ReactNode;
  links: FootColumn[];
  /** The last small line. */
  note?: ReactNode;
  /** The words of the link to the top. Empty, and there is none. */
  top?: string;
  /** The colours of the letters. */
  colors: string[];
  mood?: PaperWordProps['mood'];
  /** Something small under the sentence: a language, or day and night. */
  children?: ReactNode;
  className?: string;
};

/** The end of a page: every link that people come for, and your name in paper, whose letters look at the one you point at. */
export function FooterPaper({
  name,
  logo,
  text,
  links,
  note,
  top,
  colors,
  mood,
  children,
  className,
}: FooterPaperProps) {
  return (
    <footer className={cx('pkm-base pkm-fpaper', className)}>
      <div>
        <div className="pkm-fpaper-you">
          {logo}
          {text && <p>{text}</p>}
          {children}
        </div>
        <FootLinks links={links} note={note} top={top} />
      </div>
      <PaperWord text={name} colors={colors} mood={mood} />
    </footer>
  );
}
