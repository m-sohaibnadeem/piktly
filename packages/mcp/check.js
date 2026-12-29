// Mechanical checks for a screen that was just built: things an agent gets wrong and a glance does not
// catch.
import fs from 'node:fs';
import path from 'node:path';
import { VARIANTS } from '@piktly/core/runtime';
import { resolveIcon, suggestIcons, iconNames, aliases } from '@piktly/core/search';
import { libraryFor, canMigrate } from './libraries.js';
import {
  sourceFiles,
  readSource,
  blankComments,
  tags,
  imports,
  attr,
  literal,
  lineOf,
  MARKUP,
} from './source.js';
import { loadStyle, findUp, readJson } from './project.js';

export const CHECKS = {
  'unknown-icon': 'icon names that do not exist',
  'broken-image': 'images that cannot load',
  'emoji-icon': 'emoji and text symbols used as icons',
  'second-library': 'more than one icon library',
  'unlabelled-button': 'icon-only buttons without a name for screen readers',
  'style-drift': 'icons outside the project style',
};
const RANK = { high: 0, medium: 1, low: 2 };

const pascal = (n) =>
  n
    .split('-')
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join('');
const camel = (n) => {
  const p = pascal(n);
  return p[0].toLowerCase() + p.slice(1);
};
const COMPONENTS = new Set([...iconNames, ...Object.keys(aliases)].map((n) => pascal(n) + 'Icon'));
const NOT_ICONS = new Set([
  'Icon',
  'createIcon',
  'IconProps',
  'IconData',
  'IconVariant',
  'IconAnimate',
  'IconAnimation',
  'PiktlyIcon',
  'DynamicIcon',
  'IconName',
  'iconNames',
]);
const NATIVE = new Set(iconNames.flatMap((n) => [camel(n), camel(n) + 'Icon']));

