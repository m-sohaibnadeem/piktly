import fs from 'node:fs';
import path from 'node:path';
import { levelOf } from './levels.mjs';

export const SRC = path.resolve(import.meta.dirname, '../src');

const FOLDERS = {
  component: 'components',
  section: 'sections',
  background: 'backgrounds',
  page: 'templates',
};

/** Where a part is in src: `tabs` is in `components/tabs`. */
export const folderOf = (name) => (name === 'foundation' ? name : `${FOLDERS[levelOf(name)]}/${name}`);

/** Where a file goes in somebody's project: the level is left out. */
export const flat = (file) =>
  path
    .relative(SRC, file)
    .split(path.sep)
    .join('/')
    .replace(/^(?:components|sections|backgrounds|templates)\//, '');

/** The file that an import means. */
export function resolve(from, to) {
  const base = path.resolve(path.dirname(from), to);
  const hit = ['', '.tsx', '.ts']
    .map((end) => base + end)
    .find((f) => fs.statSync(f, { throwIfNoEntry: false })?.isFile());
  if (!hit) throw new Error(`${from}: can't find ${to}`);
  return hit;
}

/** The same imports, from where the file goes to. */
export const relink = (file, code) =>
  code.replace(/(\bfrom\s+|\bimport\s+|\bimport\()(['"])(\.[^'"\n]+)\2/g, (all, word, quote, to) => {
    const target = flat(resolve(file, to));
    const end = path.extname(to) ? '' : path.extname(target);
    const link = path.posix.relative(
      path.posix.dirname(flat(file)),
      end ? target.slice(0, -end.length) : target,
    );
    return `${word}${quote}${link.startsWith('.') ? link : `./${link}`}${quote}`;
  });
