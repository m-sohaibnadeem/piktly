import { EditInPlace } from '../edit-in-place/edit-in-place';
import { cx } from '../../foundation/base';
import { Fit } from '../../foundation/written';
import './draft-letter.css';

export type DraftLetterProps = {
  /** Who wrote it, and whether it is sent. */
  title: string;
  text: string;
  sent?: boolean;
  /** What is edited, for everybody who can’t see it. */
  label?: string;
  /** With it, the text can be changed. */
  onSave?: (text: string) => void;
  className?: string;
};

/** A letter that somebody else wrote for you. It has a dashed edge while it is a draft; when it is sent, the edge closes. */
export function DraftLetter({ title, text, sent, label = title, onSave, className }: DraftLetterProps) {
  return (
    <div className={cx('pkm-base pkm-draft', className)} data-sent={sent || undefined}>
      <p>
        <Fit text={title} />
      </p>
      {onSave ? (
        <EditInPlace as="div" lines label={label} value={text} onSave={onSave} />
      ) : (
        <div className="pkm-draft-text">{text}</div>
      )}
    </div>
  );
}