// What an emoji usually stands for in a UI. For anything else the agent picks.
const EMOJI = Object.fromEntries(
  `
🏠 home|🔍 search|🔎 search|⚙ settings|🔔 bell|🔕 bell-off|👤 user|👥 users|🧑 user|📧 mail|✉ mail|📨 mail|📩 mail|💬 message|🗨 message|📞 phone|☎ phone|📱 smartphone|💻 laptop|🖥 monitor|🖨 printer|⌨ keyboard|🖱 mouse
📁 folder|📂 folder-open|📄 file-text|📃 file-text|📝 edit|✏ edit|🖊 pen|📋 clipboard|📎 paperclip|📌 pin|📍 map-pin|🗺 map|🧭 compass|🗑 trash|🔗 link|🔒 lock|🔐 lock|🔓 unlock|🔑 key|🛡 shield|👁 eye|🙈 eye-off
📊 chart-bar|📈 trending-up|📉 trending-down|📅 calendar|📆 calendar|🗓 calendar-days|⏰ alarm-clock|⏱ stopwatch|⏳ hourglass|⌛ hourglass|🕐 clock|🕒 clock|🌙 moon|☀ sun|🌞 sun|⭐ star|🌟 sparkles|✨ sparkles|❤ heart|💙 heart|💜 heart|🧡 heart|💚 heart|🖤 heart
🚀 rocket|⚡ zap|🔥 flame|💡 lightbulb|🎯 target|🏆 trophy|🥇 medal|🎁 gift|🎉 party-popper|🎊 confetti|👍 thumbs-up|👎 thumbs-down|👋 hand|🤝 handshake|💪 biceps|🙏 pray|✅ check-circle|✔ check|☑ check-square|❌ x|✖ x|❎ x-square|⚠ alert-triangle|🚫 ban|⛔ ban|ℹ info|❓ help-circle|❔ help-circle|❗ alert-circle|🚨 siren
🛒 shopping-cart|🛍 shopping-bag|💳 credit-card|💰 money-bag|💵 banknote|💸 banknote|🪙 coin|🏷 tag|📦 package|🚚 truck|🏪 store|🧾 receipt|🏦 bank|💎 gem|👑 crown|🎫 ticket|🎟 ticket|💼 briefcase|🏢 building|🏭 factory|🏥 hospital|🏫 school|🎓 graduation-cap|📚 book|📖 book|📓 notebook|📰 newspaper
📷 camera|📸 camera|🖼 image|🎥 video|📹 video|🎬 clapperboard|📺 tv|🎵 music-note|🎶 music|🎧 headphones|🎤 mic|🎙 mic|🔊 volume|🔇 volume-off|▶ play|⏸ pause|⏹ stop|⏭ skip-forward|⏮ skip-back|🔁 repeat|🔄 refresh|🔀 shuffle|🎨 palette|🎮 gamepad|🧩 puzzle|🎲 dice
🤖 bot|🧠 brain|🐛 bug|🔧 wrench|🔨 hammer|🛠 wrench|🧰 toolbox|🧪 test-tube|🔬 microscope|🔋 battery|🔌 plug|📡 satellite-dish|🌐 globe|🌍 globe|🌎 globe|🌏 globe|☁ cloud|🌧 cloud-rain|⛈ cloud-lightning|❄ snowflake|🌈 rainbow|🌱 sprout|🌿 leaf|🍃 leaf|🌳 tree|🌲 christmas-tree|💧 droplet|🌊 waves
✈ plane|🚗 car|🚌 bus|🚆 train|🚲 bike|⛽ fuel|⚓ anchor|🍕 pizza|🍔 burger|☕ coffee|🍺 beer|🍷 wine|🍽 utensils|🍴 utensils|🐶 dog|🐱 cat|🐾 paw|💊 pill|🩺 stethoscope|💉 syringe|🏋 dumbbell|⚽ soccer-ball|🏀 basketball|📣 megaphone|📢 megaphone|🏁 finish-flag|🚩 flag|⚖ scale|♻ recycle|♿ wheelchair|💾 save|📤 upload|📥 download|↩ undo|↗ external-link|⬆ arrow-up|⬇ arrow-down|➡ arrow-right|⬅ arrow-left|➕ plus|➖ minus|🧑‍💻 code|👨‍💻 code|👩‍💻 code|😀 smile|🙂 smile|😊 smile|😢 crying|😡 angry
`
    .trim()
    .split(/[|\n]/)
    .map((s) => {
      const i = s.lastIndexOf(' ');
      return [s.slice(0, i), s.slice(i + 1)];
    }),
);
const GLYPH = {
  '×': 'x',
  '✕': 'x',
  '✗': 'x',
  '✘': 'x',
  '✓': 'check',
  '☰': 'menu',
  '⋮': 'more-vertical',
  '⋯': 'more-horizontal',
  '•••': 'more-horizontal',
  '★': 'star',
  '☆': 'star',
  '←': 'arrow-left',
  '→': 'arrow-right',
  '↑': 'arrow-up',
  '↓': 'arrow-down',
  '↗': 'arrow-up-right',
  '▼': 'chevron-down',
  '▾': 'chevron-down',
  '▲': 'chevron-up',
  '▴': 'chevron-up',
  '▸': 'chevron-right',
  '►': 'chevron-right',
  '❯': 'chevron-right',
  '›': 'chevron-right',
  '»': 'chevrons-right',
  '❮': 'chevron-left',
  '‹': 'chevron-left',
  '«': 'chevrons-left',
};
const E = String.raw`(?:(?![©®™‼⁉#*0-9])\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*)`;
const ONLY_EMOJI = new RegExp(`^${E}{1,2}$`, 'u'),
  LEADS = new RegExp(`^(${E})\\s*\\S`, 'u'),
  ENDS = new RegExp(`\\S\\s*(${E})$`, 'u'),
  ANY_EMOJI = /\p{Extended_Pictographic}/u;
const ICON_PROP = new RegExp(
  `\\b(\\w*(?:icon|emoji|symbol|glyph)\\w*)["']?\\s*[:=]\\s*\\{?\\s*["'\`](${E}{1,2})["'\`]`,
  'giu',
);
// Places where a leading emoji does an icon's job. In a paragraph or a toast it may be the message.
const LABELS =
  /^(button|a|li|h[1-6]|label|th|dt|summary|nav)$|(Button|Link|Item|Tab|TabsTrigger|Badge|Chip|Title|Heading|Label|Trigger)$/;
const forEmoji = (e) => {
  const bare = e.replace(/\uFE0F|\p{Emoji_Modifier}/gu, '');
  return EMOJI[e] || EMOJI[bare] || EMOJI[[...bare][0]] || null;
};

