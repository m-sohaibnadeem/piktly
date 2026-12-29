// Addresses. Every page is a file, and a link is only a link: lib/go.ts opens it in place.
import NAMES from './content/names.json';
export type Level = 'component' | 'section' | 'background' | 'page';
export type Name = { name: string; title: string; level: Level };
export const PARTS = NAMES as Name[];
export const slug = (c: string) =>
  c
    .toLowerCase()
    .replace(/&/g, '')
    .replace(/[^a-z0-9]+/g, '-');
export const iconHref = (n: string) => `/icons/${n}`;
export const categoryHref = (c: string) => `/categories/${slug(c)}`;
/** Pages are called templates on the site: that is what people look for. */
export const LEVEL: Record<Level, [one: string, many: string, href: string]> = {
  component: ['component', 'Components', '/components'],
  section: ['section', 'Sections', '/sections'],
  background: ['background', 'Backgrounds', '/backgrounds'],
  page: ['template', 'Templates', '/templates'],
};
export const partHref = (p: { name: string; level: Level }) => `${LEVEL[p.level][2]}/${p.name}`;
export type Look = {
  id: string;
  name: string;
  title: string;
  about: string;
  /** The whole site, and where each of its pages is in the frame: what it is called, and what comes after the #. */
  whole?: [string, string][];
  /** What to add for all of it, with every page at its address. */
  add?: string;
};
/** What you can begin with. The first two are whole websites, the others are one page each. */
export const PAGES: Look[] = [
  {
    id: 'landing-workflow',
    name: 'Plainrun',
    add: 'plainrun',
    title: 'For software that does the work',
    about: 'The landing page, signing in and up, the app with its settings, and the legal texts.',
    whole: [
      ['Landing page', 'top'],
      ['Sign in', 'sign-in'],
      ['Sign up', 'sign-up'],
      ['First page after it', 'app-welcome'],
      ['Runs', 'app-runs'],
      ['One run', 'run-1042'],
      ['A workflow', 'workflow-invoices'],
      ['Approvals', 'app-approvals'],
      ['Control', 'app-control'],
      ['Settings', 'settings-team'],
      ['Security', 'security'],
      ['Not found', 'broken'],
    ],
  },
  {
    id: 'landing-paper',
    name: 'Askerby',
    add: 'askerby',
    title: 'For support that answers by itself',
    about:
      'The landing page, a customer story, a help centre, and a door to sign in at. All of it is folded paper.',
    whole: [
      ['Landing page', 'top'],
      ['A customer story', 'halfmoon'],
      ['Help centre', 'support'],
      ['Sign in', 'signin'],
      ['Sign up', 'signup'],
    ],
  },
  { id: 'landing-sunrise', name: 'Otter', title: 'A sunrise', about: 'With prices that count themselves.' },
  { id: 'landing-birds', name: 'Wren', title: 'Birds on a wire', about: 'Sign in on the first screen.' },
  { id: 'landing-rain', name: 'Brolly', title: 'Rain', about: 'An AI chat is the first screen.' },
  { id: 'landing-night', name: 'Nightjar', title: 'A night sky', about: 'Your dashboard turns the stars.' },
  { id: 'landing-map', name: 'Hillock', title: 'A map that stands up', about: 'With everybody on the team.' },
  { id: 'landing-sea', name: 'Skerry', title: 'The sea', about: 'With settings that read like a letter.' },
  {
    id: 'landing-town',
    name: 'Crumb & Son',
    title: 'A town in the evening',
    about: 'With a checkout made of paper.',
  },
  {
    id: 'landing-wood',
    name: 'Hush',
    title: 'A wood at night',
    about: 'With a player that the animals hear.',
  },
  {
    id: 'landing-sand',
    name: 'Linger',
    title: 'A garden of sand',
    about: 'One bed of sand from top to bottom, raked around every section.',
  },
  {
    id: 'landing-clouds',
    name: 'Pigeon',
    title: 'A printed sky',
    about: 'With a ticket to tear off, and its name in dots.',
  },
  {
    id: 'landing-glass',
    name: 'Fern',
    title: 'A greenhouse behind glass',
    about: 'With a line of logos, and tiles that make room.',
  },
  {
    id: 'landing-knit',
    name: 'Ravel',
    title: 'A jumper with a hole',
    about: 'With plans to compare thread by thread, and a letter that flies.',
  },
  {
    id: 'landing-marble',
    name: 'Quire',
    title: 'Ink on water',
    about: 'With a book to turn the pages of, and a cover that you make yourself.',
  },
];
export const WHOLE = PAGES.filter((p) => p.whole);
export const SINGLE = PAGES.filter((p) => !p.whole);
/** Where the documentation is. Set this when it stands at /docs: the links to it appear by themselves. */
export const DOCS: string | null = null;
