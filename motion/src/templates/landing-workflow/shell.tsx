/** What the pages have in common: the logo, the bar and the footer of the website, and the frame of the app. */
import type { ReactNode } from 'react';
import { AppFrame } from '../../sections/app-frame/app-frame';
import { useCalm } from '../../foundation/base';
import { FootLinks } from '../../foundation/foot-links';
import { Face } from '../../foundation/face';
import { Ink } from '../../foundation/ink';
import { safeLink } from '../../foundation/link';
import { NightButton } from '../../components/night-button/night-button';
import { NavigationBar } from '../../sections/navigation-bar/navigation-bar';
import { ToolMark } from '../../components/tool-mark/tool-mark';
import { go, TO } from './places';
import { insideNow, letWait, makeFlow, useStore, type Run } from './store';
import { setNight, useNight } from './theme';
import { APP, BRAND, FOOT, TRY } from './words';
import './landing-workflow.css';

/** A sentence that becomes a line of steps. */
export const LogoMark = ({ size = 24 }: { size?: number }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M3.5 6H14A4.25 4.25 0 0 1 14 14.5H10A4 4 0 0 0 6 18.5V20" />
    <path d="M18.5 20V20.01" stroke="var(--pk-turn)" strokeWidth="5" />
  </svg>
);

export const Logo = () => (
  <span className="pkm-lwork-logo">
    <LogoMark />
    {BRAND.name}
  </span>
);

const Day = () => {
  const night = useNight();
  return <NightButton night={night} onChange={setNight} />;
};

/** Makes a workflow from the website. Without an account it waits, and is there when somebody has one. */
export function begin(text: string, name?: string) {
  const flow = makeFlow(text, name);
  if (insideNow()) go(TO.flow(flow));
  else {
    letWait(flow);
    go(TO.signUp);
  }
}

/** Runs it. When the run asks something, this takes you to the question. */
export function RunButton({
  run,
  ready,
  strong = true,
  onRun,
  children,
}: {
  run?: Run;
  /** Whether there is something to run. */
  ready: boolean;
  strong?: boolean;
  onRun: () => void;
  children: ReactNode;
}) {
  const asks = run?.state === 'ask';
  const calm = useCalm();

  const look = () => {
    const card = document.querySelector<HTMLElement>('[data-step][data-state="ask"]');
    card?.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    card?.querySelector<HTMLElement>('[data-turn]')?.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      className="pkm-pill"
      data-strong={(strong && !asks) || undefined}
      data-turn={asks || undefined}
      data-small
      disabled={!ready || run?.state === 'run'}
      onClick={asks ? look : onRun}
    >
      {asks ? TRY.yours : run?.state === 'run' ? TRY.running : children}
    </button>
  );
}

/** A page of the website. */
export function Page({
  children,
  end = (foot) => <footer className="pkm-lwork-foot">{foot}</footer>,
}: {
  children: ReactNode;
  /** The end of the page, with the footer in it. Without it, there is only the footer. */
  end?: (foot: ReactNode) => ReactNode;
}) {
  const inside = useStore((state) => state.inside);

  return (
    <div className="pkm-lwork">
      <div className="pkm-lwork-bar" id="top">
        <NavigationBar
          logo={
            <a href={TO.home}>
              <Logo />
            </a>
          }
          items={BRAND.nav}
          shrink={false}
          actions={
            <>
              {!inside && (
                <a className="pkm-pill pkm-lwork-in" data-quiet href={TO.signIn}>
                  {BRAND.signIn}
                </a>
              )}
              <a className="pkm-pill" data-strong href={inside ? TO.runs : TO.signUp}>
                {inside ? BRAND.open : BRAND.start}
              </a>
            </>
          }
        />
      </div>
      <main>{children}</main>
      {end(
        <>
          <FootLinks links={FOOT.links} note={FOOT.note} />
          <Day />
        </>,
      )}
    </div>
  );
}

/** What a page of the app is called, the way back, and what can be done. */
export function Head({
  title,
  back,
  children,
}: {
  title: ReactNode;
  back?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <header className="pkm-lwork-head">
      <div>
        {back && (
          <a href={safeLink(back.href)}>
            <Ink shape="left" size={16} still />
            {back.label}
          </a>
        )}
        {typeof title === 'string' ? <h1>{title}</h1> : title}
      </div>
      {children && <div>{children}</div>}
    </header>
  );
}

export type AppPlace = 'runs' | 'flows' | 'asks' | 'rules' | 'settings';

/** A page of the app. */
export function App({ here, children }: { here: AppPlace; children: ReactNode }) {
  const waits = useStore((state) => state.runs.filter((run) => run.state === 'ask').length);
  const lost = useStore((state) => Object.values(state.links).filter((link) => link.state === 'lost').length);
  const me = useStore((state) => state.me.name);
  const { names } = APP;

  return (
    <div className="pkm-lwork">
      <AppFrame
        here={here}
        logo={
          <a href={TO.home} aria-label={APP.site}>
            <Logo />
          </a>
        }
        action={
          <button type="button" className="pkm-pill" data-strong onClick={() => go(TO.flow(makeFlow()))}>
            {APP.flows.make}
          </button>
        }
        pages={[
          { id: 'runs', label: names.runs, href: TO.runs, mark: <ToolMark name="activity" /> },
          { id: 'asks', label: names.asks, href: TO.approvals, mark: <ToolMark name="person" />, waits },
          { id: 'flows', label: names.flows, href: TO.flows, mark: <ToolMark name="workflow" /> },
          { id: 'rules', label: names.rules, href: TO.rules, mark: <ToolMark name="shield" /> },
          {
            id: 'settings',
            label: names.settings,
            href: TO.settings(lost ? 'tools' : 'team'),
            mark: <ToolMark name="settings" />,
            waits: lost,
          },
        ]}
        foot={
          <div className="pkm-lwork-me">
            <a href={TO.settings('you')}>
              <Face name={me} size={30} />
              <span>{me}</span>
            </a>
            <Day />
          </div>
        }
      >
        {children}
      </AppFrame>
    </div>
  );
}
