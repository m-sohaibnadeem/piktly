import { Ink, SHAPES, type InkShape } from '../../foundation/ink';
import type { Mention } from './text';

const tone = (id: string) => [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7) % 6;

/** A picture, a shape, or the first letters of the name. */
export function Face({ item, size }: { item: Mention; size: number }) {
  const first = item.name.split(/\s+/).filter(Boolean);
  const letters = [...(first[0] ?? '?')][0] + (first.length > 1 && size > 22 ? [...first.at(-1)!][0] : '');

  return (
    <span
      className="pkm-at-face"
      data-kind={item.kind}
      data-tone={item.photo || item.icon ? undefined : tone(item.id)}
      data-icon={(!item.photo && item.icon) || undefined}
      style={{ width: size, height: size, fontSize: size * (letters.length > 1 ? 0.4 : 0.55) }}
    >
      {item.photo ? (
        <img src={item.photo} alt="" width={size} height={size} draggable={false} />
      ) : item.icon && item.icon in SHAPES ? (
        <Ink shape={item.icon as InkShape} size={Math.round(size * 0.68)} weight={1.4} still />
      ) : (
        letters.toUpperCase()
      )}
    </span>
  );
}
