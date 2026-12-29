import { cx } from './base';
import './face.css';

/**
 * A round picture of somebody, or their initials. The colour comes from the name, so it is the same
 * everywhere.
 */
export type Person = { name: string; src?: string };

export const initials = (name: string) => {
  const texts = name.trim().split(/\s+/);

  return (
    (texts[0]?.match(/\p{L}|\p{N}/u)?.[0] ?? '?') +
    (texts.length > 1 ? (texts[texts.length - 1].match(/\p{L}|\p{N}/u)?.[0] ?? '') : '')
  ).toLocaleUpperCase();
};

const hue = (text: string) => {
  let h = 7;
  for (const letter of text) h = (h * 31 + letter.codePointAt(0)!) % 3600;
  return [255, 205, 160, 95, 55, 25, 340, 300][h % 8];
};

export function Face({ name, src, size = 36, className }: Person & { size?: number; className?: string }) {
  return (
    <span
      className={cx('pkm-face', className)}
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.38, '--_h': hue(name) } as React.CSSProperties}
    >
      {initials(name)}
      {src && (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={(event) => {
            event.currentTarget.style.display = 'none';
          }}
        />
      )}
    </span>
  );
}
