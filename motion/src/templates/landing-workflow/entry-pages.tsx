/** The pages in front of the app: signing in, signing up, a new password, an invitation, and the first page after it. */
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { AccountPage } from '../../components/account-form/account-form';
import { say, useCalm } from '../../foundation/base';
import { glide } from '../../foundation/springs';
import { RingPicker } from '../../components/ring-picker/ring-picker';
import { SheetSignIn } from '../../sections/sheet-sign-in/sheet-sign-in';
import { StepMarks } from '../../components/step-marks/step-marks';
import { ToolMark } from '../../components/tool-mark/tool-mark';
import { go, TO } from './places';
import { checkCode, companySignIn, money, newPassword, sendCode, signIn, signUp } from './server';
import { App, Head, Logo } from './shell';
import { enter, makeFlow, takeWaiting, useStore } from './store';
import { toMarks } from './views';
import { DOOR, TEAM, TOOLS, WELCOME } from './words';

const LINKS = { in: TO.signIn, up: TO.signUp, forgot: TO.newPassword };

function Entry({
  page,
  before,
  email,
  id,
  words,
  then,
}: {
  page: AccountPage;
  before?: ReactNode;
  email?: string;
  /** Who was invited. */
  id?: string;
  words?: Record<string, string>;
  /** Where people go who have nothing waiting. */
  then: string;
}) {
  /* Who has just signed up. */
  const fresh = useRef<{ name: string; email: string }>(null);

  return (
    <div className="pkm-lwork">
      <SheetSignIn
        page={page}
        links={LINKS}
        email={email}
        before={before}
        onSignIn={signIn}
        onSignUp={async (who) => {
          await signUp(who);
          fresh.current = who;
        }}
        onForgot={sendCode}
        onCode={checkCode}
        onPassword={newPassword}
        others={id ? undefined : [{ label: DOOR.company, onPress: companySignIn }]}
        words={{ ...DOOR.words, ...words }}
        note={DOOR.note}
        logo={
          <a href={TO.home}>
            <Logo />
          </a>
        }
        onOpen={() => {
          enter(fresh.current?.name, fresh.current?.email, id);
          const flow = takeWaiting();
          go(flow ? TO.flow(flow) : then);
        }}
      />
    </div>
  );
}

/** Signing in, signing up, or a new password. What somebody wrote on the website waits here with them. */
export function LandingWorkflowEntry({ page = 'in' }: { page?: AccountPage }) {
  const text = useStore((state) => state.flows.find((flow) => flow.id === state.waits)?.text);

  return (
    <Entry
      page={page}
      then={page === 'up' ? TO.welcome : TO.runs}
      before={
        text &&
        page !== 'forgot' && (
          <div className="pkm-lwork-waits">
            <small>{DOOR.waits}</small>
            <p>{text}</p>
          </div>
        )
      }
    />
  );
}

/** Somebody was invited. A question that is open right now shows them what for. */
export function LandingWorkflowJoin({ id }: { id: string }) {
  const { join } = DOOR;
  const ready = useStore((state) => state.ready);
  const who = useStore((state) => state.members.find((one) => one.id === id && one.state === 'asked'));
  const from = useStore((state) => state.members[0].name ?? TEAM);
  const run = useStore((state) => state.runs.find((one) => one.state === 'ask'));
  if (!ready) return <div className="pkm-lwork" />;
  if (!who) return <Entry page="in" then={TO.runs} words={{ in: join.gone, inText: join.goneText }} />;

  return (
    <Entry
      page="up"
      id={who.id}
      email={who.email}
      then={TO.approvals}
      words={{
        up: say(join.title, { who: from.split(' ')[0] }),
        upText: say(join.text, { team: TEAM, email: who.email }),
        goUp: say(join.go, { team: TEAM }),
      }}
      before={
        run && (
          <div className="pkm-lwork-waits">
            <small>{join.question}</small>
            <p>{run.about}</p>
            {run.amount > 0 && (
              <dl>
                <div>
                  <dt>For</dt>
                  <dd>{run.party}</dd>
                </div>
                <div>
                  <dt>Amount</dt>
                  <dd>{money(run.amount)}</dd>
                </div>
              </dl>
            )}
          </div>
        )
      }
    />
  );
}

const RING = TOOLS.list.map(({ id, name }) => ({ id, name, mark: <ToolMark name={id} size={22} /> }));
const JOBS = TOOLS.list.map(({ id, text, uses }) => ({ id, uses, text: text.replace(/[[\]]/g, '') }));

/** The first page after signing up: say what you use, and see what could be done with it. */
export function LandingWorkflowWelcome() {
  const calm = useCalm();
  const [tools, setTools] = useState<string[]>([]);
  const jobs = useMemo(() => JOBS.filter((job) => job.uses.every((one) => tools.includes(one))), [tools]);
  const { none, more, one, many } = WELCOME;
  const said = !tools.length ? none : !jobs.length ? more : jobs.length === 1 ? one : many;

  return (
    <App here="flows">
      <Head title={WELCOME.title}>
        <button type="button" className="pkm-pill" onClick={() => go(TO.flow(makeFlow()))}>
          {WELCOME.own}
        </button>
      </Head>
      <div className="pkm-lwork-welcome">
        <RingPicker tools={RING} label={WELCOME.label} value={tools} onChange={setTools}>
          <p key={said} role="status">
            {say(said, { n: jobs.length })}
          </p>
        </RingPicker>
        <section className="pkm-lwork-ready" aria-label={WELCOME.list}>
          <h2>{WELCOME.list}</h2>
          {!jobs.length && <p>{WELCOME.empty}</p>}
          <ul role="list">
            <AnimatePresence initial={false}>
              {jobs.map((job) => (
                <motion.li
                  key={job.id}
                  initial={calm ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={calm ? { duration: 0 } : glide}
                >
                  <div>
                    <StepMarks marks={toMarks(job.text)} label="" />
                    <p>{job.text}</p>
                    <button
                      type="button"
                      className="pkm-pill"
                      data-small
                      onClick={() => go(TO.flow(makeFlow(job.text)))}
                    >
                      {WELCOME.use}
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </section>
      </div>
    </App>
  );
}
