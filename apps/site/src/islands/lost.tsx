import { NotFound, type NotFoundPage } from '~/sections/not-found/not-found';
import { PARTS, partHref } from '@/links';
/** Every page that somebody may have meant. Names of icons from other sets are looked up in missing.ts. */
const ALL: NotFoundPage[] = [
  { label: 'Home', href: '/' },
  { label: 'Icons', href: '/icons', words: 'icon svg' },
  { label: 'Components', href: '/components', words: 'component motion' },
  { label: 'Sections', href: '/sections', words: 'blocks' },
  { label: 'Templates', href: '/templates', words: 'landing pages websites' },
  { label: 'Backgrounds', href: '/backgrounds', words: 'shaders' },
  { label: 'Start', href: '/start', words: 'docs install' },
  ...PARTS.filter((p) => p.level !== 'page').map((p) => ({ label: p.title, href: partHref(p) })),
];
export default () => <NotFound title="You have lost the thread" pages={ALL} />;
