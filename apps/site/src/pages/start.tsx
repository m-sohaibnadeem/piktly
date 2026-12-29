import { Fragment } from 'react';
import { QUESTIONS, steps } from '@/content/guide';
import { DOCS } from '@/links';
import { Island } from './island';
import { Head, crumbData, type Page } from './layout';
import { HOME } from '@/home';

/** Words with `code` and [links](address) in them. */
export const Told = ({ children }: { children: string }) => (
  <>
    {children.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\))/).map((x, i) => {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(x);
      return link ? (
        <a key={i} href={link[2]}>
          {link[1]}
        </a>
      ) : x.startsWith('`') ? (
        <code key={i} className="word">
          {x.slice(1, -1)}
        </code>
      ) : (
        <Fragment key={i}>{x}</Fragment>
      );
    })}
  </>
);

/** What a person or an agent needs to begin. */
export const startPage = (origin: string): Page => {
  const all = steps(origin || HOME);
  return {
    path: '/start',
    here: '/start',
    title: 'How to start with Piktly: templates, components, icons and agents',
    text: true,
    data: [
      crumbData(origin, [['How to start', '/start']]),
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: QUESTIONS.map(([q, a]) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: a.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replaceAll('`', ''),
          },
        })),
      },
    ],
    description:
      'Put a whole React website into your project with one shadcn command, or take one part. Set your colours, and tell your coding agent about all of it.',
    body: (
      <>
        <Head
          title={
            <>
              Where
              <br />
              to begin
            </>
          }
        >
          One small file, one command, and it is in your project. All of it is yours to change.
        </Head>
        <nav className="jump" aria-label="On this page">
          {all
            .filter((s) => s.short)
            .map((s) => (
              <a key={s.id} href={'#' + s.id}>
                {s.short}
              </a>
            ))}
          <a href="#questions">Questions</a>
        </nav>
        {all.map((s) => (
          <section key={s.id} className="take" id={s.id}>
            <div>
              <h2>{s.title}</h2>
              <p>
                <Told>{s.text}</Told>
              </p>
            </div>
            {s.island ? (
              <Island name="islands/feel-css" />
            ) : (
              <Island name="islands/code" props={{ files: s.files, label: s.label }} />
            )}
            {s.island && <Island name="islands/hand" className="take-all" />}
          </section>
        ))}
        <section className="asked" id="questions">
          <h2>Questions</h2>
          {QUESTIONS.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>
                <Told>{a}</Told>
              </p>
            </details>
          ))}
        </section>
        <p className="also start">
          <a href="/start.md">This page as plain text</a>
          {DOCS && <a href={DOCS}>Read the documentation</a>}
        </p>
      </>
    ),
  };
};
