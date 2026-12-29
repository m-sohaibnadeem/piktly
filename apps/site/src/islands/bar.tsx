import { useEffect, useState } from 'react';
import { MoonIcon, SunIcon } from '@piktly/react';
import { CommandMenu, type Command } from '~/components/command-menu/command-menu';
import { NavigationBar } from '~/sections/navigation-bar/navigation-bar';
import { BrandMark } from '@/brand';
import { DOCS, PAGES, PARTS, iconHref, partHref } from '@/links';
import { go as open } from '@/lib/go';
import { isDark, setDark } from '@/lib/theme';

const go = (href: string) => () => open(href);
const GROUP = { component: 'Components', section: 'Sections', background: 'Backgrounds', page: 'Templates' };
const LIST: Command[] = [
  { id: '/icons', label: 'All icons', icon: 'search', group: 'Go to', onSelect: go('/icons') },
  {
    id: '/start',
    label: 'How to start',
    icon: 'page',
    group: 'Go to',
    words: 'install setup agents mcp',
    onSelect: go('/start'),
  },
  {
    id: 'dark',
    label: 'Light or dark',
    icon: 'moon',
    group: 'Go to',
    words: 'theme colour color mode',
    onSelect: () => setDark(!isDark()),
  },
  ...PARTS.filter((p) => p.level !== 'page').map((p) => ({
    id: p.name,
    label: p.title,
    words: p.name.replaceAll('-', ' '),
    group: GROUP[p.level],
    onSelect: go(partHref(p)),
  })),
  ...PAGES.map((p) => ({
    id: p.id,
    label: p.name,
    note: p.title,
    group: 'Templates',
    words: 'landing page website ' + p.name,
    onSelect: go(`/templates/${p.id}`),
  })),
];
/** Icons are looked up when somebody types: the list of their names comes along only then. */
async function icons(text: string): Promise<Command[]> {
  const { searchIcons } = await import('@piktly/core/search');
  return searchIcons(text, { limit: 6 }).map((r) => ({
    id: 'icon-' + r.name,
    label: r.name.replaceAll('-', ' '),
    group: 'Icons',
    onSelect: go(iconHref(r.name)),
  }));
}
function Theme() {
  const [dark, set] = useState(false);
  useEffect(() => {
    const f = () => set(isDark());
    f();
    addEventListener('piktly:theme', f);
    return () => removeEventListener('piktly:theme', f);
  }, []);
  return (
    <button
      type="button"
      className="pkm-tap theme"
      aria-label={dark ? 'Make it light' : 'Make it dark'}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setDark(!isDark(), { x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }}
    >
      <SunIcon size={18} animate="hover" data-sun />
      <MoonIcon size={18} animate="hover" data-moon />
    </button>
  );
}
export default function Bar({ here }: { here?: string }) {
  const items = [
    ['Templates', '/templates'],
    ['Components', '/components'],
    ['Sections', '/sections'],
    ['Backgrounds', '/backgrounds'],
    ['Icons', '/icons'],
    DOCS ? ['Docs', DOCS] : ['Start', '/start'],
  ] as const;
  return (
    <NavigationBar
      logo={
        <a href="/" className="brand">
          <BrandMark />
          Piktly
        </a>
      }
      items={items.map(([label, href]) => ({ label, href, here: here === href }))}
      actions={
        <>
          <CommandMenu
            commands={LIST}
            label="Search"
            placeholder="Templates, components, icons"
            compact
            search={icons}
            remember="piktly"
          />
          <Theme />
        </>
      }
    />
  );
}
