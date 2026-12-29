// @piktly/core runtime — framework-agnostic rendering.
// An icon is { n: name, l: [[d, flags, part?], ...], s: solid path, h: sharp paths (0 = same as l),
//   q: sharp solid path, b: [soft, full] bulk paths, a: animSpec }.
// flags: 1 body · 2 tint · 4 dot · 8 cutter · 16 accent · 32 ghost · 64 knockout (badge) · 128 overlay (badge glyph) · 256 wash (tint only) · 512 quiet in Two-tone

export const VARIANTS = ['thin', 'light', 'line', 'bold', 'sharp', 'twotone', 'duotone', 'solid', 'sharp-solid', 'bulk'];
const BODY = 1, TINT = 2, DOT = 4, CUT = 8, ACCENT = 16, GHOST = 32, KNOCK = 64, OVER = 128, WASH = 256, QUIET = 512;
const BASE_WEIGHT = { thin: 0.75, light: 1, line: 1.5, bold: 2, duotone: 1.5, solid: 1.5, twotone: 1.5, bulk: 1.5, sharp: 1.5, 'sharp-solid': 1.5 };
// Cutters leave the same 1.5px gap on each side of their line at every weight.
const CUT_PAD = 3;
const r3 = (n) => Math.round(n * 1000) / 1000;

/**
 * Stroke width in icon units. With optical sizing on, strokes thicken slightly
 * below 24px and thin above it, so a 16px icon stays as crisp as a 48px one.
 */
export function strokeWidth({ variant = 'line', weight, size, optical = true } = {}) {
  const w = weight ?? BASE_WEIGHT[variant] ?? 1.5;
  const px = typeof size === 'number' ? size : typeof size === 'string' && /^\d+(\.\d+)?(px)?$/.test(size) ? parseFloat(size) : null;
  if (!optical || !px) return w;
  return r3(w * Math.min(1.35, Math.max(0.7, Math.pow(24 / px, 0.32))));
}

let uidCounter = 0;
export const nextUid = () => 'pk' + (++uidCounter).toString(36);

/**
 * Build a framework-neutral node tree: { tag, attrs, children }.
 * attrs use SVG attribute names; adapters convert as needed.
 */
