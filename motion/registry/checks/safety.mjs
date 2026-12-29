/**
 * What may not be in code that goes into somebody else's project, checked before anything is written to
 * the registry.
 */
import fs from 'node:fs';
import path from 'node:path';
import { SRC, folderOf } from '../files.mjs';

const RULES = [
  [
    /dangerouslySetInnerHTML|\.(?:inner|outer)HTML\b|insertAdjacentHTML|document\.write|createContextualFragment|DOMParser/,
    'turns text into HTML. Use elements and textContent',
  ],
  [/\beval\(|new Function\b|\bimport\((?!type)/, 'runs or fetches code while the page is open'],
  [/\bsetTimeout\(\s*['"`]|\bsetInterval\(\s*['"`]/, 'runs text as code'],
  [
    /\bfetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/,
    'talks to a server. Take a function as a prop instead',
    {
      'image-maker/image-maker.tsx': 'reads the picture that it shows, to save it',
      'file-upload/files.ts': 'sends a file to the address that you give it',
      'audio-player/peaks.ts': 'reads your own recording, to see how loud it is',
    },
  ],
  [
    /document\.cookie|sessionStorage|indexedDB/,
    'keeps things in the browser',
    {
      'landing-workflow/store.ts':
        'the made-up workflows of the template, in this tab only, so that they are still there on the next page',
    },
  ],
  [
    /localStorage/,
    'keeps things in the browser',
    { 'search/search.tsx': 'only with `remember`', 'command-menu/command-menu.tsx': 'only with `remember`' },
  ],
  [/clipboard\.read/, 'reads the clipboard without being asked'],
  [/process\.env|import\.meta\.env/, 'reads the settings of the project'],
  [/\bpostMessage\(|\.opener\b/, 'talks to another window'],
  [
    /\bconsole\.\w+\(|\bdebugger\b/,
    'writes to the console',
    { 'foundation/shader.ts': 'says why a drawing could not begin' },
  ],
  [/@ts-ignore|@ts-nocheck/, 'switches the type check off'],
  [
    /location\.(?:assign|replace|href\s*=)/,
    'opens an address',
    { 'search/search.tsx': 'the address went through safeLink', 'landing-workflow/places.ts': 'the same' },
  ],
  [
    /https?:\/\/(?!www\.w3\.org\/)[a-z]/,
    'has an address of another website in it',
    { 'email-sign-up/check-email.ts': 'links to where people read their mail' },
  ],
];
/** `target="_blank"` hands the page over to the one that opens, unless `rel` says no. */
const opens = /target="_blank"(?![^>]*rel="[^"]*(?:noreferrer|noopener))/;
/** An address goes through `safeLink`, or somebody has looked at where it comes from. */
const RAW = /href=\{(?!safeLink|webLink)[^}(]*\w\.(?:href|url)\}/;
const LOOKED = {
  'streaming-answer/streaming-answer.tsx': 'checked where the text is read',
  'email-sign-up/email-sign-up.tsx': 'from a list in the file',
};

export function safety(names) {
  const wrong = [];
  for (const name of names)
    for (const f of fs.readdirSync(path.join(SRC, folderOf(name)))) {
      if (!/\.tsx?$/.test(f)) continue;
      const at = `${name}/${f}`;
      const code = fs
        .readFileSync(path.join(SRC, folderOf(name), f), 'utf8')
        .replace(/\/\*[^]*?\*\//g, '')
        .replace(/(^|\s)\/\/[^\n]*/g, '$1');
      for (const [rule, why, allowed = {}] of RULES)
        if (rule.test(code) && !allowed[at]) wrong.push(`${at}: ${why}`);
      if (opens.test(code)) wrong.push(`${at}: a new tab without rel="noreferrer"`);
      if (RAW.test(code) && !LOOKED[at]) wrong.push(`${at}: an address out of data. Use safeLink`);
    }
  if (wrong.length) {
    console.error(`Not safe to hand to others.\n${wrong.join('\n')}`);
    process.exit(1);
  }
}
