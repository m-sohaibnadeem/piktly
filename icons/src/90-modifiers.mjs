// Modifiers: one source drawing becomes a family, the way large icon sets grow.
//  • badges  – a circle in the bottom-right corner clears a 1.5px gap and carries a glyph
//              (file-circle-plus, cloud-circle-check …)
//  • corners – a search, lock, cog, heart or star in the bottom-right, a sparkle in the top-right
//              (folder-lock, calendar-heart, image-sparkles …)
//  • slashes – a diagonal cutter through the drawing (wifi-off, cloud-off …)
//  • frames  – a glyph, redrawn small, inside a circle or rounded square (arrow-up-circle, check-square …)
import { rotate, gear, star } from '../helpers.mjs';
import { toPath } from '../../tools/lib/geom.mjs';
import { PK } from '../../tools/lib/pk.mjs';
import fs from 'node:fs';

export const category = 'Interface';
const HERE = new URL('.', import.meta.url);
const sets = [];
for (const f of fs.readdirSync(HERE).filter((f) => f.endsWith('.mjs') && !f.startsWith('90-')).sort()) sets.push(await import(new URL(f, HERE)));
const drawn = (name) => sets.some((s) => s.default[name]);
const base = (name) => {
  for (const s of sets) if (s.default[name]) {
    if (s.default[name].nudge) throw new Error('modifier base is nudged off the grid: ' + name);
    return { ...s.default[name], category: s.default[name].category || s.category };
  }
  throw new Error('modifier base not found: ' + name);
};

// Small details that a badge or slash would only half cover are dropped.
const ELEMENT = /<(\w+)((?:\s+[\w:-]+="[^"]*")*)\s*\/>/g;
function prune(svg, hit) {
  return svg.replace(ELEMENT, (raw, tag, attrStr) => {
    const a = {}; attrStr.replace(/([\w:-]+)="([^"]*)"/g, (_, k, v) => (a[k] = v));
    if (/\bs\b/.test(a.class || '')) return raw;
    const p = PK.FromSVGString(toPath(tag, a)); const b = p.getBounds(); p.delete();
    const w = b.fRight - b.fLeft, h = b.fBottom - b.fTop;
    return Math.max(w, h) <= 4.5 && hit((b.fLeft + b.fRight) / 2, (b.fTop + b.fBottom) / 2) ? '' : raw;
  });
}
const underBadge = (x, y) => Math.hypot(x - 17.5, y - 17.5) < 6.75;
const underSlash = (x, y) => Math.abs(x - y) / Math.SQRT2 < 2.75 && x + y > 5 && x + y < 43;

