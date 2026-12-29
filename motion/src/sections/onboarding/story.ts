import { knows, widthOf, write } from '../../foundation/hand';
import { flatten, lengthOf } from '../../foundation/path';
import { PICTURES, type Picture, type PictureName } from '../../components/one-line/one-line';

/** Only the ground: nothing has been said yet. */
export const NOTHING = 'M0 84H120';

const pathOf = (dots: number[]) =>
  dots.reduce((all, value, i) => all + (i % 2 ? ' ' : i ? 'L' : 'M') + +value.toFixed(2), '');

const dotsOf = (picture: Picture) =>
  flatten(Object.hasOwn(PICTURES, picture) ? PICTURES[picture as PictureName] : picture);

/**
 * Words in handwriting, standing on the ground of the line. `share` is how much of the way the pen has
 * gone when the last letter is written.
 */
export function written(text: string): { picture: Picture; share: number } {
  const words = text.trim().slice(0, 24);
  if (!words) return { picture: NOTHING, share: 0 };
  if (!knows(words)) return { picture: 'pencil', share: 1 };
  const size = Math.min(19, 112 / widthOf(words));
  const { line, extra } = write(words, size, 82);

  /* The pen is never lifted: where a letter has a bar, it goes over it on the way. */
  for (const one of extra) {
    if (!('bar' in one)) continue;
    const [x0, y0, x1, y1] = one.bar;
    let best = 0;
    let least = Infinity;

    for (let i = 0; i < line.length; i += 2) {
      const far = Math.hypot(line[i] - (x0 + x1) / 2, line[i + 1] - (y0 + y1) / 2);
      if (far < least) [least, best] = [far, i];
    }

    const [x, y] = [line[best], line[best + 1]];
    line.splice(best + 2, 0, x0, y0, x1, y1, x, y);
  }

  const dots = [0, 84, ...line.map((value, i) => (i % 2 ? value : value + 4))];
  const own = lengthOf(dots);
  const [x, y] = dots.slice(-2);
  /* Softly down to the ground. */
  const down = Array.from({ length: 8 }, (_, i) => (i + 1) / 8).flatMap((k) => [
    x + (Math.min(119, x + 13) - x) * k,
    y + (84 - y) * k * k * (3 - 2 * k),
  ]);

  const all = [...dots, ...down, 120, 84];
  return { picture: pathOf(all), share: own / lengthOf(all) };
}

/** Up to three pictures in the room of one. */
export function together(pictures: Picture[]): Picture {
  const some = pictures.slice(0, 3);
  if (!some.length) return NOTHING;
  if (some.length === 1) return some[0];
  const n = some.length;
  const k = n === 2 ? 0.62 : 0.46;

  return pathOf(
    some.flatMap((picture, i) => {
      const from = (120 / n) * (i + 0.5) - 60 * k;
      return dotsOf(picture).map((value, j) => (j % 2 ? 84 - (84 - value) * k : from + value * k));
    }),
  );
}
