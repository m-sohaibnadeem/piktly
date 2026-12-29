import { parse, settled, size, split, type Block } from './markdown';

export type Read = { block: Block; n: number; from: number };

/**
 * Reads the text again and again while it grows. Only the last block can still change, so every other one
 * is read once and stays the same object.
 */
export function createReader() {
  let known = new Map<string, { block: Block; n: number }>();

  return (text: string, live: boolean): Read[] => {
    const next: typeof known = new Map();
    const raws = split(live ? settled(text) : text);
    let from = 0;

    const blocks = raws.map((raw, i) => {
      const open = live && i === raws.length - 1;
      const key = (open ? '~' : '=') + raw;
      let one = known.get(key);

      if (!one) {
        const block = parse(raw, open)[0];
        one = { block, n: size(block) };
      }

      next.set(key, one);
      const read = { ...one, from };
      from += one.n;
      return read;
    });

    known = next;
    return blocks;
  };
}
