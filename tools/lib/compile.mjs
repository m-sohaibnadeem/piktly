// Compile loaded icons into the runtime shape plus flattened outlines.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { ROLE_FLAGS } from './load.mjs';
import {
  toCubics,
  flattenSolid,
  flattenLine,
  flattenPrimary,
  flattenSecondary,
  quietElements,
  bulkLayers,
  flattenQuiet,
  withSharpPen,
  steady,
  THIN,
  LIGHT,
  STROKE,
  BOLD,
} from './geom.mjs';
import { sharpElements } from './sharp.mjs';
import { mini } from './mini.mjs';

// Browsers stroke a tiny circle with a wide pen as a ring with a hole in it.
function dotFix(d) {
  const r2 = (n) => +n.toFixed(3);
  let out = d;
  for (const s of toCubics(d)) {
    const pts = s.segs.flatMap((g) => [
      g[0],
      [0, 1].map((i) => (g[0][i] + 3 * g[1][i] + 3 * g[2][i] + g[3][i]) / 8),
    ]);
    if (!pts.length) continue;
    const [x, X] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))],
      [y, Y] = [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
    if (Math.max(X - x, Y - y) <= 3 && Math.abs(X - x - (Y - y)) < 0.1)
      out += `M${r2((x + X) / 2)} ${r2((y + Y) / 2)}h0`;
  }
  return out;
}

const compact = mini;

const QUIET = 512; // drawn in the quieter colour in Two-tone

export function compile(icon, { outlines = false } = {}) {
  const quiet = new Set(quietElements(icon.els));
  const sharp = sharpElements(icon.els);
  const l = icon.els.map((e) => {
    let f = quiet.has(e) ? QUIET : 0;
    for (const r of e.roles) f |= ROLE_FLAGS[r];
    const row = [compact(f & ROLE_FLAGS.f ? dotFix(e.d) : e.d), f];
    if (e.part) row.push(e.part);
    return row;
  });
  const h = sharp.map((e, i) => {
    const d = compact(e.d);
    return d === l[i][0] ? 0 : d;
  });
  const runtime = {
    n: icon.name,
    l,
    s: mini(steady(() => flattenSolid(icon.els))),
    h,
    q: mini(steady(() => withSharpPen(() => flattenSolid(sharp)))),
    b: steady(() => bulkLayers(icon.els)).map(mini),
    a: icon.anim,
  };
  if (!outlines) return { runtime };
  const loud = icon.els.filter((e) => !quiet.has(e));
  return {
    runtime,
    outlines: {
      thin: steady(() => flattenLine(icon.els, THIN)),
      light: steady(() => flattenLine(icon.els, LIGHT)),
      line: steady(() => flattenLine(icon.els, STROKE)),
      bold: steady(() => flattenLine(icon.els, BOLD)),
      solid: runtime.s,
      sharp: steady(() => withSharpPen(() => flattenLine(sharp, STROKE))),
      'sharp-solid': runtime.q,
      // two-layer styles: [front, back]
      duotone: steady(() => [flattenPrimary(icon.els, STROKE), flattenSecondary(icon.els, STROKE)]),
      twotone: steady(() => [flattenLine(loud, STROKE), flattenQuiet(icon.els, quiet, STROKE)]),
      bulk: [runtime.b[1], runtime.b[0]],
    },
  };
}

/**
 * Compile every icon, reusing earlier results for drawings that have not changed; new work is shared
 * between threads.
 */
export async function compileAll(icons) {
  const lib = path.dirname(new URL(import.meta.url).pathname);
  const file = path.resolve(lib, '../../node_modules/.cache/piktly/compiled.json');
  const code = createHash('sha1');
  for (const f of ['geom.mjs', 'sharp.mjs', 'mini.mjs', 'compile.mjs', 'pk.mjs'])
    code.update(fs.readFileSync(path.join(lib, f)));
  const salt = code.digest('hex');
  let old = {};
  try {
    old = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    /* first build */
  }
  const next = {};
  const todo = [];
  const keys = icons.map((ic) =>
    createHash('sha1')
      .update(
        salt + ic.name + ic.anim + JSON.stringify(ic.els.map((e) => [e.d, e.raw, [...e.roles], e.part])),
      )
      .digest('hex'),
  );
  icons.forEach((ic, i) => {
    if (old[keys[i]]) next[keys[i]] = old[keys[i]];
    else todo.push([keys[i], { name: ic.name, anim: ic.anim, els: ic.els }]);
  });
  const threads = todo.length < 40 ? 1 : Math.min(availableParallelism(), 8);
  const done =
    threads === 1
      ? [todo.map(([k, ic]) => [k, compile(ic, { outlines: true })])]
      : await Promise.all(
          Array.from(
            { length: threads },
            (_, t) =>
              new Promise((res, rej) => {
                const w = new Worker(new URL(import.meta.url), {
                  workerData: { compile: todo.filter((_x, i) => i % threads === t) },
                });
                w.once('message', res);
                w.once('error', rej);
              }),
          ),
        );
  for (const [k, v] of done.flat()) next[k] = v;
  if (todo.length) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(next));
  }
  return Object.fromEntries(icons.map((ic, i) => [ic.name, next[keys[i]]]));
}
if (!isMainThread && workerData?.compile)
  parentPort.postMessage(workerData.compile.map(([k, ic]) => [k, compile(ic, { outlines: true })]));
