import { OneLine } from '~/components/one-line/one-line';
export default () => (
  <div style={{ width: '100%' }}>
    <OneLine
      pictures={['cup', 'pencil', 'letter', 'van', 'house']}
      labels={['Coffee', 'Writing', 'A letter', 'The post', 'Home']}
      defaultAt={3}
    />
  </div>
);
