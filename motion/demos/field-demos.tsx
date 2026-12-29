import { useState } from 'react';
import { BellIcon, CalendarIcon, MailIcon, MusicIcon, UserIcon } from '@piktly/react';
import { Checkbox, Checklist, type ChecklistItem } from '../src/components/checklist/checklist';
import { Choice } from '../src/components/choice/choice';
import { EditInPlace } from '../src/components/edit-in-place/edit-in-place';
import { NumberStepper } from '../src/components/number-stepper/number-stepper';
import { PasswordField } from '../src/components/password/password';
import { Rating } from '../src/components/rating/rating';
import { ReorderList } from '../src/components/reorder-list/reorder-list';
import { TagInput } from '../src/components/tag-input/tag-input';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export function ReorderDemo() {
  const [items, set] = useState([
    { id: 'm', label: 'Call the band', icon: <MusicIcon size={20} /> },
    { id: 'r', label: 'Book the room', icon: <CalendarIcon size={20} /> },
    { id: 'i', label: 'Send the invitations', icon: <MailIcon size={20} /> },
    { id: 'g', label: 'Count the guests', icon: <UserIcon size={20} /> },
    { id: 'b', label: 'Remind everyone', icon: <BellIcon size={20} /> },
  ]);
  return (
    <main className="steps show">
      <ReorderList label="Things to do" numbered items={items} onReorder={set} />
      <small className="fine">
        Carry a row over the others: it plucks every line that it passes. With the keyboard: space, the
        arrows, and space again.
      </small>
    </main>
  );
}
export function ChecklistDemo() {
  const [items, set] = useState<ChecklistItem[]>([
    { id: 'a', label: 'Water the plants' },
    { id: 'b', label: 'Turn on the lights', done: true },
    { id: 'c', label: 'Put out the chairs', note: 'Twelve in the front, the others by the wall' },
    { id: 'd', label: 'Unlock the door' },
  ]);
  return (
    <main className="steps show">
      <Checklist
        title="Before we open"
        sink
        items={items}
        onChange={(_id, _done, next) => set(next)}
        all={(done) => set(items.map((i) => ({ ...i, done })))}
      />
      <Checkbox label="Tell me when a guest arrives" note="By message, not by phone" defaultChecked />
      <small className="fine">
        The line of the box is pulled into the tick, and runs on through the words.
      </small>
    </main>
  );
}
export function ChoiceDemo() {
  return (
    <main className="steps show">
      <Choice
        label="How should it reach you?"
        defaultValue="post"
        options={[
          { value: 'post', label: 'By post', note: 'In three to five days', end: 'Free' },
          { value: 'fast', label: 'Tomorrow', note: 'If you order before noon', end: '$9' },
          {
            value: 'shop',
            label: 'I’ll pick it up',
            note: 'At a shop near you',
            end: 'Free',
            more: 'Main Street 4. Open until 20:00, and it waits for you for a week.',
          },
        ]}
      />
      <Choice label="Paper" look="plain" row defaultValue="Matt" options={['Matt', 'Gloss', 'Recycled']} />
      <small className="fine">There is only one dot, because only one can be chosen.</small>
    </main>
  );
}
export function StepperDemo() {
  return (
    <main className="steps show middle">
      <NumberStepper
        label="Guests"
        min={1}
        max={12}
        defaultValue={2}
        unit={(n) => (n === 1 ? 'guest' : 'guests')}
      />
      <NumberStepper label="Weight" min={0} max={20} step={0.1} decimals={1} defaultValue={1.5} unit="kg" />
      <small className="fine">
        Press, hold, pull the number sideways, or click it and type. At the end, the line of the button lies
        down.
      </small>
    </main>
  );
}
export function PasswordDemo() {
  return (
    <main className="steps show middle">
      <PasswordField
        label="New password"
        fresh
        rules={[
          { text: 'At least 10 characters', test: (v) => v.length >= 10 },
          { text: 'A number', test: (v) => /\d/.test(v) },
          { text: 'Not your name', test: (v) => !!v && !/piktly/i.test(v) },
        ]}
      />
      <small className="fine">
        Type something easy first. The line hangs loose until the password is strong. Nothing leaves this
        page, but please don’t use a real one.
      </small>
    </main>
  );
}
export function TagDemo() {
  return (
    <main className="steps show middle">
      <TagInput
        label="Topics"
        defaultValue={['Design', 'Type']}
        placeholder="Add a topic"
        suggestions={['Motion', 'Colour', 'Icons', 'Print', 'Interviews', 'Photography', 'Architecture']}
        max={8}
      />
      <small className="fine">
        Type a word and press Enter. Backspace twice turns the last tag into a word again. Paste a list with
        commas and it becomes several.
      </small>
    </main>
  );
}
export function RatingDemo() {
  return (
    <main className="steps show middle">
      <Rating label="How was your stay?" size={44} says={['Bad', 'Poor', 'Fine', 'Good', 'Great']} />
      <Rating label="Reviews" value={4.3} readOnly count={1204} size={20} />
      <small className="fine">Move over the stars slowly: the ink runs from one into the next.</small>
    </main>
  );
}
export function EditDemoInPlace() {
  return (
    <main className="steps show">
      <EditInPlace as="h2" label="the name" defaultValue="Summer catalogue" onSave={() => wait(900)} />
      <EditInPlace
        lines
        label="the note"
        defaultValue="Sixteen pages, printed in two colours. The cover is still open."
      />
      <EditInPlace
        label="the address"
        defaultValue="Main Street 4"
        onSave={async () => {
          await wait(700);
          throw new Error('You are offline. Your words are still here.');
        }}
      />
      <small className="fine">
        Press the words themselves. The name takes a moment to save, and the address can’t be saved.
      </small>
    </main>
  );
}