const GONE = {
  'via.placeholder.com': 'shut down',
  'source.unsplash.com': 'shut down in 2024',
  'placeimg.com': 'shut down in 2023',
  'lorempixel.com': 'shut down',
};
const PLACEHOLDER =
  /^(?:www\.)?(placehold\.co|placehold\.it|placehold\.jp|picsum\.photos|dummyimage\.com|loremflickr\.com|fakeimg\.pl|placekitten\.com)$/;
const PUBLIC = ['public', 'static', 'www', 'wwwroot', 'assets', '.', 'src', 'app'];
const IMAGE = /\.(png|jpe?g|gif|webp|avif|svg|ico|mp4|webm)$/i;

// --- names a package really exports ------------------------------------------------------
const cache = new Map();
/** Export names of an installed package entry, or null when they cannot be read with certainty. */
export function exportsOf(dir, source) {
  const [scope, name, ...rest] = source.startsWith('@') ? source.split('/') : [null, ...source.split('/')];
  const pkgName = scope ? `${scope}/${name}` : name,
    sub = rest.join('/');
  const home = findUp(dir, path.join('node_modules', pkgName, 'package.json'));
  if (!home) return null;
  const root = path.join(home, 'node_modules', pkgName),
    key = `${root}|${sub}`;
  if (cache.has(key)) return cache.get(key);
  const pkg = readJson(path.join(root, 'package.json')) || {};
  const pickTypes = (e) =>
    typeof e === 'string'
      ? /\.d\.[cm]?ts$/.test(e)
        ? e
        : null
      : e && typeof e === 'object'
        ? pickTypes(e.types) || pickTypes(e.import) || pickTypes(e.default) || pickTypes(e.require)
        : null;
  const entry = sub
    ? [pickTypes(pkg.exports?.[`./${sub}`]), `${sub}/index.d.ts`, `${sub}.d.ts`]
    : [pkg.types, pkg.typings, pickTypes(pkg.exports?.['.']), 'index.d.ts'];
  const first = entry
    .filter(Boolean)
    .map((e) => path.join(root, e))
    .find((f) => fs.existsSync(f));
  const names = new Set();
  let sure = !!first,
    budget = 12000;
  const read = (file) => {
    if (budget-- <= 0) {
      sure = false;
      return;
    }
    let s;
    try {
      s = fs.readFileSync(file, 'utf8');
    } catch {
      sure = false;
      return;
    }
    for (const m of s.matchAll(
      /export\s+(?:declare\s+)?(?:const|let|var|function|class|type|interface|enum)\s+([\w$]+)/g,
    ))
      names.add(m[1]);
    for (const m of s.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g))
      for (const p of m[1].split(',')) {
        const x = p.trim().match(/([\w$]+)$/);
        if (x) names.add(x[1]);
      }
    for (const m of s.matchAll(/export\s+\*\s+from\s+['"]([^'"]+)['"]/g)) {
      if (!m[1].startsWith('.')) {
        sure = false;
        continue;
      }
      const at = path.resolve(path.dirname(file), m[1].replace(/\.[cm]?js$/, ''));
      const next = [`${at}.d.ts`, `${at}.d.mts`, path.join(at, 'index.d.ts'), at].find(
        (f) => fs.existsSync(f) && fs.statSync(f).isFile(),
      );
      if (next) read(next);
      else sure = false;
    }
  };
  if (first) read(first);
  const out = sure && names.size ? names : null;
  cache.set(key, out);
  return out;
}

const closest = (n) => suggestIcons(n, 3);
const better = (n) => {
  const s = closest(n);
  return s.length ? `Use ${s.map((x) => pascal(x) + 'Icon').join(' or ')}.` : 'Search for another icon.';
};