// Badges sit at (17.5, 17.5) with r 4.5. The glyph keeps 0.75px clear of the ring at every weight.
const BADGE = '<circle class="k s" data-part="badge" cx="17.5" cy="17.5" r="4.5"/>';
const glyph = (d) => `<path class="o a" data-part="badge" d="${d}"/>`;
const BADGES = {
  plus: { g: glyph('M17.5 15.5v4M15.5 17.5h4'), tags: 'add new create' },
  minus: { g: glyph('M15.5 17.5h4'), tags: 'remove subtract less' },
  check: { g: glyph('m15.6 17.6 1.3 1.3 2.5-2.6'), tags: 'done verified approved success' },
  x: { g: glyph('m16 16 3 3M19 16l-3 3'), tags: 'remove delete cancel error' },
  alert: { g: glyph('M17.5 15.4v2.2') + '<circle class="o a f" data-part="badge" cx="17.5" cy="19.6" r=".1"/>', tags: 'warning error problem attention' },
  clock: { g: glyph('M17.5 15.5v2l1.5 1'), tags: 'pending scheduled time waiting' },
  'arrow-up': { g: glyph('M17.5 19.5v-4M15.75 17.25l1.75-1.75 1.75 1.75'), tags: 'upload export send' },
  'arrow-down': { g: glyph('M17.5 15.5v4M15.75 17.75l1.75 1.75 1.75-1.75'), tags: 'download import save' },
  'arrow-right': { g: glyph('M15.5 17.5h4M17.75 15.75l1.75 1.75-1.75 1.75'), tags: 'move forward transfer next' },
  help: { g: glyph('M16.25 16.4a1.25 1.25 0 1 1 1.95 1.05c-.45.3-.7.45-.7.85') + '<circle class="o a f" data-part="badge" cx="17.5" cy="19.75" r=".1"/>', tags: 'question unknown support ask' },
  pause: { g: glyph('M16.6 16v3M18.4 16v3'), tags: 'paused hold wait stop' },
};
const MORE_BADGED = {
  help: 'file folder users calendar message mail shield home image database server cloud book clipboard package credit-card shopping-bag map-pin tag briefcase',
  'arrow-right': 'file folder users calendar mail message package truck home clipboard database book credit-card shopping-bag cloud monitor',
  pause: 'file calendar bell message package truck credit-card video database server clipboard',
  plus: 'laptop map puzzle globe key gift mic chart-bar grid palette code',
  check: 'laptop map puzzle key gift mic chart-bar code cpu wifi battery eye thumbs-up award',
  x: 'laptop map puzzle key gift mic chart-bar code cpu wifi battery eye',
  alert: 'laptop cpu battery wifi key code chart-bar puzzle lightbulb thermometer',
};
const STD = ['plus', 'minus', 'check', 'x', 'alert'];
const BADGED = {
  file: [...STD, 'clock', 'arrow-up', 'arrow-down'], folder: [...STD, 'arrow-up', 'arrow-down'], users: STD,
  calendar: [...STD, 'clock'], 'shopping-cart': ['plus', 'minus', 'check', 'x', 'arrow-down'], 'shopping-bag': ['plus', 'check', 'x'],
  'credit-card': ['plus', 'check', 'x', 'alert'], cloud: ['plus', 'check', 'x', 'alert'], message: [...STD, 'clock'],
  mail: ['plus', 'check', 'x', 'alert', 'clock'], bell: ['plus', 'check', 'x'], shield: ['plus', 'x', 'alert'],
  image: ['plus', 'check', 'x', 'alert'], database: ['plus', 'check', 'x', 'alert', 'arrow-up', 'arrow-down'],
  server: ['plus', 'check', 'x', 'alert'], monitor: ['check', 'x', 'alert'], smartphone: ['check', 'x', 'alert'],
  home: ['plus', 'check', 'x', 'alert'], tag: ['plus', 'minus', 'check', 'x'], bookmark: ['plus', 'minus', 'check', 'x'],
  package: ['plus', 'check', 'x', 'alert', 'clock'], truck: ['check', 'x', 'alert', 'clock'], building: ['plus', 'check', 'x'],
  clipboard: ['plus', 'check', 'x', 'alert', 'clock'], book: ['plus', 'check', 'x', 'clock'],
  wallet: ['plus', 'minus', 'check', 'x'], receipt: ['check', 'x', 'clock'], camera: ['plus', 'check', 'x'], video: ['plus', 'check', 'x'],
  globe: ['check', 'x', 'alert'], lock: ['check', 'x', 'alert', 'clock'], heart: ['plus', 'minus', 'check', 'x'],
  'map-pin': ['plus', 'check', 'x', 'alert'], layers: ['plus', 'minus', 'check', 'x'], music: ['plus', 'check', 'x'],
  terminal: ['check', 'x', 'alert'], briefcase: ['plus', 'check', 'x', 'clock'], 'id-card': ['check', 'x'], ticket: ['plus', 'check', 'x'],
  car: ['check', 'x', 'alert', 'clock'], plane: ['check', 'x', 'alert', 'clock'],
  star: ['plus', 'check', 'x'], flag: ['check', 'x'], clock: ['check', 'x', 'alert'], settings: ['check', 'alert'],
};

