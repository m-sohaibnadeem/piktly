// What other icon libraries call things. Only names: used to check a project's imports and to move it to
// Piktly.
import { resolveIcon } from '@piktly/core/search';

const kebab = (s) =>
  s
    .replace(/([a-z])([A-Z0-9])/g, '$1-$2')
    .replace(/([0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/_/g, '-')
    .toLowerCase()
    .replace(/(\d)-x-(\d)/g, '$1x$2')
    .replace(/-3-d\b/, '-3d');
const exact = (k) => {
  const n = resolveIcon(k);
  return n && /[a-z0-9]/.test(k) ? n : null;
};

// Names whose meaning differs between libraries, or that the general rules cannot reach.
const TRAPS = {
  phosphor: {
    alarm: 'alarm-clock',
    cross: null,
    hamburger: 'burger',
    'brackets-round': 'parentheses',
    basket: 'shopping-basket',
    'marker-circle': null,
    'caret-down': 'chevron-down',
    'caret-up': 'chevron-up',
    'caret-left': 'chevron-left',
    'caret-right': 'chevron-right',
    'caret-up-down': 'chevrons-up-down',
    'caret-circle-down': 'chevron-down-circle',
    'caret-circle-up': 'chevron-up-circle',
    'caret-circle-left': 'chevron-left-circle',
    'caret-circle-right': 'chevron-right-circle',
    computer: 'monitor',
    boat: 'ship',
    clipboard: 'clipboard',
    list: 'menu',
    'list-dashes': 'list',
    faders: 'sliders',
    'faders-horizontal': 'sliders',
    tray: 'inbox',
    note: 'sticky-note',
    'note-pencil': 'edit',
    cards: 'layers',
    export: 'share',
    subtract: null,
    exclude: null,
    unite: null,
    x: 'x',
    plugs: 'plug',
    path: 'route',
    pulse: 'activity',
    signpost: 'signpost',
    trolley: null,
    kanban: 'kanban',
    notification: null,
    option: null,
  },
  tabler: {
    basket: 'shopping-basket',
    alarm: 'alarm-clock',
    cross: null,
    volume: 'volume',
    'volume-2': 'volume-low',
    'device-desktop': 'monitor',
    'device-laptop': 'laptop',
    'device-floppy': 'save',
    'player-play': 'play',
    'player-pause': 'pause',
    'player-stop': 'stop',
    'player-skip-forward': 'skip-forward',
    'player-skip-back': 'skip-back',
    'player-track-next': 'fast-forward',
    'player-track-prev': 'rewind',
    'brand-tabler': null,
    'mood-smile': 'smile',
    'mood-sad': 'frown',
    'mood-neutral': 'meh',
    'mood-happy': 'laugh',
    'eye-off': 'eye-off',
    writing: 'edit',
    cash: 'banknote',
    'arrow-back-up': 'undo',
    'arrow-forward-up': 'redo',
    'arrows-maximize': 'maximize',
    'arrows-minimize': 'minimize',
    'arrows-sort': 'arrow-up-down',
    'arrows-shuffle': 'shuffle',
    'sort-ascending': 'sort-ascending',
    'trending-3': null,
    'layout-sidebar': 'sidebar',
    'color-picker': 'pipette',
    'chart-dots': 'chart-scatter',
    'building-store': 'store',
    'building-bank': 'landmark',
    'hand-stop': 'hand',
    'hand-click': 'pointer-click',
    'menu-2': 'menu',
    dots: 'more-horizontal',
    'dots-vertical': 'more-vertical',
    adjustments: 'sliders',
    'adjustments-horizontal': 'sliders',
    help: 'help-circle',
    logout: 'log-out',
    login: 'log-in',
    world: 'globe',
    'square-rounded-plus': 'plus-square',
    'square-rounded-x': 'x-square',
    'square-rounded-check': 'check-square',
    tool: 'wrench',
    tools: 'wrench',
    selector: 'chevrons-up-down',
    note: 'sticky-note',
    forms: 'form',
  },
  heroicons: {
    'bars-3': 'menu',
    'bars-2': 'menu',
    'bars-4': 'menu',
    'bars-3-bottom-left': 'align-left',
    'bars-3-bottom-right': 'align-right',
    'chevron-up-down': 'chevrons-up-down',
    'arrows-up-down': 'arrow-up-down',
    'chat-bubble-left-ellipsis': 'message-dots',
    ticket: 'ticket',
  },
  lucide: {
    bolt: 'nut',
    cross: 'medical-cross',
    delete: 'backspace',
    hamburger: 'burger',
    group: 'object-group',
    ungroup: 'object-ungroup',
    shell: 'spiral-shell',
    'columns-4': null,
    'rows-4': null,
    'power-off': null,
    goal: null,
    'alarm-clock': 'alarm-clock',
    'volume-2': 'volume',
    computer: 'monitor',
    boat: 'ship',
    'chart-no-axes-column': 'chart-bar',
    'chart-no-axes-combined': 'chart-line',
    'text-align-start': 'align-left',
    'text-align-end': 'align-right',
    'text-align-center': 'align-center',
    'text-align-justify': 'align-justify',
    'panel-left': 'sidebar',
    'square-pen': 'edit',
    'pen-line': 'edit',
    'key-round': 'key-round',
    'loader-circle': 'loader',
    'user-round': 'user',
    'users-round': 'users',
    command: 'command',
  },
  radix: {
    'cross-1': 'x',
    'cross-2': 'x',
    'cross-circled': 'x-circle',
    'check-circled': 'check-circle',
    'plus-circled': 'plus-circle',
    'minus-circled': 'minus-circle',
    'question-mark-circled': 'help-circle',
    'info-circled': 'info',
    'exclamation-triangle': 'alert-triangle',
    'hamburger-menu': 'menu',
    'dots-horizontal': 'more-horizontal',
    'dots-vertical': 'more-vertical',
    'caret-sort': 'chevrons-up-down',
    'pencil-1': 'edit',
    'pencil-2': 'edit',
    gear: 'settings',
    'mixer-horizontal': 'sliders',
    'mixer-vertical': 'sliders',
    person: 'user',
    enter: 'log-in',
    exit: 'log-out',
    reload: 'refresh',
    'link-1': 'link',
    'link-2': 'link',
    dashboard: 'dashboard',
    'drag-handle-dots-2': 'grip-vertical',
    'drag-handle-vertical': 'grip-vertical',
    'drag-handle-horizontal': 'grip-horizontal',
    'open-in-new-window': 'external-link',
    'envelope-closed': 'mail',
    'envelope-open': 'mail-open',
    'eye-none': 'eye-off',
    'eye-closed': 'eye-off',
    'heart-filled': 'heart',
    'star-filled': 'star',
    'triangle-down': 'caret-down',
    'triangle-up': 'caret-up',
    'triangle-left': 'caret-left',
    'triangle-right': 'caret-right',
  },
  mui: {
    php: null,
    'power-off': 'plug-off',
    stars: 'star-circle',
    memory: 'cpu',
    water: 'waves',
    emergency: 'star-of-life',
    announcement: 'message-alert',
    alarm: 'alarm-clock',
    report: 'alert-octagon',
    close: 'x',
    clear: 'x',
    add: 'plus',
    remove: 'minus',
    done: 'check',
    'done-all': 'check-check',
    cancel: 'x-circle',
    'expand-more': 'chevron-down',
    'expand-less': 'chevron-up',
    'chevron-right': 'chevron-right',
    'arrow-back': 'arrow-left',
    'arrow-forward': 'arrow-right',
    'arrow-upward': 'arrow-up',
    'arrow-downward': 'arrow-down',
    'arrow-back-ios': 'chevron-left',
    'arrow-back-ios-new': 'chevron-left',
    'arrow-forward-ios': 'chevron-right',
    'arrow-drop-down': 'caret-down',
    'arrow-drop-up': 'caret-up',
    'keyboard-arrow-down': 'chevron-down',
    'keyboard-arrow-up': 'chevron-up',
    'keyboard-arrow-left': 'chevron-left',
    'keyboard-arrow-right': 'chevron-right',
    'navigate-next': 'chevron-right',
    'navigate-before': 'chevron-left',
    'more-vert': 'more-vertical',
    'more-horiz': 'more-horizontal',
    autorenew: 'refresh',
    cached: 'refresh',
    sync: 'refresh',
    schedule: 'clock',
    'access-time': 'clock',
    event: 'calendar',
    today: 'calendar',
    'date-range': 'calendar',
    room: 'map-pin',
    place: 'map-pin',
    people: 'users',
    group: 'users',
    'account-circle': 'user-circle',
    create: 'edit',
    'mode-edit': 'edit',
    'border-color': null,
    language: 'globe',
    public: 'globe',
    error: 'alert-circle',
    'error-outline': 'alert-circle',
    'help-outline': 'help-circle',
    'content-copy': 'copy',
    'content-paste': 'clipboard',
    'content-cut': 'scissors',
    'get-app': 'download',
    'file-download': 'download',
    'file-upload': 'upload',
    publish: 'upload',
    launch: 'external-link',
    'power-settings-new': 'power',
    favorite: 'heart',
    'favorite-border': 'heart',
    'star-border': 'star',
    'star-rate': 'star',
    'thumb-up': 'thumbs-up',
    'thumb-down': 'thumbs-down',
    'dark-mode': 'moon',
    'light-mode': 'sun',
    'brightness-4': 'moon',
    'brightness-7': 'sun',
    visibility: 'eye',
    'visibility-off': 'eye-off',
    'drag-indicator': 'grip-vertical',
    'drag-handle': 'grip-horizontal',
    'check-box': 'check-square',
    'check-box-outline-blank': 'square',
    'view-list': 'list',
    'view-module': 'grid',
    'insert-drive-file': 'file',
    description: 'file-text',
    'attach-money': 'dollar',
    'local-shipping': 'truck',
    store: 'store',
    'photo-camera': 'camera',
    'person-add': 'user-plus',
    'person-remove': 'user-minus',
    'group-add': 'user-plus',
    'trending-flat': null,
    'sentiment-satisfied': 'smile',
    'live-help': 'message-question',
    build: 'wrench',
    class: null,
    style: null,
    face: null,
    note: 'sticky-note',
    open: null,
    input: null,
    title: 'type',
    details: null,
    mode: null,
    start: null,
    output: null,
    transform: null,
  },
  fontawesome: {
    hamburger: 'burger',
    marker: 'highlighter',
    water: 'waves',
    'battery-0': 'battery-empty',
    'battery-1': 'battery-low',
    'battery-2': 'battery-medium',
    'battery-3': 'battery-medium',
    'battery-4': 'battery-full',
    'battery-5': 'battery-full',
    'battery-quarter': 'battery-low',
    cross: null,
    computer: 'monitor',
    desktop: 'monitor',
    'computer-mouse': 'mouse',
    boat: 'ship',
    vial: 'test-tube',
    language: 'translate',
    bars: 'menu',
    xmark: 'x',
    gear: 'settings',
    gears: 'settings',
    'right-from-bracket': 'log-out',
    'right-to-bracket': 'log-in',
    'arrow-rotate-right': 'rotate-cw',
    'rotate-right': 'rotate-cw',
    rotate: 'refresh',
    'arrows-rotate': 'refresh',
    'arrow-rotate-left': 'undo',
    'rotate-left': 'undo',
    'pen-to-square': 'edit',
    pen: 'edit',
    sort: 'chevrons-up-down',
    'square-caret-down': null,
    'up-right-from-square': 'external-link',
    'arrow-up-right-from-square': 'external-link',
    'chart-column': 'chart-bar',
    'chart-simple': 'chart-bar',
    'volume-high': 'volume',
    'grip-lines': 'grip-horizontal',
    sliders: 'sliders',
    table: 'table',
    box: 'package',
    house: 'home',
    'house-chimney': 'home',
    note: 'sticky-note',
  },
};

// Resolves the front of a compound name, then tries our words for the badge.
const BADGES = [
  [/-(?:circle-)?(?:plus|add)$/, ['plus', 'circle-plus']],
  [/-(?:circle-)?(?:minus|remove)$/, ['minus', 'circle-minus']],
  [/-(?:circle-)?(?:check|checked|checkmark|done|added)$/, ['check', 'circle-check']],
  [/-(?:circle-)?(?:x|xmark|times|close|cancel|delete)$/, ['x', 'circle-x']],
  [/-(?:circle-)?(?:exclamation-point|exclamation|alert|warning|error)$/, ['alert', 'circle-alert']],
  [/-(?:circle-)?(?:question-mark|question|help)$/, ['circle-help']],
  [/-(?:slash|off|disabled)$/, ['off']],
  [/-(?:gear|cog|settings)$/, ['cog']],
  [/-(?:pen|pencil|edit)$/, ['edit']],
  [/-(?:search|magnifying-glass)$/, ['search']],
  [/-(?:lock|locked)$/, ['lock']],
  [/-(?:clock|pending)$/, ['circle-clock']],
  [/-(?:zap|bolt)$/, ['bolt']],
  [/-(key|heart|star|user|code|pin|link|sync|dollar|shield|sparkles)$/, null],
];
function* badge(k) {
  for (const [re, ends] of BADGES) {
    const m = k.match(re);
    if (!m) continue;
    const head = exact(k.slice(0, m.index));
    if (!head) continue;
    for (const e of ends || [m[1]]) yield `${head}-${e}`;
  }
  if (/^circle-|-circle(-|$)/.test(k)) {
    const rest = exact(k.replace(/^circle-|-circle(?=-|$)/, ''));
    if (rest) yield `${rest}-circle`;
  }
  if (/^square-|-square(-|$)/.test(k)) {
    const rest = exact(k.replace(/^square-|-square(?=-|$)/, ''));
    if (rest) yield `${rest}-square`;
  }
}

/**
 * Our name for another library's icon, or null when there is no safe match.
 * `close` marks a match reached by dropping a detail ("trash-2", "bell-simple").
 */
export function foreignName(raw, lib) {
  const k = kebab(raw).replace(/-+/g, '-').replace(/^-|-$/g, '');
  const trap = TRAPS[lib];
  if (trap && k in trap) return trap[k] ? { name: exact(trap[k]), close: false } : null;
  let n = exact(k);
  if (n) return { name: n, close: false };
  const tries = [];
  const flip = (s) => {
    const p = s.split('-');
    return p.length > 1
      ? ['circle', 'square'].includes(p[0])
        ? [...p.slice(1), p[0]].join('-')
        : ['circle', 'square'].includes(p.at(-1))
          ? [p.at(-1), ...p.slice(0, -1)].join('-')
          : null
      : null;
  };
  if (flip(k)) tries.push([flip(k), false]);
  if (/-slash$/.test(k)) tries.push([k.replace(/-slash$/, '-off'), false]);
  if (/-(add)$/.test(k)) tries.push([k.replace(/-add$/, '-plus'), false]);
  if (/-(remove)$/.test(k)) tries.push([k.replace(/-remove$/, '-minus'), false]);
  if (/^add-/.test(k)) tries.push([k.replace(/^add-/, '') + '-plus', false]);
  for (const c of badge(k)) tries.push([c, false]);
  const lean = k.replace(/-(simple|alt|round|rounded|classic|straight|\d)$/, '');
  if (lean !== k) {
    tries.push([lean, true]);
    if (flip(lean)) tries.push([flip(lean), true]);
  }
  for (const [t, close] of tries) {
    n = exact(t);
    if (n) return { name: n, close };
  }
  return null;
}

const SOLID = /(Filled|Fill|Solid|Sharp)$/;
const pascal = (s) =>
  s
    .split('-')
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join('');
// react-icons collections: name prefix, and which part of a name says the icon is outlined or filled.
const REACT_ICONS = {
  ai: ['Ai', /^(Outline|Fill|TwoTone)/, 'mui'],
  bi: ['Bi', /^(Regular|Solid|Logos)?/, 'tabler'],
  bs: ['Bs', /Fill$/, null],
  cg: ['Cg', null, null],
  ci: ['Ci', null, null],
  fa: ['Fa', /^Reg/, 'fontawesome'],
  fa6: ['Fa', /^Reg/, 'fontawesome'],
  fi: ['Fi', null, 'lucide'],
  go: ['Go', /Fill$/, null],
  hi: ['Hi', /^Outline/, 'heroicons'],
  hi2: ['Hi', /^(Outline|Mini)/, 'heroicons'],
  io: ['Io', /^(Ios|Md)/, 'mui'],
  io5: ['Io', /(Outline|Sharp)$/, 'mui'],
  lia: ['Lia', /Solid$/, 'fontawesome'],
  lu: ['Lu', null, 'lucide'],
  md: ['Md', /^(Outline|OutlineWhats)?/, 'mui'],
  pi: ['Pi', /(Bold|Duotone|Fill|Light|Thin)$/, 'phosphor'],
  ri: ['Ri', /(Line|Fill)$/, null],
  rx: ['Rx', null, 'radix'],
  tb: ['Tb', /Filled$/, 'tabler'],
  vsc: ['Vsc', null, null],
};

/** Every library the tools understand. */
export const LIBRARIES = [
  {
    id: 'lucide',
    label: 'Lucide',
    test: /^(?:lucide-(?:react|vue-next|vue|svelte)|@lucide\/(?:react|vue|svelte))$/,
    size: 24,
    stroke: 'strokeWidth',
    parse: (n) => ({ base: n.replace(/^Lucide(?=[A-Z])/, '').replace(/Icon$/, '') }),
    skip: /^(LucideIcon|LucideProps|LucideProvider|IconNode|createLucideIcon|icons|Icon|useLucideContext)$/,
  },
  {
    id: 'heroicons',
    label: 'Heroicons',
    test: /^@heroicons\/(?:react|vue)\/(\d+)\/(outline|solid)$/,
    size: 24,
    parse: (n, src) => ({ base: n.replace(/Icon$/, ''), style: /solid/.test(src) ? 'solid' : 'line' }),
    sizeOf: (src) => +(src.match(/\/(\d+)\//)?.[1] || 24),
  },
  {
    id: 'tabler',
    label: 'Tabler',
    test: /^@tabler\/icons-(?:react|vue|svelte)$/,
    size: 24,
    stroke: 'stroke',
    parse: (n) => ({
      base: n.replace(/^Icon(?=[A-Z0-9])/, '').replace(/Filled$/, ''),
      style: /Filled$/.test(n) ? 'solid' : 'line',
    }),
    skip: /^(Icon|IconProps|TablerIcon|TablerIconsProps|createReactComponent|icons|iconsList)$/,
  },
  {
    id: 'phosphor',
    label: 'Phosphor',
    test: /^(?:@phosphor-icons\/(?:react|vue)(?:\/ssr|\/dist\/ssr)?|phosphor-(?:react|svelte|vue))$/,
    size: null,
    weights: {
      thin: 'thin',
      light: 'light',
      regular: 'line',
      bold: 'bold',
      fill: 'solid',
      duotone: 'duotone',
    },
    parse: (n) => ({ base: n.replace(/^Ph(?=[A-Z])/, '').replace(/Icon$/, '') }),
    skip: /^(Icon|IconProps|IconWeight|IconBase|IconContext|SSRBase)$/,
  },
  {
    id: 'radix',
    label: 'Radix Icons',
    test: /^@radix-ui\/react-icons$/,
    size: 15,
    parse: (n) => ({ base: n.replace(/Icon$/, ''), style: /FilledIcon$/.test(n) ? 'solid' : 'line' }),
  },
  {
    id: 'mui',
    label: 'MUI Icons',
    test: /^@mui\/icons-material(?:\/([A-Za-z0-9]+))?$/,
    size: 24,
    defaultImport: true,
    parse: (n) => {
      const b = n.replace(/(Outlined|Rounded|TwoTone|Sharp)$/, '');
      return {
        base: b,
        style: /TwoTone$/.test(n)
          ? 'twotone'
          : /Sharp$/.test(n)
            ? 'sharp-solid'
            : /Outlined$/.test(n) || /(Border|Outline)$/.test(b)
              ? 'line'
              : 'solid',
      };
    },
  },
  {
    id: 'fontawesome',
    label: 'Font Awesome',
    test: /^@fortawesome\/(?:free|pro|sharp)-(solid|regular|light|thin|brands|duotone)[\w-]*(?:\/fa\w+)?$/,
    size: null,
    wrapper: true,
    parse: (n, src) => ({
      base: n.replace(/^fa(?=[A-Z0-9])/, ''),
      style: /-solid/.test(src)
        ? 'solid'
        : /-duotone/.test(src)
          ? 'duotone'
          : /-thin/.test(src)
            ? 'thin'
            : /-light/.test(src)
              ? 'light'
              : 'line',
    }),
    skip: /^(fas|far|fab|fal|fad|prefix)$/,
  },
  {
    id: 'react-icons',
    label: 'React Icons',
    test: /^react-icons\/(\w+)$/,
    size: null,
    parse: (n, src) => {
      const c = src.split('/')[1],
        [prefix, mark, lib] = REACT_ICONS[c] || [];
      if (!prefix || !n.startsWith(prefix)) return null;
      let b = n.slice(prefix.length),
        style = 'line';
      if (c === 'pi') {
        const m = b.match(mark)?.[0];
        style =
          { Bold: 'bold', Duotone: 'duotone', Fill: 'solid', Light: 'light', Thin: 'thin' }[m] || 'line';
      } else if (['hi', 'hi2', 'md', 'fa', 'fa6'].includes(c))
        style = /^(Outline|Reg)/.test(b) ? 'line' : 'solid';
      else if (c === 'ai') style = /^Fill/.test(b) ? 'solid' : /^TwoTone/.test(b) ? 'twotone' : 'line';
      else if (c === 'io5') style = /Outline$/.test(b) ? 'line' : /Sharp$/.test(b) ? 'sharp-solid' : 'solid';
      else if (c === 'bi') style = /^Solid/.test(b) ? 'solid' : 'line';
      else if (/(Fill|Filled)$/.test(b)) style = 'solid';
      return { base: mark ? b.replace(mark, '') : b, style, as: lib };
    },
  },
  {
    id: 'other',
    label: 'another icon library',
    test: /^(?:react-feather|feather-icons|bootstrap-icons|react-bootstrap-icons|@ant-design\/icons|@iconify(?:-icon)?\/(?:react|vue|svelte)|iconify-icon|@hugeicons\/[\w-]+|iconsax-react|@primer\/octicons-react|@carbon\/icons-react|@fluentui\/react-icons|ionicons|@expo\/vector-icons|react-native-vector-icons.*|boxicons|remixicon|@remixicon\/react|iconoir-react|akar-icons|lucide)$/,
    size: 24,
    stroke: 'strokeWidth',
    parse: (n) => ({ base: n.replace(/Icon$/, '') }),
    feather: /^react-feather$/,
  },
];

export const libraryFor = (source) => LIBRARIES.find((l) => l.test.test(source)) || null;
/** Libraries migrate can rewrite; the rest are only reported. */
export const canMigrate = (lib, source) => lib.id !== 'other' || lib.feather.test(source);

/** One imported symbol → { name, variant, close } or null when nothing here matches safely. */
export function translate(lib, imported, source) {
  if (lib.skip?.test(imported)) return null;
  const p = lib.parse(imported, source);
  if (!p) return null;
  const trapsOf = p.as || (lib.id === 'other' ? 'lucide' : lib.id);
  const m =
    foreignName(p.base, trapsOf) ||
    (SOLID.test(p.base) ? foreignName(p.base.replace(SOLID, ''), trapsOf) : null);
  return m?.name
    ? { name: m.name, component: pascal(m.name) + 'Icon', variant: p.style || 'line', close: m.close }
    : null;
}
