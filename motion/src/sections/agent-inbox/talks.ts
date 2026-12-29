import type { AgentRuleShape } from '../../components/agent-rule/agent-rule';
import type { FoundItem } from '../../components/found-list/found-list';

export type Found = FoundItem;
export type Rule = AgentRuleShape;

/** What is in the inbox, and the small rules of what the agent may do. Nothing here is drawn. */
export type Answer = {
  /** On the button: "Refund $48.00". */
  label: string;
  /** While it happens: "Refunding $48.00". */
  doing: string;
  /** Afterwards: "Refunded $48.00". */
  done: string;
  /** What is written to the customer. Without it, the draft is sent. `false` sends nothing. */
  reply?: string | false;
  /** Solved, or yours to answer. */
  to: 'solved' | 'yours';
};

export type Talk = {
  id: string;
  name: string;
  topic: string;
  /** When they wrote: "9:41". */
  at: string;
  text: string;
  found?: Found[];
  /** What the agent would write. It can be changed before it is sent. */
  draft?: string;
  /** It asks before it goes on. The first answer is the one it suggests. */
  ask?: {
    /** One line above the buttons, when the draft does not say it all. */
    text?: string;
    answers: [Answer, Answer];
    /** The rule that would allow it. */
    rule?: string;
    /** How much it is, for rules with a limit. */
    amount?: number;
  };
  /** Already over: what it wrote, and how it ended. */
  over?: { reply?: string; to: 'solved' | 'yours'; note: string };
};

/** `who` said yes: the person, or a rule. */
export type Fate = { answer: 0 | 1; who: 'you' | 'rule'; busy: boolean };
export type Permit = { on: boolean; limit: number };
export type State = 'asks' | 'busy' | 'solved' | 'yours';

export function stateOf(talk: Talk, fate?: Fate): State {
  if (talk.over) return talk.over.to;
  if (!talk.ask) return 'yours';
  if (!fate) return 'asks';
  return fate.busy ? 'busy' : talk.ask.answers[fate.answer].to;
}

/** The ones that a rule allows and that nobody has decided yet. */
export function allowed(talks: Talk[], fates: Record<string, Fate>, permits: Record<string, Permit>) {
  return talks.filter((talk) => {
    const permit = talk.ask?.rule ? permits[talk.ask.rule] : undefined;
    return !!permit?.on && !fates[talk.id] && (talk.ask!.amount ?? 0) <= permit.limit;
  });
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('');
