/**
 * Reads a job in plain words and says what its steps are. These are a few plain rules, so that the pages
 * work without a server.
 */
import type { ToolName } from '../../components/tool-mark/tool-mark';

export type JobStep = {
  id: string;
  /** In the words of the person who wrote it. */
  title: string;
  note: string;
  tool: ToolName;
  kind: 'start' | 'do' | 'ask' | 'check';
  /** Which letters of the text it was made of. */
  from: number;
  to: number;
  /** For a check: `over` is true if it asks for more than the amount. */
  amount?: number;
  over?: boolean;
  paths?: { label: string; steps: JobStep[] }[];
};

type Rule = [RegExp, ToolName, string];

const STARTS: Rule[] = [
  [/\b(every|each|daily|weekly|monthly|at \d)/i, 'clock', 'On a schedule'],
  [/\b(sign|contract)/i, 'contract', 'Contracts'],
  [/\b(ticket|support)/i, 'support', 'Support'],
  [/\b(form|fills? in|signs? up)/i, 'form', 'Forms'],
  [/\b(e-?mail|inbox)/i, 'mail', 'Email'],
  [/\b(pay|paid|payment|invoice|refund|order)/i, 'payments', 'Payments'],
  [/\b(lead|deal|customer|client)/i, 'customers', 'Customers'],
  [/\b(file|folder|document|pdf|upload)/i, 'files', 'Files'],
  [/\b(meeting|call|calendar)/i, 'calendar', 'Calendar'],
  [/\b(website|web page)/i, 'web', 'Web'],
];

