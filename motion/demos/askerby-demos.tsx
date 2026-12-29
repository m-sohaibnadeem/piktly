import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { TO } from '../src/templates/landing-paper/addresses';
import { LandingPaperStory } from '../src/templates/landing-paper/customer-story';
import { LandingPaperDoor } from '../src/templates/landing-paper/front-door';
import { LandingPaperHelp } from '../src/templates/landing-paper/help-centre';
import { LandingPaper } from '../src/templates/landing-paper/landing-paper';
import { BRAND } from '../src/templates/landing-paper/words';

/** In the lab, every page has its address after the #. In a project, they are pages of their own. */
const pageNow = () => {
  const { hash } = location;
  if (hash.startsWith(TO.story)) return TO.story;
  if (hash === TO.help || hash.startsWith(TO.helpPage(''))) return hash;
  return [TO.signIn, TO.signUp, TO.newPassword].includes(hash) ? hash : TO.home;
};
const onPage = (told: () => void) => {
  addEventListener('hashchange', told);
  return () => removeEventListener('hashchange', told);
};

export function AskerbyDemo() {
  const page = useSyncExternalStore(onPage, pageNow, () => TO.home);
  const last = useRef(page);
  const read = useRef(0);

  /* Coming back, you are where you were. */
  useEffect(() => {
    const note = () => {
      if (last.current === TO.home) read.current = scrollY;
    };
    addEventListener('scroll', note, { passive: true });
    return () => removeEventListener('scroll', note);
  }, []);

  /* Another page begins at its top, or at the part that the link is about. */
  useLayoutEffect(() => {
    if (last.current === page) return;
    last.current = page;
    const id = location.hash.slice(1);
    const to = id && id !== 'top' ? document.getElementById(id) : null;
    if (to) to.scrollIntoView();
    else scrollTo(0, page === TO.home ? read.current : 0);
    const titles = document.querySelectorAll('h1');
    const title = titles[titles.length - 1];
    if (page !== TO.home) title.focus({ preventScroll: true });
    document.title =
      page === TO.home ? BRAND.name : `${title.ariaLabel ?? title.textContent} | ${BRAND.name}`;
  }, [page]);

  if (page === TO.story) return <LandingPaperStory />;
  if (page === TO.help) return <LandingPaperHelp />;
  if (page.startsWith(TO.helpPage(''))) return <LandingPaperHelp page={page.slice(TO.helpPage('').length)} />;
  if (page === TO.home) return <LandingPaper />;
  return <LandingPaperDoor page={page === TO.signIn ? 'in' : page === TO.signUp ? 'up' : 'forgot'} />;
}
