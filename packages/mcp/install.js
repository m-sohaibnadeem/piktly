// One command to set up coding agents in a project: the MCP server and the skills, in the places each agent
// reads.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const NAME = 'piktly';
const SERVER = { command: 'npx', args: ['-y', '@piktly/mcp'] };

export const AGENTS = {
  claude: {
    label: 'Claude Code',
    signs: ['.claude', 'CLAUDE.md', '.mcp.json'],
    config: '.mcp.json',
    key: 'mcpServers',
    skills: '.claude/skills',
  },
  cursor: {
    label: 'Cursor',
    signs: ['.cursor', '.cursorrules'],
    config: '.cursor/mcp.json',
    key: 'mcpServers',
    skills: '.agents/skills',
  },
  codex: {
    label: 'Codex',
    signs: ['.codex'],
    config: '.codex/config.toml',
    toml: true,
    skills: '.agents/skills',
  },
  vscode: {
    label: 'VS Code',
    signs: ['.vscode', '.github/copilot-instructions.md'],
    config: '.vscode/mcp.json',
    key: 'servers',
    entry: { type: 'stdio', ...SERVER },
    skills: '.agents/skills',
  },
};
const TOML = `[mcp_servers.${NAME}]\ncommand = "npx"\nargs = ["-y", "@piktly/mcp"]\n`;

function addServer(root, a) {
  const file = path.join(root, a.config);
  const had = fs.existsSync(file),
    text = had ? fs.readFileSync(file, 'utf8') : '';
  if (a.toml) {
    if (new RegExp(`^\\s*\\[mcp_servers\\.(?:"${NAME}"|${NAME})\\]`, 'm').test(text)) return 'kept';
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `${text.trimEnd()}${text.trim() ? '\n\n' : ''}${TOML}`);
    return had ? 'updated' : 'created';
  }
  let json = {};
  if (text.trim()) {
    try {
      json = JSON.parse(text);
    } catch {
      return 'unreadable';
    } // comments or a mistake: leave it to the person
    if (!json || typeof json !== 'object' || Array.isArray(json)) return 'unreadable';
  }
  if (json[a.key]?.[NAME]) return 'kept';
  json[a.key] = { ...json[a.key], [NAME]: a.entry || SERVER };
  const indent = text.match(/^\{\s*\n([ \t]+)/)?.[1] || '  ';
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(json, null, indent) + '\n');
  return had ? 'updated' : 'created';
}

/** Names of the skills in this package. */
export const skillNames = () =>
  fs
    .readdirSync(path.join(HERE, 'skills'), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();

/** Copy the skills. One that is already there and differs may be edited, or someone else's: it stays unless forced. */
function copySkills(root, dir, force) {
  const kept = [];
  for (const s of skillNames()) {
    const from = fs.readFileSync(path.join(HERE, 'skills', s, 'SKILL.md'), 'utf8'),
      to = path.join(root, dir, s, 'SKILL.md');
    if (!force && fs.existsSync(to) && fs.readFileSync(to, 'utf8') !== from) {
      kept.push(s);
      continue;
    }
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, from);
  }
  return kept;
}

/** Set up agents in `root`. Without a list: the ones this project already uses, or all of them. */
export function install(root = process.cwd(), { agents, force = false } = {}) {
  const found = Object.keys(AGENTS).filter((k) =>
    AGENTS[k].signs.some((s) => fs.existsSync(path.join(root, s))),
  );
  const use = agents?.length ? agents : found.length ? found : Object.keys(AGENTS);
  const r = { root, agents: [], skills: [], failed: [], detected: !agents?.length && found.length > 0 };
  for (const k of use) {
    const a = AGENTS[k],
      did = addServer(root, a);
    (did === 'unreadable' ? r.failed : r.agents).push({ agent: k, label: a.label, config: a.config, did });
  }
  // Cursor and VS Code also read .claude/skills, so a second copy is only made when Codex needs it.
  const dirs = new Set(
    use.map((k) => (k !== 'codex' && use.includes('claude') ? AGENTS.claude.skills : AGENTS[k].skills)),
  );
  for (const dir of dirs) r.skills.push({ dir, kept: copySkills(root, dir, force) });
  return r;
}

export function installText(r) {
  const l = [
    r.agents.length
      ? `Piktly is set up for ${r.agents.map((a) => a.label).join(', ')}${r.detected ? ' (found in this project)' : ''}.`
      : 'The skills are installed. The server needs one step from you, below.',
    '',
  ];
  for (const a of r.agents)
    l.push(`  ${a.label.padEnd(12)} ${a.config} ${a.did === 'kept' ? 'already had it' : a.did}`);
  for (const { dir, kept } of r.skills)
    l.push(
      `  ${'Skills'.padEnd(12)} ${dir}/{${skillNames().join(', ')}}`,
      ...(kept.length
        ? [
            `  ${''.padEnd(12)} left as they were, because they differ from ours: ${kept.join(', ')}. To replace them, add --force.`,
          ]
        : []),
    );
  for (const f of r.failed)
    l.push(
      '',
      `${f.config} has comments or is not valid JSON, so it was left alone. Add this to it yourself:`,
      `  "${AGENTS[f.agent].key}": { "${NAME}": ${JSON.stringify(AGENTS[f.agent].entry || SERVER)} }`,
    );
  l.push(
    '',
    'Restart your agent and approve the new server if it asks. Then try:',
    '  "Pick one icon style for this project."',
    '  "Check this screen for icon problems."',
  );
  return l.join('\n');
}
