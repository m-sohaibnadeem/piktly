// An icon as something a canvas can draw: the same markup as everywhere else, read once.
import { toSvg } from '@piktly/core/runtime';
import { ICONS, type Variant } from '@/icons';
export type Drawn = { p: Path2D; o: number; fill?: boolean; w: number; cap: CanvasLineCap }[];
const kept = new Map<string, Drawn>();
export function drawn(name: string, variant: Variant): Drawn {
  const key = variant + name;
  let d = kept.get(key);
  if (d) return d;
  d = [];
  const svg = toSvg(ICONS[name], { variant, size: 24, optical: false, plain: true, uid: 'c' }).replace(
    /<(defs|mask|clipPath)[\s\S]*?<\/\1>/g,
    '',
  );
  const num = (s: string, k: string, or: number) => {
    const m = new RegExp(`(?:^|\\s)${k}="([^"]+)"`).exec(s);
    return m ? +m[1] : or;
  };
  let group = '';
  for (const [, close, tag, a] of svg.slice(svg.indexOf('>') + 1).matchAll(/<(\/?)(g|path)([^>]*)>/g)) {
    if (tag === 'g') {
      group = close ? '' : a;
      continue;
    }
    if (close) continue;
    const path = / d="([^"]+)"/.exec(a);
    if (!path) continue;
    const all = group + ' ' + a;
    const fill = /fill="currentColor"/.test(all);
    const o = num(group, 'opacity', 1) * num(a, 'opacity', 1);
    const w = num(all, 'stroke-width', 1.5);
    const last = d.at(-1);
    if (last && last.o === o && !!last.fill === fill && last.w === w) last.p.addPath(new Path2D(path[1]));
    else d.push({ p: new Path2D(path[1]), o, fill, w, cap: /linecap="butt"/.test(all) ? 'butt' : 'round' });
  }
  kept.set(key, d);
  return d;
}
/** Draws it with its middle at x, y. `pen` keeps the line this wide on the screen. */
export function ink(
  g: CanvasRenderingContext2D,
  d: Drawn,
  x: number,
  y: number,
  size: number,
  alpha = 1,
  pen?: number,
) {
  const k = size / 24;
  g.save();
  g.translate(x - size / 2, y - size / 2);
  g.scale(k, k);
  for (const q of d) {
    g.globalAlpha = q.o * alpha;
    if (q.fill) g.fill(q.p);
    else {
      g.lineWidth = pen ? pen / k : q.w;
      g.lineCap = q.cap;
      g.lineJoin = q.cap === 'butt' ? 'miter' : 'round';
      g.stroke(q.p);
    }
  }
  g.restore();
}
