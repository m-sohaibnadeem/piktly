import { Bookshelf } from '~/components/bookshelf/bookshelf';
const go = <a href="#bookshelf">Read the first pages</a>;
export default () => (
  <Bookshelf
    label="Our books"
    defaultOpen={1}
    books={[
      {
        title: 'The Slow Ferry',
        by: 'Duarte',
        long: 212,
        text: 'Eleven people and a goat wait for a boat.',
        action: go,
        begun: true,
      },
      {
        title: 'A Room for Rain',
        by: 'Okafor',
        long: 148,
        text: 'Why old houses leak, and who sits under it.',
        action: go,
        pattern: 'stones',
      },
      {
        title: 'Small Repairs',
        by: 'Lindqvist',
        long: 96,
        text: 'Essays about glue, string and saying sorry.',
        action: go,
      },
      {
        title: 'What the Baker Heard',
        by: 'Moreau',
        long: 264,
        text: 'A town, told from four in the morning.',
        action: go,
        pattern: 'curls',
      },
      { title: 'Salt', by: 'Haddad', long: 120, text: 'It is in everything, and she counts.', action: go },
      {
        title: 'Maps of Nowhere Much',
        by: 'Tanaka',
        long: 320,
        text: 'Forty places that were left out.',
        action: go,
        pattern: 'waves',
      },
      { title: 'Everything Is a Hat', by: 'Ferro', long: 172, text: 'You only have to try.', action: go },
    ]}
  />
);
