// Layout, components, design tools, code and AI.
import { rotate, polar, star, scallop } from '../helpers.mjs';
export const category = 'Interface';
const kind = (category) => (tags, anim, svg, more) => ({ category, tags, anim, svg, ...more });
const I = kind('Interface'), D = kind('Creative & Dev'), M = kind('Media'), C = kind('Commerce'), S = kind('Shapes'), T = kind('Text Formatting'), A = kind('Arrows'), K = kind('Communication'), F = kind('Files'), SP = kind('Spinners');
const comp = { computed: true };
const O = '<circle class="s" cx="12" cy="12" r="9.5"/>';
const Q = '<rect class="s" x="3" y="3" width="18" height="18" rx="2.5"/>';
const OCT = '<path class="s" d="M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3z"/>';
const MSG = '<path class="s" d="M5.5 3.5h13A2.5 2.5 0 0 1 21 6v9a2.5 2.5 0 0 1-2.5 2.5h-7L7 21v-3.5H5.5A2.5 2.5 0 0 1 3 15V6a2.5 2.5 0 0 1 2.5-2.5z"/>';
const spark = (x, y, r) => { const k = r * (r > 6 ? 0.24 : 0.1); return `M${x} ${y - r}C${x + k * 0.6} ${y - k * 1.4} ${x + k * 1.4} ${y - k * 0.6} ${x + r} ${y}C${x + k * 1.4} ${y + k * 0.6} ${x + k * 0.6} ${y + k * 1.4} ${x} ${y + r}C${x - k * 0.6} ${y + k * 1.4} ${x - k * 1.4} ${y + k * 0.6} ${x - r} ${y}C${x - k * 1.4} ${y - k * 0.6} ${x - k * 0.6} ${y - k * 1.4} ${x} ${y - r}z`; };
const DIRS = { right: 0, down: 90, left: 180, up: -90 };
const turn = (d, deg) => (deg ? rotate(d, deg) : d);