// ---------- corners ----------
// Larger than a badge and without a ring, so the motif itself is the silhouette.
const underSpark = (x, y) => Math.hypot(x - 18, y - 6) < 6;
const mark = (cls, d) => `<path class="${cls}" data-part="mark" d="${d}"/>`;
const CORNERS = {
  search: { g: '<circle class="k t" data-part="mark" cx="16.5" cy="16.5" r="3.25"/>' + mark('k', 'm19 19 2.5 2.5'), hit: underBadge, tags: 'find look lookup browse', anim: 'tilt@mark' },
  lock: { g: '<rect class="k s" data-part="mark" x="13.25" y="16.25" width="8.25" height="5.25" rx="1.25"/>' + mark('k', 'M15.25 16.25V15a2.12 2.12 0 0 1 4.25 0v1.25'), hit: underBadge, tags: 'secure private protected locked', anim: 'shake@mark' },
  cog: { g: mark('k s', gear(17.25, 17.25, 4.5, 3.25, 6, 0.17, 0.31)) + '<circle class="o f" cx="17.25" cy="17.25" r=".5"/>', hit: underBadge, tags: 'settings configure manage options', anim: 'spin@mark' },
  heart: { g: mark('k s', 'M17.25 21.5c-2.3-1.4-4.5-3.1-4.5-5.35a2.3 2.3 0 0 1 4.5-.75 2.3 2.3 0 0 1 4.5.75c0 2.25-2.2 3.95-4.5 5.35z'), hit: underBadge, tags: 'favorite love like saved', anim: 'beat@mark' },
  star: { g: mark('k s', star(17.25, 17.5, 4.75, 2.25)), hit: underBadge, tags: 'favorite featured best rating', anim: 'spin@mark' },
  sparkles: { g: mark('k s', 'M18 1.75c.2 3.15 1.1 4.05 4.25 4.25-3.15.2-4.05 1.1-4.25 4.25-.2-3.15-1.1-4.05-4.25-4.25 3.15-.2 4.05-1.1 4.25-4.25z'), hit: underSpark, tags: 'ai generate magic smart auto', anim: 'pop@mark' },
};
Object.assign(CORNERS, {
  code: { g: mark('k', 'm15.25 14.75-2.75 2.75 2.75 2.75M19 14.75l2.75 2.75L19 20.25'), hit: underBadge, tags: 'developer api script programming', anim: 'pop@mark' },
  bolt: { g: mark('k s', 'M18.5 12.5l-5 5.75h3.25l-1 3.75 5.25-5.75h-3.5z'), hit: underBadge, tags: 'fast instant quick action power', anim: 'flash@mark' },
  shield: { g: mark('k s', 'M17.25 12.5l4 1.5v3.25c0 2.25-1.5 3.75-4 4.75-2.5-1-4-2.5-4-4.75V14z'), hit: underBadge, tags: 'secure protected safe guard', anim: 'pop@mark' },
  user: { g: '<circle class="k s" data-part="mark" cx="17.25" cy="14.5" r="2"/>' + mark('k s', 'M13 21.75c0-2.1 1.75-3.4 4.25-3.4s4.25 1.3 4.25 3.4z'), hit: underBadge, tags: 'person account profile owner', anim: 'pop@mark' },
  edit: { g: mark('k s', 'M19.35 12.9a1.35 1.35 0 0 1 1.9 0 1.35 1.35 0 0 1 0 1.9l-5.9 5.9-2.6.75.7-2.65z'), hit: underBadge, tags: 'write change modify pencil', anim: 'wiggle@mark' },
  dollar: { g: mark('k', 'M19.75 15.2c-.4-.85-1.25-1.3-2.3-1.3-1.35 0-2.3.65-2.3 1.7 0 2.3 4.75 1.1 4.75 3.5 0 1.1-1 1.85-2.45 1.85-1.2 0-2.1-.5-2.55-1.4M17.5 13.75v-1M17.5 22v-1'), hit: underBadge, tags: 'money price paid cost', anim: 'pop@mark' },
  key: { g: '<circle class="k s" data-part="mark" cx="15.25" cy="19" r="2.25"/>' + mark('k', 'm16.85 17.4 4.4-4.4M19.4 14.85l1.6 1.6'), hit: underBadge, tags: 'access password login credentials', anim: 'wiggle@mark' },
  pin: { g: mark('k s', 'M17.25 22.25c-2.4-2-3.75-3.6-3.75-5.5a3.75 3.75 0 0 1 7.5 0c0 1.9-1.35 3.5-3.75 5.5z') + '<circle class="o f" cx="17.25" cy="16.75" r=".4"/>', hit: underBadge, tags: 'location place address map', anim: 'bounce@mark' },
  link: { g: mark('k', 'M16.4 18.35l2.2-2.2M16.1 15.4l1.35-1.35a2 2 0 0 1 2.85 2.85l-1.35 1.35M18.9 19.1l-1.35 1.35a2 2 0 0 1-2.85-2.85l1.35-1.35'), hit: underBadge, tags: 'url connect attach share', anim: 'wiggle@mark' },
  sync: { g: mark('k', 'M21.4 16.5a4.1 4.1 0 0 0-7.7-.75M13.1 18.25a4.1 4.1 0 0 0 7.7.75M21.5 13.75v2.75h-2.75M13 21v-2.75h2.75'), hit: underBadge, tags: 'refresh update reload synchronize', anim: 'spin@mark' },
});
const CORNERED = {
  code: 'file folder monitor database server cloud smartphone clipboard book globe mail package laptop',
  bolt: 'file folder calendar message mail server database home cloud package truck bell clipboard cpu laptop',
  shield: 'file folder home database server monitor smartphone mail message credit-card package globe laptop calendar clipboard building',
  user: 'file folder calendar message home building clipboard monitor briefcase globe book mail shield server database laptop',
  edit: 'folder user users calendar message image mail clipboard book database tag map video home package palette bookmark',
  dollar: 'file folder message calendar home cloud mail package smartphone clipboard building tag shield globe monitor truck bell laptop',
  key: 'file folder users database server cloud monitor smartphone home laptop globe building',
  pin: 'file folder calendar home users message building globe image clipboard truck smartphone car',
  link: 'file folder calendar message image mail video globe clipboard book database',
  sync: 'file folder calendar mail database server users message image smartphone clipboard laptop package',
  search: 'folder users calendar globe database mail image shield package clipboard book message server cloud home building briefcase music video map receipt',
  lock: 'folder file users calendar monitor smartphone cloud server database globe mail message image clipboard home laptop credit-card',
  cog: 'folder file users calendar monitor smartphone cloud server database package shield globe mail home clipboard message laptop',
  heart: 'folder file user users calendar home image book mail monitor smartphone shopping-bag package camera clipboard globe music video map building laptop',
  star: 'folder file user users calendar message mail image home book shield clipboard',
  sparkles: 'file folder image message search edit mic users calendar mail code terminal cpu database camera video music book globe clipboard lightbulb palette monitor smartphone chart-bar chart-line layers package shopping-bag cloud home bot grid filter eye phone pen-nib shield tag link bell crop bookmark',
};

