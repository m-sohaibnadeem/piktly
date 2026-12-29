import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import {
  LandingWorkflowApprovals,
  LandingWorkflowFlow,
  LandingWorkflowFlows,
  LandingWorkflowRules,
  LandingWorkflowRun,
  LandingWorkflowRuns,
} from '../src/templates/landing-workflow/app-pages';
import {
  LandingWorkflowEntry,
  LandingWorkflowJoin,
  LandingWorkflowWelcome,
} from '../src/templates/landing-workflow/entry-pages';
import { LandingWorkflow } from '../src/templates/landing-workflow/landing-workflow';
import { TO } from '../src/templates/landing-workflow/places';
import { LandingWorkflowSettings } from '../src/templates/landing-workflow/settings-pages';
import {
  LandingWorkflowBroken,
  LandingWorkflowLost,
  LandingWorkflowText,
} from '../src/templates/landing-workflow/site-pages';
import { BRAND } from '../src/templates/landing-workflow/words';

const RUN = TO.run('');
const FLOW = TO.flow('');
const JOIN = TO.join('');

/** In the lab, every page has its address after the #. In a project, they are pages of their own. */
const PAGES: Record<string, () => ReactNode> = {
  [TO.runs]: () => <LandingWorkflowRuns />,
  [TO.flows]: () => <LandingWorkflowFlows />,
  [TO.approvals]: () => <LandingWorkflowApprovals />,
  [TO.rules]: () => <LandingWorkflowRules />,
  [TO.signIn]: () => <LandingWorkflowEntry key="entry" page="in" />,
  [TO.signUp]: () => <LandingWorkflowEntry key="entry" page="up" />,
  [TO.newPassword]: () => <LandingWorkflowEntry key="entry" page="forgot" />,
  [TO.welcome]: () => <LandingWorkflowWelcome />,
  [TO.settings('you')]: () => <LandingWorkflowSettings part="you" />,
  [TO.settings('team')]: () => <LandingWorkflowSettings part="team" />,
  [TO.settings('tools')]: () => <LandingWorkflowSettings part="tools" />,
  [TO.settings('plan')]: () => <LandingWorkflowSettings part="plan" />,
  [TO.security]: () => <LandingWorkflowText page="security" />,
  [TO.privacy]: () => <LandingWorkflowText page="privacy" />,
  [TO.terms]: () => <LandingWorkflowText page="terms" />,
  '#broken': () => (
    <LandingWorkflowBroken code="7F2K" onTry={() => new Promise((done) => setTimeout(done, 1200))} />
  ),
};
const LOST = '#lost';
const PLACES = [
  '',
  '#',
  ...[TO.home, TO.control, TO.look, TO.ready, TO.tools, TO.pricing, TO.questions, '#write'],
];

const pageNow = () => {
  const { hash } = location;
  if (PAGES[hash] || [RUN, FLOW, JOIN].some((start) => hash.startsWith(start))) return hash;
  return PLACES.includes(hash) ? TO.home : LOST;
};
const onPage = (told: () => void) => {
  addEventListener('hashchange', told);
  return () => removeEventListener('hashchange', told);
};

export function PlainrunDemo() {
  const page = useSyncExternalStore(onPage, pageNow, () => TO.home);
  const last = useRef(page);
  const read = useRef(0);

  useEffect(() => {
    const note = () => {
      if (last.current === TO.home) read.current = scrollY;
    };
    addEventListener('scroll', note, { passive: true });
    return () => removeEventListener('scroll', note);
  }, []);

  useLayoutEffect(() => {
    if (last.current === page) return;
    last.current = page;
    const id = location.hash.slice(1);
    const to = id && id !== 'top' && page === TO.home ? document.getElementById(id) : null;
    if (to) to.scrollIntoView();
    else scrollTo(0, page === TO.home && id !== 'top' ? read.current : 0);
    const title = document.querySelector('h1');
    document.title = page === TO.home ? BRAND.name : `${title?.textContent} | ${BRAND.name}`;
  }, [page]);

  if (PAGES[page]) return PAGES[page]();
  if (page.startsWith(RUN)) return <LandingWorkflowRun id={page.slice(RUN.length)} />;
  if (page.startsWith(FLOW)) return <LandingWorkflowFlow id={page.slice(FLOW.length)} />;
  if (page.startsWith(JOIN)) return <LandingWorkflowJoin id={page.slice(JOIN.length)} />;
  if (page === LOST) return <LandingWorkflowLost />;
  return <LandingWorkflow />;
}
