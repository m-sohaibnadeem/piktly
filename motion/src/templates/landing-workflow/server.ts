/**
 * Everything on these pages that needs a server. Nothing is sent yet: every step waits a moment and says
 * what it would have done, with made-up data.
 */
import type { JobStep } from './understand';
import { DOOR } from './words';

export type About = {
  /** Whom it is about. */
  party: string;
  amount: number;
  /** The number of the invoice, the ticket and so on. */
  no: number;
};

export type Outcome = {
  /** What came of it, for the run. */
  said: string;
  /** What it did, for the record. Reading and thinking are not in the record. */
  did?: string;
  cost: number;
  /** For a check: which way it goes on. */
  way?: number;
};

export const money = (n: number) => `$${n.toLocaleString('en-US')}`;
const address = (party: string) => `${party.toLowerCase().split(/\W+/)[0]}@example.com`;

/** What a step costs. The same words cost the same each time. */
const priceOf = (step: JobStep) =>
  step.tool === 'agent' ? 0.008 + (step.title.length % 7) * 0.0015 : step.kind === 'check' ? 0.001 : 0.002;

/** What a step does. Known without waiting, so that old runs can be shown too. */
export function outcomeOf(step: JobStep, { party, amount, no }: About): Outcome {
  const cost = priceOf(step);
  if (step.kind === 'start')
    return { said: step.tool === 'clock' ? 'It was time' : `It was about ${party}`, cost: 0 };

  if (step.kind === 'check') {
    if (step.amount === undefined) return { said: 'Yes', way: 0, cost };
    const yes = step.over ? amount > step.amount : amount < step.amount;
    return { said: `${yes ? 'Yes' : 'No'}, it is ${money(amount)}`, way: yes ? 0 : 1, cost };
  }

  switch (step.tool) {
    case 'billing':
      return {
        said: `Invoice ${no} for ${party}, ${money(amount)}`,
        did: `created invoice ${no} for ${money(amount)}`,
        cost,
      };
    case 'mail':
      return { said: `Sent to ${address(party)}`, did: `sent an email to ${address(party)}`, cost };
    case 'chat': {
      const room = /#\w+/.exec(step.title)?.[0] ?? 'the team chat';
      return { said: `Posted in ${room}`, did: `posted in ${room}`, cost };
    }
    case 'customers':
      return { said: `${party} is in the list`, did: `changed the record of ${party}`, cost };
    case 'sheet':
      return { said: 'One new row', did: 'added a row to the spreadsheet', cost };
    case 'files':
      return { said: 'Saved in your folder', did: 'saved a file', cost };
    case 'calendar':
      return { said: 'Tuesday at 10:00', did: 'booked Tuesday at 10:00', cost };
    case 'support':
      return { said: `Ticket ${no} is up to date`, did: `changed ticket ${no}`, cost };
    case 'web':
      return { said: 'Read three pages', cost };
    default:
      return { said: 'Finished', cost };
  }
}

/** Does one step. Throw an Error to say what went wrong. */
export async function perform(step: JobStep, about: About): Promise<Outcome> {
  const long = step.tool === 'agent' ? 1500 : step.kind === 'start' ? 350 : 750;
  await new Promise<void>((done) => setTimeout(done, long + (step.title.length % 5) * 90));
  return outcomeOf(step, about);
}

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
/** What every function without a server does with what it was given. */
const forget = (what: unknown, ms: number) => wait(ms).then(() => void what);

/**
 * Who comes in. Your server decides that: it sets the cookie, and it sends people away from /app who have none.
 * Throw an Error to say what is wrong. Never say whether you know an address.
 */
export async function signIn({ password }: { email: string; password: string }): Promise<void> {
  await wait(800);
  if (password.length < 8) throw new Error(DOOR.refused);
}
export const signUp = (who: { name: string; email: string; password: string }) => forget(who, 900);
export const sendCode = (email: string) => forget(email, 800);
export async function checkCode(code: string, email: string): Promise<void> {
  await forget(email, 700);
  if (code === '000000') throw new Error(DOOR.wrongCode);
}
export const newPassword = (password: string, email: string) => forget({ password, email }, 800);
export const companySignIn = () => wait(900);
export const signOut = () => wait(200);

/** Sends an invitation. */
export const invite = (email: string, role: string) => forget({ email, role }, 800);
/** Goes to the tool, and comes back with a key for it. */
export const connect = (tool: string) => forget(tool, 1100);
