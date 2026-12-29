// Model Context Protocol server over stdio (newline-delimited JSON-RPC 2.0). No dependencies.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import * as L from './lib.js';
import { checkProject, checkText } from './check.js';
import { migrateProject, migrateText } from './migrate.js';

const PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const FW = {
  type: 'string',
  enum: L.FRAMEWORKS,
  description: 'Target platform. Default: the project style file, else react.',
};
const DIR = {
  type: 'string',
  description: 'Absolute path of the project folder. Default: the folder the server was started in.',
};
const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

const INSTRUCTIONS = `Piktly: ${L.META.length} icons in ${L.VARIANTS.length} styles (${L.VARIANTS.join(', ')}) for React, Vue, Svelte, the web, Flutter and SwiftUI.
Use these tools whenever you add an icon to a UI. Never guess an icon or component name:
- search_icons for one idea ("delete", "dark mode toggle"); pick_icons for every icon a screen needs in one call.
- get_icon to confirm a name and get the install command, import line and markup (or raw SVG).
- get_kit for a ready-made icon list for a common screen (settings, checkout, dashboard, chat, data table, ...). Start there, then delete or add.
- project_style before the first icon in a project: it reads piktly.json (one style, a few sizes, the project's own names). Follow it.
- check_project after building or changing a screen, without being asked: it finds emoji used as icons, broken images, icon names that do not exist, a second icon library and unlabelled icon buttons. Fix what it reports.
- plan_migration when a project uses another icon library and should move to this one.
Names are kebab-case; components are PascalCase + "Icon" (arrow-right → ArrowRightIcon). Common names from other sets also work (gear → settings).`;

const TOOLS = [
  {
    name: 'search_icons',
    title: 'Search icons',
    description:
      'Find icons by word, phrase or UI intent ("trash", "log out", "notifications off", "upload file"). Matches names, aliases from other icon sets, tags and categories; tolerates plurals and typos. Returns ranked names with the component name for the chosen framework.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'What the icon should mean.' },
        limit: { type: 'integer', minimum: 1, maximum: 50, description: 'Default 12.' },
        category: { type: 'string', description: 'Only this category, e.g. "Arrows".' },
        framework: FW,
      },
      required: ['query'],
    },
  },
  {
    name: 'pick_icons',
    title: 'Pick icons for a UI',
    description:
      'Give a list of UI needs ("settings button", "delete row", "search field", "user menu") and get the best icon for each, alternatives, and one ready import line plus markup. Use this when building a screen.',
    inputSchema: {
      type: 'object',
      properties: {
        needs: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 60 },
        framework: FW,
      },
      required: ['needs'],
    },
  },
  {
    name: 'get_icon',
    title: 'Get icon code',
    description:
      'Confirm an icon exists and get install command, import and usage code for a framework, or raw SVG. Accepts names, aliases and component names (settings, gear, SettingsIcon, lucide:cog). Unknown names return the closest matches.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        framework: FW,
        variant: { type: 'string', enum: L.VARIANTS, description: 'Style. Default line.' },
        size: { type: 'number', description: 'Pixels. Default 20 in code, 24 in SVG.' },
        svg: { type: 'boolean', description: 'Also return standalone SVG markup.' },
      },
      required: ['name'],
    },
  },
  {
    name: 'list_categories',
    title: 'List categories',
    description:
      'All categories with counts and examples, or every icon in one category when "category" is given.',
    inputSchema: { type: 'object', properties: { category: { type: 'string' } } },
  },
  {
    name: 'setup_guide',
    title: 'Setup guide',
    description:
      'Install command, usage, props and naming rules for one framework. Read once before the first icon in a project.',
    inputSchema: { type: 'object', properties: { framework: FW } },
  },
  {
    name: 'get_kit',
    title: 'Icon list for a screen',
    description:
      'A ready-made, consistent icon list for a common screen: app shell, settings, sign-in, dashboard, checkout, online store, landing page, data table, states and feedback, chat, file manager, calendar, text editor, media player, mobile tab bar, developer tools, onboarding, maps. Returns one icon per use and the import line. Without "screen", lists the kits.',
    inputSchema: {
      type: 'object',
      properties: {
        screen: {
          type: 'string',
          description: 'What you are building, such as "settings page" or "checkout".',
        },
        framework: FW,
      },
    },
  },
  {
    name: 'project_style',
    title: 'Project icon style',
    description:
      'Read the icon style this project has settled on (piktly.json): resting, selected and accent styles, sizes, and its own icon names. When there is none, returns a file to save, for the style you pass. Call once before the first icon in a project.',
    inputSchema: {
      type: 'object',
      properties: {
        path: DIR,
        style: {
          type: 'string',
          enum: L.VARIANTS,
          description: 'Style to propose when the project has none. Default line.',
        },
      },
    },
  },
  {
    name: 'check_project',
    title: 'Check icons and images',
    description:
      'Check source code after building or changing a screen: icon names that do not exist, broken or placeholder images, emoji and text symbols used as icons, more than one icon library, icon-only buttons without a label, and icons outside the project style. Reads files only. Returns file, line and fix for each.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description:
            'Absolute path of the project, a folder or one file. Default: the folder the server was started in.',
        },
      },
    },
  },
  {
    name: 'plan_migration',
    title: 'Plan a move to Piktly',
    description:
      'Show how a project would move from Lucide, Heroicons, Tabler, Phosphor, Radix Icons, React Icons, MUI Icons or Font Awesome: which icon becomes which, what cannot be matched, and the command that applies it. Changes nothing.',
    inputSchema: { type: 'object', properties: { path: DIR } },
  },
];
for (const t of TOOLS) t.annotations = { title: t.title, ...RO };

