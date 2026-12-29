import { useState } from 'react';
import { HelpBook } from '../../sections/help-book/help-book';
import { HelpShelf } from '../../sections/help-shelf/help-shelf';
import { PaperFriend } from '../../components/paper-friend/paper-friend';
import { ReceiptButton } from '../../components/receipt-button/receipt-button';
import { TO } from './addresses';
import { chat, Page, paper } from './shell';
import { CAST, SUPPORT } from './words';

/** Was it any use? Yes is a word of thanks, and no is somebody who can help. */
function Helped() {
  const [good, setGood] = useState(false);

  return (
    <div className="pkm-lpaper-helped">
      <ReceiptButton
        label={good ? SUPPORT.thanks : SUPPORT.helped}
        shape={good ? 'check' : null}
        over={good ? 'good' : undefined}
        onPress={() => setGood(true)}
      />
      {!good && <ReceiptButton label={SUPPORT.not} onPress={() => chat.current?.open()} />}
    </div>
  );
}

const MOODS = { waits: 'waits', found: 'happy', none: 'asks' } as const;

export type LandingPaperHelpProps = {
  /** The id of a page, such as "refunds". Without it, the shelf with all of them. */
  page?: string;
};

/** The help centre: a shelf with every page, or one page in its book. */
export function LandingPaperHelp({ page }: LandingPaperHelpProps) {
  const [query, setQuery] = useState('');
  const book = SUPPORT.books.find((one) => one.pages.some((other) => other.id === page));

  return (
    <Page here={TO.help} look="help">
      {book && page ? (
        <div className="pkm-lpaper-page">
          <HelpBook book={book} page={page} query={query} back={SUPPORT.back} end={<Helped key={page} />} />
        </div>
      ) : (
        <HelpShelf
          title={SUPPORT.title}
          text={SUPPORT.text}
          books={SUPPORT.books}
          most={SUPPORT.most}
          query={query}
          onQuery={setQuery}
          on={paper}
          friend={(state) => <PaperFriend {...CAST.ines} size="100%" mood={MOODS[state]} holds={null} />}
          none={(asked) => (
            <>
              <p>{SUPPORT.none}</p>
              <button type="button" className="pkm-pill" data-strong onClick={() => chat.current?.ask(asked)}>
                {SUPPORT.ask}
              </button>
            </>
          )}
        />
      )}
    </Page>
  );
}