const DOES: Rule[] = [
  [/^(post|tell|message|notify|let)\b|#\w/i, 'chat', 'Team chat'],
  [/^(send|e-?mail|reply|forward)\b/i, 'mail', 'Email'],
  [/\b(sheet|spreadsheet|table)\b/i, 'sheet', 'Spreadsheet'],
  [/^(add|save|put|update|log)\b.*\b(customer|crm|lead|deal|contact)/i, 'customers', 'Customers'],
  [
    /^(create|make|raise|issue|refund|charge)\b.*\b(invoice|refund|bill|payment)|^(refund|charge)\b/i,
    'billing',
    'Billing',
  ],
  [/\baccounting\b/i, 'wallet', 'Accounting'],
  [/^(book|schedule|invite)\b|\bcalendar\b/i, 'calendar', 'Calendar'],
  [/^(save|store|file|upload|move)\b/i, 'files', 'Files'],
  [/^(look up|search|research)\b|\b(website|web)\b/i, 'web', 'Web'],
  [/^(open|close|assign)\b.*\bticket\b/i, 'support', 'Support'],
  [/^(add|log|record|write down)\b/i, 'sheet', 'Spreadsheet'],
];

const ASK =
  /^(?:[Aa]sk|[Cc]heck with|[Ww]ait for|[Gg]et (?=(?:my|our|[A-Z]\w+['’]s) (?:ok|yes)))\s*(me|us|my|our|[A-Z]\w+)?/;
const VERBS =
  'add|ask|assign|book|charge|check|close|collect|compare|copy|create|decide|draft|e-?mail|file|find|forward|get|invite|let|log|look|make|message|move|notify|open|pick|post|put|raise|read|record|refund|reply|research|save|schedule|score|search|send|sort|store|summari[sz]e|tell|translate|update|upload|wait|work|write';
const BREAK = new RegExp(
  `(?:[,.;:]\\s+|\\n+|\\s+)(?:and\\s+then|then|and|also)\\s+(?=(?:${VERBS}|if|unless|otherwise)\\b)|[.;]\\s+|,\\s+|\\n+`,
  'gi',
);
const AMOUNT = /\b(over|above|more than|under|below|less than)\s+([$€£]?)(\d[\d.,]*)(k?)/i;

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const find = (rules: Rule[], text: string) => rules.find(([rule]) => rule.test(text));

/** The condition as a question, and what it means if there is a number in it. */
function checkOf(words: string) {
  const amount = AMOUNT.exec(words);
  const plain = words
    .replace(/^(if|unless)\s+/i, '')
    .replace(/^(it|they|that|this)\s*(['’]s|is|are|['’]re)\s+/i, '')
    .replace(/^(the [\w ]+?|there) (is|are|was|were) /i, (_, what, is) => `${is} ${what.toLowerCase()} `)
    .trim();
  return {
    title: `${capital(plain)}?`,
    ...(amount && {
      amount: parseFloat(amount[3].replace(/,/g, '')) * (amount[4] ? 1000 : 1),
      over: /over|above|more/i.test(amount[1]),
    }),
  };
}

export function understand(text: string): JobStep[] {
  /* The pieces between commas and little words, and where each stands. */
  const pieces: { words: string; from: number; to: number }[] = [];
  const keep = (from: number, to: number) => {
    const raw = text.slice(from, to);
    const lead = raw.length - raw.trimStart().length;
    const words = raw.trim().replace(/[.,;:!?]+$/, '');
    if (words.length > 1) pieces.push({ words, from: from + lead, to: from + lead + words.length });
  };
  let read = 0;
  for (const hit of text.matchAll(BREAK)) {
    keep(read, hit.index);
    read = hit.index + hit[0].length;
  }
  keep(read, text.length);

  const steps: JobStep[] = [];
  const seen: Record<string, number> = {};
  const name = (kind: string) => `${kind}-${(seen[kind] = (seen[kind] ?? 0) + 1)}`;

  const doing = ({ words, from, to }: (typeof pieces)[number]): JobStep => {
    const title = capital(words.replace(/^(please|then|and|also)\s+/i, ''));
    const asks = ASK.exec(words);
    if (asks) {
      const who = asks[1] && !/^(me|us|my|our)$/i.test(asks[1]) ? asks[1] : 'You';
      return { id: name('ask'), title, note: who, tool: 'person', kind: 'ask', from, to };
    }
    const [, tool, note] = find(DOES, words) ?? ([, 'agent', 'Agent'] as const);
    return { id: name(tool!), title, note: note!, tool: tool!, kind: 'do', from, to };
  };

  for (let i = 0; i < pieces.length && i < 14; i++) {
    const piece = pieces[i];
    const { words, from, to } = piece;

    if (!steps.length && /^(when|whenever|every|each|once|as soon as|on|at|after)\b/i.test(words)) {
      const [, tool, note] = find(STARTS, words) ?? ([, 'bell', 'Something happens'] as const);
      steps.push({
        id: name('start'),
        title: capital(words),
        note: note!,
        tool: tool!,
        kind: 'start',
        from,
        to,
      });
      continue;
    }

    const last = steps[steps.length - 1];
    const other = /^otherwise\s+/i.exec(words);
    if (other && last?.paths) {
      const step = doing({ words: words.slice(other[0].length), from: from + other[0].length, to });
      const free = last.paths.find((path) => !path.steps.length) ?? last.paths[1];
      free.steps.push(step);
      continue;
    }

    /* "If it is over $500, ask me", or "ask me if it is over $500". */
    const at = /\b(if|unless)\b/i.exec(words);
    if (at) {
      const lead = words.slice(0, at.index).trim();
      const inner = lead ? { words: lead, from, to: from + lead.length } : pieces[++i];
      const start = from + at.index;
      const not = /unless/i.test(at[0]);
      const check: JobStep = {
        id: name('check'),
        ...checkOf(words.slice(at.index)),
        note: 'Looks at what it has',
        tool: 'branch',
        kind: 'check',
        from: start,
        to,
      };
      const does = inner ? [doing(inner)] : [];
      check.paths = [
        { label: 'Yes', steps: not ? [] : does },
        { label: 'No', steps: not ? does : [] },
      ];
      steps.push(check);
      continue;
    }

    steps.push(doing(piece));
  }

  return steps;
}

/** All steps, also the ones on the ways. */
export const everyStep = (steps: JobStep[]): JobStep[] =>
  steps.flatMap((step) => [step, ...(step.paths ?? []).flatMap((path) => everyStep(path.steps))]);

/** The text with more words behind this step. The text is always the whole truth about a workflow. */
export function writeIn(text: string, steps: JobStep[], after: JobStep, words: string, otherwise = false) {
  const inside = everyStep([after]);
  const end = Math.max(...inside.map((step) => step.to));
  const isLast = Math.max(...everyStep(steps).map((step) => step.to)) === end;
  const plain = words.trim().replace(/[.,;]+$/, '');
  const link = otherwise ? ', otherwise ' : isLast ? ', then ' : ', ';
  return text.slice(0, end) + link + plain.charAt(0).toLowerCase() + plain.slice(1) + text.slice(end);
}

/** The text without the words of this step. */
export function strike(text: string, steps: JobStep[], step: JobStep) {
  const inside = everyStep([step]);
  const from = Math.min(...inside.map((one) => one.from));
  const to = Math.max(...inside.map((one) => one.to));
  const before = everyStep(steps).filter((one) => one.to <= from);
  const cut = before.length ? Math.max(...before.map((one) => one.to)) : from;
  return (text.slice(0, cut) + text.slice(to)).replace(/^[\s,;.]+/, '');
}
