// Icon fonts from flattened outlines (TTF + WOFF2).
import { Readable } from 'node:stream';
import { createRequire } from 'node:module';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
const require = createRequire(import.meta.url);
const { SVGIcons2SVGFontStream } = require('svgicons2svgfont');
const svg2ttf = require('svg2ttf');
const ttf2woff2 = require('ttf2woff2').default;

/** glyphs: [{ name, codepoint, d }] in a 24-unit box. */
export async function buildFont(fontName, glyphs) {
  const stream = new SVGIcons2SVGFontStream({
    fontName,
    fontHeight: 960,
    descent: 120,
    normalize: false,
    log: () => {},
  });
  const chunks = [];
  const done = new Promise((res, rej) => {
    stream.on('data', (c) => chunks.push(c));
    stream.on('end', res);
    stream.on('error', rej);
  });
  for (const g of glyphs) {
    const src = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="960" viewBox="0 0 24 24"><path d="${g.d}"/></svg>`;
    const s = Readable.from([src]);
    s.metadata = { name: g.name, unicode: [String.fromCodePoint(g.codepoint)] };
    stream.write(s);
  }
  stream.end();
  await done;
  const svgFont = Buffer.concat(chunks.map((c) => Buffer.from(c))).toString();
  const ttf = Buffer.from(
    svg2ttf(svgFont, { version: 'Version 1.0', description: 'Piktly', url: '', ts: 0 }).buffer,
  );
  const woff2 = ttf2woff2(ttf);
  return { ttf, woff2 };
}

/** Build several fonts at once, one per thread. jobs: [{ fontName, glyphs }] */
export async function buildFonts(jobs) {
  const out = [];
  let next = 0;
  const run = async () => {
    while (next < jobs.length) {
      const i = next++;
      out[i] = await new Promise((res, rej) => {
        const w = new Worker(new URL(import.meta.url), { workerData: jobs[i] });
        w.once('message', res);
        w.once('error', rej);
      });
    }
  };
  await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism(), 6) }, run));
  return out;
}
if (!isMainThread && workerData?.glyphs)
  parentPort.postMessage(await buildFont(workerData.fontName, workerData.glyphs));
