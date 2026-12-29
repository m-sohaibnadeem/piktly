// Draws docs/showcase-{light,dark}.svg, the picture at the top of the README.
//   node tools/showcase.mjs
import fs from 'node:fs';
import path from 'node:path';
import { loadIcons, ROOT } from './lib/load.mjs';
import { compile } from './lib/compile.mjs';
import { toSvg } from '../packages/core/src/runtime.js';

const WALL = `fox hot-air-balloon octopus cupcake unicorn cactus astronaut teapot rocket owl
  treasure-chest panda tulip camera koala crystal-ball strawberry turntable lighthouse sushi
  dinosaur mushroom paper-lantern elephant saxophone gingerbread-man potion butterfly guitar sailboat
  tiger torii-gate seahorse cherry-blossom moka-pot space-shuttle parrot disco-ball rocking-horse pretzel
  settings bell heart calendar-clock shield-check search message-heart folder-open sparkles wallet`
  .trim()
  .split(/\s+/);
const COLS = 10,
  CELL = 96,
  SIZE = 56;
const STYLES = ['duotone', 'line', 'solid', 'twotone', 'bulk'];
const icons = new Map((await loadIcons()).map((i) => [i.name, i]));
const rows = WALL.length / COLS;
const pad = (CELL - SIZE) / 2;

for (const [theme, ink, tint] of [
  ['light', '#14532d', '#22c55e'],
  ['dark', '#dcfce7', '#22c55e'],
]) {
  const body = WALL.map((name, i) => {
    const row = Math.floor(i / COLS),
      variant = STYLES[row];
    const svg = toSvg(compile(icons.get(name)).runtime, {
      variant,
      size: SIZE,
      optical: false,
      plain: true,
      uid: `s-${name}`,
      primary: ink,
      secondary: tint,
    });
    return svg.replace('<svg', `<svg x="${(i % COLS) * CELL + pad}" y="${row * CELL + pad}" color="${ink}"`);
  }).join('\n');
  const out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COLS * CELL} ${rows * CELL}" width="${COLS * CELL}" height="${rows * CELL}" role="img" aria-label="Fifty Piktly icons in Duotone, Line, Solid, Two-tone and Bulk">\n${body}\n</svg>\n`;
  fs.writeFileSync(path.join(ROOT, `docs/showcase-${theme}.svg`), out);
}