function localImage(file, value, root) {
  const clean = decodeURI(value.replace(/[?#].*$/, ''));
  if (!IMAGE.test(clean)) return true;
  if (!clean.startsWith('/') && fs.existsSync(path.resolve(path.dirname(file), clean))) return true;
  let anyPublic = false;
  for (let d = path.dirname(file); ; d = path.dirname(d)) {
    for (const p of PUBLIC) {
      if (p !== '.' && ['public', 'static', 'www', 'wwwroot'].includes(p) && fs.existsSync(path.join(d, p)))
        anyPublic = true;
      if (fs.existsSync(path.join(d, p, clean))) return true;
    }
    if (d === root || d === path.dirname(d)) break;
  }
  return !(anyPublic || /\.html?$/.test(file)); // no public folder: images may come from a server we cannot see
}

/** Check a folder or a file. Returns { dir, files, findings, counts }. */
export function checkProject(target = process.cwd(), { root } = {}) {
  const at = path.resolve(target);
  const files = sourceFiles(at);
  const base = path.resolve(
    root || (fs.statSync(at).isFile() ? findUp(path.dirname(at), 'package.json') || path.dirname(at) : at),
  );
  const project = loadStyle(at) || loadStyle(base);
  const findings = [];
  const libs = new Map();
  let ours = false;
  for (const file of files) {
    const raw = readSource(file);
    if (raw == null) continue;
    const src = blankComments(raw),
      rel = path.relative(base, file) || path.basename(file);
    const add = (severity, check, i, found, fix) =>
      findings.push({ severity, check, file: rel, line: lineOf(src, i), found, fix });

    // Hosts that no longer answer, anywhere in the file.
    for (const m of src.matchAll(/https?:\/\/([\w.-]+)[^\s"'`)<>]*/g)) {
      const host = m[1].toLowerCase();
      if (GONE[host])
        add(
          'high',
          'broken-image',
          m.index,
          m[0].slice(0, 80),
          `${host} has ${GONE[host]}. Use a real image, or an icon in the accent style.`,
        );
      else if (PLACEHOLDER.test(host))
        add(
          'low',
          'broken-image',
          m.index,
          m[0].slice(0, 80),
          'Placeholder image. Replace it before shipping.',
        );
    }
    // Native names
    if (/\.dart$/.test(file)) {
      for (const m of src.matchAll(/\bPiktlyIcons\w*\.(\w+)/g))
        if (!NATIVE.has(m[1]))
          add(
            'high',
            'unknown-icon',
            m.index,
            m[0],
            `No such icon. Closest: ${closest(m[1]).map(camel).join(', ') || 'none'}.`,
          );
      continue;
    }
    if (/\.swift$/.test(file)) {
      for (const m of src.matchAll(/\b(?:Image\(piktly:|PiktlyDuotoneImage\()\s*\.`?(\w+)/g))
        if (!NATIVE.has(m[1]))
          add(
            'high',
            'unknown-icon',
            m.index,
            m[0],
            `No such icon. Closest: ${closest(m[1]).map(camel).join(', ') || 'none'}.`,
          );
      continue;
    }

    const iconLocals = new Map(); // local name → { ours, solid }
    for (const im of imports(src)) {
      const mine = /^@piktly\/(react|vue|svelte)$/.exec(im.source);
      if (mine) {
        ours = true;
        const installed = exportsOf(path.dirname(file), im.source);
        for (const n of im.names) {
          if (NOT_ICONS.has(n.imported)) continue;
          iconLocals.set(n.local, { ours: true });
          if (!(installed ? installed.has(n.imported) : COMPONENTS.has(n.imported)))
            add('high', 'unknown-icon', im.start, n.imported, better(n.imported));
        }
        continue;
      }
      if (/^@piktly\//.test(im.source)) {
        ours = true;
        continue;
      }
      const lib = libraryFor(im.source);
      if (!lib) continue;
      const e = libs.get(lib.id) || {
        lib,
        files: new Set(),
        rel,
        line: lineOf(src, im.start),
        source: im.source,
        ok: canMigrate(lib, im.source),
      };
      e.files.add(rel);
      libs.set(lib.id, e);
      const known = im.names.length ? exportsOf(path.dirname(file), im.source) : null;
      for (const n of im.names) {
        if (!lib.skip?.test(n.imported) && !lib.wrapper) iconLocals.set(n.local, {});
        if (known && !known.has(n.imported))
          add(
            'high',
            'unknown-icon',
            im.start,
            `${n.imported} from ${im.source}`,
            `The installed version does not export it. Check the name${lib.ok === false ? '' : ', or use Piktly'}.`,
          );
      }
      if (im.def && lib.defaultImport) iconLocals.set(im.def, {});
    }
    for (const m of src.matchAll(/\bbif-([a-z0-9]+(?:-[a-z0-9]+)*)/g)) {
      const n = m[1];
      if (VARIANTS.includes(n) || resolveIcon(n) || (n.endsWith('-icon') && resolveIcon(n.slice(0, -5))))
        continue;
      add(
        'high',
        'unknown-icon',
        m.index,
        m[0],
        `No such icon. Closest: ${closest(n).join(', ') || 'none'}.`,
      );
    }
    if (!MARKUP.test(file)) continue;

    const all = tags(src);
    for (let k = 0; k < all.length; k++) {
      const t = all[k];
      const known = iconLocals.get(t.name);
      if (/^(piktly-icon|DynamicIcon)$/.test(t.name)) {
        ours = true;
        const n = literal(attr(t, 'name'));
        if (n && !resolveIcon(n))
          add(
            'high',
            'unknown-icon',
            t.start,
            `<${t.name} name="${n}">`,
            `No such icon. Closest: ${suggestIcons(n, 3).join(', ') || 'none'}.`,
          );
      }
      if ((known?.ours || /^(piktly-icon|DynamicIcon)$/.test(t.name)) && project) {
        const v = literal(attr(t, 'variant', ':variant')) || 'line',
          s = literal(attr(t, 'size', ':size')),
          { style, active, accent, sizes } = project.style;
        const explicit = attr(t, 'variant', ':variant');
        if (
          explicit
            ? VARIANTS.includes(v) && ![style, active, accent].includes(v) && literal(explicit)
            : style !== 'line' && !t.spread
        )
          add(
            'low',
            'style-drift',
            t.start,
            `<${t.name}${explicit ? ` variant="${v}"` : ''}>`,
            `This project uses ${style}, with ${active} for selected${accent !== active ? ` and ${accent} for large accents` : ''}.`,
          );
        else if (s && !Number.isNaN(+s) && !sizes.includes(+s) && !(v === accent && +s > Math.max(...sizes)))
          add(
            'low',
            'style-drift',
            t.start,
            `<${t.name} size={${s}}>`,
            `This project's sizes are ${sizes.join(', ')}.`,
          );
      }
      // Images
      if (/^(img|Image|source|video)$/.test(t.name)) {
        const a = attr(t, 'src'),
          v = literal(a);
        if (a && v !== null) {
          if (!v.trim())
            add('high', 'broken-image', t.start, `<${t.name} src="">`, 'The image has no source.');
          else if (
            !/^(https?:|\/\/|data:|blob:|cid:|~|@|#)|[{}$<%]/.test(v) &&
            !localImage(file, v.trim(), base)
          )
            add('high', 'broken-image', t.start, v, 'No such file in the project.');
        }
      }
      // Text right after the tag: emoji and symbols
      if (!t.selfClosing) {
        const next = src.indexOf('<', t.end);
        const body = src
          .slice(t.end, next < 0 ? t.end + 200 : next)
          .trim()
          .replace(/^\{\s*(["'`])([^"'`{}]*)\1\s*\}$/, '$2')
          .trim();
        const closes = next >= 0 && src.startsWith('</', next);
        if (
          body &&
          body.length < 200 &&
          !/^(code|pre|kbd|title|option|textarea|script|style|Text)$/.test(t.name)
        ) {
          let e = null;
          if (ANY_EMOJI.test(body))
            e = ONLY_EMOJI.test(body)
              ? body
              : LABELS.test(t.name)
                ? (body.match(LEADS) || (closes && body.match(ENDS)) || [])[1]
                : null;
          if (e) {
            const to = forEmoji(e);
            add(
              'medium',
              'emoji-icon',
              t.start,
              `<${t.name}> ${body.slice(0, 40)}`,
              to ? `Use ${pascal(to)}Icon.` : 'Use an icon from the project set.',
            );
          } else if (
            closes &&
            GLYPH[body] &&
            /^(button|a|span|i|div|summary)$|(Button|Trigger|Link)$/.test(t.name)
          )
            add('medium', 'emoji-icon', t.start, `<${t.name}> ${body}`, `Use ${pascal(GLYPH[body])}Icon.`);
        }
      }
      // <button><XIcon /></button> with nothing to read out
      if (
        /^button$|^(Icon)?Button$/.test(t.name) &&
        !t.selfClosing &&
        !t.spread &&
        !t.attrs.some((a) => /^(:|v-bind:)?(aria-label|aria-labelledby|title|label)$/.test(a.name))
      ) {
        const child = all[k + 1];
        const isIcon =
          child && (iconLocals.has(child.name) || child.name === 'piktly-icon' || child.name === 'svg');
        if (
          isIcon &&
          !src.slice(t.end, child.start).trim() &&
          !attr(child, 'title', 'aria-label', ':title')
        ) {
          const close = src.indexOf(`</${t.name}`, child.end);
          const rest =
            close < 0
              ? 'x'
              : src
                  .slice(child.end, close)
                  .replace(new RegExp(`^\\s*</${child.name}\\s*>`), '')
                  .trim();
          const inside =
            child.name === 'svg'
              ? /^(?:\s*<\/?(?:path|circle|rect|g|line|polyline|polygon|ellipse|use)\b[^>]*>)*\s*<\/svg>$/.test(
                  src.slice(child.end, close).trim(),
                )
              : !rest;
          if (inside)
            add(
              'medium',
              'unlabelled-button',
              t.start,
              `<${t.name}><${child.name} />`,
              'Add aria-label with what the button does.',
            );
        }
      }
    }
    // icon: '🚀' and icon="🚀"
    for (const m of src.matchAll(ICON_PROP)) {
      const to = forEmoji(m[2]);
      add(
        'medium',
        'emoji-icon',
        m.index,
        m[0].trim(),
        to ? `Use ${pascal(to)}Icon.` : 'Use an icon from the project set.',
      );
    }
  }
  // Icon libraries side by side
  const others = [...libs.values()];
  if ((ours || project) && others.length)
    for (const o of others)
      findings.push({
        severity: 'medium',
        check: 'second-library',
        file: o.rel,
        line: o.line,
        found: `${o.lib.id === 'other' ? o.source : o.lib.label} in ${o.files.size} file${o.files.size > 1 ? 's' : ''}`,
        fix: o.ok
          ? 'See what can move: npx @piktly/mcp migrate. Brand logos can stay.'
          : 'Replace it with Piktly.',
      });
  else if (others.length > 1)
    findings.push({
      severity: 'low',
      check: 'second-library',
      file: others[0].rel,
      line: others[0].line,
      found: others.map((o) => (o.lib.id === 'other' ? o.source : o.lib.label)).join(' + '),
      fix: 'Icons from different libraries look mismatched. Keep one.',
    });
  if (project)
    for (const p of project.problems)
      findings.push({
        severity: 'medium',
        check: 'style-drift',
        file: path.relative(base, project.file) || path.basename(project.file),
        line: 1,
        found: 'style file',
        fix: p,
      });

  const seen = new Set();
  const list = findings
    .filter((f) => {
      const k = `${f.check}|${f.file}|${f.line}|${f.found}`;
      return !seen.has(k) && seen.add(k);
    })
    .sort(
      (a, b) =>
        RANK[a.severity] - RANK[b.severity] || (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line),
    );
  return {
    dir: base,
    files: files.length,
    style: project ? { file: path.relative(base, project.file) || project.file, ...project.style } : null,
    findings: list,
    counts: {
      high: list.filter((f) => f.severity === 'high').length,
      medium: list.filter((f) => f.severity === 'medium').length,
      low: list.filter((f) => f.severity === 'low').length,
    },
  };
}

export function checkText(r, { limit = 40 } = {}) {
  const what = `${r.files} file${r.files === 1 ? '' : 's'} checked for ${Object.values(CHECKS).join(', ')}.`;
  if (!r.files) return 'No source files found here.';
  if (!r.findings.length) return `Icons and images are clean. ${what}`;
  const rows = r.findings
    .slice(0, limit)
    .map(
      (f) =>
        `${f.severity.toUpperCase().padEnd(6)} ${f.check.padEnd(17)} ${f.file}:${f.line}\n       ${f.found.replace(/\s+/g, ' ')}\n       ${f.fix}`,
    );
  const more = r.findings.length - rows.length;
  return `${r.findings.length} to fix (${r.counts.high} high, ${r.counts.medium} medium, ${r.counts.low} low). ${what}\n\n${rows.join('\n')}${more > 0 ? `\n\n${more} more not shown.` : ''}`;
}
