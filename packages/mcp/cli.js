#!/usr/bin/env node
// piktly-mcp: with no arguments, an MCP server on stdio; with a command, a CLI.
//   npx -y @piktly/mcp                       MCP server (for Claude, Cursor, VS Code, ...)
//   npx @piktly/mcp search "log out"         ranked names
//   npx @piktly/mcp get gear --framework vue import + markup
//   npx @piktly/mcp pick settings delete search
//   npx @piktly/mcp install                  set up Claude Code, Cursor, Codex and VS Code
//   npx @piktly/mcp check                    find emoji icons, broken images, wrong names
//   npx @piktly/mcp svg bell --variant solid > bell.svg
import fs from 'node:fs';
import path from 'node:path';
import * as L from './lib.js';
import { serve } from './server.js';

const argv = process.argv.slice(2);
const flags = {};
const args = [];
const BOOLEAN = new Set(['json', 'svg', 'write', 'stdio', 'help', 'force', 'rules']);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--')) {
    const [k, ...eq] = a.slice(2).split('='),
      given = eq.length ? eq.join('=') : null;
    // On/off flags never take the next word: `migrate --write src` keeps src as the folder.
    const v = given ?? (!BOOLEAN.has(k) && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true);
    if (k === 'map') (flags.map ??= []).push(v);
    else flags[k] = v;
  } else if (a === '-h') flags.help = true;
  else args.push(a);
}
const cmd = args.shift();
const own = ['get', 'pick', 'svg', 'kit', 'search', 'guide', 'rules'].includes(cmd) ? L.loadStyle() : null;
const st = own?.style || null;
const fw = flags.framework || flags.f || st?.framework || 'react';
const out = (s) => process.stdout.write(s.endsWith('\n') ? s : s + '\n');
const fail = (m) => {
  process.stderr.write(m + '\n');
  process.exitCode = 1;
};
const json = (o) => out(JSON.stringify(o, null, 2));

const HELP = `piktly-mcp ${L.VERSION} — ${L.META.length} icons, ${L.VARIANTS.length} styles, every platform.

Usage:
  piktly-mcp                          start the MCP server on stdio
  piktly-mcp search <query>           find icons   [--limit 12] [--category Arrows]
  piktly-mcp get <name>               import + usage [--framework react|vue|svelte|web|html|font|flutter|swift|svg] [--variant solid] [--svg]
  piktly-mcp pick <need> <need> ...   best icon per UI need, one import line
  piktly-mcp svg <name>               standalone SVG [--variant line] [--size 24] [--color #111]
  piktly-mcp categories [name]        categories, or the icons in one
  piktly-mcp guide [framework]        install, props and naming rules
  piktly-mcp rules                    a block to paste into AGENTS.md, CLAUDE.md or .cursorrules

Your project:
  piktly-mcp install                  set up your coding agents: tools and skills [--agent claude,cursor,codex,vscode]
  piktly-mcp init                     save the project's icon style in piktly.json [--style line] [--framework react]
  piktly-mcp kit [screen]             ready-made icon list for a screen, such as settings, checkout or dashboard
  piktly-mcp check [path]             find emoji used as icons, broken images, wrong names, mixed libraries, unlabelled buttons
  piktly-mcp migrate [path]           move from Lucide, Heroicons, Tabler, Phosphor, Radix, React Icons, MUI or Font Awesome
                                               shows the plan; [--write] applies it, [--map OldName=our-name] settles one yourself
Add --json to any command for machine-readable output.

MCP config:
  { "mcpServers": { "piktly": { "command": "npx", "args": ["-y", "@piktly/mcp"] } } }
`;

const RULES = `## Icons: Piktly
- Use Piktly for every icon (${fw}: \`${L.INSTALL[fw] || L.INSTALL.react}\`). Do not add a second icon library.
- Never guess a name. Find it with the piktly MCP tools (search_icons, pick_icons, get_icon) or \`npx @piktly/mcp search <words>\`.
- Names are kebab-case (arrow-right); components are PascalCase + Icon (ArrowRightIcon). Common names from other sets work as aliases (GearIcon = SettingsIcon).
${
  own
    ? `- This project's icon style is in piktly.json: ${st.style}, ${st.active} for selected, sizes ${st.sizes.join(', ')}. Keep to it.
