import { Book } from '~/components/book/book';
const page = {
  height: '100%',
  padding: '13%',
  display: 'grid',
  gap: 10,
  alignContent: 'start',
  fontSize: 14,
  lineHeight: 1.6,
} as const;
const cover = { ...page, background: '#22344f', color: '#f3ecdf', alignContent: 'space-between' } as const;
const PAGES = [
  <div style={cover}>
    <b style={{ fontSize: 28, lineHeight: 1.05, letterSpacing: '-.04em' }}>The Slow Ferry</b>
    <span>Ines Duarte</span>
  </div>,
  <div style={{ ...page, alignContent: 'end' }}>Set by hand, and sewn by six people in one room.</div>,
  <div style={{ ...page, alignContent: 'center' }}>
    The ferry has been late for as long as anybody on the island can remember, and nobody has ever minded.
  </div>,
  <div style={page}>
    It leaves when it is full, or when Mr Almeida has finished his coffee, whichever is later.
  </div>,
  <div style={page}>
    <span>“About nine,” I said.</span>
    <span>“That is the one,” said Mr Almeida, and he sat down again.</span>
  </div>,
  <div style={{ ...cover, alignContent: 'end' }}>
    “I have read it three times, and it has still not left.”
  </div>,
];
export default () => <Book label="The Slow Ferry" pages={PAGES} defaultAt={1} />;
