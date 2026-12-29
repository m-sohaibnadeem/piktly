import { useEffect, useRef } from 'react';
import { Notifications, createNotifier } from '../src/components/notifications/notifications';

/* Made-up news. Nothing is deleted, sent or saved. */
const notify = createNotifier();
const MIN = 6e4;
const NEWS = [
  {
    title: 'Mia answered you',
    text: 'Looks good to me. Shall we ship it on Monday?',
    icon: 'person' as const,
  },
  {
    title: 'Your weekly report is ready',
    text: '1,204 visits, 12% more than last week',
    icon: 'page' as const,
  },
  { title: 'Theo starred your project', icon: 'star' as const },
];
export function NoteDemo() {
  const n = useRef(0);
  const tries = useRef(0);
  useEffect(() => {
    if (notify.read().length) return;
    notify.fill([
      { title: 'Ana joined your team', icon: 'person', at: Date.now() - 42 * MIN },
      {
        title: 'New sign-in from Lisbon',
        text: 'Was that you? If not, change your password.',
        tone: 'warn',
        at: Date.now() - 190 * MIN,
      },
      {
        title: 'Invoice for November',
        text: '$24.00, paid by card',
        icon: 'card',
        at: Date.now() - 2.2 * 1440 * MIN,
        read: true,
      },
    ]);
  }, []);
  const publish = () => {
    const fails = tries.current++ % 2 === 1;
    void notify
      .during(
        () => new Promise<void>((ok, no) => setTimeout(() => (fails ? no(new Error('x')) : ok()), 2200)),
        {
          busy: 'Publishing your site',
          done: 'Your site is live',
          failed: () => ({
            title: 'Publishing stopped',
            text: 'The connection was lost. Nothing changed.',
            action: { label: 'Try again', onClick: publish },
          }),
        },
      )
      .catch(() => {});
  };
  return (
    <main className="steps note">
      <div className="spot">
        <span>Otter Studio</span>
        <Notifications notifier={notify} />
      </div>
      <nav aria-label="Things to try">
        <button type="button" onClick={() => notify(NEWS[n.current++ % 3])}>
          Some news
        </button>
        <button
          type="button"
          onClick={() => {
            const id = notify.done('3 files deleted', {
              icon: 'bin',
              action: {
                label: 'Undo',
                onClick: () => {
                  notify.update(id, {
                    title: 'They are back',
                    icon: 'back',
                    tone: 'done',
                    action: undefined,
                  });
                  return false;
                },
              },
            });
          }}
        >
          Delete files
        </button>
        <button type="button" onClick={publish}>
          Publish
        </button>
      </nav>
      <small className="fine">
        Made-up news. Point at a note to stop its time, swipe it to put it away, press the bell for all of
        them.
      </small>
    </main>
  );
}
