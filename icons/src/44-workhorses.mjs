// Everyday app icons: alignment, levels, headings, tables, currencies, zodiac, dice, moon phases.
import { rotate, union, circle, rect, rays, poly, polar } from '../helpers.mjs';
export const category = 'Interface';
const kind = (category) => (tags, anim, svg, more) => ({ category, tags, anim, svg, computed: true, ...more });
const I = kind('Interface'), D = kind('Creative & Dev'), V = kind('Devices'), T = kind('Text Formatting'), C = kind('Commerce');
const M = kind('Mathematics'), A = kind('Arrows'), G = kind('Games & Sports'), N = kind('Weather & Nature'), P = kind('Media'), S = kind('Shapes'), Z = kind('Science & Space'), R = kind('Charts & Diagrams'), F = kind('Files'), O = kind('People & Status');
const dot = (x, y, r = 0.5) => `<circle class="f" cx="${x}" cy="${y}" r="${r}"/>`;
const bar = (x, y, w, h) => `<rect class="s" x="${x}" y="${y}" width="${w}" height="${h}" rx="1.25"/>`;
/** Swap x and y: turns a horizontal arrangement into the vertical one. */
const flip = (svg) => svg
  .replace(/<rect class="s" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g, '<rect class="s" x="$2" y="$1" width="$4" height="$3"')
  .replace(/M([\d.]+) ([\d.]+)([hv])([\d.]+)/g, (_, x, y, c, l) => `M${y} ${x}${c === 'h' ? 'v' : 'h'}${l}`);

const alignLeft = `<path class="a" d="M3.5 3v18"/>${bar(6.75, 5, 13.75, 5)}${bar(6.75, 14, 8.5, 5)}`;
const alignRight = `<path class="a" d="M20.5 3v18"/>${bar(3.5, 5, 13.75, 5)}${bar(8.75, 14, 8.5, 5)}`;
const alignCenter = `<path class="a" d="M12 2.5v2.5M12 10v4M12 19v2.5"/>${bar(4, 5, 16, 5)}${bar(7, 14, 10, 5)}`;
const spread = `<path class="a" d="M3 3v18M21 3v18"/>${bar(9, 6.5, 6, 11)}`;
const between = `<path class="a" d="M3 3v18M21 3v18"/>${bar(3, 6.5, 5, 11)}${bar(16, 6.5, 5, 11)}`;
const around = `<path class="a" d="M3 3v18M21 3v18"/>${bar(6, 6.5, 4.25, 11)}${bar(13.75, 6.5, 4.25, 11)}`;

const batteryShell = '<rect class="s" x="2.5" y="7" width="16.5" height="10" rx="2.75"/><path d="M21.5 10.75v2.5"/>';
const table = '<rect class="s" x="3" y="3.5" width="18" height="17" rx="2.5"/>';
const heading = (n) => `<path d="M3.5 5.5v13M12 5.5v13M3.5 12H12"/><path class="a" d="${n}"/>`;
const coinRing = '<circle class="s" cx="12" cy="12" r="9.5"/>';
const money = (tags, d) => C(`currency money ${tags}`, 'turn', `<path d="${d}"/>`);
const zodiac = (tags, d, more) => Z(`zodiac astrology horoscope star sign ${tags}`, 'draw', d, more);
const die = '<rect class="s" x="3" y="3" width="18" height="18" rx="4.5"/>';
const pip = (...pts) => pts.map(([x, y]) => `<circle class="f a" cx="${x}" cy="${y}" r="1.15"/>`).join('');
const lo = 7.75, mid = 12, hi = 16.25;
const moonRim = '<circle cx="12" cy="12" r="9.5"/>';

