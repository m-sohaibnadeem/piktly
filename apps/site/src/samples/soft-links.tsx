import { useState } from 'react';
import { SoftLinks } from '~/components/soft-links/soft-links';
/* A small website of three pages. Its router is one line, and the clock says when the page was loaded. */
const PAGES: Record<string, [string, string]> = {
  bread: ['Bread', 'Out of the oven at six.'],
  cakes: ['Cakes', 'Plum, until they are gone.'],
  hours: ['Hours', 'Tuesday to Saturday, from seven.'],
};
export default function Demo() {
  const [page, setPage] = useState('bread');
  const [n, setN] = useState(0);
  const go = (href: string) => {
    const to = new URL(href, location.href).searchParams.get('show');
    if (to && PAGES[to]) {
      setPage(to);
      setN(n + 1);
    } else location.assign(href);
  };
  return (
    <div className="slim soft-links">
      <SoftLinks go={go} />
      <nav data-own="" aria-label="A bakery">
        {Object.entries(PAGES).map(([id, [label]]) => (
          <a key={id} href={`?show=${id}`} aria-current={id === page ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      <p>
        <b>{PAGES[page][0]}</b>
        <br />
        {PAGES[page][1]}
      </p>
      <p className="quiet">
        {n === 0 ? 'Press a link.' : `${n} ${n === 1 ? 'page' : 'pages'} later, nothing was loaded anew.`}
      </p>
    </div>
  );
}