export function iconTree(icon, opts = {}) {
  const variant = VARIANTS.includes(opts.variant) ? opts.variant : 'line';
  if (!opts.plain && opts.activeVariant !== variant && VARIANTS.includes(opts.activeVariant)) return reactiveTree(icon, opts, variant);
  const w = strokeWidth({ ...opts, variant });
  const plain = !!opts.plain;
  const C1 = plain ? opts.primary || 'currentColor' : 'var(--pk-primary,currentColor)';
  const C2 = plain ? opts.secondary || C1 : 'var(--pk-secondary,currentColor)';
  const size = opts.size ?? '1em';
  const [preset, part] = (opts.animation || icon.a || 'pop').split('@');
  const flat = variant === 'solid' || variant === 'sharp-solid' || variant === 'bulk';
  const targetParts = !!part && !flat;
  const svg = {
    xmlns: 'http://www.w3.org/2000/svg', width: size, height: size, viewBox: '0 0 24 24',
    fill: 'none', class: 'pk pk-' + icon.n + (opts.class ? ' ' + opts.class : ''),
    'data-variant': variant,
  };
  if (plain) { delete svg.class; delete svg['data-variant']; }
  if (opts.animate) { svg['data-animate'] = opts.animate; svg['data-anim'] = preset; }
  if (opts.swap) svg['data-swap'] = '';
  if (opts.title) { svg.role = 'img'; } else { svg['aria-hidden'] = 'true'; }
  const style = [];
  if (opts.primary) style.push('--pk-primary:' + opts.primary);
  if (opts.secondary) style.push('--pk-secondary:' + opts.secondary);
  if (opts.secondaryOpacity != null) style.push('--pk-secondary-opacity:' + opts.secondaryOpacity);
  if (style.length && !plain) svg.style = style.join(';');

  const children = [];
  if (opts.title) children.push({ tag: 'title', attrs: {}, text: String(opts.title) });

  const soft = plain ? { opacity: String(opts.secondaryOpacity ?? '.4') } : { class: 'pk-2' };
  if (flat) {
    const p = variant === 'bulk'
      ? [{ tag: 'path', attrs: { d: icon.b[0], fill: C2, ...soft } }, { tag: 'path', attrs: { d: icon.b[1], fill: C1, ...(plain ? {} : { class: 'pk-1' }) } }].filter((n) => n.attrs.d)
      : [{ tag: 'path', attrs: { d: variant === 'solid' ? icon.s : icon.q, fill: C1 } }];
    if (plain) children.push(...p); else children.push({ tag: 'g', attrs: { class: 'pk-g pk-t' }, children: p });
    return { tag: 'svg', attrs: svg, children };
  }

  const sharp = variant === 'sharp';
  const pen = sharp ? { 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter', 'stroke-miterlimit': 10 } : { 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const stroke = { stroke: C1, 'stroke-width': w, ...pen };
  const pathFor = ([d, f, p], extra = {}) => {
    const a = plain ? { d, ...extra } : { d, pathLength: '1', ...extra };
    if (f & DOT) a.fill = C1;
    const cls = [];
    if (p) cls.push('pk-p-' + p);
    if (targetParts && p === part) cls.push('pk-t');
    if (cls.length && !plain) a.class = cls.join(' ');
    return { tag: 'path', attrs: a };
  };
  const duo = variant === 'duotone';
  const twotone = variant === 'twotone';
  const all = sharp ? icon.l.map((e, i) => (icon.h[i] ? [icon.h[i], ...e.slice(1)] : e)) : icon.l;
  const els = all.filter((e) => !(e[1] & WASH)); // Washes are tint only, never a line. Cutters and badges clear a gap, then draw themselves on top.
  const top = (e) => e[1] & (CUT | KNOCK | OVER);
  const marks = (e) => (duo && e[1] & (ACCENT | GHOST)) || (twotone && e[1] & QUIET);
  const under = []; const over = [];
  if (duo) {
    // Fills sit in a soft layer; accents are drawn on top at full strength, so details stay readable.
    const fill = (e) => { const n = pathFor(e); n.attrs.fill = C2; delete n.attrs.pathLength; return n; };
    const tinted = all.filter((e) => e[1] & (BODY | TINT | WASH) && !(e[1] & (ACCENT | GHOST)));
    under.push({ tag: 'g', attrs: soft, children: tinted.filter((e) => !(e[1] & KNOCK)).map(fill) });
    const badges = tinted.filter((e) => e[1] & KNOCK);
    if (badges.length) over.push({ tag: 'g', attrs: soft, children: badges.map(fill) });
  }
  const g1 = plain ? {} : { class: 'pk-1' };
  const ghost = (e) => (e[1] & GHOST && !twotone ? { opacity: '.3' } : {});
  under.push({ tag: 'g', attrs: { ...g1, ...stroke }, children: els.filter((e) => !top(e) && !marks(e)).map((e) => pathFor(e, ghost(e))) });
  const accentGroup = (list) => ({ tag: 'g', attrs: { ...(twotone ? soft : plain ? {} : { class: 'pk-a' }), ...stroke, stroke: C2 }, children: list.map((e) => pathFor(e, ghost(e))) });
  const accents = els.filter((e) => marks(e) && !top(e));
  if (accents.length) under.push(accentGroup(accents));
  const tops = els.filter((e) => top(e) && !marks(e));
  if (tops.length) over.push({ tag: 'g', attrs: { ...g1, ...stroke }, children: tops.map((e) => pathFor(e)) });
  const topAccents = els.filter((e) => top(e) && marks(e));
  if (topAccents.length) over.push(accentGroup(topAccents));
  const clear = els.filter((e) => e[1] & (CUT | KNOCK));
  const groupKids = [];
  if (clear.length) {
    const id = opts.uid || nextUid();
    const pad = r3(w + CUT_PAD);
    children.push({ tag: 'defs', attrs: {}, children: [{ tag: 'mask', attrs: { id, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 24, height: 24 }, children: [
      { tag: 'rect', attrs: { width: 24, height: 24, fill: '#fff' } },
      ...clear.map(([d, f]) => ({ tag: 'path', attrs: { d, fill: f & KNOCK ? '#000' : 'none', stroke: '#000', 'stroke-width': pad, ...pen, 'stroke-linecap': sharp ? 'square' : 'round' } })),
    ] }] });
    groupKids.push({ tag: 'g', attrs: { mask: `url(#${id})` }, children: under }, ...over);
  } else groupKids.push(...under, ...over);
  if (plain) children.push(...groupKids);
  else children.push({ tag: 'g', attrs: { class: 'pk-g' + (targetParts ? '' : ' pk-t') }, children: groupKids });
  return { tag: 'svg', attrs: svg, children };
}

/**
 * Both styles in one icon. The stylesheet shows the active one while the nearest control around the
 * icon (or the icon itself) is pressed, selected, checked or current. No script is involved.
 */
function reactiveTree(icon, opts, variant) {
  const { activeVariant, ...o } = opts;
  const uid = o.uid || nextUid();
  const rest = iconTree(icon, { ...o, uid });
  const weight = o.weight && (o.weight * BASE_WEIGHT[activeVariant]) / BASE_WEIGHT[variant];
  const on = iconTree(icon, { ...o, variant: activeVariant, weight, title: undefined, uid: uid + 'on' });
  const title = o.title ? [rest.children.shift()] : [];
  rest.attrs['data-active-variant'] = activeVariant;
  // opacity="0" only matters before the stylesheet arrives.
  rest.children = [...title, { tag: 'g', attrs: { class: 'pk-off' }, children: rest.children }, { tag: 'g', attrs: { class: 'pk-on', opacity: 0 }, children: on.children }];
  return rest;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/** Serialise to an SVG string (SSR, web component, static files). */
export function toSvg(icon, opts = {}) {
  const render = (n) => {
    const attrs = Object.entries(n.attrs).map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
    const inner = n.text != null ? esc(n.text) : (n.children || []).map(render).join('');
    return inner ? `<${n.tag}${attrs}>${inner}</${n.tag}>` : `<${n.tag}${attrs}/>`;
  };
  return render(iconTree(icon, opts));
}

// ---------------- Motion ----------------
// Each preset: keyframes, duration (ms), easing, transform-origin, and box.
const SPRING = 'cubic-bezier(.34,1.56,.64,1)';
export const PRESETS = {
  pop: { k: '0%{transform:scale(1)}35%{transform:scale(1.2)}65%{transform:scale(.94)}100%{transform:scale(1)}', d: 600, e: SPRING },
  beat: { k: '0%,40%,100%{transform:scale(1)}15%,55%{transform:scale(1.16)}', d: 900, e: 'ease-in-out' },
  wiggle: { k: '0%,100%{transform:rotate(0)}15%{transform:rotate(14deg)}35%{transform:rotate(-12deg)}55%{transform:rotate(8deg)}75%{transform:rotate(-4deg)}', d: 800, e: 'ease-in-out', o: '50% 0%' },
  shake: { k: '0%,100%{transform:translateX(0)}20%{transform:translateX(-1.5px)}40%{transform:translateX(1.5px)}60%{transform:translateX(-1px)}80%{transform:translateX(1px)}', d: 500, e: 'ease-in-out' },
  spin: { k: 'from{transform:rotate(0)}to{transform:rotate(360deg)}', d: 1000, e: 'linear', box: 'view-box', o: '12px 12px', continuous: true },
  turn: { k: 'from{transform:rotate(0)}to{transform:rotate(180deg)}', d: 900, e: SPRING, box: 'view-box', o: '12px 12px' },
  'turn-back': { k: 'from{transform:rotate(0)}to{transform:rotate(-360deg)}', d: 900, e: SPRING, box: 'view-box', o: '12px 12px' },
  'nudge-right': { k: '0%,100%{transform:translateX(0)}45%{transform:translateX(2.5px)}', d: 600, e: SPRING },
  'nudge-left': { k: '0%,100%{transform:translateX(0)}45%{transform:translateX(-2.5px)}', d: 600, e: SPRING },
  'nudge-up': { k: '0%,100%{transform:translateY(0)}45%{transform:translateY(-2.5px)}', d: 600, e: SPRING },
  'nudge-down': { k: '0%,100%{transform:translateY(0)}45%{transform:translateY(2.5px)}', d: 600, e: SPRING },
  'nudge-out': { k: '0%,100%{transform:translate(0,0)}45%{transform:translate(2px,-2px)}', d: 600, e: SPRING },
  bounce: { k: '0%,100%{transform:translateY(0)}30%{transform:translateY(-3px)}55%{transform:translateY(0)}72%{transform:translateY(-1px)}', d: 800, e: 'ease-out' },
  float: { k: '0%,100%{transform:translate(0,0)}50%{transform:translate(1.5px,-1px)}', d: 1600, e: 'ease-in-out' },
  tilt: { k: '0%,100%{transform:rotate(0)}40%{transform:rotate(-16deg)}', d: 800, e: SPRING, box: 'view-box', o: '12px 12px' },
  swing: { k: '0%,100%{transform:rotate(0)}20%{transform:rotate(12deg)}45%{transform:rotate(-8deg)}70%{transform:rotate(4deg)}', d: 900, e: 'ease-in-out', o: '50% 0%' },
  flash: { k: '0%,50%,100%{opacity:1}25%,75%{opacity:.25}', d: 700, e: 'linear' },
  tada: { k: '0%,100%{transform:scale(1) rotate(0)}15%,25%{transform:scale(.92) rotate(-6deg)}40%,70%{transform:scale(1.12) rotate(6deg)}55%,85%{transform:scale(1.12) rotate(-6deg)}', d: 900, e: 'ease-in-out' },
  lift: { k: '0%,100%{transform:translateY(0) rotate(0)}40%{transform:translateY(-2px) rotate(-10deg)}', d: 700, e: SPRING, o: '0% 100%' },
  rise: { k: '0%,100%{transform:translateY(0)}40%{transform:translateY(-2px)}', d: 700, e: SPRING },
  slide: { k: '0%,100%{transform:translateX(0)}45%{transform:translateX(3px)}', d: 800, e: SPRING },
  'slide-back': { k: '0%,100%{transform:translateX(0)}45%{transform:translateX(-3px)}', d: 800, e: SPRING },
  sweep: { k: 'from{transform:rotate(0)}to{transform:rotate(360deg)}', d: 1400, e: 'cubic-bezier(.6,0,.4,1)', box: 'view-box', o: '12px 12px' },
  draw: { draw: true, d: 900, e: 'cubic-bezier(.65,0,.35,1)' },
  blink: { k: '0%,100%{transform:scaleY(1)}45%,55%{transform:scaleY(.1)}', d: 600, e: 'ease-in-out', o: '50% 50%' },
};

export function motionCss() {
  const css = [];
  const on = (name, sel) => [
    `.pk[data-animate=hover][data-anim=${name}]:hover ${sel}`,
    `:is(a,button,[role=button],summary,label,.pk-trigger):hover .pk[data-animate=hover][data-anim=${name}] ${sel}`,
    `.pk[data-animate=mount][data-anim=${name}] ${sel}`,
    `.pk[data-animate=click].pk-play[data-anim=${name}] ${sel}`,
  ].join(',');
  for (const [name, p] of Object.entries(PRESETS)) {
    if (p.draw) {
      css.push(`@keyframes pk-draw{0%{stroke-dasharray:1 1;stroke-dashoffset:1;opacity:0}10%{opacity:1}100%{stroke-dasharray:1 1;stroke-dashoffset:0}}`,
        `@keyframes pk-fade{0%,30%{opacity:0}100%{opacity:1}}`,
        `${on(name, '.pk-1 path')}{animation:pk-draw ${p.d}ms ${p.e} both}`,
        `${on(name, '.pk-2')}{animation:pk-fade ${p.d}ms ease both}`,
        `.pk[data-animate=loop][data-anim=draw] .pk-1 path{animation:pk-draw ${p.d * 2}ms ${p.e} infinite alternate}`,
        `:is(.pk[data-variant=solid],.pk[data-variant=sharp-solid],.pk[data-variant=bulk])[data-anim=draw] .pk-t{animation-name:pk-pop!important}`);
      continue;
    }
    css.push(`@keyframes pk-${name}{${p.k}}`);
    css.push(`.pk[data-anim=${name}] .pk-t{transform-box:${p.box || 'fill-box'};transform-origin:${p.o || '50% 50%'}}`);
    css.push(`${on(name, '.pk-t')}{animation:pk-${name} ${p.d}ms ${p.e} both}`);
    css.push(p.continuous
      ? `.pk[data-animate=loop][data-anim=${name}] .pk-t{animation:pk-${name} ${p.d}ms ${p.e} infinite}`
      : `.pk[data-animate=loop][data-anim=${name}] .pk-t{animation:pk-${name} ${p.d}ms ${p.e} infinite;animation-delay:.4s}`);
  }
  return css.join('\n');
}

/**
 * Controls that say they are on or off, in ARIA or in the data attributes component libraries use.
 * Each sets --pk-on, which inherits, so an icon follows the nearest one. Set --pk-on yourself (0 or 1)
 * for anything else, such as a hovered card.
 */
const OFF = ['[aria-pressed=false]', '[aria-pressed=mixed]', '[aria-selected=false]', '[aria-checked=false]', '[aria-checked=mixed]', '[aria-current=false]', '[data-state=off]', '[data-state=inactive]', '[data-state=unchecked]', '[data-active=false]', '[data-selected=false]', '[data-checked=false]'];
const ON = ['[aria-pressed=true]', '[aria-selected=true]', '[aria-checked=true]', '[aria-current]:not([aria-current=false],[aria-current=""])', '[data-state=on]', '[data-state=active]', '[data-state=checked]', '[data-active=true]', '[data-selected]:not([data-selected=false])', '[data-checked]:not([data-checked=false])', 'input:checked+label'];
export const reactiveCss = [
  `:where(${OFF.join(',')}){--pk-on:0}`,
  `:where(${ON.join(',')}){--pk-on:1}`,
  ':where(label:has(input:checked)){--pk-on:1}',
  '.pk-on,.pk-off{transform-box:view-box;transform-origin:12px 12px}',
  '.pk-on{opacity:var(--pk-on,0);transform:scale(calc(.6 + .4*var(--pk-on,0)))}',
  '.pk-off{opacity:calc(1 - var(--pk-on,0))}',
  '@media (prefers-reduced-motion:no-preference){.pk-on{transition:opacity .14s ease-out,transform .38s cubic-bezier(.34,1.8,.64,1)}.pk-off{transition:opacity .14s ease-out .06s}}',
].join('\n');

export const css = [
  // In the base layer, so utility classes such as Tailwind's "hidden" still win.
  '@layer base{.pk{display:inline-block;vertical-align:-.125em;flex-shrink:0;overflow:visible}}',
  '.pk .pk-2{opacity:var(--pk-secondary-opacity,.4)}',
  '.pk[data-swap] .pk-1{opacity:var(--pk-secondary-opacity,.4)}.pk[data-swap] .pk-2{opacity:1}',
  reactiveCss,
  '@media (prefers-reduced-motion:no-preference){', motionCss(), '}',
].join('\n');

/** Inject the stylesheet once (no-op during SSR). */
export function injectStyles(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc || doc.getElementById('pk-styles')) return;
  const el = doc.createElement('style'); el.id = 'pk-styles'; el.textContent = css;
  (doc.head || doc.documentElement).appendChild(el);
}

/** Replay a click animation on the icon (or its interactive parent). */
export function attachClick(svg) {
  if (!svg) return () => {};
  const host = svg.closest('a,button,[role=button],.pk-trigger') || svg;
  const play = () => { svg.classList.remove('pk-play'); void svg.getBoundingClientRect(); svg.classList.add('pk-play'); };
  host.addEventListener('click', play);
  return () => host.removeEventListener('click', play);
}