export default {
  // ---------- arrange ----------
  'align-start-vertical': D('objects left edge layout', 'nudge-left', alignLeft),
  'align-center-vertical': D('objects middle axis layout', 'pop', alignCenter),
  'align-end-vertical': D('objects right edge layout', 'nudge-right', alignRight),
  'align-start-horizontal': D('objects top edge layout', 'nudge-up', flip(alignLeft)),
  'align-center-horizontal': D('objects middle axis layout', 'pop', flip(alignCenter)),
  'align-end-horizontal': D('objects bottom edge layout', 'nudge-down', flip(alignRight)),
  'justify-center': D('distribute space flex layout', 'pop', spread),
  'space-between': D('distribute flex justify layout', 'nudge-out', between),
  'space-around': D('distribute flex justify layout', 'nudge-out', around),
  'justify-center-vertical': D('distribute space flex layout', 'pop', flip(spread)),
  'space-between-vertical': D('distribute flex justify layout', 'nudge-up', flip(between)),
  'space-around-vertical': D('distribute flex justify layout', 'nudge-up', flip(around)),

  // ---------- panels ----------
  'sidebar-open': I('panel expand show navigation', 'nudge-right', `<rect class="s" x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/><path class="a" d="m13.5 9.25 2.75 2.75-2.75 2.75"/>`),
  'sidebar-close': I('panel collapse hide navigation', 'nudge-left', `<rect class="s" x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/><path class="a" d="M16.25 9.25 13.5 12l2.75 2.75"/>`),
  'panel-right-open': I('drawer expand inspector', 'nudge-left', `<rect class="s" x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/><path class="a" d="M10.5 9.25 7.75 12l2.75 2.75"/>`),
  'panel-right-close': I('drawer collapse inspector', 'nudge-right', `<rect class="s" x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/><path class="a" d="M7.75 9.25 10.5 12l-2.75 2.75"/>`),
  'panel-bottom-open': I('drawer expand console', 'nudge-up', `<rect class="s" x="3" y="4" width="18" height="16" rx="3"/><path d="M3 15h18"/><path class="a" d="M9.25 11 12 8.25 14.75 11"/>`),
  'panel-bottom-close': I('drawer collapse console', 'nudge-down', `<rect class="s" x="3" y="4" width="18" height="16" rx="3"/><path d="M3 15h18"/><path class="a" d="M9.25 8.25 12 11l2.75-2.75"/>`),
  'split-view': I('columns side by side compare', 'nudge-out', `<path class="s" d="M5.5 4H9.5V20H5.5A2.5 2.5 0 0 1 3 17.5v-11A2.5 2.5 0 0 1 5.5 4zM14.5 4h4A2.5 2.5 0 0 1 21 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-4z"/><path class="a" d="M12 2.5v19"/>`),
  masonry: I('gallery layout grid pinterest style', 'pop', `${bar(3, 3, 8, 11)}${bar(13, 3, 8, 6)}${bar(3, 16, 8, 5)}${bar(13, 11, 8, 10)}`),
  bento: I('layout grid dashboard cards', 'pop', `${bar(3, 3, 11, 8)}${bar(16, 3, 5, 8)}${bar(3, 13, 5, 8)}${bar(10, 13, 11, 8)}`),

  // ---------- small interface parts ----------
  badge: I('label seal sticker award', 'turn', `<path class="s" d="${poly(Array.from({ length: 16 }, (_, i) => polar(12, 12, i % 2 ? 8.1 : 9.9, i * 22.5)))}"/>`),
  'badge-plus': I('new add seal sticker', 'pop', `<path class="s" d="${poly(Array.from({ length: 16 }, (_, i) => polar(12, 12, i % 2 ? 8.1 : 9.9, i * 22.5)))}"/><path class="a" d="M12 8.5v7M8.5 12h7"/>`),
  'badge-x': I('rejected invalid seal', 'shake', `<path class="s" d="${poly(Array.from({ length: 16 }, (_, i) => polar(12, 12, i % 2 ? 8.1 : 9.9, i * 22.5)))}"/><path class="a" d="m9.5 9.5 5 5M14.5 9.5l-5 5"/>`),
  'badge-alert': I('warning seal attention', 'shake', `<path class="s" d="${poly(Array.from({ length: 16 }, (_, i) => polar(12, 12, i % 2 ? 8.1 : 9.9, i * 22.5)))}"/><path class="a" d="M12 7.75v4.75"/><circle class="f a" cx="12" cy="15.75" r=".5"/>`),
  'badge-help': I('question seal support', 'wiggle', `<path class="s" d="${poly(Array.from({ length: 16 }, (_, i) => polar(12, 12, i % 2 ? 8.1 : 9.9, i * 22.5)))}"/><path class="a" d="M9.9 9.9a2.15 2.15 0 1 1 3.2 1.9c-.7.4-1.1.85-1.1 1.6"/><circle class="f a" cx="12" cy="16" r=".4"/>`),
  'check-check': I('read delivered done all double', 'draw', `<path d="M2.75 12.75 7 17l9.25-10"/><path class="a" d="m11.75 16.5.5.5L21.25 7"/>`),
  'radio-selected': I('option button form choice', 'pop', `<circle class="s" cx="12" cy="12" r="9.5"/><circle class="a" cx="12" cy="12" r="4"/>`),
  'color-picker': I('hue swatch palette form', 'pop', `<rect class="s" x="3" y="3" width="18" height="12.5" rx="2.5"/><circle class="a" cx="14.75" cy="8" r="2"/><path d="M3.75 19.75h16.5"/><circle class="k s" cx="8.5" cy="19.75" r="1.6"/>`),
  'calendar-range': I('date period span schedule', 'pop', `<rect class="s" x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 9.5h18"/><path class="a" d="M7 13.5h6.5M10.5 17h6.5"/>`),
  'calendar-clock': I('schedule time appointment', 'pop', `<path class="s" d="M6 4.5h12a3 3 0 0 1 3 3V18a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3z"/><path d="M8 2.5v4M16 2.5v4M3 9.5h18"/><circle class="k s" cx="17" cy="16.75" r="4.75"/><path class="o" d="M17 14.5v2.5l1.5 1"/>`),
  'clock-forward': I('snooze later skip time', 'turn', `<path d="M21.25 12a9.25 9.25 0 1 1-2.75-6.6L21 7.75M21 3.75v4h-4"/><path class="a" d="M12 7v5.25l3.25 1.75"/>`),
  'eye-closed': I('hidden asleep private lashes', 'blink', `<path d="M3 9.5c2.25 3.25 5.25 5 9 5s6.75-1.75 9-5"/><path class="a" d="M12 14.5V18M7.25 13.6 5.75 16.75M16.75 13.6l1.5 3.15M3.9 10.7 2.5 12.5M20.1 10.7l1.4 1.8"/>`, { nudge: [0, -1.75] }),
  'link-break': I('unlink disconnect detach broken', 'shake', `<path d="m9.5 7.75 2.25-2.25a4.75 4.75 0 0 1 6.75 6.75L16.25 14.5M14.5 16.25l-2.25 2.25a4.75 4.75 0 0 1-6.75-6.75L7.75 9.5"/><path class="a" d="M8.25 2.75v2M2.75 8.25h2M15.75 21.25v-2M21.25 15.75h-2"/>`),
  'zoom-fit': I('fit screen frame view', 'pop', `<path d="M3 8V5.5A2.5 2.5 0 0 1 5.5 3H8M16 3h2.5A2.5 2.5 0 0 1 21 5.5V8M21 16v2.5a2.5 2.5 0 0 1-2.5 2.5H16M8 21H5.5A2.5 2.5 0 0 1 3 18.5V16"/><rect class="s" x="7.5" y="7.5" width="9" height="9" rx="1.75"/>`),
  focus: I('target frame center autofocus', 'pop', `<path d="M3 8V5.5A2.5 2.5 0 0 1 5.5 3H8M16 3h2.5A2.5 2.5 0 0 1 21 5.5V8M21 16v2.5a2.5 2.5 0 0 1-2.5 2.5H16M8 21H5.5A2.5 2.5 0 0 1 3 18.5V16"/><circle class="s" cx="12" cy="12" r="3.5"/>`),
  'text-scan': I('ocr read document capture', 'pop', `<path d="M3 8V5.5A2.5 2.5 0 0 1 5.5 3H8M16 3h2.5A2.5 2.5 0 0 1 21 5.5V8M21 16v2.5a2.5 2.5 0 0 1-2.5 2.5H16M8 21H5.5A2.5 2.5 0 0 1 3 18.5V16"/><path class="a" d="M7.5 8.75h9M7.5 12h9M7.5 15.25h5"/>`),

  // ---------- arrows ----------
  'arrow-down-up': A('sort swap transfer data', 'nudge-up', `<path d="M7.5 4v16M3.75 16.25 7.5 20l3.75-3.75"/><path class="a" d="M16.5 20V4M12.75 7.75 16.5 4l3.75 3.75"/>`),
  'arrow-right-left': A('exchange swap transfer convert', 'nudge-right', `<path d="M4 7.5h16M16.25 3.75 20 7.5l-3.75 3.75"/><path class="a" d="M20 16.5H4M7.75 12.75 4 16.5l3.75 3.75"/>`),
  'arrow-bounce': A('rebound hop jump', 'bounce', `<path d="M3 8c3.5 0 5.5 4 6 11.5C9.75 12.5 13 7 20 7"/><path class="a" d="M16.5 3.5 20 7l-3.5 3.5"/>`),
  'arrow-curve-up': A('growth increase bend', 'nudge-up', `<path d="M3.5 19.5c8.5 0 13-4.5 13-14"/><path class="a" d="M12.75 9l3.75-4.5L20.5 9"/>`),
  'arrow-curve-down': A('decrease drop bend', 'nudge-down', `<path d="M3.5 4.5c8.5 0 13 4.5 13 14"/><path class="a" d="M12.75 15l3.75 4.5L20.5 15"/>`),
  'arrow-branch': A('fork route option path', 'nudge-right', `<path d="M3 12h4.5c4 0 4-5.5 8-5.5H20M7.5 12c4 0 4 5.5 8 5.5H20"/><path class="a" d="M17.25 3.5 20.25 6.5l-3 3M17.25 14.5l3 3-3 3"/>`),
  'arrows-out-cardinal': A('drag pan expand directions', 'nudge-out', `<path d="M12 9V2.75M12 15v6.25M9 12H2.75M15 12h6.25"/><path class="a" d="M9.25 5.5 12 2.75l2.75 2.75M9.25 18.5 12 21.25l2.75-2.75M5.5 9.25 2.75 12l2.75 2.75M18.5 9.25 21.25 12l-2.75 2.75"/>`),

  // ---------- levels ----------
  'battery-empty': V('charge power dead', 'blink', '<rect class="w" x="2.5" y="7" width="16.5" height="10" rx="2.75"/><rect x="2.5" y="7" width="16.5" height="10" rx="2.75"/><path d="M21.5 10.75v2.5"/>'),
  'battery-medium': V('charge power half', 'blink', `${batteryShell}<path class="a" d="M6.5 10.5v3M10 10.5v3"/>`),
  'battery-full': V('charge power complete', 'pop', `${batteryShell}<path class="a" d="M6.25 10.5v3M9.25 10.5v3M12.25 10.5v3M15.25 10.5v3"/>`),
  'battery-warning': V('charge power alert low', 'shake', `${batteryShell}<path class="a" d="M10.75 9.75v2.25"/><circle class="f a" cx="10.75" cy="14.35" r=".3"/>`),
  'battery-plus': V('charge power add health', 'pop', `${batteryShell}<path class="a" d="M10.75 9.75v4.5M8.5 12H13"/>`),
  'wifi-low': V('signal weak network wireless', 'beat', `<circle class="f" cx="12" cy="18.5" r=".5"/><path d="M8.5 15.25a5 5 0 0 1 7 0"/><path class="g" d="M5.25 11.75a9.75 9.75 0 0 1 13.5 0M2.25 8.25a14.25 14.25 0 0 1 19.5 0"/>`),
  'wifi-medium': V('signal network wireless', 'beat', `<circle class="f" cx="12" cy="18.5" r=".5"/><path d="M8.5 15.25a5 5 0 0 1 7 0M5.25 11.75a9.75 9.75 0 0 1 13.5 0"/><path class="g" d="M2.25 8.25a14.25 14.25 0 0 1 19.5 0"/>`),
  'signal-low': V('bars cellular reception weak', 'pop', `<path d="M5 20v-3"/><path class="g" d="M9.65 20v-6.5M14.35 20V10M19 20V5"/>`),
  'signal-medium': V('bars cellular reception', 'pop', `<path d="M5 20v-3M9.65 20v-6.5"/><path class="g" d="M14.35 20V10M19 20V5"/>`),
  'signal-high': V('bars cellular reception strong', 'pop', `<path d="M5 20v-3M9.65 20v-6.5M14.35 20V10"/><path class="g" d="M19 20V5"/>`),
  airplay: V('stream cast mirror display', 'nudge-up', `<path d="M6.5 17H5a2.25 2.25 0 0 1-2.25-2.25v-8A2.25 2.25 0 0 1 5 4.5h14a2.25 2.25 0 0 1 2.25 2.25v8A2.25 2.25 0 0 1 19 17h-1.5"/><path class="s" d="M12 13.5 17 20H7z"/>`, { nudge: [0, 0] }),
  'game-console': V('handheld portable play', 'wiggle', `<rect class="s" x="2.5" y="6.5" width="19" height="11" rx="3.5"/><path d="M7.75 6.5v11M16.25 6.5v11"/><path class="a" d="M5.1 10v.01M5.1 14v.01M18.9 10v.01M18.9 14v.01"/>`),
  'printer-3d': V('additive maker prototype', 'nudge-right', `<path d="M4 20.75V5a1.75 1.75 0 0 1 1.75-1.75h12.5A1.75 1.75 0 0 1 20 5v15.75M2.5 20.75h19M4 8h16"/><path class="s" d="M10 8h4v2.25L12 12.5l-2-2.25z"/><path class="s" d="M8.5 15.25h7v5.5h-7z"/>`),

  // ---------- text ----------
  'heading-1': T('h1 title seo markdown', 'pop', heading('M16 11.5l2.75-1.75v8.75')),
  'heading-2': T('h2 title seo markdown', 'pop', heading('M15.75 11.85a2.4 2.4 0 1 1 4.35 1.5L15.75 18.5h4.75')),
  'heading-3': T('h3 title seo markdown', 'pop', heading('M15.75 9.75h4.5l-2.5 3.35a2.75 2.75 0 1 1-2.1 4.4')),
  'heading-4': T('h4 title seo markdown', 'pop', heading('M19 18.5V9.75l-3.75 6.1h5.5')),
  'heading-5': T('h5 title seo markdown', 'pop', heading('M20.25 9.75H16.5l-.5 3.75c2-.9 4.6-.15 4.6 2.25 0 2.6-3.25 3.65-5.1 2')),
  'heading-6': T('h6 title seo markdown', 'pop', heading('M19.5 9.75c-2.25 1-3.75 3.35-3.75 6.1a2.45 2.45 0 1 0 1.1-2.05')),
  'drop-cap': T('initial paragraph typography', 'pop', `<path d="M3 12.5 6.75 3.75 10.5 12.5M4.4 9.5h4.7"/><path class="a" d="M14 5.5h7M14 11h7M3 16.5h18M3 20.75h12"/>`),
  'text-quote': T('citation blockquote passage', 'nudge-right', `<path class="a" d="M3.5 5v14"/><path d="M8 6h12.5M8 12h12.5M8 18h7.5"/>`),
  'text-search': T('find words lookup document', 'pop', `<path d="M3.5 5.5h17M3.5 11h5.5M3.5 16.5h5"/><circle class="s" cx="15.25" cy="14.25" r="3.75"/><path d="m18 17 3 3"/>`),
  'list-minus': T('remove item bullets', 'nudge-left', `<path d="M3.5 6h17M3.5 12h9M3.5 18h9"/><path class="a" d="M16 15h5"/>`),
  'list-music': T('playlist queue tracks', 'bounce', `<path d="M3.5 6h9.5M3.5 11.5h8M3.5 17h5.5"/><path d="M17 16.75V5.5l4 1.75"/><circle class="s" cx="14.5" cy="16.75" r="2.5"/>`),
  ampersand: T('and symbol typography character', 'pop', `<path d="M19 20 8.2 8.9a3.35 3.35 0 0 1 2.4-5.65 3.1 3.1 0 0 1 3.15 3.1c0 3.65-8.25 4.4-8.25 9.65a4.75 4.75 0 0 0 4.9 4.75c4.35 0 7.1-3.25 8.1-8.25"/>`),
  asterisk: T('star required wildcard footnote', 'spin', `<path d="${rays(12, 12, 0, 8.5, 6, 30)}"/>`),
  'section-sign': T('legal paragraph clause law', 'pop', `<path d="M16 6.25C15.5 4.25 14 3 12 3S8.25 4.25 8.25 6.25c0 4 7.75 4.25 7.75 8.5 0 1.35-.85 2.35-2.25 2.9"/><path d="M8 17.75c.5 2 2 3.25 4 3.25s3.75-1.25 3.75-3.25c0-4-7.75-4.25-7.75-8.5 0-1.35.85-2.35 2.25-2.9"/>`),

  // ---------- tables ----------
  'table-row-insert': R('add row spreadsheet grid', 'nudge-down', `<rect class="s" x="3" y="3" width="18" height="9.5" rx="2.25"/><path d="M3 7.75h18M12 3v9.5"/><path class="a" d="M12 15.5v5.75M9.1 18.4h5.8"/>`),
  'table-row-remove': R('delete row spreadsheet grid', 'nudge-up', `<rect class="s" x="3" y="3" width="18" height="9.5" rx="2.25"/><path d="M3 7.75h18M12 3v9.5"/><path class="a" d="m9.75 16.25 4.5 4.5M14.25 16.25l-4.5 4.5"/>`),
  'table-column-insert': R('add column spreadsheet grid', 'nudge-right', `<rect class="s" x="3" y="3" width="9.5" height="18" rx="2.25"/><path d="M7.75 3v18M3 12h9.5"/><path class="a" d="M18.4 9.1v5.8M15.5 12h5.75"/>`),
  'table-column-remove': R('delete column spreadsheet grid', 'nudge-left', `<rect class="s" x="3" y="3" width="9.5" height="18" rx="2.25"/><path d="M7.75 3v18M3 12h9.5"/><path class="a" d="m16.25 9.75 4.5 4.5M20.75 9.75l-4.5 4.5"/>`),
  'cells-merge': R('combine join spreadsheet table', 'pop', `${table}<path d="M12 3.5v3.25M12 17.25v3.25"/><path class="a" d="M6 12h3.75M7.75 9.75 10 12l-2.25 2.25M18 12h-3.75M16.25 9.75 14 12l2.25 2.25"/>`),
  'cells-split': R('divide separate spreadsheet table', 'nudge-out', `${table}<path d="M12 3.5v17"/><path class="a" d="M9.25 9.75 7 12l2.25 2.25M14.75 9.75 17 12l-2.25 2.25"/>`),
  'pivot-table': R('summary report spreadsheet analysis', 'turn', `${table}<path d="M3 9h18M9 3.5v17"/><path class="a" d="M12.5 17.25h2.25a2.5 2.5 0 0 0 2.5-2.5V12.5M15.75 14l1.5-1.5 1.5 1.5"/>`),
  treemap: R('chart proportion hierarchy blocks', 'pop', `<rect class="s" x="3" y="3" width="18" height="18" rx="2.5"/><path d="M12 3v18M12 10h9M16.5 10v11"/><path class="a" d="M3 15h9"/>`),
  heatmap: R('chart density matrix grid', 'pop', `${bar(3, 3, 5, 5)}<rect class="a" x="9.5" y="3" width="5" height="5" rx="1.25"/>${bar(16, 3, 5, 5)}<rect class="a" x="3" y="9.5" width="5" height="5" rx="1.25"/>${bar(9.5, 9.5, 5, 5)}<rect class="a" x="16" y="9.5" width="5" height="5" rx="1.25"/>${bar(3, 16, 5, 5)}${bar(9.5, 16, 5, 5)}<rect class="a" x="16" y="16" width="5" height="5" rx="1.25"/>`),
  'venn-diagram': R('overlap intersection sets compare', 'nudge-out', `<circle class="s" cx="8.75" cy="12" r="6"/><circle class="s" cx="15.25" cy="12" r="6"/>`),
  sankey: R('flow diagram chart stream', 'nudge-right', `<path class="s" d="M3 4h2.5v7H3zM3 14h2.5v6H3zM18.5 4H21v4.5h-2.5zM18.5 11.5H21V20h-2.5z"/><path class="a" d="M5.5 6c7 0 6 .25 13 .25M5.5 9.5c7 0 6 4.5 13 4.5M5.5 17.25c7 0 6 .5 13 .5"/>`),
  'normal-curve': R('bell distribution statistics gaussian', 'draw', `<path class="s" d="M3 17.5c5 0 5.5-12.5 9-12.5s4 12.5 9 12.5z"/><path class="a" d="M12 5v12.5"/><path d="M3 20.75h18"/>`),
  'chart-pyramid': R('levels tier maslow diagram', 'pop', `<path class="s" d="M12 3 21 20.5H3z"/><path d="M8.9 9h6.2M5.8 15h12.4"/>`),

  // ---------- currency ----------
  won: money('korean krw', 'M3 5l4 14.5L12 6l5 13.5L21 5M2.75 10.25h18.5M2.75 14h18.5'),
  ruble: money('russian rub', 'M8.5 20.5v-17h5.25a4.75 4.75 0 0 1 0 9.5H5.5M5.5 16.75h8.5'),
  lira: money('turkish try', 'M9.5 3.25v13.5a3.5 3.5 0 0 0 3.5 3.5c3 0 5.25-2.75 5.25-6.5M6 11.5l8-3.75M6 15.5l8-3.75'),
  peso: money('philippine php', 'M8 20.5v-17h4.75a5 5 0 0 1 0 10H8M4.75 7h14.5M4.75 10.25h14.5'),
  franc: money('swiss chf french', 'M8.5 20.5v-17h9.25M8.5 11.25H16M5.75 16h7'),
  naira: money('nigerian ngn', 'M7 20.5v-17l10 17v-17M3.75 9.75h16.5M3.75 14.25h16.5'),
  baht: money('thai thb', 'M7.5 5.25h5.25a3.35 3.35 0 0 1 0 6.75H7.5zM7.5 12h6.25a3.4 3.4 0 0 1 0 6.75H7.5zM11.25 2.75v18.5'),
  dong: money('vietnamese vnd', 'M16 3v14.5M12.75 6h6.5M16 13.25a4.25 4.25 0 1 1-8.5 0 4.25 4.25 0 0 1 8.5 0zM6.5 20.75h10.5'),
  shekel: money('israeli ils', 'M5 20V4.25h5.25a4.25 4.25 0 0 1 4.25 4.25v6.25M9.5 9.25V20h5.25A4.25 4.25 0 0 0 19 15.75V4.25'),
  cent: money('penny coin usd', 'M17 8.25A5.75 5.75 0 0 0 12.25 5.75c-3.35 0-5.75 2.65-5.75 6.25s2.4 6.25 5.75 6.25A5.75 5.75 0 0 0 17 15.75M12.25 2.75v18.5'),
  'rupee-circle': C('currency money inr indian coin', 'turn', `${coinRing}<path class="a" d="M8.5 7.5h7M8.5 10.5h7M8.5 7.5h2c4 0 4 6 0 6h-2l5 4"/>`),
  'dollar-circle': C('currency money usd coin price', 'turn', `${coinRing}<path class="a" d="M14.9 9.4c-.5-.9-1.5-1.4-2.9-1.4-1.7 0-2.9.75-2.9 2 0 2.8 6 1.25 6 4 0 1.3-1.3 2.1-3.1 2.1-1.5 0-2.6-.55-3.1-1.5M12 6.5V8M12 16.1v1.4"/>`),
  'bitcoin-circle': C('currency crypto btc coin', 'turn', `${coinRing}<path class="a" d="M9.75 8h3.1a1.9 1.9 0 0 1 0 3.85h-3.1zM9.75 11.85h3.6a2.05 2.05 0 0 1 0 4.15h-3.6zM11.75 6.5V8M11.75 16v1.5M8.25 8h1.5M8.25 16h1.5"/>`),
  'cent-circle': C('currency money penny coin', 'turn', `${coinRing}<path class="a" d="M14.75 9.85A3.35 3.35 0 0 0 12 8.5c-1.9 0-3.25 1.5-3.25 3.5s1.35 3.5 3.25 3.5a3.35 3.35 0 0 0 2.75-1.35M12 6.5v11"/>`),

  // ---------- mathematics ----------
  parentheses: M('brackets round group code', 'nudge-out', `<path d="M8.5 3.5C6 5.5 4.75 8.4 4.75 12S6 18.5 8.5 20.5M15.5 3.5C18 5.5 19.25 8.4 19.25 12s-1.25 6.5-3.75 8.5"/>`),
  union: M('sets cup combine logic', 'pop', `<path d="M5.5 4v9.5a6.5 6.5 0 0 0 13 0V4"/>`),
  intersection: M('sets cap common logic', 'pop', `<path d="M5.5 20v-9.5a6.5 6.5 0 0 1 13 0V20"/>`),
  'empty-set': M('null nothing void zero', 'turn', `<circle class="s" cx="12" cy="12" r="7.5"/><path d="M4 20 20 4"/>`),
  'element-of': M('sets member belongs logic', 'nudge-left', `<path d="M19 4.5h-6.5a7.5 7.5 0 0 0 0 15H19M5 12h14"/>`),
  delta: M('change difference triangle greek', 'pop', `<path class="s" d="M12 4 21 20H3z"/>`),
  lambda: M('function greek calculus serverless', 'pop', `<path d="M5.5 4h2.4a2 2 0 0 1 1.85 1.2L16.25 20H18.5M11.75 9.75 5.5 20"/>`),
  factorial: M('exclamation product permutation', 'pop', `<path d="M4 11v8.5M4 14.5a3.75 3.75 0 0 1 7.5 0v5"/><path class="a" d="M17.5 4v11"/><circle class="f a" cx="17.5" cy="19" r=".75"/>`),
  matrix: M('array linear algebra grid', 'pop', `<path d="M7 3.5H4v17h3M17 3.5h3v17h-3"/><circle class="f a" cx="9.25" cy="8.5" r=".85"/><circle class="f a" cx="14.75" cy="8.5" r=".85"/><circle class="f a" cx="9.25" cy="15.5" r=".85"/><circle class="f a" cx="14.75" cy="15.5" r=".85"/>`),
  radius: M('circle measure geometry distance', 'draw', `<circle class="s" cx="12" cy="12" r="9.5"/><path class="a" d="M12 12h9.25"/><circle class="f" cx="12" cy="12" r="1"/>`),
  diameter: M('circle measure geometry width', 'draw', `<circle class="s" cx="12" cy="12" r="9.5"/><path class="a" d="M5.3 18.7 18.7 5.3"/>`),

  // ---------- shapes ----------
  trapezoid: S('geometry quadrilateral polygon', 'pop', `<path class="s" d="M7.5 5.5h9l5 13h-19z"/>`),
  rhombus: S('geometry diamond polygon lozenge', 'pop', `<path class="s" d="M12 2.75 18.75 12 12 21.25 5.25 12z"/>`),
  heptagon: S('geometry polygon seven', 'turn', `<path class="s" d="${poly([0, 1, 2, 3, 4, 5, 6].map((i) => polar(12, 12.35, 9.9, i * (360 / 7) - 90)))}"/>`),
  'rectangle-horizontal': S('landscape box shape ratio', 'pop', `<rect class="s" x="2.5" y="5.5" width="19" height="13" rx="2.75"/>`),
  'rectangle-vertical': S('portrait box shape ratio', 'pop', `<rect class="s" x="5.5" y="2.5" width="13" height="19" rx="2.75"/>`),
  squircle: S('superellipse rounded app icon', 'pop', `<path class="s" d="M12 2.75c7.25 0 9.25 2 9.25 9.25s-2 9.25-9.25 9.25S2.75 19.25 2.75 12 4.75 2.75 12 2.75z"/>`),
  'pill-shape': S('capsule stadium rounded', 'pop', `<rect class="s" x="2.5" y="7" width="19" height="10" rx="5"/>`),
  'square-dashed': S('selection placeholder drop zone', 'turn', `<path d="M3 8V6a3 3 0 0 1 3-3h2M16 3h2a3 3 0 0 1 3 3v2M21 16v2a3 3 0 0 1-3 3h-2M8 21H6a3 3 0 0 1-3-3v-2M11 3h2M11 21h2M3 11v2M21 11v2"/>`),

  // ---------- media ----------
  'badge-hd': P('high definition video quality', 'pop', `<rect class="s" x="2.5" y="5" width="19" height="14" rx="3"/><path class="a" d="M6.75 9v6M10.75 9v6M6.75 12h4M13.75 9h1.5a2.75 2.75 0 0 1 2.75 3 2.75 2.75 0 0 1-2.75 3h-1.5z"/>`),
  'badge-4k': P('ultra uhd video quality', 'pop', `<rect class="s" x="2.5" y="5" width="19" height="14" rx="3"/><path class="a" d="M9.75 15V9l-3.5 4.25h4.75M14 9v6M17.75 9 14 12.25 17.75 15"/>`),
  gif: P('animated image meme loop', 'pop', `<rect class="s" x="2.5" y="5" width="19" height="14" rx="3"/><path class="a" d="M10 10a2.35 2.35 0 0 0-2-1c-1.4 0-2.25 1.25-2.25 3S6.6 15 8 15c1.25 0 2-.75 2-2.25H8.5M13 9v6M16 15V9h2.75M16 12h2.25"/>`),
  'playback-speed': P('fast rate tempo faster', 'turn', `<path d="M12 21.25a9.25 9.25 0 1 1 9.25-9.25"/><path class="s" d="m10 8.5 5.5 3.5-5.5 3.5z"/><path class="a" d="m16.25 16.25 4.5 4.5M20.75 16.25l-4.5 4.5"/>`),
  'video-library': P('collection clips playlist', 'pop', `<path class="a" d="M5.5 5.5h13M7.5 2.75h9"/><rect class="s" x="2.5" y="8.5" width="19" height="12.5" rx="2.75"/><path class="a" d="M10.5 12v5.5L15 14.75z"/>`),
  'audio-wave-circle': P('sound voice record', 'beat', `<circle class="s" cx="12" cy="12" r="9.5"/><path class="a" d="M7.5 10.75v2.5M10.5 8v8M13.5 9.75v4.5M16.5 10.75v2.5"/>`),

  // ---------- dice ----------
  'dice-1': G('one roll luck board game', 'turn', die + pip([mid, mid])),
  'dice-2': G('two roll luck board game', 'turn', die + pip([lo, lo], [hi, hi])),
  'dice-3': G('three roll luck board game', 'turn', die + pip([lo, lo], [mid, mid], [hi, hi])),
  'dice-4': G('four roll luck board game', 'turn', die + pip([lo, lo], [hi, lo], [lo, hi], [hi, hi])),
  'dice-5': G('five roll luck board game', 'turn', die + pip([lo, lo], [hi, lo], [mid, mid], [lo, hi], [hi, hi])),
  'dice-6': G('six roll luck board game', 'turn', die + pip([lo, lo], [hi, lo], [lo, mid], [hi, mid], [lo, hi], [hi, hi])),

  // ---------- moon phases ----------
  'moon-new': N('lunar phase dark night', 'pop', moonRim),
  'moon-waxing-crescent': N('lunar phase night', 'pop', `${moonRim}<path class="s" d="M12 2.5a9.5 9.5 0 0 1 0 19c4-2 5.75-5.5 5.75-9.5S16 4.5 12 2.5z"/>`),
  'moon-waxing-gibbous': N('lunar phase night', 'pop', `${moonRim}<path class="s" d="M12 2.5a9.5 9.5 0 0 1 0 19C8 19.5 6.25 16 6.25 12S8 4.5 12 2.5z"/>`),
  'moon-waning-gibbous': N('lunar phase night', 'pop', `${moonRim}<path class="s" d="M12 2.5a9.5 9.5 0 0 0 0 19c4-2 5.75-5.5 5.75-9.5S16 4.5 12 2.5z"/>`),
  'moon-last-quarter': N('lunar phase half night', 'pop', `${moonRim}<path class="s" d="M12 2.5a9.5 9.5 0 0 0 0 19z"/>`),
  'moon-waning-crescent': N('lunar phase night', 'pop', `${moonRim}<path class="s" d="M12 2.5a9.5 9.5 0 0 0 0 19C8 19.5 6.25 16 6.25 12S8 4.5 12 2.5z"/>`),

  // ---------- zodiac ----------
  aries: zodiac('ram march april', `<path d="M12 20.5V10.25C12 6 10 3.75 7.5 3.75A3.75 3.75 0 0 0 5 10.25M12 10.25C12 6 14 3.75 16.5 3.75A3.75 3.75 0 0 1 19 10.25"/>`),
  taurus: zodiac('bull april may', `<circle class="s" cx="12" cy="15" r="6"/><path d="M4.5 3.25c1 0 2 .75 2.75 2C8.4 7.5 9.75 9 12 9s3.6-1.5 4.75-3.75c.75-1.25 1.75-2 2.75-2"/>`),
  gemini: zodiac('twins may june', `<path d="M4 3.5c5 2.5 11 2.5 16 0M4 20.5c5-2.5 11-2.5 16 0M8.75 5.25v13.5M15.25 5.25v13.5"/>`),
  cancer: zodiac('crab june july', `<circle class="s" cx="6.5" cy="9.5" r="3"/><circle class="s" cx="17.5" cy="14.5" r="3"/><path d="M3.5 9.5C4 6.25 7.5 4.5 11.5 4.5c3.5 0 6.5 1 8.75 2.75M20.5 14.5c-.5 3.25-4 5-8 5-3.5 0-6.5-1-8.75-2.75"/>`),
  leo: zodiac('lion july august', `<circle class="s" cx="6.75" cy="14.25" r="3"/><path d="M8.75 12C6.5 8 7.75 3.5 12.25 3.5s6 4.5 4 8.5c-1.5 3-2.5 4.35-2.5 6 0 3 4.5 3.25 5.5.25"/>`),
  virgo: zodiac('maiden august september', `<path d="M3 4.5c1.5 0 2.25.85 2.25 2.5v11M5.25 7c0-1.65.9-2.5 2.35-2.5S10 5.35 10 7v11M10 7c0-1.65.9-2.5 2.35-2.5s2.4.85 2.4 2.5v8.75c0 2.75 1.75 4.75 5 4.75"/><path class="a" d="M14.75 10.5c1-1.25 2-1.75 3-1.75 1.75 0 2.75 1.25 2.75 3 0 3.5-3.5 6.25-8 8.5"/>`),
  libra: zodiac('scales september october', `<path d="M3.5 19.75h17M3.5 15.5h5.25a5.5 5.5 0 1 1 6.5 0h5.25"/>`),
  scorpio: zodiac('scorpion october november', `<path d="M3 4.5c1.5 0 2.25.85 2.25 2.5v11M5.25 7c0-1.65.9-2.5 2.35-2.5S10 5.35 10 7v11M10 7c0-1.65.9-2.5 2.35-2.5s2.4.85 2.4 2.5v8.75c0 1.65.9 2.75 2.5 2.75h3.25"/><path class="a" d="M18.25 16 20.75 18.5l-2.5 2.5"/>`),
  sagittarius: zodiac('archer november december', `<path d="M4 20 20 4M7.5 11.25l5.25 5.25"/><path class="a" d="M12.5 4H20v7.5"/>`),
  capricorn: zodiac('goat december january', `<path d="M3 4.5C5 4.5 6 6 6 8.5V17M6 8.5c0-2.5 1.5-4 3.5-4s3.25 1.5 3.25 4v7.75c0 2.75-1.25 4.75-3.75 4.75"/><circle class="s" cx="16.5" cy="15.5" r="3.75"/>`),
  aquarius: zodiac('water bearer january february', `<path d="M3 10 6.6 6.5l3.6 3.5 3.6-3.5 3.6 3.5L21 6.5"/><path class="a" d="M3 17.5 6.6 14l3.6 3.5 3.6-3.5 3.6 3.5L21 14"/>`),
  pisces: zodiac('fish february march', `<path d="M5 3.5c4 5 4 12 0 17M19 3.5c-4 5-4 12 0 17"/><path class="a" d="M4 12h16"/>`),

  // ---------- people ----------
  male: O('man gender symbol sex', 'nudge-out', `<circle class="s" cx="10" cy="14" r="6"/><path d="M14.25 9.75 20.5 3.5M15.25 3.5h5.25v5.25"/>`),
  female: O('woman gender symbol sex', 'nudge-down', `<circle class="s" cx="12" cy="8.75" r="6"/><path d="M12 14.75v6.75M8.75 18.25h6.5"/>`),
  transgender: O('gender symbol lgbt identity', 'pop', `<circle class="s" cx="12" cy="12" r="4.5"/><path d="M15.2 8.8l5.3-5.3M16.5 3.5h4v4M8.8 8.8 3.5 3.5M7.5 3.5h-4v4M5.25 8.25l3-3M12 16.5v5M9.5 19.25h5"/>`),

  // ---------- files ----------
  'file-json': F('data code api document', 'pop', `<path class="s" d="M7 2.75h7.25L19.5 8v11.25a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.75a2 2 0 0 1 2-2z"/><path d="M14.25 2.75V8h5.25"/><path class="a" d="M10.75 11.25c-1 0-1.4.5-1.4 1.35 0 1-.35 1.65-1.1 1.9.75.25 1.1.9 1.1 1.9 0 .85.4 1.35 1.4 1.35M13.75 11.25c1 0 1.4.5 1.4 1.35 0 1 .35 1.65 1.1 1.9-.75.25-1.1.9-1.1 1.9 0 .85-.4 1.35-1.4 1.35"/>`),
  'file-type': F('font text document typography', 'pop', `<path class="s" d="M7 2.75h7.25L19.5 8v11.25a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.75a2 2 0 0 1 2-2z"/><path d="M14.25 2.75V8h5.25"/><path class="a" d="M8.75 13v-1.25h7V13M12.25 11.75v6M11 17.75h2.5"/>`),
  'file-terminal': F('script shell command document', 'pop', `<path class="s" d="M7 2.75h7.25L19.5 8v11.25a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.75a2 2 0 0 1 2-2z"/><path d="M14.25 2.75V8h5.25"/><path class="a" d="M8.5 12l2.25 2.25L8.5 16.5M12.75 16.75h3"/>`),
  'file-signature': F('sign contract agreement', 'draw', `<path class="s" d="M7 2.75h7.25L19.5 8v11.25a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.75a2 2 0 0 1 2-2z"/><path d="M14.25 2.75V8h5.25"/><path class="a" d="M8.25 12.5l1.75 1.75 3-3.25M8.25 17.75h8"/>`),
  'file-diff': F('compare changes patch git', 'pop', `<path class="s" d="M7 2.75h7.25L19.5 8v11.25a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.75a2 2 0 0 1 2-2z"/><path d="M14.25 2.75V8h5.25"/><path class="a" d="M12.25 9.5v4.5M10 11.75h4.5M10 17h4.5"/>`),
  'file-stack': F('documents pages copies multiple', 'pop', `<path class="a" d="M4 8.5v10.25A2.5 2.5 0 0 0 6.5 21.25h9"/><path class="s" d="M9.25 2.75h6L20 7.5V16a1.75 1.75 0 0 1-1.75 1.75h-9A1.75 1.75 0 0 1 7.5 16V4.5a1.75 1.75 0 0 1 1.75-1.75z"/><path d="M15.25 2.75V7.5H20"/>`),
};