// ---------- slashes ----------
const SLASH = '<path class="x" d="m3.5 3.5 17 17"/>';
const SLASHED = ['wifi', 'bluetooth', 'cloud', 'camera', 'phone', 'map-pin', 'image', 'message', 'shield', 'headphones', 'monitor',
  'smartphone', 'music', 'flag', 'bookmark', 'heart', 'tag', 'calendar', 'zap', 'filter', 'link', 'lightbulb', 'users', 'globe',
  'mail', 'database', 'car', 'lock', 'battery', 'volume', 'cast', 'sun', 'moon', 'droplet', 'flame', 'leaf', 'gift', 'star', 'printer', 'plug', 'rss', 'navigation', 'clock', 'pencil',
  'key', 'server', 'package', 'book', 'speaker', 'timer', 'plane', 'truck', 'shopping-cart', 'terminal',
  'bug', 'folder', 'file', 'home', 'search', 'wallet', 'credit-card', 'bus', 'bike', 'umbrella', 'snowflake', 'tv', 'rocket', 'mouse', 'keyboard',
  'coffee', 'utensils', 'beer', 'wine', 'wheat', 'milk', 'egg', 'fish', 'drumstick', 'dog', 'cat', 'paw', 'baby', 'fan', 'lamp', 'webcam', 'laptop', 'tablet',
  'watch', 'router', 'cpu', 'radio', 'podcast', 'thumbs-up', 'trash', 'tree', 'flower', 'award', 'cookie', 'gamepad', 'fingerprint', 'sprout', 'ticket', 'briefcase',
  'dumbbell', 'building', 'map', 'layers', 'sparkles', 'bot', 'code', 'captions', 'swimming', 'anchor', 'palette',
  'puzzle', 'receipt', 'cherry', 'apple', 'candy', 'soda', 'shirt', 'person-standing', 'megaphone', 'mic-vocal', 'hard-drive', 'inbox', 'hash',];
const slashName = (n) => (n === 'pencil' ? 'edit' : n);

// ---------- frames ----------
const CIRCLE = '<circle class="s" cx="12" cy="12" r="9.5"/>';
const SQUARE = '<rect class="s" x="3" y="3" width="18" height="18" rx="2.5"/>';
const DIRS = { right: 0, down: 90, left: 180, up: -90 };
const ARROW = 'M7.5 12h9M13 8.5l3.5 3.5-3.5 3.5';
const CHEVRON = 'm10.25 8 4 4-4 4';
const NUDGE = { right: 'nudge-right', left: 'nudge-left', up: 'nudge-up', down: 'nudge-down' };

