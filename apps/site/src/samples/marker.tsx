import { Marker } from '~/components/marker/marker';
export default () => (
  <Marker
    defaultValue={[
      { id: 'a', start: 32, end: 48 },
      { id: 'b', start: 107, end: 151, note: 'Say this on Monday' },
    ]}
  >
    <p style={{ margin: 0, fontSize: 20, lineHeight: 1.65 }}>
      The ink falls from a brush, and it does not mix. A comb goes through it, once, from one side to the
      other. If you stop to think, the paper shows where. Choose some words here, and mark them.
    </p>
  </Marker>
);
