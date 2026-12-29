import type { ReactNode } from 'react';
import { ActionButton } from '../../components/action-button/action-button';
import { BillList } from '../../components/bill-list/bill-list';
import { Choice } from '../../components/choice/choice';
import { ConnectionList } from '../../components/connection-list/connection-list';
import { EditInPlace } from '../../components/edit-in-place/edit-in-place';
import { say } from '../../foundation/base';
import { MemberList } from '../../components/member-list/member-list';
import { PlanFit } from '../../sections/plan-fit/plan-fit';
import { SpendBar } from '../../components/spend-bar/spend-bar';
import { Tabs } from '../../components/tabs/tabs';
import { ToolMark } from '../../components/tool-mark/tool-mark';
import { go, TO } from './places';
import { connect, invite, signOut } from './server';
import { App, Head } from './shell';
import { addMember, leave, setAsksBy, setLink, setMe, setMember, setPlan, useStore } from './store';
import { everyStep, understand } from './understand';
import { BILLS, BRAND, PRICES, RUNS, SETTINGS, TEAM, TOOLS } from './words';

type Part = 'you' | 'team' | 'tools' | 'plan';
const PARTS: Part[] = ['you', 'team', 'tools', 'plan'];

function Row({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="pkm-lwork-row">
      <header>
        <h2>{title}</h2>
        <p>{text}</p>
      </header>
      <div>{children}</div>
    </section>
  );
}

function You() {
  const me = useStore((state) => state.me);
  const asksBy = useStore((state) => state.asksBy);
  const { you } = SETTINGS;

  return (
    <div>
      <Row title={you.name} text={you.nameText}>
        <EditInPlace label={you.name} value={me.name} onSave={(name) => setMe({ name })} maxLength={60} />
      </Row>
      <Row title={you.email} text={you.emailText}>
        <EditInPlace
          label={you.email}
          value={me.email}
          onSave={(email) => setMe({ email })}
          maxLength={120}
        />
      </Row>
      <Row title={you.password} text={you.passwordText}>
        <a className="pkm-pill" data-small href={TO.newPassword}>
          {you.change}
        </a>
      </Row>
      <Row title={you.asks} text={you.asksText}>
        <Choice
          label={you.asks}
          hideLabel
          look="plain"
          options={you.ways}
          value={asksBy}
          onChange={setAsksBy}
        />
      </Row>
      <Row title={you.leave} text={you.leaveText}>
        <ActionButton
          size="small"
          tone="soft"
          onPress={async () => {
            await signOut();
            leave();
            go(TO.signIn);
          }}
        >
          {you.out}
        </ActionButton>
      </Row>
    </div>
  );
}

function Team() {
  const me = useStore((state) => state.me.id);
  const members = useStore((state) => state.members);
  const { team } = SETTINGS;

  return (
    <>
      <p className="pkm-lwork-words">{team.text}</p>
      <MemberList
        label={team.label}
        me={me}
        fixed={members.find((one) => one.id === me)?.role !== team.roles[0].id}
        members={members.map((one) => ({ ...one, href: one.state && TO.join(one.id) }))}
        roles={team.roles}
        onRole={(id, role) => setMember(id, { role })}
        onRemove={(id) => setMember(id, { state: 'out' })}
        onBack={(id) => setMember(id, { state: undefined })}
        onInvite={async (email, role) => {
          await invite(email, role);
          addMember(email, role);
        }}
      />
    </>
  );
}

function Tools() {
  const links = useStore((state) => state.links);
  const flows = useStore((state) => state.flows);
  const { tools } = SETTINGS;
  /* What uses a tool is read out of the words of every workflow, so it is always true. */
  const uses = flows.map((flow) => ({
    name: flow.name,
    tools: new Set<string>(everyStep(understand(flow.text)).map((step) => step.tool)),
  }));

  return (
    <>
      <p className="pkm-lwork-words">{tools.text}</p>
      <ConnectionList
        label={tools.label}
        tools={Object.entries(links).map(([id, link]) => {
          const tool = TOOLS.list.find((one) => one.id === id)!;
          return {
            ...link,
            id,
            name: tool.name,
            mark: <ToolMark name={tool.id} size={24} />,
            used: uses.filter((flow) => flow.tools.has(id)).map((flow) => flow.name),
          };
        })}
        onConnect={async (id) => {
          await connect(id);
          setLink(id, true);
        }}
        onCut={(id) => setLink(id, false)}
      />
    </>
  );
}

function Plan() {
  const id = useStore((state) => state.plan);
  const plan = PRICES.plans.find((one) => one.id === id)!;
  const { plan: words } = SETTINGS;

  return (
    <div className="pkm-lwork-plan">
      <section>
        <h2>{plan.price ? say(words.now, { plan: plan.name, price: `$${plan.price}` }) : words.free}</h2>
        <p>{plan.price ? words.next : words.none}</p>
        <SpendBar
          whole
          title={words.used}
          limit={plan.included}
          used={RUNS.used}
          expected={RUNS.expected}
          items={RUNS.items}
          format={(n) => n.toLocaleString('en-US')}
        />
      </section>
      <section>
        <h2>{words.bills}</h2>
        <BillList label={words.bills} bills={BILLS} from={BRAND.name} to={TEAM} />
      </section>
      <section>
        <h2>{words.other}</h2>
        <p>{words.otherText}</p>
        <PlanFit
          plans={PRICES.plans}
          amounts={PRICES.amounts}
          defaultAmount={1000}
          words={PRICES.words}
          action={(one, { best }) => (
            <button
              type="button"
              className="pkm-pill"
              data-strong={(best && one.id !== id) || undefined}
              disabled={one.id === id}
              onClick={() => setPlan(one.id)}
            >
              {one.id === id ? words.yours : say(words.take, { plan: one.name })}
            </button>
          )}
        />
      </section>
    </div>
  );
}

const SHOWN = { you: You, team: Team, tools: Tools, plan: Plan };

/** Who you are, who is in the team, which tools are connected, and what it costs. */
export function LandingWorkflowSettings({ part = 'team' }: { part?: Part }) {
  const Shown = SHOWN[part];

  return (
    <App here="settings">
      <Head title={SETTINGS.title} />
      <Tabs
        label={SETTINGS.title}
        value={part}
        items={PARTS.map((id) => ({ id, label: SETTINGS.parts[id], href: TO.settings(id) }))}
      />
      <div className="pkm-lwork-set">
        <Shown />
      </div>
    </App>
  );
}
