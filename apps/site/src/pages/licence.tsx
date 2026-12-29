import LICENCE from '../../../../LICENSE?raw';
import { Head, crumbData, type Page } from './layout';

const CAN = [
  ['Use it anywhere', 'In your own work and in paid work, for as many projects and customers as you like.'],
  [
    'Change it',
    'Every file is yours once it is in your project. You don’t have to share what you make of it.',
  ],
  [
    'Name us, or don’t',
    'On your website, nothing has to say Piktly. If you pass the files on as files, keep this text with them.',
  ],
  [
    'Put your own words in',
    'The companies, people and numbers in the templates are made up. So are the legal pages: let somebody who knows the law read yours.',
  ],
];
export const licencePage = (origin: string): Page => ({
  path: '/licence',
  title: 'Licence: free for your own and for paid work | Piktly',
  description:
    'All of Piktly is free under the MIT licence: icons, components, sections, backgrounds and templates, for your own work and for paid work.',
  data: [crumbData(origin, [['Licence', '/licence']])],
  body: (
    <>
      <Head title="All of it is free">
        Icons, components, sections, backgrounds and templates have the same licence. It is called MIT, and it
        is short.
      </Head>
      <dl className="places-of licence">
        {CAN.map(([t, d]) => (
          <div key={t}>
            <dt>{t}</dt>
            <dd>{d}</dd>
          </div>
        ))}
      </dl>
      <section className="docs">
        <h2>The licence itself</h2>
        <div className="licence-text">
          {LICENCE.trim()
            .split(/\n\s*\n/)
            .map((x) => (
              <p key={x}>{x.replace(/\s*\n\s*/g, ' ')}</p>
            ))}
        </div>
      </section>
    </>
  ),
});