// Glyphs redrawn at half size for a frame: fewer details, the same pen.
const MINI = {
  heart: ['love like favorite', 'M12 15.9c-2.8-1.7-4.4-3.3-4.4-5.2A2.3 2.3 0 0 1 12 9.7a2.3 2.3 0 0 1 4.4 1c0 1.9-1.6 3.5-4.4 5.2z'],
  star: ['favorite rating', star(12, 12.4, 4.9, 2.3)],
  zap: ['bolt power fast energy', 'M12.75 7.25 8.75 12.75h3l-.5 4 4-5.5h-3z'],
  home: ['house main', 'M8 11.5 12 8l4 3.5V16H8z'],
  lock: ['secure private', 'M8.5 11.25h7V16h-7zM10 11.25V10a2 2 0 0 1 4 0v1.25'],
  key: ['access password', 'M9.75 12.25a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM11.2 12.8l4.55-4.55M14 10l1.5 1.5'],
  bell: ['alert notification', 'M12 7.5c2 0 3.1 1.35 3.25 3.25l.25 2.5 1 1.25h-9l1-1.25.25-2.5C8.9 8.85 10 7.5 12 7.5zM11.25 16.9h1.5'],
  phone: ['call telephone contact', 'M9 7.75h1.6l1 2.4-1.2 1a5.3 5.3 0 0 0 2.45 2.45l1-1.2 2.4 1V15A1.25 1.25 0 0 1 14.9 16.25 7.3 7.3 0 0 1 7.75 9.1 1.3 1.3 0 0 1 9 7.75z'],
  mail: ['email letter envelope', 'M7.25 8.75h9.5v6.5h-9.5zM7.5 9.25 12 12.5l4.5-3.25'],
  flag: ['report country goal', 'M9 16.5V8h6.25l-1.35 2.25 1.35 2.25H9'],
  'map-pin': ['location place map', 'M12 16.75c-2.4-2.1-3.6-3.6-3.6-5.4a3.6 3.6 0 0 1 7.2 0c0 1.8-1.2 3.3-3.6 5.4zM12 11.35h.01'],
  bookmark: ['save favorite', 'M9 7.75h6v8.5L12 14l-3 2.25z'],
  tag: ['label price', 'M8 8h4.25l4.1 4.1-4.25 4.25L8 12.25zM10.25 10.25h.01'],
  music: ['song audio note', 'M10.5 14.75v-6.5l4.75-1v6.25M9.1 13.4a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 1 0 0-2.8zM13.85 12.1a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 1 0 0-2.8z'],
  cloud: ['weather storage', 'M9.6 15.5a2.6 2.6 0 0 1-.25-5.2 3.2 3.2 0 0 1 6 .6 2.35 2.35 0 0 1-.35 4.6z'],
  moon: ['night dark sleep', 'M12.4 7.5a4.6 4.6 0 1 0 4.1 6.25A4.75 4.75 0 0 1 12.4 7.5z'],
  sun: ['light day bright', 'M12 10.25a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 1 0 0-3.5zM12 7v.25M12 16.75V17M7 12h.25M16.75 12H17M8.5 8.5l.15.15M15.35 15.35l.15.15M8.5 15.5l.15-.15M15.35 8.65l.15-.15'],
  leaf: ['eco nature green', 'M9 15C7.5 10.75 11 7.75 16.25 7.75 16.5 13 13.25 16.5 9 15zM7.75 16.25 12.5 11.5'],
  flame: ['fire hot streak', 'M12 16.75a3.6 3.6 0 0 1-3.6-3.6c0-2.3 2.35-3.15 2.6-5.9 1.6.75 2.25 2 2.25 3.5.5-.25.75-.6.9-1.15.95.95 1.45 2.15 1.45 3.55a3.6 3.6 0 0 1-3.6 3.6z'],
  droplet: ['water liquid blood', 'M12 7.25c2.2 2.25 3.5 4 3.5 5.9a3.5 3.5 0 0 1-7 0c0-1.9 1.3-3.65 3.5-5.9z'],
  search: ['find magnify', 'M11.25 8a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 1 0 0-6.5zM13.6 13.6l2.65 2.65'],
  eye: ['view visible watch', 'M7 12c1.35-2.1 3-3.1 5-3.1s3.65 1 5 3.1c-1.35 2.1-3 3.1-5 3.1S8.35 14.1 7 12zM12 12h.01'],
  camera: ['photo picture', 'M7.25 9.5h2.25l.85-1.35h3.3l.85 1.35h2.25v6.25h-9.5zM12 11.1a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 1 0 0-2.8z'],
  video: ['film record call', 'M7 9h6.25v6H7zM13.25 11.5l3.75-2v5l-3.75-2'],
  mic: ['voice record audio', 'M10.25 9.25a1.75 1.75 0 0 1 3.5 0v2a1.75 1.75 0 0 1-3.5 0zM8 11.75a4 4 0 0 0 8 0M12 15.75v1'],
  code: ['developer programming', 'm9.75 9-3 3 3 3M14.25 9l3 3-3 3'],
  terminal: ['console command shell', 'm8.25 9.25 2.75 2.75-2.75 2.75M12.75 15h3'],
  link: ['url chain connect', 'M10.75 13.25l2.5-2.5M10.5 10.25l1.75-1.75a2.3 2.3 0 0 1 3.25 3.25l-1.75 1.75M13.5 13.75l-1.75 1.75a2.3 2.3 0 0 1-3.25-3.25l1.75-1.75'],
  download: ['save import get', 'M12 7.5v6M9.4 11.25 12 13.85l2.6-2.6M8.75 16.5h6.5'],
  upload: ['export send share', 'M12 13.75v-6M9.4 10.1 12 7.5l2.6 2.6M8.75 16.5h6.5'],
  refresh: ['reload sync update', 'M16 11a4.2 4.2 0 0 0-7.85-1.1M8 13a4.2 4.2 0 0 0 7.85 1.1M16.25 8v3h-3M7.75 16v-3h3'],
  power: ['on off shutdown', 'M12 7.5v4.25M9.4 9.1a4.25 4.25 0 1 0 5.2 0'],
  'shopping-cart': ['shop buy basket', 'M7 8.25h1.35l1.4 5.25h5.1l1.4-4H8.7M10.25 16.25h.01M14.25 16.25h.01'],
  utensils: ['food restaurant eat', 'M9.75 7.5v9M8.25 7.5v2.25a1.5 1.5 0 0 0 3 0V7.5M14.75 16.5v-9c-1.25.85-1.6 2.5-1.6 4.75h1.6'],
  calendar: ['date schedule event', 'M7.75 9h8.5v7h-8.5zM7.75 11.75h8.5M10 7.5V9M14 7.5V9'],
  edit: ['write pencil change', 'M14.25 7.9l1.85 1.85-6.1 6.1-2.5.65.65-2.5z'],
  trash: ['delete remove bin', 'M7.75 9.5h8.5M9 9.5l.6 7h4.8l.6-7M10.5 9.25V7.75h3V9.25'],
  sparkles: ['ai magic new', 'M12 7c.4 3.75 1.25 4.6 5 5-3.75.4-4.6 1.25-5 5-.4-3.75-1.25-4.6-5-5 3.75-.4 4.6-1.25 5-5z'],
  shield: ['secure protection safe', 'M12 7.25l4 1.4v3.6c0 2.15-1.5 3.6-4 4.5-2.5-.9-4-2.35-4-4.5v-3.6z'],
  equal: ['same math equals', 'M8.75 10.4h6.5M8.75 13.6h6.5'],
  divide: ['division math split', 'M8 12h8M12 8.5h.01M12 15.5h.01'],
  slash: ['divide forbidden command', 'm9 15 6-6'],
  hash: ['number channel topic', 'M10.9 7.75 9.6 16.25M14.4 7.75l-1.3 8.5M8 10.5h8.25M7.75 13.5H16'],
  filter: ['sort funnel refine', 'M7.75 9.25h8.5M9.25 12h5.5M10.9 14.75h2.2'],
  send: ['paper plane message share', 'M16.5 7.5 7.5 11l3.5 1.75L13 16.5zM11 12.75l2.25-2.25'],
  'medical-cross': ['health cross hospital', 'M10.75 8h2.5v2.75H16v2.5h-2.75V16h-2.5v-2.75H8v-2.5h2.75z'],
  wifi: ['internet wireless signal', 'M7.25 10.75a6.9 6.9 0 0 1 9.5 0M9.4 13.25a3.9 3.9 0 0 1 5.2 0M12 15.75h.01'],
  gift: ['present reward', 'M7.75 10.25h8.5v2h-8.5zM8.75 12.25h6.5v4h-6.5zM12 10.25v6M12 10.25c-2.75 0-3-2.5-1.5-2.5.85 0 1.5 1 1.5 2.5 0-1.5.65-2.5 1.5-2.5 1.5 0 1.25 2.5-1.5 2.5z'],
  'thumbs-up': ['like approve up', 'M8 11.25h2V16H8zM10 11.25l1.75-3.5c1 0 1.5.65 1.35 1.6L12.9 10.5h2.25c.75 0 1.25.6 1.1 1.35l-.6 3.1a1.3 1.3 0 0 1-1.3 1.05H10'],
};

