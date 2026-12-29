/**
 * Everything on these pages that needs a server. Nothing is sent yet: every function waits a moment and
 * says something that is written down.
 */
import type { ChatHelp } from '../../components/chat-button/chat-button';
import type { Booking } from '../../sections/demo-booking/demo-booking';
import { CHAT, DOOR, HELP } from './words';

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
/** What every function without a server does with what it was given. */
const forget = (what: unknown, ms: number) =>
  new Promise<void>((done) => setTimeout(() => done(void what), ms));
const wordsIn = (text: string): string[] => text.toLowerCase().match(/[a-z]+/g) ?? [];

/** The chat in the corner. Give back the answer, or its words as they come from your agent. */
export async function reply(question: string, { to, wait: say }: ChatHelp) {
  await wait(500);
  if (to === 'person') {
    await wait(900);
    return CHAT.reply;
  }
  const asked = wordsIn(question);
  const found = CHAT.answers.find((one) => one.words.some((word) => asked.includes(word)));
  say(found?.wait ?? 'Reading our help pages');
  await wait(1100);
  return found ?? { text: CHAT.unknown, person: true };
}

/** Somebody from your team who can take over the chat. */
export async function findPerson() {
  await wait(1700);
  return CHAT.person;
}

/** The question field under the questions. */
export async function answer(question: string) {
  await wait(900);
  const asked = wordsIn(question);
  return HELP.answers.find((one) => one.words.some((word) => asked.includes(word)))?.a ?? HELP.unknown;
}

/** The email field at the end of the pages. Throw an Error to say what went wrong. */
export async function join(email: string): Promise<void> {
  await forget(email, 900);
}

/** When you have time for a demo, as ISO dates. Here, on weekdays between 9 and 17 in Lisbon, but not always. */
export async function freeTimes(from: Date, to: Date) {
  await wait(500);
  const free: string[] = [];
  for (let at = Math.ceil(from.getTime() / 1800000) * 1800000; at < to.getTime(); at += 1800000) {
    const date = new Date(at);
    const hour = date.getUTCHours() + date.getUTCMinutes() / 60;
    const work = date.getUTCDay() % 6 !== 0 && hour >= 9 && hour < 17 && hour !== 12.5;
    /* The same ones each time, so that they don't jump. */
    const open = (Math.floor(at / 1800000) * 7919 + date.getUTCDate() * 31) % 5 < 3 && date.getUTCDate() % 9;
    if (work && open && at > Date.now() + 7200000) free.push(date.toISOString());
  }
  return free;
}

/** Books the demo. Give back 'taken' if somebody was faster. */
export async function book(booking: Booking): Promise<'taken' | void> {
  await forget(booking, 1300);
}

/** The five things that the front door does. Throw an Error, and the door stays shut and says why. */
export async function signIn({ password }: { email: string; password: string }): Promise<void> {
  await wait(900);
  if (password.length < 8) throw new Error(DOOR.refused);
}
export async function signUp(who: { name: string; email: string; password: string }): Promise<void> {
  await forget(who, 1100);
}
export async function sendCode(email: string): Promise<void> {
  await forget(email, 900);
}
export async function checkCode(code: string, email: string): Promise<void> {
  await forget(email, 700);
  if (code === '000000') throw new Error(DOOR.wrongCode);
}
export async function newPassword(password: string, email: string): Promise<void> {
  await forget({ password, email }, 900);
}
/** The sign-in of a company. */
export async function companySignIn(): Promise<void> {
  await wait(1100);
}
