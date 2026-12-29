import { useId, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { Face } from '../../foundation/face';
import './customer-word.css';

export type CustomerWordProps = {
  id?: string;
  /** What this part is, for those who can’t see it. */
  label: string;
  /** What they said, in their words. */
  children: ReactNode;
  name: string;
  /** What they do, and where. */
  role: string;
  /** A photo of them. Without one there is only the name: letters in a circle say nothing. */
  src?: string;
  /** What it did for them, as something that can be looked at. */
  proof?: ReactNode;
  className?: string;
};

/** One customer, large, and beside it what they mean. */
export function CustomerWord({ id, label, children, name, role, src, proof, className }: CustomerWordProps) {
  const title = useId();

  return (
    <section id={id} aria-labelledby={title} className={cx('pkm-base pkm-cword', className)}>
      <h2 id={title} className="pkm-sr">
        {label}
      </h2>
      <div className="pkm-cword-in">
        <figure>
          <blockquote>
            <p>“{children}”</p>
          </blockquote>
          <figcaption>
            {src && <Face name={name} src={src} size={44} />}
            <span>
              <b>{name}</b>
              {role}
            </span>
          </figcaption>
        </figure>
        {proof && <div>{proof}</div>}
      </div>
    </section>
  );
}
