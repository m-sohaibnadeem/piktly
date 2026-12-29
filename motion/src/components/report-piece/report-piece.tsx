import { useRef } from 'react';
import { cx, useSeen } from '../../foundation/base';
import { Piece } from '../piece/piece';
import './report-piece.css';

export type ReportPieceProps = {
  title: string;
  where?: string;
  value: string;
  change?: string;
  /** This time, and the time before. */
  now: number[];
  before: number[];
  labels: string[];
  words?: Partial<typeof WORDS>;
  className?: string;
};

const WORDS = { now: 'Last week', before: 'The week before' };
const W = 300;
const H = 96;

/** A smooth line through all values, that never swings past them. */
function line(values: number[], min: number, max: number) {
  const p = values.map((value, i) => [
    (i / (values.length - 1)) * W,
    H - 4 - ((value - min) / (max - min || 1)) * (H - 12),
  ]);
  return p.reduce((path, [x, y], i) => {
    if (!i) return `M${x},${y.toFixed(1)}`;
    const mid = ((p[i - 1][0] + x) / 2).toFixed(1);
    return `${path}C${mid},${p[i - 1][1].toFixed(1)} ${mid},${y.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
  }, '');
}

/** The numbers of a week next to the week before, as they are posted. */
export function ReportPiece({
  title,
  where,
  value,
  change,
  now,
  before,
  labels,
  words,
  className,
}: ReportPieceProps) {
  const text = { ...WORDS, ...words };
  const root = useRef<HTMLDivElement>(null);
  const seen = useSeen(root, 0.6);
  const max = Math.max(...now, ...before);
  const min = Math.min(...now, ...before);

  return (
    <div ref={root} className={cx('pkm-base pkm-rprt', className)} data-seen={seen || undefined}>
      <Piece>
        <div className="pkm-rprt-in">
          <p>
            <b>{title}</b>
            <span>{where}</span>
          </p>
          <p className="pkm-rprt-value">
            {value} {change && <span>{change}</span>}
          </p>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            role="img"
            aria-label={`${text.now}: ${now.join(', ')}. ${text.before}: ${before.join(', ')}.`}
          >
            <path d={line(before, min, max)} />
            <path d={line(now, min, max)} pathLength={1} />
          </svg>
          <div className="pkm-rprt-days" aria-hidden="true">
            {labels.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
          <div className="pkm-rprt-key" aria-hidden="true">
            <span>{text.now}</span>
            <span>{text.before}</span>
          </div>
        </div>
      </Piece>
    </div>
  );
}
