import { useState } from 'react';
import { Dialog, DialogField } from '../src/components/dialog/dialog';

/* Nothing leaves this page: the names are kept here and forgotten when you go. */
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((ok, no) => {
    const t = setTimeout(ok, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(t);
      no(new Error('stopped'));
    });
  });
export function DialogDemo() {
  const [name, setName] = useState('Otter Studio');
  const [gone, setGone] = useState(false);
  const [people, setPeople] = useState(3);
  return (
    <main className="steps dialogs">
      <div className="spot">
        <strong>{name}</strong>
        <p>{gone ? 'This project was deleted.' : `${people} people work on it.`}</p>
        <div className="row">
          <Dialog
            label="Rename"
            icon="pencil"
            title="Rename project"
            confirm="Rename"
            done="Renamed"
            onConfirm={async (data, signal) => {
              const n = String(data.get('name')).trim();
              await wait(900, signal);
              if (n.toLowerCase() === 'piktly') throw new Error('That name is taken. Try another one.');
              setName(n);
            }}
          >
            <DialogField
              label="Name"
              name="name"
              defaultValue={name}
              required
              maxLength={24}
              onFocus={(e) => e.target.select()}
            />
          </Dialog>
          <Dialog
            label="Invite"
            icon="person"
            title="Invite someone"
            text="They can see and change everything in this project."
            confirm="Send invite"
            done="Invited"
            onConfirm={async (_, signal) => {
              await wait(900, signal);
              setPeople((n) => n + 1);
            }}
          >
            <DialogField label="Email" name="email" type="email" placeholder="ana@example.com" required />
            <DialogField label="A few words, if you like" name="note" />
          </Dialog>
          {!gone && (
            <Dialog
              label="Delete"
              icon="bin"
              tone="danger"
              title={`Delete ${name}?`}
              text="Everything in it goes with it, for everyone. This can’t be undone."
              confirm="Delete project"
              mustAnswer
              onConfirm={async (_, signal) => {
                await wait(900, signal);
              }}
              onClosed={(worked) => {
                if (worked) setGone(true);
              }}
            />
          )}
          {gone && (
            <button type="button" className="again" onClick={() => setGone(false)}>
              Bring it back
            </button>
          )}
        </div>
      </div>
      <small className="fine">
        Nothing is really sent or deleted. Type something and press beside the dialog. Rename it to “piktly”
        to see it fail.
      </small>
    </main>
  );
}
