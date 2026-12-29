import { useEffect, useRef } from 'react';
import { cx, useServed, useSize } from '../../foundation/base';
import { along, pathOf, signature, type Dot } from './line';
import './signature.css';

export type SignatureProps = {
  /** The name it is made of. */
  name: string;
  /** Before that it is only the line to sign on. */
  signed?: boolean;
  onSigned?: () => void;
  /** What people hear, such as "Signed by {name}". */
  label?: string;
  height?: number;
  className?: string;
};

const COUNT = 170;

/**
 * A name, signed with one pen. The line that you sign on is the ink: it is pulled through the pen and
 * becomes the name, and when the name changes, it is pulled into the new one.
 */
export function Signature({
  name,
  signed = true,
  onSigned,
  label = '{name}',
  height = 72,
  className,
}: SignatureProps) {
  const box = useRef<HTMLSpanElement>(null);
  const path = useRef<SVGPathElement>(null);
  const pen = useRef<SVGCircleElement>(null);
  const { w, rtl } = useSize(box);
  const served = useServed();
  const now = useRef<{ p: Dot[]; w: number; is: boolean } | null>(null);
  const done = useRef(onSigned);

  useEffect(() => {
    done.current = onSigned;
  });

  useEffect(() => {
    if (!w) return;

    const flat = Array.from({ length: COUNT }, (_, i): Dot => ({
      x: (rtl ? w - 3 : 3) + ((w - 6) * i * (rtl ? -1 : 1)) / (COUNT - 1),
      y: height * 0.78,
    }));

    const goal = signed ? along(signature(name, w, height, rtl), COUNT) : flat;
    const old = now.current;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;

    const show = (dots: Dot[], tip: Dot | null) => {
      path.current!.setAttribute('d', pathOf(dots));
      const element = pen.current!;
      element.style.opacity = tip ? '1' : '0';

      if (tip) {
        element.setAttribute('cx', tip.x.toFixed(1));
        element.setAttribute('cy', tip.y.toFixed(1));
      }
    };

    const first = !old;

    const end = () => {
      now.current = { p: goal, w, is: signed };
      show(goal, null);
    };

    if (calm || (old && old.w !== w) || (first && (served || !signed))) {
      end();
      return;
    }

    const from = old?.p ?? flat;
    const morph = !!old?.is && signed;
    let last = 0;
    let elapsed = 0;
    const time = morph ? 0.42 : 1.15;

    const frame = (ms: number) => {
      elapsed += last ? Math.min(0.05, (ms - last) / 1000) : 0;
      last = ms;
      const progress = Math.min(1, elapsed / time);
      const eased = progress * progress * (3 - 2 * progress);
      let dots: Dot[];
      let tip: Dot | null = null;

      if (morph)
        dots = goal.map((dot, i) => ({
          x: from[i].x + (dot.x - from[i].x) * eased,
          y: from[i].y + (dot.y - from[i].y) * eased,
        }));
      else {
        const cut = Math.round((COUNT - 1) * (signed ? eased : 1 - eased));
        const name_ = signed ? goal : from;
        const line = signed ? from : goal;
        const at = name_[cut];
        tip = at;
        const rest = line.slice(cut);

        dots = [
          ...name_.slice(0, cut + 1),
          ...rest.map((dot, i) => {
            const share = Math.min(1, i / 16);

            return {
              x: at.x + (dot.x - at.x) * share,
              y: at.y + (dot.y - at.y) * share * share * (3 - 2 * share),
            };
          }),
        ];
      }

      now.current = { p: dots, w, is: signed };
      show(dots, progress < 1 ? tip : null);

      if (progress < 1) raf = requestAnimationFrame(frame);
      else {
        end();
        if (signed && !morph) done.current?.();
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [name, signed, w, height, rtl, served]);

  return (
    <span
      ref={box}
      className={cx('pkm-base pkm-signature', className)}
      role="img"
      aria-label={signed ? label.replace('{name}', name) : ''}
      style={{ height }}
    >
      <svg aria-hidden="true">
        <path ref={path} />
        <circle ref={pen} r="4" />
      </svg>
    </span>
  );
}