const RESOURCES = [
  { uri: 'piktly://guide', name: 'guide', title: 'Usage guide (React)', mimeType: 'text/markdown' },
  { uri: 'piktly://icons', name: 'icons', title: 'Every icon with aliases and tags', mimeType: 'text/plain' },
];

const text = (t, structured, isError) => ({
  content: [{ type: 'text', text: t }],
  ...(structured ? { structuredContent: structured } : {}),
  ...(isError ? { isError: true } : {}),
});

// The project the tools talk about.
let projectDir = null;
function project(given) {
  if (given) {
    const p = path.resolve(String(given));
    if (!fs.existsSync(p)) return { error: `No such folder: ${given}` };
    projectDir = fs.statSync(p).isFile() ? path.dirname(p) : p;
    return { at: p };
  }
  const at = projectDir || process.env.CLAUDE_PROJECT_DIR || process.cwd();
  return at === os.homedir() || at === path.parse(at).root
    ? { error: 'Pass "path": the absolute path of the project folder.' }
    : { at };
}
const styleHere = () => {
  const p = project();
  return p.error ? null : L.loadStyle(p.at);
};

export function call(name, a = {}) {
  const own = ['pick_icons', 'get_icon', 'get_kit', 'search_icons', 'setup_guide'].includes(name)
    ? styleHere()
    : null;
  const st = own?.style || null;
  const fw = L.FRAMEWORKS.includes(a.framework) ? a.framework : st?.framework || 'react';
  switch (name) {
    case 'search_icons': {
      if (!a.query || typeof a.query !== 'string') return text('query is required.', null, true);
      const rows = L.results(a.query, {
        limit: Math.min(50, Math.max(1, a.limit || 12)),
        category: a.category,
        framework: fw,
      });
      if (!rows.length)
        return text(`No icons match "${a.query}". Try a simpler word, or list_categories.`, { results: [] });
      const lines = rows.map(
        (r) =>
          `${r.name.padEnd(28)} ${String(r.component).padEnd(30)} ${r.category}${r.aliases.length ? ` · aka ${r.aliases.join(', ')}` : ''}`,
      );
      return text(
        `${rows.length} icons for "${a.query}" (best first, ${fw}):\n${lines.join('\n')}\n\nNext: get_icon with a name for the import and markup.`,
        { results: rows },
      );
    }
    case 'pick_icons': {
      const needs = Array.isArray(a.needs) ? a.needs.filter((x) => typeof x === 'string' && x.trim()) : [];
      if (!needs.length) return text('needs must be a non-empty list of strings.', null, true);
      const r = L.pick(needs, { framework: fw, style: st });
      const lines = r.picks.map(
        (p) =>
          `${p.need} → ${p.icon ? `${p.icon} (${p.component})` : 'no match'}${p.alternatives.length ? `   alternatives: ${p.alternatives.join(', ')}` : ''}`,
      );
      const c = r.code ? `\n\n${r.code.install}\n\n${r.code.imports}\n\n${r.code.usage}` : '';
      return text(lines.join('\n') + c, r);
    }
    case 'get_icon': {
      const n = L.resolveIcon(a.name);
      if (!n) {
        const s = L.suggestIcons(a.name || '', 6);
        return text(
          `No icon named "${a.name}".${s.length ? ` Closest: ${s.join(', ')}.` : ''}`,
          { found: false, suggestions: s },
          true,
        );
      }
      const info = L.iconInfo(n);
      const c = L.code([n], fw, { variant: a.variant || st?.style, size: a.size });
      const markup =
        a.svg || fw === 'svg'
          ? L.svg(n, { variant: a.variant || st?.style || 'line', size: a.size || 24 })
          : null;
      const note = n !== a.name ? `"${a.name}" resolves to "${n}".\n` : '';
      const body = `${note}${n} — ${info.categories.join(', ')}. Tags: ${info.tags.join(', ')}.${info.aliases.length ? ` Aliases: ${info.aliases.join(', ')}.` : ''}${info.base ? ` Variant of ${info.base}.` : ''}
Styles: ${L.VARIANTS.join(', ')}.

${c.install}

${c.imports}
${fw === 'svg' ? '' : c.usage}${markup ? `\n\n${markup}` : ''}`;
      return text(body.replace(/\n{3,}/g, '\n\n').trim(), {
        found: true,
        name: n,
        ...info,
        components: L.ids(n),
        code: c,
        ...(markup ? { svg: markup } : {}),
      });
    }
    case 'list_categories': {
      if (a.category) {
        const names = L.inCategory(a.category);
        if (!names.length)
          return text(
            `No category "${a.category}". Call list_categories without arguments for the list.`,
            null,
            true,
          );
        return text(`${a.category} (${names.length}): ${names.join(', ')}`, {
          category: a.category,
          icons: names,
        });
      }
      const cats = L.categories();
      return text(cats.map((c) => `${c.name} (${c.count}): ${c.examples.join(', ')}`).join('\n'), {
        categories: cats,
      });
    }
    case 'setup_guide':
      return text(L.guide(fw));
    case 'get_kit': {
      const all = L.kitList();
      if (!a.screen)
        return text(all.map((k) => `${k.id.padEnd(12)} ${k.about} (${k.icons})`).join('\n'), { kits: all });
      const k = L.kit(a.screen, { framework: fw, style: st });
      if (!k)
        return text(
          `No kit for "${a.screen}". Kits: ${all.map((x) => x.id).join(', ')}. For anything else, use pick_icons.`,
          { kits: all },
          true,
        );
      return text(L.kitText(k), k);
    }
    case 'project_style': {
      const p = project(a.path);
      if (p.error) return text(p.error, null, true);
      const has = L.loadStyle(p.at);
      if (has)
        return text(L.styleSummary(has), {
          found: true,
          file: has.file,
          ...has.style,
          problems: has.problems,
        });
      const propose = L.newStyle(p.at, { style: a.style });
      return text(
        `No ${L.STYLE_FILE} here yet. Save this as ${path.join(p.at, L.STYLE_FILE)} (change the style to suit the product first), then keep to it:\n\n${L.styleText(propose)}`,
        { found: false, propose },
      );
    }
    case 'check_project': {
      const p = project(a.path);
      if (p.error) return text(p.error, null, true);
      const r = checkProject(p.at);
      return text(checkText(r), { ...r, findings: r.findings.slice(0, 100) });
    }
    case 'plan_migration': {
      const p = project(a.path);
      if (p.error) return text(p.error, null, true);
      const r = migrateProject(p.at);
      return text(
        migrateText(r) + (r.files.length ? '\n\nTo apply: npx @piktly/mcp migrate --write' : ''),
        r,
      );
    }
    default:
      return null;
  }
}