const out = {
  // signals and frames
  ban: I('forbidden prohibited block no stop', 'shake', `${O}<path d="m5.3 5.3 13.4 13.4"/>`, comp),
  'alert-octagon': I('stop error danger warning critical', 'shake', `${OCT}<path d="M12 7.5V13"/><circle class="f" cx="12" cy="16.25" r=".5"/>`, comp),
  'x-octagon': I('stop error blocked cancel', 'shake', `${OCT}<path d="m9 9 6 6M15 9l-6 6"/>`, comp),
  'alert-diamond': I('hazard caution warning sign', 'shake', `<path class="s" d="${rotate('M7 4.5h10A2.5 2.5 0 0 1 19.5 7v10a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 17V7A2.5 2.5 0 0 1 7 4.5z', 45)}"/><path d="M12 7.5V13"/><circle class="f" cx="12" cy="16" r=".5"/>`, comp),
  'info-square': I('information about details box', 'pop', `${Q}<path d="M12 11v5.5"/><circle class="f" cx="12" cy="7.75" r=".5"/>`),
  'help-square': I('question support faq box', 'tada', `${Q}<path d="M9.5 9.5a2.5 2.5 0 1 1 3.45 2.31c-.57.24-.95.8-.95 1.42v.27"/><circle class="f" cx="12" cy="16.75" r=".5"/>`, comp),
  'heart-circle': I('love like favorite round', 'beat', `${O}<path d="M12 16.75c-2.75-1.6-4.75-3.5-4.75-5.85a2.5 2.5 0 0 1 4.75-1.1 2.5 2.5 0 0 1 4.75 1.1c0 2.35-2 4.25-4.75 5.85z"/>`, comp),
  'star-circle': I('favorite rating featured round', 'spin', `${O}<path d="${star(12, 12.4, 5.25, 2.5)}"/>`, comp),
  'zap-circle': I('lightning power energy fast round', 'flash', `${O}<path d="M13 6 7.75 12.75H12L11 18l5.25-6.75H12z"/>`),
  'percent-circle': C('discount sale offer round', 'pop', `${O}<path d="m8.5 15.5 7-7"/><circle class="f" cx="9" cy="9" r=".5"/><circle class="f" cx="15" cy="15" r=".5"/>`),
  'more-circle': I('ellipsis options overflow menu round', 'pop', `${O}<circle class="f" cx="7.75" cy="12" r=".5"/><circle class="f" cx="12" cy="12" r=".5"/><circle class="f" cx="16.25" cy="12" r=".5"/>`),
  'menu-circle': I('hamburger navigation round', 'pop', `${O}<path d="M8 9h8M8 12h8M8 15h8"/>`),
  'play-circle': M('start video watch round', 'pop', `${O}<path d="M10 8.25v7.5l6-3.75z"/>`),
  'pause-circle': M('hold wait round', 'pop', `${O}<path d="M9.75 8.5v7M14.25 8.5v7"/>`),
  'stop-circle': M('end halt round', 'pop', `${O}<rect x="8.75" y="8.75" width="6.5" height="6.5" rx="1"/>`),
  'play-square': M('video player start box', 'pop', `${Q}<path d="M10 8.25v7.5l6-3.75z"/>`),
  'euro-circle': C('money currency coin europe', 'turn', `${O}<path d="M15.5 8.5a4.25 4.25 0 1 0 0 7M7.5 10.75h5M7.5 13.25h5"/>`),
  'pound-circle': C('money currency coin sterling', 'turn', `${O}<path d="M14.75 9A2.5 2.5 0 0 0 10 10v3.5c0 1.25-.5 2.25-1.25 3h6.5M8.5 12.75h4.5"/>`),
  'yen-circle': C('money currency coin yuan japan', 'turn', `${O}<path d="m8.75 7 3.25 4.75L15.25 7M12 11.75V17M9.25 12.25h5.5M9.25 14.75h5.5"/>`),
  bitcoin: C('crypto currency blockchain money', 'turn', `${O}<path d="M9.25 7.5h3.5a2.25 2.25 0 0 1 0 4.5h-3.5zM9.25 12h4a2.25 2.25 0 0 1 0 4.5h-4zM10.5 6v1.5M13 6v1.5M10.5 16.5V18M13 16.5V18"/>`),
  lifebuoy: I('help support rescue float ring', 'turn', `${O}<circle cx="12" cy="12" r="4"/><path class="a" d="m5.3 5.3 3.85 3.85M14.85 14.85l3.85 3.85M18.7 5.3l-3.85 3.85M9.15 14.85 5.3 18.7"/>`, comp),
  'target-arrow': I('goal aim focus objective bullseye', 'nudge-out@arrow', `<path d="M20.4 9.5A9 9 0 1 1 14 3.1"/><path d="M15.7 11a4.25 4.25 0 1 1-3.7-3.7"/><path class="a" data-part="arrow" d="M11.5 12.5 18 6M18 6V3l3-1v2.5L22 5l-1 3h-3z"/>`, { computed: true, nudge: [-0.25, 0.25] }),

  // layout
  'grid-plus': I('add widget app module tile', 'turn@plus', `<rect class="s" x="3.5" y="3.5" width="7" height="7" rx="2"/><rect class="s" x="13.5" y="3.5" width="7" height="7" rx="2"/><rect class="s" x="3.5" y="13.5" width="7" height="7" rx="2"/><path class="a" data-part="plus" d="M17 13.75v6.5M13.75 17h6.5"/>`),
  'grid-3x3': I('apps launcher tiles matrix', 'pop', [5, 12, 19].map((y) => [5, 12, 19].map((x) => `<rect class="s" x="${x - 1.75}" y="${y - 1.75}" width="3.5" height="3.5" rx="1"/>`).join('')).join('')),
  'layout-list': I('rows feed thumbnails view', 'nudge-right', `<rect class="s" x="3.5" y="4" width="6.5" height="6.5" rx="1.75"/><rect class="s" x="3.5" y="13.5" width="6.5" height="6.5" rx="1.75"/><path class="a" d="M14 5.75h6.5M14 8.75h4M14 15.25h6.5M14 18.25h4"/>`),
  'layout-columns-3': I('three columns grid view', 'pop', `<rect class="s" x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16M15 4v16"/>`),
  'layout-rows-3': I('three rows stack view', 'pop', `<rect class="s" x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9.35h18M3 14.65h18"/>`, comp),
  'layout-template': I('page wireframe web design hero', 'pop', `<rect class="s" x="3" y="3.5" width="18" height="6.5" rx="2"/><rect class="s" x="3" y="13.5" width="9" height="7" rx="2"/><path class="a" d="M15.5 14.5H21M15.5 17H21M15.5 19.5h3"/>`),
  'panel-top': I('header navbar layout toolbar', 'nudge-up', `<rect class="s" x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18"/><path class="a" d="M6.5 6.5h3"/>`),
  windows: I('browser multiple screens tabs apps', 'pop', `<path d="M7 6.5V6a2.5 2.5 0 0 1 2.5-2.5H19A2.5 2.5 0 0 1 21.5 6v6.5A2.5 2.5 0 0 1 19 15h-.5"/><rect class="s" x="2.5" y="7" width="16" height="13.5" rx="2.5"/><path d="M2.5 11.5h16"/><circle class="f" cx="5.75" cy="9.25" r=".1"/><circle class="f" cx="8.25" cy="9.25" r=".1"/>`),
  tabs: I('browser navigation pages sections', 'pop', `<path class="s" d="M3 8V6a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v2h6.5A2.5 2.5 0 0 1 21 10.5v7a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><path class="a" d="M15 4.75h4"/><path d="M7 13.5h10M7 16.5h6"/>`),
  carousel: I('slider gallery slideshow swipe', 'slide', `<rect class="s" x="6.5" y="4" width="11" height="13" rx="2.5"/><path d="M3 7v7M21 7v7"/><circle class="a f" cx="9" cy="20.5" r=".25"/><circle class="a f" cx="12" cy="20.5" r=".25"/><circle class="a f" cx="15" cy="20.5" r=".25"/>`),
  accordion: I('collapse expand sections faq', 'nudge-down', `<rect class="s" x="3" y="3" width="18" height="11" rx="2.5"/><rect class="s" x="3" y="16.75" width="18" height="4.25" rx="1.75"/><path d="M6.5 6.5h5M6.5 10h8"/><path class="a" d="m15 6 1.25 1.25L17.5 6"/>`),
  dropdown: I('select menu picker combobox', 'nudge-down@chevron', `<rect class="s" x="3" y="3.5" width="18" height="6.5" rx="2"/><path data-part="chevron" class="a" d="m14.5 6 1.5 1.5L17.5 6"/><path d="M5 13.5v5.25A1.75 1.75 0 0 0 6.75 20.5h10.5A1.75 1.75 0 0 0 19 18.75V13.5M8.5 13.5h7M8.5 16.75h4"/>`),
  'text-input': I('field form textbox type', 'flash@caret', `<rect class="s" x="2.5" y="6.5" width="19" height="11" rx="2.5"/><path data-part="caret" class="a" d="M6.5 10v4"/><path d="M9.5 12h5"/>`),
  form: I('survey fields fill questionnaire', 'pop', `<rect class="s" x="4" y="2.5" width="16" height="19" rx="2.5"/><path d="M8 6.5h4"/><rect class="a" x="8" y="9" width="8" height="3" rx="1"/><path d="M8 15.25h3"/><path class="a" d="M8 18h8"/>`),
  modal: I('dialog popup overlay window', 'pop', `<path d="M3 15V6a2.5 2.5 0 0 1 2.5-2.5h13A2.5 2.5 0 0 1 21 6v9"/><rect class="s" x="6.5" y="8.5" width="11" height="12" rx="2.5"/><path d="M9.75 12h4.5"/><path class="a" d="M9.75 17h4.5"/>`),
  tooltip: I('hint popover label help', 'bounce', `<path class="s" d="M5.5 4.5h13A2.5 2.5 0 0 1 21 7v6a2.5 2.5 0 0 1-2.5 2.5h-3.75L12 19l-2.75-3.5H5.5A2.5 2.5 0 0 1 3 13V7a2.5 2.5 0 0 1 2.5-2.5z"/><path class="a" d="M7 10h10"/>`),
  range: I('slider volume adjust value', 'slide@knob', `<path d="M3 12h5M16 12h5"/><circle class="s" data-part="knob" cx="12" cy="12" r="4"/><circle class="f a" cx="12" cy="12" r=".5"/>`),
  'progress-bar': I('loading status completion meter', 'pop', `<rect class="s" x="2.5" y="8" width="19" height="8" rx="4"/><path class="a" d="M6.5 12h6"/>`),
  progress: I('ring percent completion status donut', 'turn', `<circle class="g" cx="12" cy="12" r="8.75"/><path d="M12 3.25a8.75 8.75 0 1 1-8.32 6.05"/><path class="a" d="m8.75 12.25 2.25 2.25 4.25-4.5"/>`, comp),
  steps: I('stepper wizard onboarding stages', 'nudge-right', `<circle class="s" cx="4.75" cy="12" r="2.5"/><circle class="s" cx="12" cy="12" r="2.5"/><circle class="a" cx="19.25" cy="12" r="2.5"/><path d="M7.25 12H9.5M14.5 12h2.25"/>`),
  timeline: I('history events activity feed', 'nudge-down', `<path d="M6 8v3.5M6 16v4.5M6 3.5V4"/><circle class="s" cx="6" cy="6" r="2"/><circle class="s" cx="6" cy="13.75" r="2"/><path d="M11.5 6h9"/><path class="a" d="M11.5 9h5.5"/><path d="M11.5 13.75h9"/><path class="a" d="M11.5 16.75h5.5"/>`),
  'list-plus': I('add item queue task', 'turn@plus', `<path d="M3.5 6h13M3.5 12h8M3.5 18h8"/><path class="a" data-part="plus" d="M17.5 12.5v7M14 16h7"/>`),
  'list-x': I('remove item clear queue', 'shake@x', `<path d="M3.5 6h13M3.5 12h7M3.5 18h7"/><path class="a" data-part="x" d="m15 13.5 5.5 5.5M20.5 13.5 15 19"/>`),
  'list-search': I('find in list lookup', 'tilt', `<path d="M3.5 6h16M3.5 12h5M3.5 18h5"/><circle class="t" cx="15.25" cy="14.25" r="3.75"/><path d="m18 17 3 3"/>`),
  'notification-dot': I('toast alert message badge unread', 'pop@dot', `<rect class="s" x="3" y="4" width="17" height="17" rx="2.5"/><circle class="k s" data-part="dot" cx="18.25" cy="5.75" r="3"/>`),
  'swipe-horizontal': I('gesture drag touch mobile', 'slide', `<path class="s" d="M9 13V7.5a1.75 1.75 0 0 1 3.5 0v4l4.6 1.1a2 2 0 0 1 1.5 2.3l-.75 4.1a2.5 2.5 0 0 1-2.45 2H11.6a3 3 0 0 1-2.45-1.25L5.75 15.1a1.6 1.6 0 0 1 2.35-2.15z"/><path class="a" d="M4.5 3 2.5 5l2 2M2.5 5H7M17.5 3l2 2-2 2M19.5 5H15"/>`, { computed: true, nudge: [0.75, 0] }),
  'cursor-box': I('select element inspect pick', 'pop', `<path d="M20.5 9.5V6A2.5 2.5 0 0 0 18 3.5H6A2.5 2.5 0 0 0 3.5 6v12A2.5 2.5 0 0 0 6 20.5h3.5"/><path class="s" d="m11.5 11.5 9.5 3-4.25 2.25L14.5 21z"/>`),
  'full-width': I('stretch expand container layout', 'pop', `<path d="M3 4.5v15M21 4.5v15"/><path class="a" d="M6.5 12h11M9 9l-3 3 3 3M15 9l3 3-3 3"/>`),
  'collapse-width': I('narrow shrink container layout', 'pop', `<path d="M12 4v16"/><path class="a" d="M3 12h5.5M6 9l3 3-3 3M21 12h-5.5M18 9l-3 3 3 3"/>`),
  'zoom-reset': I('magnify actual size fit', 'pop', `<circle class="t" cx="10.75" cy="10.75" r="6.75"/><path d="m15.75 15.75 4.75 4.75"/><path class="a" d="M8.5 8.75v4M13 8.75v4M10.75 9.75v0M10.75 12v0"/>`),

  // design
  'border-radius': D('rounded corner css curve', 'pop', `<path d="M3.5 20.5V12A8.5 8.5 0 0 1 12 3.5h8.5"/><path class="a" d="M20.5 8v.5M20.5 12.5v.5M20.5 17v.5M20.5 20.5H20M16 20.5h-.5M11.5 20.5H11M7.5 20.5H7"/>`),
  padding: D('spacing inset css box', 'pop', `<rect x="3" y="3" width="18" height="18" rx="2.5"/><rect class="s" x="8" y="8" width="8" height="8" rx="1.25"/><path class="a" d="M12 5.25v.5M12 18.25v.5M5.25 12h.5M18.25 12h.5"/>`),
  spacing: D('gap distance margin between', 'pop', `<rect class="s" x="3" y="6" width="5" height="12" rx="1.5"/><rect class="s" x="16" y="6" width="5" height="12" rx="1.5"/><path class="a" d="M12 4v16"/>`),
  gradient: D('color fade blend fill', 'pop', `${Q}<path class="a" d="M7 7h0M10.33 7h0M13.67 7h0M17 7h0M8.67 10h0M12 10h0M15.33 10h0M7 13h0M12 13.25h0M17 13h0M12 16.75h0"/>`, comp),
  opacity: D('transparency alpha checker', 'flash', `<path class="s" d="M12 2.75s6.75 6.4 6.75 11.4a6.75 6.75 0 0 1-13.5 0c0-5 6.75-11.4 6.75-11.4z"/><path class="a" d="M12 8.5v12M12 11.5h3.75M12 15h5.75M12 18h4"/>`, comp),
  blur: D('soft focus effect filter', 'flash', [[12, 4], [8, 6.5], [16, 6.5], [4.5, 10], [19.5, 10], [4.5, 14.5], [19.5, 14.5], [8, 18], [16, 18], [12, 20.5]].map(([x, y]) => `<circle class="f a" cx="${x}" cy="${y}" r=".1"/>`).join('') + '<circle class="s" cx="12" cy="12.25" r="4"/>'),
  shadow: D('drop elevation depth css', 'nudge-out', `<path class="a" d="M8 21h10.5a2.5 2.5 0 0 0 2.5-2.5V8"/><rect class="s" x="3" y="3" width="14.5" height="14.5" rx="2.5"/>`),
  'bezier-curve': D('vector path anchor pen node', 'draw', `<path d="M4.5 18.5c0-7 3-10.5 7.5-10.5s7.5 3.5 7.5 10.5"/><rect class="s" x="9.75" y="4.25" width="4.5" height="4.5" rx="1"/><path class="a" d="M9.75 6.5H4M20 6.5h-5.75"/><circle class="f" cx="3.25" cy="6.5" r=".5"/><circle class="f" cx="20.75" cy="6.5" r=".5"/><circle class="s" cx="4.5" cy="19.5" r="1.5"/><circle class="s" cx="19.5" cy="19.5" r="1.5"/>`),
  'color-wheel': D('hue picker theme palette', 'spin', `${O}<circle cx="12" cy="12" r="3.5"/><path class="a" d="M12 2.5v6M12 15.5v6M20.25 7.25 15 10.25M9 13.75l-5.25 3M3.75 7.25 9 10.25M15 13.75l5.25 3"/>`, comp),
  artboard: D('canvas frame design figma', 'pop', `<rect class="s" x="5.5" y="5.5" width="13" height="13" rx="1.5"/><path class="a" d="M8 2.5v0M16 2.5v0M8 21.5v0M16 21.5v0M2.5 8h0M2.5 16h0M21.5 8h0M21.5 16h0"/>`),
  easel: D('painting canvas art stand', 'wiggle', `<rect class="s" x="4" y="4.5" width="16" height="11" rx="1.5"/><path d="M12 2.5v2M8.5 15.5l-2 6M15.5 15.5l2 6M12 15.5v3"/><path class="a" d="m7 12.5 3-3.5 2.5 2.5L14.75 9 17 12.5"/>`),
  crayon: D('draw color kids art', 'wiggle', `<path class="s" d="${rotate('M9 8.5h6v11a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 19.5zM9.25 8.5l1.5-5h2.5l1.5 5z', 45)}"/><path class="a" d="${rotate('M9 11.5h6M9 17.5h6', 45)}"/>`, comp),
  'pencil-ruler': D('design tools craft drafting', 'pop', `<path class="s" d="M4 3.5h3.5A1.5 1.5 0 0 1 9 5v14a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 19V5A1.5 1.5 0 0 1 4 3.5z"/><path class="a" d="M9 7.5H6.5M9 11H5.5M9 14.5H6.5"/><path class="s" d="M14 7.5 17 2.5l3 5v11.25A1.75 1.75 0 0 1 18.25 20.5h-2.5A1.75 1.75 0 0 1 14 18.75z"/><path d="M14 7.5h6M14 16.5h6"/>`),

  // code
  api: D('endpoint connect integration interface', 'pop', `<path class="s" d="M8.25 4h7.5L21 12l-5.25 8h-7.5L3 12z"/><path class="a" d="M9.5 9.5 7.5 12l2 2.5M14.5 9.5l2 2.5-2 2.5"/><path d="M12.6 9.25l-1.2 5.5"/>`),
  regex: D('pattern match expression asterisk', 'pop', `<path d="M15.5 3.5v8M12 5.5l7 4M19 5.5l-7 4"/><rect class="a" x="4.5" y="15" width="5" height="5" rx="1.25"/>`),
  'code-block': D('snippet pre embed syntax', 'pop', `${Q}<path d="m9 8.5-3 3.5 3 3.5"/><path class="a" d="m15 8.5 3 3.5-3 3.5"/>`),
  'git-pull-request-closed': D('pr rejected declined version', 'shake@x', `<circle class="s" cx="5.5" cy="5.5" r="2.25"/><circle class="s" cx="5.5" cy="18.5" r="2.25"/><circle class="s" cx="18.5" cy="18.5" r="2.25"/><path d="M5.5 7.75v8.5M18.5 16.25V11.5"/><path class="a" data-part="x" d="m16.25 3.75 4.5 4.5M20.75 3.75l-4.5 4.5"/>`),
  'git-pull-request-draft': D('pr wip work in progress', 'flash', `<circle class="s" cx="5.5" cy="5.5" r="2.25"/><circle class="s" cx="5.5" cy="18.5" r="2.25"/><circle class="s" cx="18.5" cy="18.5" r="2.25"/><path d="M5.5 7.75v8.5"/><path class="a" d="M18.5 4v.5M18.5 8.5V9M18.5 13v.5"/>`),
  pipeline: D('ci cd deploy flow stages', 'nudge-right', `<circle class="s" cx="4.75" cy="6.5" r="2.25"/><rect class="s" x="9.75" y="9.75" width="4.5" height="4.5" rx="1.25"/><circle class="s" cx="19.25" cy="17.5" r="2.25"/><path class="a" d="M7 6.5h2.5A2.5 2.5 0 0 1 12 9v.75M12 14.25V15a2.5 2.5 0 0 0 2.5 2.5H17"/>`),
  'data-flow': D('stream etl transfer graph', 'nudge-right', `<ellipse class="s" cx="6.5" cy="5.5" rx="4" ry="2"/><path d="M2.5 5.5v7c0 1.1 1.8 2 4 2s4-.9 4-2v-7"/><rect class="s" x="14" y="13" width="7.5" height="7.5" rx="1.75"/><path class="a" d="M6.5 14.5V16A2.5 2.5 0 0 0 9 18.5h1.75M9 16.5l2 2-2 2"/>`),
  'server-rack': D('datacenter hosting infrastructure', 'flash', `<rect class="s" x="4.5" y="2.5" width="15" height="19" rx="2.5"/><path d="M4.5 8.75h15M4.5 15.25h15"/><circle class="f" cx="8" cy="5.75" r=".25"/><circle class="f" cx="8" cy="12" r=".25"/><circle class="f" cx="8" cy="18.25" r=".25"/><path class="a" d="M12 5.75h4M12 12h4M12 18.25h4"/>`),

  // AI
  sparkle: D('ai magic star shine generate', 'spin', `<path class="s" d="${spark(12, 12, 9.75)}"/>`, comp),
  'brain-circuit': D('ai machine learning intelligence neural', 'flash', `<path class="s" d="M12 5a2.75 2.75 0 0 0-5.25-.9 3 3 0 0 0-2.4 4.5A3.5 3.5 0 0 0 3.6 14.2a3.25 3.25 0 0 0 2.75 4.75A3 3 0 0 0 12 19z"/><path class="a" d="M12 8h3l2-2M12 12h5.5M12 16h3l2 2"/><circle class="s" cx="18.25" cy="4.75" r="1.5"/><circle class="s" cx="19" cy="12" r="1.5"/><circle class="s" cx="18.25" cy="19.25" r="1.5"/>`, comp),
  'neural-network': D('ai deep learning model layers', 'flash', `<path class="a" d="m6.2 7.25 4.4-1.75M6.2 8.75l4.4 2.5M6.2 15.25l4.4-2.5M6.2 16.75l4.4 1.75M13.4 6l4.4 4.75M13.75 12h3.5M13.4 18l4.4-4.75"/><circle class="s" cx="4.5" cy="8" r="1.75"/><circle class="s" cx="4.5" cy="16" r="1.75"/><circle class="s" cx="12" cy="4.75" r="1.75"/><circle class="s" cx="12" cy="12" r="1.75"/><circle class="s" cx="12" cy="19.25" r="1.75"/><circle class="s" cx="19.25" cy="12" r="1.75"/>`, comp),
  prompt: D('ai ask chat input composer', 'flash@caret', `<rect class="s" x="2.5" y="6" width="19" height="12" rx="4"/><path data-part="caret" d="M6.5 10v4"/><path class="a" d="M14.5 12.5 17 10l2.5 2.5M17 10v4.5"/>`, { nudge: [0, 0] }),
  'message-bot': K('ai chatbot assistant reply', 'wiggle', `${MSG}<path class="a" d="M8 12.75a5.5 5.5 0 0 0 8 0"/><path d="M9.25 8v1M14.75 8v1"/>`, comp),
  'text-sparkles': T('ai write generate copy content', 'pop@spark', `<path d="M3.5 6h8M3.5 11h9M3.5 16h17M3.5 20.5h9"/><path class="s" data-part="spark" d="${spark(17.75, 6.75, 4)}"/>`, comp),
  'user-sparkles': K('ai persona avatar assistant', 'pop@spark', `<circle class="s" cx="9.5" cy="8.25" r="4"/><path class="s" d="M2.5 20.25c0-3.5 3.13-6 7-6s7 2.5 7 6a.75.75 0 0 1-.75.75H3.25a.75.75 0 0 1-.75-.75z"/><path class="s" data-part="spark" d="${spark(18.5, 6, 3.5)}"/>`, { computed: true, category: 'People & Status' }),
  'agent': D('ai robot assistant automation autonomous', 'wiggle', `<path class="s" d="M12 2.75 20 7.25v9.5l-8 4.5-8-4.5v-9.5z"/><path class="a" d="M8.75 14.5c1.9 1.5 4.6 1.5 6.5 0"/><path d="M9.5 9.75v1M14.5 9.75v1"/>`),
  'tokens': D('ai llm usage credits blocks', 'bounce', `<rect class="s" x="2.75" y="3.5" width="8" height="5" rx="1.75"/><rect class="s" x="13.75" y="3.5" width="7.5" height="5" rx="1.75"/><rect class="a" x="2.75" y="11.5" width="4.5" height="5" rx="1.75"/><rect class="s" x="10.25" y="11.5" width="11" height="5" rx="1.75"/><path class="a" d="M3.5 20.5h7M14 20.5h3"/>`),
  'context-window': D('ai memory llm brackets text', 'pop', `<path d="M7 3.5H5.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2H7M17 3.5h1.5a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H17"/><path class="a" d="M8 8.5h8M8 12h8M8 15.5h4.5"/>`),
  'voice-wave': M('audio speech assistant talk', 'beat', `<path d="M3.5 10.5v3M7.75 7.5v9M12 4v16M16.25 7.5v9M20.5 10.5v3"/>`),

  // chat
  'message-question': K('ask help support faq', 'tada', `${MSG}<path d="M9.9 8.4a2.15 2.15 0 1 1 3 2c-.55.2-.9.65-.9 1.2"/><circle class="f" cx="12" cy="14.25" r=".25"/>`, comp),
  'message-alert': K('warning important notice', 'shake', `${MSG}<path d="M12 7v4"/><circle class="f" cx="12" cy="14" r=".25"/>`, comp),
  'message-code': K('snippet developer review', 'pop', `${MSG}<path class="a" d="m9.75 8-2.5 2.5L9.75 13M14.25 8l2.5 2.5-2.5 2.5"/>`, comp),
  'message-text': K('sms note comment reply', 'pop', `${MSG}<path class="a" d="M7 8.5h10M7 12.25h6"/>`, comp),
  'message-image': K('photo attachment send', 'pop', `${MSG}<path class="a" d="m6.5 14 3.25-3.5 2.25 2.25L14.5 10l3 4"/><circle class="f" cx="8.25" cy="7.75" r=".25"/>`, comp),
  headset: K('support call center agent helpline', 'wiggle', `<path d="M4 13.5V12a8 8 0 0 1 16 0v1.5"/><rect class="s" x="3" y="12.5" width="4.5" height="6.5" rx="1.75"/><rect class="s" x="16.5" y="12.5" width="4.5" height="6.5" rx="1.75"/><path class="a" d="M18.75 19v.25A2.25 2.25 0 0 1 16.5 21.5H13"/>`),
  'inbox-in': F('receive incoming archive download', 'nudge-down@arrow', `<path class="s" d="M3 13.5h4.5L9 16h6l1.5-2.5H21V18a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18z"/><path class="a" data-part="arrow" d="M12 3v8.5M8.75 8.25 12 11.5l3.25-3.25"/>`),
  'inbox-out': F('send outgoing upload outbox', 'nudge-up@arrow', `<path class="s" d="M3 13.5h4.5L9 16h6l1.5-2.5H21V18a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18z"/><path class="a" data-part="arrow" d="M12 11.5V3M8.75 6.25 12 3l3.25 3.25"/>`),

  // media controls
  'fast-forward': M('speed skip ahead', 'nudge-right', `<path class="s" d="M3 6.5v11L11.5 12zM12.5 6.5v11L21 12z"/>`),
  rewind: M('back replay reverse', 'nudge-left', `<path class="s" d="M21 6.5v11L12.5 12zM11.5 6.5v11L3 12z"/>`),
  eject: M('remove disc open tray', 'nudge-up', `<path class="s" d="M12 4 20 14H4z"/><path d="M4 18.5h16"/>`),
  'step-forward': M('next frame', 'nudge-right', `<path class="s" d="M10 5v14l9-7z"/><path d="M5 5v14"/>`),
  'step-back': M('previous frame', 'nudge-left', `<path class="s" d="M14 5v14l-9-7z"/><path d="M19 5v14"/>`),

  // text
  'text-size': T('font bigger smaller scale', 'pop', `<path d="M3 7V5.5h11V7M8.5 5.5v13M6.5 18.5h4"/><path class="a" d="M13.5 13v-1.25h7V13M17 11.75v6.75M15.75 18.5h2.5"/>`),
  'text-color': T('font highlight letter fill', 'pop', `<path d="m6 15.5 5.5-12h1l5.5 12M8 11.5h8"/><path class="a" d="M4 20.5h16"/>`),
  'letter-spacing': T('kerning tracking type', 'pop', `<path d="m7.5 13.5 4-10h1l4 10M9 10h6"/><path class="a" d="M4 19h16M6.5 16.5 4 19l2.5 2.5M17.5 16.5 20 19l-2.5 2.5"/>`),
  'block-quote': T('citation testimonial indent', 'nudge-right', `<path class="a" d="M4 5v14"/><path d="M8.5 6h12M8.5 12h12M8.5 18h7"/>`),
  'page-break': T('split separate document print', 'pop', `<path d="M5 9V5.5A2 2 0 0 1 7 3.5h10a2 2 0 0 1 2 2V9M5 15v3.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V15"/><path class="a" d="M2.75 12h2M8.25 12h2.5M13.25 12h2.5M19.25 12h2"/>`),
  'text-direction': T('rtl ltr paragraph', 'nudge-left', `<path d="M10 4.5v9M14 4.5v9M17 4.5H9.25a3 3 0 0 0 0 6H10"/><path class="a" d="M19.5 18.5h-15M7 16l-2.5 2.5L7 21"/>`),

  // loaders
  'loader-bars': SP('loading spinner equalizer wait', 'pop', `<path class="g" d="M4.5 9v6"/><path d="M9.5 6v12M14.5 4v16"/><path class="g" d="M19.5 9v6"/>`),
  'loader-ring': SP('loading spinner wait progress', 'spin', `<circle class="g" cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 9 9M12 21a9 9 0 0 1-9-9"/><circle class="s" cx="12" cy="12" r="3"/>`),

  // arrows
  'u-turn-left': A('back return reverse road', 'nudge-left', `<path d="M19 20.5V10a5.5 5.5 0 0 0-11 0v7"/><path d="m4 13 4 4 4-4"/>`),
  'u-turn-right': A('return reverse road', 'nudge-right', `<path d="M5 20.5V10a5.5 5.5 0 0 1 11 0v7"/><path d="m20 13-4 4-4-4"/>`),
  'arrow-loop': A('curl cycle roller retry', 'turn', `<path d="M3 18.5h9.5A6 6 0 1 0 7.25 9.6 6 6 0 0 0 12.5 18.5H21"/><path d="m17.5 15 3.5 3.5-3.5 3"/>`, { computed: true, nudge: [0, -1.75] }),
  'arrow-zigzag': A('bounce path route', 'nudge-right', `<path d="M3 17.5 8.5 7l5 9L20 6"/><path d="M15 5.5l5.25.25L20.5 11"/>`),
  roundabout: A('traffic circle rotary road', 'turn', `<circle class="s" cx="12" cy="10" r="4.5"/><path d="M12 14.5v7M16.5 10h4.5M18.5 7.5 21 10l-2.5 2.5M7.5 10H3"/>`, { nudge: [0, -1] }),
};
for (const [dir, deg] of Object.entries(DIRS)) {
  const nudge = 'nudge-' + dir;
  out[`caret-${dir}`] = A(`triangle ${dir} disclosure sort`, nudge, `<path class="s" d="${turn('M9 6.25v11.5L16.25 12z', deg)}"/>`, { computed: true, optical: true });
  out[`arrow-${dir}-from-line`] = A(`export start ${dir} edge`, nudge + '@arrow', `<path class="a" d="${turn('M3.5 5v14', deg)}"/><path data-part="arrow" d="${turn('M8 12h12.5M15.5 7l5 5-5 5', deg)}"/>`, comp);
  out[`chevron-${dir}-line`] = A(`first last ${dir} end page skip`, nudge, `<path d="${turn('m7 6 6 6-6 6', deg)}"/><path class="a" d="${turn('M17 6v12', deg)}"/>`, comp);
}
export default out;