const out = {};
const add = (name, def) => { if (out[name]) throw new Error('duplicate modifier ' + name); out[name] = def; };
for (const [b, kinds] of Object.entries(BADGED)) {
  const src = base(b);
  for (const k of kinds) add(`${b}-circle-${k}`, { tags: `${b.replace(/-/g, ' ')} ${BADGES[k].tags} badge`, anim: 'pop@badge', category: src.category, base: b, svg: prune(src.svg, underBadge) + BADGE + BADGES[k].g });
}
for (const [k, list] of Object.entries(MORE_BADGED)) for (const b of list.split(' ')) {
  const src = base(b);
  if (!out[`${b}-circle-${k}`]) add(`${b}-circle-${k}`, { tags: `${b.replace(/-/g, ' ')} ${BADGES[k].tags} badge`, anim: 'pop@badge', category: src.category, base: b, computed: true, svg: prune(src.svg, underBadge) + BADGE + BADGES[k].g });
}
for (const [k, list] of Object.entries(CORNERED)) for (const b of list.split(' ')) {
  if (drawn(`${b}-${k}`)) continue;
  const src = base(b); const c = CORNERS[k];
  add(`${b}-${k}`, { tags: `${b.replace(/-/g, ' ')} ${c.tags}`, anim: c.anim, category: src.category, base: b, computed: true, svg: prune(src.svg, c.hit) + c.g });
}
for (const b of SLASHED) {
  if (drawn(`${b}-off`)) continue;
  const src = base(slashName(b));
  add(`${b}-off`, { tags: `${b.replace(/-/g, ' ')} off disabled slash none`, anim: 'shake', category: src.category, base: slashName(b), svg: prune(src.svg, underSlash) + SLASH });
}
for (const [frame, shape, label] of [['circle', CIRCLE, 'round'], ['square', SQUARE, 'box']]) {
  for (const [dir, deg] of Object.entries(DIRS)) {
    add(`arrow-${dir}-${frame}`, { tags: `direction ${dir} ${label} button`, anim: NUDGE[dir], category: 'Arrows', svg: `${shape}<path d="${deg ? rotate(ARROW, deg) : ARROW}"/>` });
    add(`chevron-${dir}-${frame}`, { tags: `caret ${dir} ${label} button`, anim: NUDGE[dir], category: 'Arrows', svg: `${shape}<path d="${deg ? rotate(CHEVRON, deg) : CHEVRON}"/>` });
  }
}
for (const [n, [tags, d]] of Object.entries(MINI)) for (const [frame, shape, label] of [['circle', CIRCLE, 'round'], ['square', SQUARE, 'box']])
  if (!drawn(`${n}-${frame}`)) add(`${n}-${frame}`, { tags: `${n.replace(/-/g, ' ')} ${tags} ${label} button`, anim: 'pop', computed: true, ...(drawn(n) && { base: n, category: base(n).category }), svg: `${shape}<path class="a" d="${d}"/>` });
add('check-square', { tags: 'done checkbox tick selected', anim: 'draw', svg: SQUARE + '<path d="m8 12.25 2.75 2.75L16 9.75"/>' });
add('x-square', { tags: 'close cancel remove box', anim: 'shake', svg: SQUARE + '<path d="m9 9 6 6M15 9l-6 6"/>' });
add('plus-square', { tags: 'add new create box', anim: 'turn', svg: SQUARE + '<path d="M12 8v8M8 12h8"/>' });
add('minus-square', { tags: 'remove subtract collapse box', anim: 'pop', svg: SQUARE + '<path d="M8 12h8"/>' });
add('dot-circle', { tags: 'radio selected record target', anim: 'pop', svg: CIRCLE + '<circle class="f" cx="12" cy="12" r="2.5"/>' });
add('square', { tags: 'checkbox unchecked box shape', anim: 'pop', svg: SQUARE });
add('circle', { tags: 'radio unchecked round shape dot', anim: 'pop', svg: CIRCLE });
export default out;
