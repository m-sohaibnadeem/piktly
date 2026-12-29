/** What all components have in common, checked before anything is written to the registry. */
import fs from 'node:fs';
import path from 'node:path';
import { SRC, folderOf } from '../files.mjs';

const TOKENS = {
  '--pk-ink': '#141815, #f1f4f1',
  '--pk-soft': '#5d655f, #a3aca6',
  '--pk-surface': '#fff, #1b201d',
  '--pk-pen': '#2b50c8, #8ca8ff',
  '--pk-good': '#1c8a45, #6fd592',
};
const SIZES = [12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 28, 32, 34, 36, 42];
const MOVES =
  /(?:^|[\s,])(?:all|transform|scale|translate|rotate|clip-path|width|height|inset|left|top|right|bottom|margin|padding|stroke-dashoffset|r)\b/;
/** Places that differ on purpose, and why. */
const FINE = {
  'date-picker font 8.5': 'the number on the leaf, which is part of the icon',
  'file-upload font 10.5': 'the letters on a drawn sheet of paper',
  'file-upload font 9': 'the same, on a small sheet',
  'article font 106': 'its first letter, as tall as three lines',
  'email-sign-up font 100': 'only measures a word, nobody sees it',
  'edit-in-place ring': 'the line under the words is its ring',
};

export function foundation(names) {
  const wrong = [];
  const say = (name, text) => wrong.push(`${name}: ${text}`);
  for (const name of names) {
    const dir = path.join(SRC, folderOf(name));
    const files = fs.readdirSync(dir).map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]);
    const css = files
      .filter(([f]) => f.endsWith('.css'))
      .map(([, t]) => t.replace(/\/\*[^]*?\*\//g, ''))
      .join('\n');
    const code = files
      .filter(([f]) => /\.tsx?$/.test(f))
      .map(([, t]) => t)
      .join('\n');
    for (const [, token, pair] of css.matchAll(/var\((--pk-[a-z]+),\s*light-dark\(([^)]*)\)/g))
      if (TOKENS[token] && TOKENS[token] !== pair)
        say(name, `${token} falls back to ${pair}, not ${TOKENS[token]}`);
    for (const [, pair] of css.matchAll(/--_error:\s*light-dark\(([^)]*)\)/g))
      if (pair !== '#c02626, #ff8080') say(name, `its red is ${pair}`);
    if (name !== 'foundation' && /stiffness:\s*\d/.test(code))
      say(
        name,
        'sets a stiffness by hand, which does not listen to the pace. Use spring(stiffness, damping)',
      );
    if (name !== 'foundation' && /type:\s*'spring'/.test(code))
      say(name, 'has a spring of its own. Start from snap, glide or settle');
    for (const [, n] of css.matchAll(/font(?:-size)?:[^;{}]*?(?<![\w.])([\d.]+)px/g))
      if (!SIZES.includes(+n) && !FINE[`${name} font ${n}`]) say(name, `text of ${n}px`);
    const calmCss = css.includes('prefers-reduced-motion');
    /* The shared scene tells a background when to stand still; the background must listen. */
    const calmJs =
      /useReducedMotion|useCalm\(|prefers-reduced-motion|MotionConfig/.test(code) ||
      (/useScene(?:<[^(]*>)?\(/.test(code) &&
        /\bcalm\(\w+(?:: boolean)?\) \{[^}]*cancelAnimationFrame/.test(code));
    if (
      !calmCss &&
      (/animation:(?!\s*none)/.test(css) ||
        [...css.matchAll(/transition:([^;}]*)/g)].some(([, t]) => MOVES.test(t)))
    )
      say(name, 'its CSS moves for people who asked for less movement');
    if (!calmJs && /requestAnimationFrame|\banimate\(|<motion\.|\.animate\(/.test(code))
      say(name, 'its code moves for people who asked for less movement');
    if (files.some(([, t]) => /createString\(/.test(t) && /step\(Math\.min\(/.test(t)))
      say(name, 'steps of different lengths: a string flies off the page with them on a fast screen');
    if (/outline:\s*none/.test(css) && !css.includes(':focus-visible') && !FINE[`${name} ring`])
      say(name, 'takes the ring of the keyboard away and gives none back');
    for (const [, v] of css.matchAll(/border-(?:[a-z]+-)*radius:\s*([^;}]+)/g))
      if (
        /(?<![\w.])(?:[4-9]|\d{2,})(?:\.\d+)?px/.test(v.replace(/calc\(var\(--pk-round[^;]*/, '')) &&
        !/^99+px/.test(v)
      )
        say(name, `a corner of its own: ${v}. Write calc(var(--pk-round, 1) * …px)`);
    for (const [, sel] of css
      .replace(/\([^()]*(?:\([^()]*\)[^()]*)*\)/g, (x) => (x.includes('.pkm-') ? '(.pkm-)' : '()'))
      .matchAll(/(?:^|[{};,])\s*(\[data-[^{};,]*?)(?=[\s>{,])/g))
      if (name !== 'foundation' && !sel.includes('.pkm-'))
        say(name, `${sel} would also catch things that are not ours. Begin with the class`);
    if (/borderRadius:\s*(?!99\b)\d/.test(code))
      say(name, 'a corner of its own in its code. Use corner() from springs');
    for (const [, sel, body] of css.matchAll(/([^{};]*:focus-visible[^{};]*)\{([^{}]*)\}/g))
      if (/(?:box-shadow|outline):[^;]*(?:0 0 0 [\d.]+px|\dpx solid) var\(--_ink\)/.test(body))
        say(name, `the ring at ${sel.trim()} is not the pen`);
    if (/<img(?![^>]*\balt=)/.test(code)) say(name, 'has a picture without alt');
  }
  if (wrong.length) {
    console.error(`Not on the foundation.\n${wrong.join('\n')}`);
    process.exit(1);
  }
}