`
    : ''
}- After building or changing a screen, run check_project (or \`npx @piktly/mcp check\`) and fix what it finds. Never use emoji as icons.
- Default style is line at 1em in currentColor. Use variant="solid" for selected/active states and variant="duotone" or "bulk" for illustrations; keep one style per surface. Square-cornered UIs use "sharp" with "sharp-solid".
- Size icons with the size prop (16, 20, 24) and colour them through the parent's text colour.
- Decorative icons need no label; an icon-only button gets aria-label on the button (or title on the icon).
`;

if (!cmd) {
  if (process.stdin.isTTY && !flags.stdio) {
    process.stderr.write(HELP);
    process.exit(0);
  }
  serve();
} else if (cmd === 'help' || flags.help) {
  out(HELP);
} else if (cmd === 'mcp') {
  serve();
} else if (cmd === 'search') {
  const q = args.join(' ');
  const rows = L.results(q, { limit: Number(flags.limit) || 12, category: flags.category, framework: fw });
  if (flags.json) json(rows);
  else if (!rows.length) {
    out(`No icons match "${q}".`);
    process.exitCode = 1;
  } else
    out(
      rows
        .map(
          (r) =>
            `${r.name.padEnd(28)} ${String(r.component).padEnd(30)} ${r.category}${r.aliases.length ? ` · aka ${r.aliases.join(', ')}` : ''}`,
        )
        .join('\n'),
    );
} else if (cmd === 'get') {
  const name = L.resolveIcon(args[0]);
  if (!name) {
    const s = L.suggestIcons(args[0] || '', 6);
    out(`No icon named "${args[0]}".${s.length ? ` Closest: ${s.join(', ')}` : ''}`);
    process.exitCode = 1;
  } else {
    const c = L.code([name], fw, {
      variant: flags.variant || st?.style,
      size: flags.size && Number(flags.size),
    });
    const s = flags.svg
      ? L.svg(name, { variant: flags.variant || st?.style, size: Number(flags.size) || 24 })
      : null;
    if (flags.json)
      json({ name, ...L.iconInfo(name), components: L.ids(name), code: c, ...(s ? { svg: s } : {}) });
    else
      out(
        [
          name !== args[0] ? `# "${args[0]}" is ${name}` : `# ${name}`,
          c.install,
          '',
          c.imports,
          c.usage,
          s ? '\n' + s : '',
        ]
          .filter((x) => x !== undefined)
          .join('\n')
          .replace(/\n{3,}/g, '\n\n'),
      );
  }
} else if (cmd === 'pick') {
  const r = L.pick(args, { framework: fw, style: st });
  if (flags.json) json(r);
  else
    out(
      [
        ...r.picks.map(
          (p) =>
            `${p.need.padEnd(24)} → ${p.icon ?? 'no match'}${p.alternatives.length ? `   (or ${p.alternatives.join(', ')})` : ''}`,
        ),
        '',
        r.code ? `${r.code.imports}\n${r.code.usage}` : '',
      ].join('\n'),
    );
} else if (cmd === 'svg') {
  const s = L.svg(args[0] || '', {
    variant: flags.variant || st?.style || 'line',
    size: Number(flags.size) || 24,
    color: flags.color,
  });
  if (!s) {
    process.stderr.write(
      `No icon named "${args[0]}". Closest: ${L.suggestIcons(args[0] || '', 6).join(', ')}\n`,
    );
    process.exitCode = 1;
  } else out(s);
} else if (cmd === 'categories') {
  if (args.length) {
    const n = L.inCategory(args.join(' '));
    flags.json ? json(n) : out(n.join('\n') || 'No such category.');
  } else {
    const c = L.categories();
    flags.json
      ? json(c)
      : out(
          c
            .map((x) => `${x.name.padEnd(26)} ${String(x.count).padStart(4)}  ${x.examples.join(', ')}`)
            .join('\n'),
        );
  }
} else if (cmd === 'guide') {
  out(L.guide(args[0] || fw));
} else if (cmd === 'rules') {
  out(RULES);
} else if (cmd === 'kit' || cmd === 'kits') {
  if (!args.length) {
    const k = L.kitList();
    flags.json ? json(k) : out(k.map((x) => `${x.id.padEnd(12)} ${x.about} (${x.icons} icons)`).join('\n'));
  } else {
    const k = L.kit(args.join(' '), { framework: fw, style: st });
    if (!k) {
      process.stderr.write(
        `No kit for "${args.join(' ')}". Kits: ${L.kitList()
          .map((x) => x.id)
          .join(', ')}\n`,
      );
      process.exitCode = 1;
    } else flags.json ? json(k) : out(L.kitText(k));
  }
} else if (cmd === 'init') {
  const file = path.resolve(L.STYLE_FILE),
    has = L.loadStyle();
  if (flags.style && !L.VARIANTS.includes(flags.style))
    fail(`"${flags.style}" is not a style. Styles: ${L.VARIANTS.join(', ')}.`);
  else if (has && !flags.force) {
    out(L.styleSummary(has) + '\n\nTo replace it, add --force.');
    if (has.problems.length) process.exitCode = 1;
  } else {
    const s = L.newStyle(process.cwd(), {
      style: flags.style,
      active: flags.active,
      accent: flags.accent,
      framework: flags.framework,
      sizes:
        typeof flags.sizes === 'string'
          ? flags.sizes
              .split(',')
              .map(Number)
              .filter((n) => n > 0)
          : undefined,
      icons: flags.force && has?.dir === process.cwd() ? has.style.icons : {},
    });
    fs.writeFileSync(file, L.styleText(s));
    out(
      `Saved ${L.STYLE_FILE}: ${s.style} icons, ${s.active} when selected, ${s.accent} for large accents, at ${s.sizes.join(', ')} px, for ${s.framework}.\nThe tools now follow it. Commit it so everyone's agent does too.`,
    );
  }
} else if (cmd === 'check') {
  const { checkProject, checkText } = await import('./check.js');
  if (args[0] && !fs.existsSync(args[0])) fail(`No such file or folder: ${args[0]}`);
  else {
    const r = checkProject(args[0] || '.', { root: args[0] ? process.cwd() : undefined });
    flags.json ? json(r) : out(checkText(r));
    if (r.counts.high) process.exitCode = 1;
  }
} else if (cmd === 'migrate') {
  const { migrateProject, migrateText } = await import('./migrate.js');
  const map = Object.fromEntries(
    (flags.map || []).flatMap((m) => String(m).split(',')).map((m) => m.split('=')),
  );
  const bad = Object.entries(map).filter(([, n]) => !L.resolveIcon(n));
  if (args[0] && !fs.existsSync(args[0])) fail(`No such file or folder: ${args[0]}`);
  else if (bad.length)
    fail(
      bad
        .map(
          ([o, n]) =>
            `--map ${o}=${n ?? ''}: no such icon.${n ? ` Closest: ${L.suggestIcons(n, 4).join(', ')}` : ''}`,
        )
        .join('\n'),
    );
  else {
    const r = migrateProject(args[0] || '.', { write: !!flags.write, map });
    flags.json ? json(r) : out(migrateText(r));
  }
} else if (cmd === 'install') {
  const { install, installText, AGENTS } = await import('./install.js');
  const want =
    typeof flags.agent === 'string' ? flags.agent.split(',').map((s) => s.trim().toLowerCase()) : null;
  const wrong = want?.filter((a) => !AGENTS[a]) || [];
  if (flags.agent === true || wrong.length)
    fail(
      `${wrong.length ? `Unknown agent: ${wrong.join(', ')}. ` : ''}Use --agent with any of ${Object.keys(AGENTS).join(', ')}.`,
    );
  else {
    const r = install(process.cwd(), { agents: want, force: !!flags.force });
    flags.json ? json(r) : out(installText(r));
    if (r.failed.length) process.exitCode = 1;
  }
} else {
  process.stderr.write(`Unknown command "${cmd}".\n\n${HELP}`);
  process.exitCode = 1;
}