function fullList() {
  return L.META.map(
    (m) =>
      `${m.name} | ${L.ids(m.name).react} | ${m.categories.join(', ')} | ${m.tags.join(' ')}${m.aliases?.length ? ` | aka ${m.aliases.join(' ')}` : ''}`,
  ).join('\n');
}

export function handle(msg) {
  const { id, method, params = {} } = msg;
  const ok = (result) => ({ jsonrpc: '2.0', id, result });
  const err = (code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
  switch (method) {
    case 'initialize': {
      const v = PROTOCOLS.includes(params.protocolVersion) ? params.protocolVersion : PROTOCOLS[0];
      return ok({
        protocolVersion: v,
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
        serverInfo: { name: 'piktly', title: 'Piktly', version: L.VERSION },
        instructions: INSTRUCTIONS,
      });
    }
    case 'ping':
      return ok({});
    case 'tools/list':
      return ok({ tools: TOOLS });
    case 'tools/call': {
      const r = call(params.name, params.arguments || {});
      return r ? ok(r) : err(-32602, `Unknown tool: ${params.name}`);
    }
    case 'resources/list':
      return ok({ resources: RESOURCES });
    case 'resources/templates/list':
      return ok({ resourceTemplates: [] });
    case 'resources/read': {
      if (params.uri === 'piktly://guide')
        return ok({ contents: [{ uri: params.uri, mimeType: 'text/markdown', text: L.guide('react') }] });
      if (params.uri === 'piktly://icons')
        return ok({ contents: [{ uri: params.uri, mimeType: 'text/plain', text: fullList() }] });
      return err(-32002, `Resource not found: ${params.uri}`);
    }
    case 'prompts/list':
      return ok({ prompts: [] });
    default:
      return id === undefined ? null : err(-32601, `Method not found: ${method}`);
  }
}

export function serve(input = process.stdin, output = process.stdout) {
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  const send = (m) => output.write(JSON.stringify(m) + '\n');
  rl.on('line', (line) => {
    if (!line.trim()) return;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      return send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
    }
    for (const m of Array.isArray(msg) ? msg : [msg]) {
      if (m.id === undefined) continue; // notification
      try {
        const r = handle(m);
        if (r) send(r);
      } catch (e) {
        send({ jsonrpc: '2.0', id: m.id, error: { code: -32603, message: String(e?.message || e) } });
      }
    }
  });
  return rl;
}
