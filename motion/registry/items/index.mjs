import paper from './paper.mjs';
import work from './workflow.mjs';

/** What can be installed. Each example is type-checked in a fresh project before a release. */
export default [
  {
    name: 'prompt-box',
    title: 'Prompt box',
    about:
      'An AI prompt box with files, tools, models, effort and voice. The line under it moves the way the work does.',
    example: `import { PromptBox } from '@/components/piktly/prompt-box';

export function Example() {
  return (
    <PromptBox
      placeholder="Ask anything"
      models={[{ id: 'fast', name: 'Fast', note: 'For quick questions' }, { id: 'deep', name: 'Deep', note: 'For hard ones' }]}
      onSend={(message) => console.log(message.text, message.files, message.model)}
    />
  );
}`,
  },
  {
    name: 'agent-steps',
    title: 'Agent steps',
    about:
      'Shows what an AI agent is doing, step by step, on one thread. Can read the steps straight from the parts of an AI SDK message.',
    modules: ['agent-steps', 'map-steps', 'parts'],
    example: `import { AgentSteps, useSteps, type Part } from '@/components/piktly/agent-steps';

export function Example({ parts, running }: { parts: Part[]; running: boolean }) {
  const { steps, writing } = useSteps(parts, { running }); // message.parts from the AI SDK
  return <AgentSteps steps={steps} title="Fixing the checkout" result="Fixed the checkout" running={running} writing={writing} />;
}`,
  },
  {
    name: 'streaming-answer',
    title: 'Streaming answer',
    about:
      'Markdown that is written word by word at a calm pace while it streams in, with sources, code, tables and versions.',
    example: `import { StreamingAnswer } from '@/components/piktly/streaming-answer';

export function Example({ text, streaming }: { text: string; streaming: boolean }) {
  return <StreamingAnswer text={text} status={streaming ? 'streaming' : 'done'} />;
}`,
  },
  {
    name: 'approve-action',
    title: 'Approve an action',
    about:
      'Asks a person before an AI agent does something that matters. Shows exactly what will be used, and can still be stopped.',
    example: `import { useState } from 'react';
import { ApproveAction, type ActionStatus } from '@/components/piktly/approve-action';

export function Example({ send }: { send: (values: Record<string, string>) => Promise<void> }) {
  const [status, setStatus] = useState<ActionStatus>('asking');
  return (
    <ApproveAction
      title="Send this email to Mia?" doing="Sending" done="Sent to Mia" undone="Nothing was sent"
      to={{ label: 'Mail', icon: 'mail' }}
      fields={[{ id: 'subject', label: 'Subject', value: 'Friday', edit: true }]}
      status={status}
      onApprove={async ({ values }) => {
        setStatus('working');
        await send(values).then(() => setStatus('done'), () => setStatus('failed'));
      }}
      onDeny={() => setStatus('denied')}
    />
  );
}`,
  },
  {
    name: 'hold-to-delete',
    title: 'Hold to delete',
    about: 'Hold, and a line crosses out what you are about to lose, then pulls it into the bin. With undo.',
    example: `import { HoldToDelete } from '@/components/piktly/hold-to-delete';

export function Example({ remove, restore }: { remove: () => Promise<void>; restore: () => Promise<void> }) {
  return <HoldToDelete name="Summer in Lisbon" note="248 photos" onDelete={remove} onUndo={restore} />;
}`,
  },
  {
    name: 'dropdown-menu',
    title: 'Dropdown menu',
    about:
      'The button grows into the menu and folds back into it. With submenus, checks, choices, and feedback in the button.',
    example: `import { DropdownMenu } from '@/components/piktly/dropdown-menu';

export function Example({ copy, remove }: { copy: () => Promise<void>; remove: () => Promise<void> }) {
  return (
    <DropdownMenu
      label="Share"
      items={[
        { id: 'copy', label: 'Copy link', icon: 'copy', onSelect: copy, done: 'Link copied' },
        { type: 'line', id: 'line' },
        { id: 'delete', label: 'Delete', icon: 'bin', danger: true, sure: 'Yes, delete it', onSelect: remove, done: 'Deleted' },
      ]}
    />
  );
}`,
  },
  {
    name: 'email-sign-up',
    title: 'Email sign-up',
    about:
      'An envelope you write your address on. The stamp lands when it could arrive, the postmark when it has been sent.',
    example: `import { EmailSignUp } from '@/components/piktly/email-sign-up';

export function Example({ join }: { join: (email: string) => Promise<void> }) {
  return <EmailSignUp title="One good letter a month" text="New work from the studio." note="You can leave with one click." onJoin={join} />;
}`,
  },
  {
    name: 'pricing',
    title: 'Pricing',
    about:
      'Plans that open into each other, with a price that redraws itself while you slide the number of people.',
    example: `import { Pricing } from '@/components/piktly/pricing';

export function Example() {
  return (
    <Pricing
      plans={[
        { id: 'solo', name: 'Solo', note: 'For yourself', price: 12, features: ['Unlimited projects'] },
        { id: 'team', name: 'Team', note: 'For working together', price: 9, people: { min: 2, max: 50 }, features: ['Shared projects', 'Roles'] },
      ]}
      defaultPlan="team"
      onChoose={async (choice) => console.log(choice)}
    />
  );
}`,
  },
  {
    name: 'action-button',
    title: 'Action button',
    about: 'One button that tells the whole story: what it does, that it is working, and how it went.',
    example: `import { ActionButton } from '@/components/piktly/action-button';

export function Example({ save }: { save: () => Promise<void> }) {
  return <ActionButton onPress={save} busy="Saving" done="Saved">Save</ActionButton>;
}`,
  },
  {
    name: 'string-slider',
    title: 'String slider',
    about: 'A bead on a string. The string bends when you pull, and rings when you let go.',
    example: `import { StringSlider } from '@/components/piktly/string-slider';

export function Example() {
  return <StringSlider label="Volume" defaultValue={40} unit="%" onCommit={(value) => console.log(value)} />;
}`,
  },
  {
    name: 'flowing-number',
    title: 'Flowing number',
    about: 'A number made of one line per digit. When it changes, every digit is pulled into the next one.',
    example: `import { FlowingNumber } from '@/components/piktly/flowing-number';

export function Example({ total }: { total: number }) {
  return <FlowingNumber value={total} sign="$" decimals={2} size={56} />;
}`,
  },
  {
    name: 'tabs',
    title: 'Tabs',
    about:
      'Tabs and page are one sheet. Its edge goes up around the tab you choose, and runs to the next one like a wave that lifts every word it passes. Take the tab and carry it along, too. Without pages, it is one line under the words.',
    example: `import { Tabs } from '@/components/piktly/tabs';

export function Example() {
  return <Tabs label="Account" items={[{ id: 'profile', label: 'Profile', panel: <p>Your name</p> }, { id: 'team', label: 'Team', panel: <p>Your people</p> }]} />;
}`,
  },
  {
    name: 'voice-mode',
    title: 'Voice mode',
    about:
      'A conversation on one string. It shakes with your real voice, closes into a ring while the answer is found, and the ring speaks.',
    modules: ['voice-mode', 'use-loudness'],
    example: `import { useState } from 'react';
import { VoiceMode, useMicrophone, type VoiceState } from '@/components/piktly/voice-mode';

export function Example() {
  const [state, setState] = useState<VoiceState>('off');
  const [error, setError] = useState<string>();
  const mic = useMicrophone();
  const start = async () => {
    setState('connecting');
    try {
      await mic.start(); // a MediaStream for your voice service
      setState('listening');
    } catch (e) {
      setError((e as Error).message);
      setState('failed');
    }
  };
  const end = () => {
    mic.stop();
    setState('off');
  };
  return <VoiceMode state={state} level={mic.level} onMute={mic.mute} onStart={start} onRetry={start} onEnd={end} error={error} />;
}`,
  },
  {
    name: 'suggested-edit',
    title: 'Suggested edit',
    about:
      'One pen button that opens into the question, sends its ink through your text and folds up again. An AI edits the text in front of you. Each line that strikes a word out becomes the line the new one stands on, and you have the last word on every change.',
    example: `import { SuggestedEdit } from '@/components/piktly/suggested-edit';

export function Example() {
  return (
    <SuggestedEdit
      defaultValue="We are very happy to just see you here today."
      onChange={(text) => console.log(text)}
      suggest={async ({ ask, text, before, after, signal }) => {
        // your own route: send these to your model and return only the new words, or an async iterable of them
        const answer = await fetch('/api/edit', { method: 'POST', body: JSON.stringify({ ask, text, before, after }), signal });
        if (!answer.ok) throw new Error('That didn\u2019t work. Your text is as it was.');
        return answer.text();
      }}
    />
  );
}`,
  },
  {
    name: 'sources',
    title: 'Sources',
    about:
      'The numbers in an AI answer. Each one opens into the page it stands for, shows which words it is for, and folds back into the number.',
    example: `import { Cite, Sources } from '@/components/piktly/sources';

export function Example() {
  return (
    <Sources
      sources={[
        { id: 'sleep', title: 'How sea otters sleep', url: 'https://example.com/sleep', quote: 'Pairs were seen holding paws.' },
        { id: 'fur', title: 'Fur, not fat', url: 'https://example.com/fur', quote: 'The air in their dense fur keeps them warm.' },
      ]}
    >
      <p>Sea otters sometimes hold paws.<Cite ids="sleep" /> Their fur keeps them warm.<Cite ids="fur" /></p>
    </Sources>
  );
}`,
  },
  {
    name: 'command-menu',
    title: 'Command menu',
    about:
      'A search button that moves to the middle, grows into every command of your app, and folds back with the result in it. Finds things by a few letters, opens pages inside itself, and can let an AI answer.',
    example: `import { CommandMenu, type Command } from '@/components/piktly/command-menu';

const commands: Command[] = [
  { id: 'new', label: 'New note', icon: 'plus', group: 'Notes', words: 'create write', onSelect: () => console.log('new'), done: 'New note' },
  { id: 'move', label: 'Move to a folder', icon: 'folder', group: 'Notes', ask: 'Which folder?', items: [
    { id: 'home', label: 'Home', icon: 'folder', onSelect: () => console.log('home'), done: 'Moved to Home' },
    { id: 'work', label: 'Work', icon: 'folder', onSelect: () => console.log('work'), done: 'Moved to Work' },
  ] },
  { id: 'delete', label: 'Delete this note', icon: 'bin', danger: true, sure: 'Yes, delete it', onSelect: () => console.log('delete'), done: 'Deleted' },
];

export function Example() {
  return <CommandMenu commands={commands} />; // opens with \u2318K, or Ctrl K
}`,
  },
  {
    name: 'mentions',
    title: 'Mentions',
    about:
      'A text field in which the @ itself opens into everyone you can mean: people, agents, files. The one you choose travels into the text, and Backspace folds them back into the @.',
    example: `import { MentionField, type Mention } from '@/components/piktly/mentions';

const items: Mention[] = [
  { id: 'mia', name: 'Mia Chen', note: 'Design', group: 'People' },
  { id: 'leo', name: 'Leo Park', note: 'Engineering', group: 'People' },
  { id: 'scout', name: 'Scout', note: 'Looks things up', group: 'Agents', kind: 'agent', icon: 'search' },
  { id: 'brief', name: 'Logo brief', group: 'Files', icon: 'page' },
];

export function Example() {
  return (
    <MentionField
      items={items}
      onSend={async ({ text, mentions }) => {
        await new Promise((r) => setTimeout(r, 600)); // your request goes here
        console.log(text, mentions.map((m) => m.id));
      }}
    />
  );
}`,
  },
  {
    name: 'image-maker',
    title: 'Image being made',
    about:
      'What people see while an AI draws a picture: one line winds out of a point, shows how far it really is, sketches the preview in ink and turns into the picture. Then ask for a change, look at it large, copy or save it, and go back to an older version.',
    example: `import { ImageMaker } from '@/components/piktly/image-maker';

export function Example() {
  return (
    <ImageMaker
      prompt="A lighthouse at dusk, its lamp just lit"
      auto={false}
      make={async (prompt, { signal, from }) => {
        // Your own route. If it can tell, also call onProgress(0.4) and onPreview(url).
        const answer = await fetch('/api/image', { method: 'POST', body: JSON.stringify({ prompt, from: from?.src }), signal });
        if (!answer.ok) throw new Error('The picture didn\u2019t work out');
        return (await answer.json()).url;
      }}
    />
  );
}`,
  },
  {
    name: 'file-upload',
    title: 'File upload',
    about:
      'Files fall on a line that gives way under their weight and throws them into a list. Each one stands on its own line, coloured as far as it has really been sent. Drop, choose or paste, stop, try again, limits, folders, and plain forms.',
    example: `import { FileUpload, sendTo } from '@/components/piktly/file-upload';

export function Example() {
  return (
    <FileUpload
      accept="image/*,.pdf"
      maxSize={10_000_000}
      hint="Up to 10 MB each"
      upload={sendTo('/api/upload')} // your own route, or any (file, { signal, onProgress }) => promise
      onChange={(files) => console.log(files.map((f) => f.status))}
    />
  );
}`,
  },
  {
    name: 'usage-meter',
    title: 'Usage meter',
    about:
      'What is left of a limit is the slack in a rope: deep while there is plenty, tight when it is used up. A small button that opens into the whole story: how much, for what, when it starts again and when it will run out at this pace.',
    example: `import { UsageMeter } from '@/components/piktly/usage-meter';

export function Example() {
  return (
    <UsageMeter
      plan="Pro plan"
      more={{ label: 'Get more', onClick: () => console.log('more') }}
      limits={[
        {
          id: 'month',
          label: 'This month',
          used: 1_240_000, // null while you are still asking your server
          limit: 3_000_000,
          unit: 'tokens',
          parts: [
            { label: 'Chats', used: 720_000 },
            { label: 'Code', used: 390_000 },
            { label: 'Pictures', used: 130_000 },
          ],
          // startsAt and resetsAt add the time that is left, and a guess of when it runs out
        },
      ]}
    />
  );
}`,
  },
  {
    name: 'notifications',
    title: 'Notifications',
    about:
      'A bell that all news comes out of and goes back into. It rings and opens into the note itself, a line shows how long it stays, and what you missed waits in the bell. Call notify() from anywhere: news, undo, trouble, and work that is still going on.',
    example: `import { Notifications, notify } from '@/components/piktly/notifications';

export function Example() {
  return (
    <header style={{ display: 'flex', justifyContent: 'space-between' }}>
      <button type="button" onClick={() => notify.done('3 files deleted', { action: { label: 'Undo', onClick: () => console.log('undo') } })}>
        Delete
      </button>
      <Notifications />
    </header>
  );
}

// notify({ title: 'Mia answered you', text: 'Looks good to me', href: '/chats/mia' })
// notify.trouble('Your card was declined')
// notify.during(save(), { busy: 'Saving', done: 'Saved', failed: 'That didn’t work' })`,
  },
  {
    name: 'dialog',
    title: 'Dialog',
    about:
      'A dialog that is its own button: the button grows into it, its words become the title, its icon becomes the cross, and it folds back into the place that was kept for it. Waits for your code, says what went wrong, and never throws away what somebody typed without asking.',
    example: `import { Dialog, DialogField } from '@/components/piktly/dialog';

export function Example() {
  return (
    <Dialog
      label="Rename"
      icon="pencil"
      title="Rename project"
      confirm="Rename"
      done="Renamed"
      onConfirm={async (data) => {
        await new Promise((ready) => setTimeout(ready, 800)); // your own request
        console.log(data.get('name'));
      }}
    >
      <DialogField label="Name" name="name" defaultValue="Otter Studio" required />
    </Dialog>
  );
}`,
  },
  {
    name: 'tooltip',
    title: 'Tooltip',
    about:
      'Words about a thing. They come out of it on a stem, and when you go on to the next thing the same drop swings over and its words are written again. With keys, a second sentence, and a name for buttons that are only an icon.',
    example: `import { Tooltip } from '@/components/piktly/tooltip';

export function Example() {
  return (
    <Tooltip text="Rename" keys="⌘ R">
      <button type="button">Edit</button>
    </Tooltip>
  );
}

// text="Copied" while it is shown: the new words are written over the old
// more="Anyone you invite can see it." adds a sentence
// side="right" puts it there if there is room`,
  },
  {
    name: 'switch',
    title: 'Switch',
    about:
      'A switch whose knob is a drop. It leans to where it would go, can be pressed or pulled over, and lets its colour out over the track. When saving takes a moment, the colour waits until it is true, and when it fails it goes back and says why.',
    example: `import { Switch } from '@/components/piktly/switch';

export function Example() {
  return <Switch label="Weekly summary" text={{ on: 'You get an email every Monday', off: 'You get no email' }} />;
}

// checked and onChange={setOn} when you keep the state yourself
// onChange={async (on) => { await save(on); }} waits; throw an Error to take it back and show its message
// icons={{ on: 'moon', off: 'sun' }} side="start" size={40} name="weekly" disabled`,
  },
  {
    name: 'date-picker',
    title: 'Date picker',
    about:
      'Picks a day or a range. The button opens into one long roll of weeks, and the pen draws one line around the days, over the ends of the weeks. Type “friday” or “in 3 weeks” and it goes there, pull an end to another day, or go out to months and years.',
    example: `import { DatePicker } from '@/components/piktly/date-picker';

export function Example() {
  return <DatePicker label="Due date" />;
}

// value="2026-12-24" and onChange={setDay} when you keep the date yourself
// import { DateRangePicker } from the same file: value={{ from: '2026-12-24', to: '2027-01-02' }}
// min, max and closed={(day) => taken.includes(day)} for days that can't be chosen
// locale="de-DE" changes the names, the order, the first day of the week and what you can type`,
  },
  {
    name: 'search',
    title: 'Search',
    about:
      'A search field with a real magnifying glass. It leaves the field, slides over the results and lies on the word it found, which is larger under it. It looks around while your server is busy, and shakes its head when there is nothing.',
    example: `import { Search } from '@/components/piktly/search';

const pages = [
  { id: 'start', title: 'Getting started', text: 'Install the package and add your first icon.', kind: 'Guide', href: '/docs/start' },
  { id: 'sizes', title: 'Sizes', text: 'Which size to use next to which text.', kind: 'Guide', href: '/docs/sizes' },
];

export function Example() {
  return <Search items={pages} />;
}

// find={async (query, signal) => (await fetch('/api/search?q=' + encodeURIComponent(query), { signal })).json()} asks your server
// compact shows only the glass until it is pressed, onSelect={(item) => ...} opens it your way
// suggest={['icons', 'sizes']} remember="my-site" all={(query) => '/search?q=' + query}`,
  },
  {
    name: 'select',
    title: 'Select',
    about:
      'The field is a window onto the list, one row high. It opens around the word that is chosen, which stays exactly where it is, and closes in on the next one. Long lists can be typed into. With more than one choice, each word goes from its row up to the line, and back again.',
    example: `import { Select } from '@/components/piktly/select';

export function Example() {
  return <Select label="Language" options={['Deutsch', 'English', 'Français']} defaultValue="English" />;
}

// value="English" and onChange={setLanguage} when you keep the choice yourself
// options={[{ value: 'pro', label: 'Pro', hint: 'As many as you like', group: 'Plans', disabled: false }]}
// filter adds a field to type in, for long lists. full, invalid, name="language" and required for forms
// import { MultiSelect } from the same file: value={['Monday']}, and most={3} to choose no more than three`,
  },
  {
    name: 'one-time-code',
    title: 'One-time code',
    about:
      'Every place is a line lying down, and a digit is that same line, pulled up. A wrong code lies down again. When it is right, all the lines run together into one tick. A whole message can be pasted, and phones fill it in by themselves.',
    example: `import { OneTimeCode } from '@/components/piktly/one-time-code';

export function Example() {
  return <OneTimeCode hint="It is in your mail" onComplete={async (code) => { await new Promise((r) => setTimeout(r, 900)); if (code !== '482913') throw new Error('That code isn’t right'); }} />;
}

// onComplete={async (code, signal) => ...}: the tick comes only when your promise has resolved.
// Throw an Error if the code is wrong: its message is shown. Always check the code on your server
// onResend={sendAnother} and wait={30} for "Send a new code". length={4}, letters, name="code" for forms`,
  },
  {
    name: 'reorder-list',
    title: 'Reorder list',
    about:
      'The lines between the rows are strings. The row that you carry plucks every one that it passes, and the others make room. With the mouse, a finger or the keyboard.',
    example: `import { useState } from 'react';
import { ReorderList } from '@/components/piktly/reorder-list';

export function Example() {
  const [items, setItems] = useState([{ id: 'room', label: 'Book the room' }, { id: 'band', label: 'Call the band' }, { id: 'mail', label: 'Send the invitations' }]);
  return <ReorderList label="Things to do" numbered items={items} onReorder={setItems} />;
}

// Return a promise from onReorder to save it: when it fails, the rows go back`,
  },
  {
    name: 'checklist',
    title: 'Checklist',
    about:
      'Cross things out, as on paper. Pull the line out of the box and through the words, and it stays the way you drew it. Or press, and it draws itself. When nothing is left, the pen goes once around the number. With a single checkbox too.',
    example: `import { useState } from 'react';
import { Checkbox, Checklist, type ChecklistItem } from '@/components/piktly/checklist';

export function Example() {
  const [items, setItems] = useState<ChecklistItem[]>([{ id: 'a', label: 'Water the plants' }, { id: 'b', label: 'Unlock the door', done: true }]);
  return (
    <div>
      <Checklist title="Before we open" sink items={items} onChange={(id, done, next) => setItems(next)} />
      <Checkbox label="Tell me when a guest arrives" name="tell" />
    </div>
  );
}`,
  },
  {
    name: 'choice',
    title: 'Choice',
    about:
      'One out of several. There is only one dot, because only one can be chosen: it is thrown from ring to ring and pulls a line behind it. As cards, or only the rings.',
    example: `import { Choice } from '@/components/piktly/choice';

export function Example() {
  return <Choice label="Delivery" defaultValue="post" options={[{ value: 'post', label: 'By post', note: 'In three to five days', end: 'Free' }, { value: 'fast', label: 'Tomorrow', end: '$9' }]} />;
}`,
  },
  {
    name: 'number-stepper',
    title: 'Number stepper',
    about:
      'A number between two buttons. Press, hold to go faster, pull it sideways, or type. The digits are redrawn, and at the end the line of the button lies down.',
    example: `import { NumberStepper } from '@/components/piktly/number-stepper';

export function Example() {
  return <NumberStepper label="Guests" min={1} max={12} defaultValue={2} unit={(n) => (n === 1 ? 'guest' : 'guests')} />;
}`,
  },
  {
    name: 'password',
    title: 'Password',
    about:
      'The line under the field is a rope. It hangs loose while the password is easy to guess, and is pulled tight as it gets strong. Shows and hides it, checks your rules, and warns of caps lock.',
    example: `import { PasswordField } from '@/components/piktly/password';

export function Example() {
  return <PasswordField label="New password" fresh name="password" rules={[{ text: 'At least 10 characters', test: (v) => v.length >= 10 }]} />;
}

// Without fresh it is for signing in. How strong it is, is an estimate: check your rules on the server too`,
  },
  {
    name: 'tag-input',
    title: 'Tag input',
    about:
      'Type a word and press Enter: a line is drawn round it and it is a tag, right where it was. Takes a pasted list, suggests words, and turns the last tag back into a word.',
    example: `import { TagInput } from '@/components/piktly/tag-input';

export function Example() {
  return <TagInput label="Topics" defaultValue={['Design']} placeholder="Add a topic" suggestions={['Motion', 'Colour', 'Print']} max={8} />;
}`,
  },
  {
    name: 'rating',
    title: 'Rating',
    about:
      'Stars that fill with ink, which runs from one into the next. Whole or half stars, one word for each, or only the result with the number of ratings.',
    example: `import { Rating } from '@/components/piktly/rating';

export function Example() {
  return (
    <div>
      <Rating label="How was your stay?" says={['Bad', 'Poor', 'Fine', 'Good', 'Great']} />
      <Rating label="Reviews" value={4.3} readOnly count={1204} size={20} />
    </div>
  );
}`,
  },
  {
    name: 'edit-in-place',
    title: 'Edit in place',
    about:
      'Words that can be changed where they are. They lie on a line, and it becomes the line you write on: nothing else moves. Saves with a promise, and never loses what was typed.',
    example: `import { EditInPlace } from '@/components/piktly/edit-in-place';

export function Example({ save }: { save?: (name: string) => Promise<void> }) {
  return <EditInPlace as="h2" label="the name" defaultValue="Summer catalogue" onSave={save} />;
}`,
  },
  {
    name: 'people',
    title: 'People',
    about:
      'Overlapping circles that are the list: press them, and each one goes to its own line, and back into the stack. With names, notes, who is here, inviting and removing.',
    example: `import { useState } from 'react';
import { People } from '@/components/piktly/people';

export function Example() {
  const [people, setPeople] = useState([{ id: 'a', name: 'Mara Lind', note: 'Design', here: true }, { id: 'b', name: 'Aldo Ferri', note: 'Print' }, { id: 'c', name: 'Zoe Park' }]);
  return <People people={people} max={4} onRemove={(id) => setPeople(people.filter((p) => p.id !== id))} />;
}

// Give src for pictures. Without it there are initials`,
  },
  {
    name: 'sheet',
    title: 'Sheet',
    about:
      'A button that grows into a sheet at the bottom of the screen. It follows the finger, stands at the heights you choose, and its line bends to the way it will go when you let go.',
    example: `import { Sheet } from '@/components/piktly/sheet';

export function Example() {
  return (
    <Sheet label="Filters" title="What are you looking for?" snaps={[0.5, 0.9]} foot={(close) => <button className="pkm-pill" data-strong onClick={close}>Show rooms</button>}>
      <p>Anything can be in here.</p>
    </Sheet>
  );
}`,
  },
  {
    name: 'empty-state',
    title: 'Empty state',
    about:
      'What is there when there is nothing yet: a cat in a box, drawn with one line. It follows your hand and falls asleep when you are gone. With the first thing in the list it makes room, and the list comes out of the point.',
    example: `'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/piktly/empty-state';

export function Example() {
  const [letters, setLetters] = useState<string[]>([]);

  return (
    <EmptyState
      empty={!letters.length}
      title="Nothing in here but the cat"
      text="Letters that you keep will be here."
      action={
        <button type="button" className="pkm-pill" data-strong onClick={() => setLetters(['Aunt Vera, on the pears'])}>
          Keep a letter
        </button>
      }
    >
      <ul>
        {letters.map((letter) => (
          <li key={letter}>{letter}</li>
        ))}
      </ul>
    </EmptyState>
  );
}`,
  },
  {
    name: 'try-again',
    title: 'Try again',
    about:
      'For when something has gone wrong. The plug is out, and the cable has written a word about it. Press, or put the plug in yourself. If it works the light comes on, and if it does not the plug falls out and says why.',
    example: `'use client';

import { TryAgain } from '@/components/piktly/try-again';
import { load } from '@/lib/letters'; // yours

export function Example() {
  return <TryAgain word="oops" onTry={load} />;
}`,
  },
  {
    name: 'table',
    title: 'Table',
    about:
      'The lines between the rows are the chart. Sort by an amount, and the line under every row is inked as far as its number goes, while the rows are carried to their new places. Press a box and pull down to choose several. The head becomes what you can do with them.',
    example: `import { useState } from 'react';
import { Table } from '@/components/piktly/table';

export function Example() {
  const [rows, setRows] = useState([{ id: 'a', name: 'Mara Lind', city: 'Oslo', seats: 4 }, { id: 'b', name: 'Aldo Ferri', city: 'Turin', seats: 12 }]);
  return (
    <Table label="Guests" rows={rows} defaultSort={{ by: 'seats', down: true }} columns={[{ id: 'name', label: 'Name' }, { id: 'city', label: 'City' }, { id: 'seats', label: 'Seats', end: true, amount: true }]}
      actions={(ids, clear) => <button className="pkm-pill" data-small data-quiet onClick={() => { setRows(rows.filter((r) => !ids.includes(r.id))); clear(); }}>Remove</button>} />
  );
}`,
  },
  {
    name: 'line-chart',
    title: 'Line chart',
    about:
      'One line that bends into the next week, month or year, with a bead that never leaves it. Move over it, use the arrow keys, or open the same numbers as a table.',
    example: `import { LineChart } from '@/components/piktly/line-chart';

export function Example() {
  const week = [['Mon', 820], ['Tue', 932], ['Wed', 901], ['Thu', 1290]] as const; const last = [700, 810, 890, 940];
  return <LineChart label="Sales" sign="$" ranges={[{ id: 'week', label: 'Week', points: week.map(([label, value], i) => ({ label, value, before: last[i] })) }]} />;
}

// before is optional: the same moment one period earlier, drawn quietly behind`,
  },
  {
    name: 'code-block',
    title: 'Code block',
    about:
      'Tabs of code where only what is different changes: every word that both have walks to its new place. For install commands, or before and after. Copies, numbers lines and points at them.',
    example: `import { CodeBlock } from '@/components/piktly/code-block';

export function Example() {
  return <CodeBlock label="Install" files={[{ name: 'npm', lang: 'sh', code: 'npm install motion' }, { name: 'pnpm', lang: 'sh', code: 'pnpm add motion' }]} />;
}`,
  },
  {
    name: 'answer-feedback',
    title: 'Answer feedback',
    about:
      'Two thumbs under an answer. Press one and it takes the other one in, and the question why grows out of it. Folds back into a thank you.',
    example: `import { AnswerFeedback } from '@/components/piktly/answer-feedback';

export function Example({ send }: { send?: (x: { good: boolean; reasons: string[]; text: string }) => Promise<void> }) {
  return <AnswerFeedback onVote={(good) => console.log(good)} onSend={(x) => send?.(x)} />;
}`,
  },
  {
    name: 'carousel',
    title: 'Carousel',
    about:
      'Things next to each other to swipe through, with the scrolling of the browser. The thread below runs with your finger: it reaches for the next dot before it lets go of the last.',
    example: `import { Carousel } from '@/components/piktly/carousel';

export function Example() {
  return (
    <Carousel label="Rooms" slide="85%">
      <div>The yellow room</div>
      <div>The garden room</div>
      <div>The attic</div>
    </Carousel>
  );
}`,
  },
  {
    name: 'compare-plans',
    title: 'Compare plans',
    about:
      'Every plan is a thread, and there is a knot in it for everything it has. Press what you need, and the threads that do not have it let go. What all of them have is said once, at the top.',
    example: `import { ComparePlans } from '@/components/piktly/compare-plans';

export function Example() {
  return (
    <ComparePlans
      title="How much do you wear out"
      plans={[
        { name: 'Now and then', price: 0, per: 'a month' },
        { name: 'Wardrobe', price: 9, per: 'a month' },
        { name: 'Household', price: 24, per: 'a month' },
      ]}
      rows={[
        { label: 'Free post both ways', values: [true, true, true] },
        { label: 'Pieces a month', values: [1, 3, 10] },
        { label: 'Socks', values: [false, true, true] },
        { label: 'Everyone at home', values: [false, false, true] },
      ]}
      action={(plan) => (
        <a className="pkm-pill" data-strong href="/start">
          Take {plan.name}
        </a>
      )}
    />
  );
}`,
  },
  {
    name: 'contact',
    title: 'Contact',
    about:
      'A letter to you, on ruled paper. When it is sent it folds itself into a plane, with the words on its wings, and flies for as long as the sending takes. If that fails, it comes back with everything on it.',
    example: `'use client';

import { Contact } from '@/components/piktly/contact';
import { send } from '@/lib/letters'; // yours

export function Example() {
  return (
    <Contact
      title="Tell us where the hole is"
      topics={['Something to mend', 'An order', 'Something else']}
      ways={[{ label: 'By email', text: 'nora@example.com', href: 'mailto:nora@example.com' }]}
      onSend={send}
    />
  );
}`,
  },
  {
    name: 'questions',
    title: 'Questions',
    about:
      'Every question mark is a thread. Press a question, and its point runs through the answer, pulls the thread out of the question mark, and becomes the full stop. The last question is empty: people write their own, the question mark goes along with their words, and what is like it stays lit. Answer it from your help pages, an assistant or a person. Every answer is in the page for search engines.',
    example: `import { Questions } from '@/components/piktly/questions';

export function Example() {
  return (
    <Questions
      items={[{ q: 'Can I change it later?', a: 'Yes, at any time.' }, { q: 'How long does it take?', a: 'Three to five days.' }]}
      onAsk={async (question) => {
        // Ask your help pages, an assistant or a person here.
        await new Promise((r) => setTimeout(r, 1200));
        return \`We have your question: \${question} Somebody will write to you.\`;
      }}
    />
  );
}`,
  },
  {
    name: 'navigation-bar',
    title: 'Navigation bar',
    about:
      'The line under the words is your page: a point rolls along it as you read, and you can pull it to go somewhere else. The bar draws itself in while you read down and opens when you need it. Open a menu, and the same line runs down and under every link. On a phone the point sits on the button and goes along the list.',
    example: `import { NavigationBar } from '@/components/piktly/navigation-bar';

export function Example() {
  return (
    <NavigationBar logo={<a href="/">Acme</a>} actions={<a className="pkm-pill" data-strong href="/start">Start</a>}
      items={[{ label: 'Home', href: '/', here: true }, { label: 'Products', menu: [{ label: 'Paper', href: '/paper', note: 'Matt and gloss', icon: 'page' }, { label: 'Pens', href: '/pens', icon: 'pencil' }] }, { label: 'Prices', href: '/prices' }]} />
  );
}

// Links that point to a place on the same page (href="#prices") are followed as you read. For pages of their own, say which one it is with \`here\`.`,
  },
  {
    name: 'audio-player',
    title: 'Audio player',
    about:
      'A recording as one line on a string. The point runs out of the button and along the wave: pull the line anywhere, and it goes on from there. Speed and volume are on the same line, chapters show their own piece of it, and a file that is lost breaks it. With the lock screen of a phone, the keyboard, and one sound at a time.',
    example: `import { AudioPlayer } from '@/components/piktly/audio-player';

export function Example() {
  return (
    <AudioPlayer
      src="/two-owls.mp3"
      title="Two owls, one of them late"
      by="Episode 12"
      duration={62}
      peaks={[0.2, 0.3, 0.8, 0.4, 0.9, 0.3, 0.1, 0.1, 0.5, 0.6]} // or await peaksOf(src)
      chapters={[{ at: 0, name: 'Walking in' }, { at: 12, name: 'An owl asks' }]}
    />
  );
}`,
  },
  {
    name: 'tree-rings',
    title: 'Tree rings',
    about:
      'A tree, cut through and drawn with one pen. Every ring is as wide as there is in it, the large ones have a knot, and the bark is where the tree ended then: go back through the years, and it gets younger. One line can go from the ring to the words that belong to it.',
    example: `import { useState } from 'react';
import { TreeRings } from '@/components/piktly/tree-rings';

const years = [3, 4, 2, 5, 7, 6, 3, 1, 2, 4];

export function Example() {
  const [year, setYear] = useState(years.length - 1);
  return (
    <TreeRings
      label="Year"
      rings={years.map((size, i) => ({ id: String(i), size, big: i === 4 }))}
      value={year}
      onChange={setYear}
      name={(i) => String(2016 + i)}
    />
  );
}`,
  },
  {
    name: 'portrait',
    title: 'Portrait',
    about:
      'Somebody, drawn with a pen, for whoever has no photo. Hair and clothes come from the name and stay the same, or you choose them. They look after your hand, blink when they look elsewhere, and can speak.',
    example: `import { Portrait } from '@/components/piktly/portrait';

export function Example() {
  return (
    <>
      <Portrait name="Mara Lindt" />
      <Portrait name="Theo Okafor" look={{ hair: 'curls', glasses: true, cloth: 'lines' }} talking />
    </>
  );
}`,
  },
  {
    name: 'signature',
    title: 'Signature',
    about:
      'A name, signed with one pen. The line that you sign on is the ink: it is pulled through the pen and becomes the name, and when the name changes, it goes into the new one.',
    example: `import { useState } from 'react';
import { Signature } from '@/components/piktly/signature';

export function Example() {
  const [signed, setSigned] = useState(false);
  return (
    <button type="button" aria-pressed={signed} onClick={() => setSigned(!signed)} style={{ width: 280 }}>
      <Signature name="Mara Lindt" signed={signed} label="Signed by {name}" />
    </button>
  );
}`,
  },
  {
    name: 'book',
    title: 'Book',
    about:
      'A book. Take a page anywhere at its edge and turn it: the paper bends where you hold it, and you see what is on its back. Two pages side by side where there is room, one on a phone. Arrow keys turn it too.',
    example: `import { Book } from '@/components/piktly/book';

const pages = ['The Slow Ferry', '', 'The ferry has been late for as long as anybody can remember.', 'Nobody has ever minded.'];

export function Example() {
  return (
    <Book
      label="The Slow Ferry"
      pages={pages.map((text, i) => (
        <p key={i} style={{ padding: '12%' }}>
          {text}
        </p>
      ))}
    />
  );
}`,
  },
  {
    name: 'bookshelf',
    title: 'Bookshelf',
    about:
      'Books on a shelf, each as thick as it is long, with marbled paper on the covers. Take one out, and it turns its front to you while the others move up. A ribbon hangs out of the one you have begun.',
    example: `import { Bookshelf } from '@/components/piktly/bookshelf';

export function Example() {
  return (
    <Bookshelf
      label="Our books"
      defaultOpen={0}
      books={[
        { title: 'The Slow Ferry', by: 'Duarte', long: 212, text: 'Eleven people and a goat wait for a boat.', action: <a href="/ferry">Read it</a>, begun: true },
        { title: 'Small Repairs', by: 'Lindqvist', long: 96, text: 'Essays about glue and string.' },
        { title: 'Salt', by: 'Haddad', long: 120, text: 'It is in everything, and she counts.' },
      ]}
    />
  );
}`,
  },
  {
    name: 'ribbon',
    title: 'Ribbon',
    about:
      'The ribbon of a book instead of a progress bar. It hangs into the page as far as you have read, swings when you scroll, and says how long is left. Press it, and it unrolls the table of contents.',
    example: `import { useRef } from 'react';
import { Ribbon } from '@/components/piktly/ribbon';

export function Example() {
  const text = useRef<HTMLDivElement>(null);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 28px', gap: 40 }}>
      <div ref={text}>
        <h2 id="water">First, the water</h2>
        <p>It has to be thicker than water.</p>
      </div>
      <Ribbon of={text} minutes={6} stops={[{ id: 'water', label: 'First, the water' }]} />
    </div>
  );
}`,
  },
  {
    name: 'marker',
    title: 'Marker',
    about:
      'A pen for marking what matters in a text. Choose some words, and it goes over them line by line, as a hand does. Press a mark to write a note to it, or to rub it out: then the pen goes back.',
    example: `import { Marker, type Mark } from '@/components/piktly/marker';

export function Example({ marks, save }: { marks: Mark[]; save: (marks: Mark[]) => void }) {
  return (
    <Marker value={marks} onChange={save}>
      <p>The ink falls from a brush, and it does not mix. Choose some words here, and mark them.</p>
    </Marker>
  );
}`,
  },
  {
    name: 'tear-off',
    title: 'Tear-off calendar',
    about:
      'A pad of days on the wall. Pull the leaf down: it gives a little, tears from the side that you hold, and falls into its place under the pad. Nothing is lost: press a small leaf, and it flies back up.',
    example: `import { TearOff } from '@/components/piktly/tear-off';

export function Example() {
  return (
    <TearOff
      label="Evenings"
      days={[
        { date: '2027-01-14', title: 'Ines Duarte reads', text: '19:30' },
        { date: '2027-01-23', title: 'Marble your own paper', text: '10:00' },
      ]}
    />
  );
}`,
  },
  {
    name: 'picture-line',
    title: 'Pictures on a line',
    about:
      'Pictures on a string, with pegs. They swing when the page goes by. Take one down, and it comes to you while the string springs up without it. Then it is hung back in its place.',
    example: `import { PictureLine } from '@/components/piktly/picture-line';

export function Example() {
  return (
    <PictureLine
      label="Prints"
      pictures={[
        { src: '/ferry.jpg', alt: 'A small ferry', title: 'The nine o’clock ferry', text: 'Lino, four inks', ratio: 1.3 },
        { src: '/rain.jpg', alt: 'A house in the rain', title: 'Under the roof', text: 'Lino, five inks', ratio: 0.8 },
      ]}
    />
  );
}`,
  },
  {
    name: 'cookie-notice',
    title: 'Cookie notice',
    about:
      'Asks about cookies, with a biscuit. What people say yes to jumps into it as a piece of chocolate, and out again when they say no. Afterwards it is a small biscuit in the corner, to change your mind with. No is as easy as yes.',
    example: `import { CookieNotice } from '@/components/piktly/cookie-notice';

export function Example({ said, keep }: { said: string[] | null; keep: (kinds: string[]) => void }) {
  return (
    <CookieNotice
      value={said}
      onChange={keep}
      kinds={[
        { id: 'needed', label: 'What keeps the page working', needed: true },
        { id: 'count', label: 'Counting', text: 'How many people read a page, not who' },
      ]}
      more={<a href="/privacy">All of it, in long</a>}
    />
  );
}`,
  },
  {
    name: 'one-line',
    title: 'One line',
    about:
      'Pictures drawn with one line, from the first to the last. The pen can be sent to any of them, or pulled by hand. Take from the pictures that are here, or give it paths of your own.',
    example: `import { OneLine } from '@/components/piktly/one-line';

export function Example() {
  return <OneLine pictures={['cup', 'pencil', 'letter', 'van', 'house']} defaultAt={5} />;
}`,
  },
  {
    name: 'paper-plane',
    title: 'Paper plane',
    about:
      'A sheet of paper that folds itself into a plane, with everything that is written on it, and flies for as long as something takes. It leaves when that went well. When it did not, it comes back and opens again.',
    example: `'use client';

import { useState } from 'react';
import { PaperPlane, type PaperPlaneProps } from '@/components/piktly/paper-plane';
import { send } from '@/lib/letters'; // yours

export function Example() {
  const [state, setState] = useState<PaperPlaneProps['state']>('here');

  const go = async () => {
    setState('away');
    try {
      await send();
      setState('sent');
    } catch {
      setState('here');
    }
  };

  return (
    <PaperPlane state={state} after={<p>It is on its way.</p>}>
      <div style={{ padding: 32 }}>
        <p>Dear Nora, there is a hole in it again.</p>
        <button type="button" className="pkm-pill" data-strong onClick={go}>
          Send
        </button>
      </div>
    </PaperPlane>
  );
}`,
  },
  {
    name: 'maze',
    title: 'Maze',
    about:
      'A maze whose walls are a number, and a point that you pull through it. The corridors lead to real links, so nobody has to play. The keys work too: an arrow goes on to the next corner.',
    example: `import { Maze } from '@/components/piktly/maze';

export function Example() {
  return (
    <Maze
      text="404"
      exits={[
        { label: 'Home', href: '/' },
        { label: 'Prices', href: '/prices' },
        { label: 'Contact', href: '/contact' },
      ]}
    />
  );
}`,
  },
  {
    name: 'opening',
    title: 'Opening words',
    about:
      'The large words at the top of a page, with a line of text and buttons. The full stop is a point, and what comes next can begin with it: hand it to the sea, the town, the map or the wood, and the picture grows out of it.',
    example: `import { useRef } from 'react';
import { OpenSea } from '@/components/piktly/open-sea';
import { Opening } from '@/components/piktly/opening';

export function Example() {
  const stop = useRef<HTMLElement>(null);
  return (
    <OpenSea from={stop}>
      <Opening title="It ends in a point" text="And the point falls into the water." stop={stop}>
        <button type="button" className="pkm-pill" data-strong>
          Begin
        </button>
      </Opening>
    </OpenSea>
  );
}`,
  },
  {
    name: 'section-title',
    title: 'Section title',
    about:
      'What a part of a page is called, and one line about it. All the titles of a page share one point. It is the full stop of the one you are reading, and when you read on, it jumps off the last word and lands at the end of the next.',
    example: `import { SectionTitle } from '@/components/piktly/section-title';

export function Example() {
  return (
    <>
      <SectionTitle title="What happens while you sleep" text="Four things, always in this order." />
      {/* what you show about it, and then the next part of the page */}
      <SectionTitle title="What you find in the morning" text="Bread, and a clean kitchen." />
    </>
  );
}`,
  },
  {
    name: 'horizon',
    title: 'Horizon',
    about:
      'A background: sky, hills, a sun and water, made only of lines and computed while you look at it. It is drawn out of one point, the water answers to the hand, the sun goes down as the page is scrolled, and at night it is a moon with stars. Rests when nobody sees it.',
    example: `import { Horizon } from '@/components/piktly/horizon';

export function Example() {
  return (
    <Horizon level={0.6}>
      <div style={{ height: 480, padding: 40 }}>Your words stand in the sky.</div>
    </Horizon>
  );
}`,
  },
  {
    name: 'meadow',
    title: 'Meadow',
    about:
      'A background: a hill of grass and flowers, drawn blade by blade and computed while you look at it. It grows out of one seed, the wind goes through it, the grass leans away from the hand, and at night the flowers close and let their lights fly. Rests when nobody sees it.',
    example: `import { Meadow } from '@/components/piktly/meadow';

export function Example() {
  return (
    <Meadow level={0.5}>
      <div style={{ height: 480, padding: 40 }}>Your words stand in the air.</div>
    </Meadow>
  );
}`,
  },
  {
    name: 'flock',
    title: 'Flock',
    about:
      'A background: hundreds of birds over a few wires, drawn in one colour and computed while you look. They come out of one point, turn in the sky as if they were one, part before a hand and come down to rest, and a wire swings when somebody lands on it. They can sit on the edge of your card and fly around your heading.',
    example: `import { useRef } from 'react';
import { Flock, type FlockHandle } from '@/components/piktly/flock';

export function Example() {
  const card = useRef<HTMLDivElement>(null);
  const sky = useRef<FlockHandle>(null);
  return (
    <Flock ref={sky} perch={card}>
      <section style={{ minHeight: '90svh', display: 'grid', placeItems: 'center' }}>
        <div ref={card} style={{ padding: 32, borderRadius: 24, background: 'Canvas' }}>
          <button onClick={() => sky.current?.startle()}>Clap your hands</button>
        </div>
      </section>
    </Flock>
  );
}`,
  },
  {
    name: 'contours',
    title: 'Contours',
    about:
      'A background: a map in pen lines that stands up and becomes hills. They rise under the hand, and where you press. One point walks from summit to summit, goes round what is steep, and leaves a dotted line. It can be the full stop of your title.',
    example: `import { useRef, useState } from 'react';
import { Contours } from '@/components/piktly/contours';

export function Example() {
  const title = useRef<HTMLDivElement>(null);
  const [flat, setFlat] = useState(false);
  return (
    <Contours tilt={flat ? 0 : 1} around={[title]}>
      <section style={{ minHeight: '90svh', display: 'grid', justifyItems: 'center', alignContent: 'start', paddingTop: '15svh' }}>
        <div ref={title}>
          <h1>See the whole way</h1>
          <button onClick={() => setFlat(!flat)}>{flat ? 'Stand it up' : 'From above'}</button>
        </div>
      </section>
    </Contours>
  );
}`,
  },
  {
    name: 'rooftops',
    title: 'Rooftops',
    about:
      'A background: a town in pen lines that grows out of one light. The light goes from window to window until people are at home, chimneys smoke, the clock on the tower shows the time, and a cat walks over the roofs and comes where you press. The light can be the full stop of your title. Say how many are at home, and change it when you like. In dark mode it is night.',
    example: `import { useRef } from 'react';
import { Rooftops } from '@/components/piktly/rooftops';

export function Example() {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLDivElement>(null);
  return (
    <Rooftops from={stop} around={[words]} lights={0.34}>
      <div ref={words} style={{ minHeight: '90vh', paddingTop: '16vh', textAlign: 'center' }}>
        <h1>Somebody is already up<i ref={stop} style={{ display: 'inline-block', width: 8, height: 8 }} /></h1>
      </div>
    </Rooftops>
  );
}
`,
  },
  {
    name: 'open-sea',
    title: 'Open sea',
    about:
      'A background: water in pen lines, computed while you look. Every line is a row of waves that rises and falls. It answers the hand, rings go out where you press, and a small boat rides on it and sails there. The boat can be the full stop of your title. Say how rough it is, and change it when you like.',
    example: `import { useRef, useState } from 'react';
import { OpenSea } from '@/components/piktly/open-sea';

export function Example() {
  const title = useRef<HTMLDivElement>(null);
  const [rough, setRough] = useState(0.4);
  return (
    <OpenSea rough={rough} around={[title]}>
      <section style={{ minHeight: '90svh', display: 'grid', justifyItems: 'center', alignContent: 'start', paddingTop: '15svh' }}>
        <div ref={title}>
          <h1>Out on the water</h1>
          <button onClick={() => setRough(rough > 0.5 ? 0.1 : 0.9)}>{rough > 0.5 ? 'Calm it down' : 'More wind'}</button>
        </div>
      </section>
    </OpenSea>
  );
}`,
  },
  {
    name: 'night-sky',
    title: 'Night sky',
    about:
      'A background: the sky of an old star atlas, in pen lines. It turns around one point of your page, and when it turns every star draws its arc. A wandering star joins others into pictures, by itself and under the hand. Press for a shooting star.',
    example: `import { useRef } from 'react';
import { NightSky, type NightSkyHandle } from '@/components/piktly/night-sky';

export function Example() {
  const title = useRef<HTMLHeadingElement>(null);
  const sky = useRef<NightSkyHandle>(null);
  return (
    <NightSky ref={sky} around={[title]} pole={{ x: 0.5, y: 0.6 }}>
      <section style={{ minHeight: '90svh', display: 'grid', placeItems: 'center', alignContent: 'center' }}>
        <h1 ref={title}>Look up</h1>
        <button onClick={() => sky.current?.turn(40)}>Three hours later</button>
      </section>
    </NightSky>
  );
}`,
  },
  {
    name: 'rain',
    title: 'Rain',
    about:
      'A background: rain on still water, in pen lines. Every drop lands where it falls, its ring goes out from there, and rings add up where they meet. An umbrella opens over the hand, drops land on the edge of your card, and a point of your page can fall into the water and come back.',
    example: `import { useRef } from 'react';
import { Rain, type RainHandle } from '@/components/piktly/rain';

export function Example() {
  const card = useRef<HTMLDivElement>(null);
  const water = useRef<RainHandle>(null);
  return (
    <Rain ref={water} roofs={[card]} level={0.6}>
      <section style={{ minHeight: '90svh', display: 'grid', placeItems: 'center' }}>
        <div ref={card} style={{ padding: 32, borderRadius: 24, background: 'Canvas' }}>
          <button onClick={(e) => water.current?.ring({ x: e.clientX }, 1.5, true)}>Throw a stone</button>
        </div>
      </section>
    </Rain>
  );
}`,
  },
  {
    name: 'forest',
    title: 'Forest',
    about:
      'A background: a wood in pen lines that grows around one firefly. Wind goes through it from tree to tree, fireflies fall into step by themselves and come to your hand, and an owl looks after you. They can also sit around something that plays, and shine with its sound. The first firefly can be the full stop of your title.',
    example: `import { Forest } from '@/components/piktly/forest';

export function Example() {
  return (
    <Forest wind={0.5} fireflies={0.8}>
      <div style={{ height: '100vh' }} />
    </Forest>
  );
}`,
  },
  {
    name: 'sand',
    title: 'Sand',
    about:
      'A background: a bed of raked sand with real light on it. Your words are the stones in it: one point falls into the sand and rakes around them. The hand rakes too, and what it does is put in order again. Press, and a stone falls. It can lie under a whole page.',
    example: `import { Sand } from '@/components/piktly/sand';

export function Example() {
  return (
    <Sand day={0.3}>
      <div style={{ display: 'grid', placeItems: 'center', height: '100vh' }}>
        <h1 data-stone="">Take your time</h1>
      </div>
    </Sand>
  );
}`,
  },
  {
    name: 'folds',
    title: 'Folds',
    about:
      'A background: one sheet of paper, folded from one point, all at once, the way maps for space are folded. It lies flat under your words and under the hand. Press, and the folds run through it. A ball rolls along them and hops into the next one.',
    example: `import { Folds } from '@/components/piktly/folds';

export function Example() {
  return (
    <Folds fold={0.62}>
      <div style={{ display: 'grid', placeItems: 'center', height: '100vh' }}>
        <h1 data-stone="">Made of one sheet</h1>
      </div>
    </Folds>
  );
}`,
  },
  {
    name: 'pins',
    title: 'Pins',
    about:
      'A background: thousands of steel pins that show the shape of the hand under them. Press, and a ring runs outwards. Give them a word, and they come up to say it. A ball rolls off whatever rises.',
    example: `import { Pins } from '@/components/piktly/pins';

export function Example() {
  return (
    <Pins say="Hello">
      <div style={{ height: '100vh' }} />
    </Pins>
  );
}`,
  },
  {
    name: 'clouds',
    title: 'Clouds',
    about:
      'A background: a printed sky. Two inks, a few thousand dots, and nothing else. All of them come out of one point, which goes up and is the sun. Your hand is the wind, and a press blows a hole into the clouds.',
    example: `import { Clouds } from '@/components/piktly/clouds';

export function Example() {
  return (
    <Clouds cover={0.5}>
      <div style={{ height: '100vh' }} />
    </Clouds>
  );
}`,
  },
  {
    name: 'moon',
    title: 'Moon',
    about:
      'A background: a moon made of one kind of dot. Each is there or it is not. The point is its light, and your hand carries it around, so that the moon waxes and wanes. Press it, and it has one more crater.',
    example: `import { Moon } from '@/components/piktly/moon';

export function Example() {
  return (
    <Moon at={{ x: 0.7, y: 0.6 }} size={1}>
      <div style={{ height: '100vh' }} />
    </Moon>
  );
}`,
  },
  {
    name: 'whale',
    title: 'Whale',
    about:
      'A background: a page of your own words, and a whale swims through them. The letters stay where they are and can be read. Only how bold they are moves. It goes after a light, and your hand has the light.',
    example: `import { Whale } from '@/components/piktly/whale';

export function Example() {
  return (
    <Whale text="Somewhere below all this there is an animal as long as a street.">
      <div style={{ height: '100vh' }} />
    </Whale>
  );
}`,
  },
  {
    name: 'glass',
    title: 'Glass',
    about:
      'A background: a pane of ribbed glass, and a greenhouse behind it. Every rib is a lens, so the leaves come apart and together again. One light goes for a walk between them, your hand carries it, and a press lets a gust in.',
    example: `import { Glass } from '@/components/piktly/glass';

export function Example() {
  return (
    <Glass rib={30}>
      <div style={{ height: '100vh' }} />
    </Glass>
  );
}`,
  },
  {
    name: 'marble',
    title: 'Marble',
    about:
      'A background: ink on water, as marbled paper is made. Drops fall and push each other aside, and combs go through them. It gives way under your hand, and a press is a drop. In four patterns, with inks of your own.',
    example: `import { Marble } from '@/components/piktly/marble';

export function Example() {
  return (
    <Marble pattern="waves">
      <div style={{ height: '100vh' }} />
    </Marble>
  );
}`,
  },
  {
    name: 'knit',
    title: 'Knit',
    about:
      'A background: a jumper, knitted from a chart, stitch by stitch and out of one point. It stretches under your hand. Press it and it gets a hole, and the point mends it in a colour that you can see. With patterns, or a chart of your own.',
    example: `import { Knit } from '@/components/piktly/knit';

export function Example() {
  return (
    <Knit chart="teeth">
      <div style={{ height: '100vh' }} />
    </Knit>
  );
}`,
  },
  {
    name: 'mist',
    title: 'Mist',
    about:
      'A background: mist, and one light behind your words. By day they throw their shadow through it. By night they are holes in the dark, and the light comes out of every letter. The words stay ordinary text. Your hand carries the light.',
    example: `import { useRef } from 'react';
import { Mist } from '@/components/piktly/mist';

export function Example() {
  const words = useRef<HTMLHeadingElement>(null);

  return (
    <Mist cast={words}>
      <div style={{ display: 'grid', placeItems: 'center', height: '100vh' }}>
        <h1 ref={words} style={{ fontSize: '14vw' }}>
          Good morning
        </h1>
      </div>
    </Mist>
  );
}`,
  },
  {
    name: 'pool',
    title: 'Pool',
    about:
      'A background: a pool, and the net of light on its floor. Every wave bends the light, so what your hand does to the water is seen below it as well. One ball floats there, and by night it is a lamp.',
    example: `import { Pool } from '@/components/piktly/pool';

export function Example() {
  return (
    <Pool deep={0.5}>
      <div style={{ height: '100vh' }} />
    </Pool>
  );
}`,
  },
  {
    name: 'opening-map',
    title: 'Opening over a map',
    about:
      'The first screen of a page: words over a map that stands up. The full stop of the title falls on it and goes for a walk.',
    example: `import { OpeningMap } from '@/components/piktly/opening-map';

export function Example() {
  return (
    <OpeningMap title="Everybody works from somewhere" text="The full stop goes for a walk.">
      <a className="pkm-pill" data-strong href="#more">
        Begin
      </a>
    </OpeningMap>
  );
}`,
  },
  {
    name: 'opening-night',
    title: 'Opening under stars',
    about:
      'The first screen of a page: words under the stars, and the whole sky turns around the full stop of the title. Put your product under it, and turn the sky from there.',
    example: `import { OpeningNight } from '@/components/piktly/opening-night';

export function Example() {
  return (
    <OpeningNight title="It was a clear night" text="The sky turns around the full stop.">
      <a className="pkm-pill" data-strong href="#more">
        Begin
      </a>
    </OpeningNight>
  );
}`,
  },
  {
    name: 'opening-sea',
    title: 'Opening over the sea',
    about:
      'The first screen of a page: words over the sea. The full stop of the title falls into it and comes up as a boat. Say how rough it is, and let a page come by in front of the water.',
    example: `import { OpeningSea } from '@/components/piktly/opening-sea';

export function Example() {
  return (
    <OpeningSea title="The tide is at six" text="The full stop goes to sea." rough={0.5}>
      <a className="pkm-pill" data-strong href="#more">
        Begin
      </a>
    </OpeningSea>
  );
}`,
  },
  {
    name: 'opening-town',
    title: 'Opening over a town',
    about:
      'The first screen of a page: words over a town in the evening. The full stop of the title goes from window to window, and each new customer can be one more light.',
    example: `import { OpeningTown } from '@/components/piktly/opening-town';

export function Example() {
  return (
    <OpeningTown title="Somebody is still up" text="The full stop looks for a window." lights={0.4}>
      <a className="pkm-pill" data-strong href="#more">
        Begin
      </a>
    </OpeningTown>
  );
}`,
  },
  {
    name: 'opening-wood',
    title: 'Opening over a wood',
    about:
      'The first screen of a page: words over a wood at night. The full stop of the title flies off as the first firefly, and the others come and listen when something plays.',
    example: `import { OpeningWood } from '@/components/piktly/opening-wood';

export function Example() {
  return (
    <OpeningWood title="Nobody talks" text="Press play, and see who comes to listen.">
      <a className="pkm-pill" data-strong href="#more">
        Begin
      </a>
    </OpeningWood>
  );
}`,
  },
  {
    name: 'opening-sand',
    title: 'Opening in sand',
    about:
      'The first screen of a page: words that lie in raked sand like stones. The full stop of the title falls into it and rakes around them.',
    example: `import { OpeningSand } from '@/components/piktly/opening-sand';

export function Example() {
  return (
    <OpeningSand title="Nothing here is in a hurry" text="A house with six rooms, one garden and no programme.">
      <a className="pkm-pill" data-strong href="#more">
        Stay a while
      </a>
    </OpeningSand>
  );
}`,
  },
  {
    name: 'opening-folds',
    title: 'Opening on folds',
    about:
      'The first screen of a page: words on a sheet of paper. The full stop of the title falls on it, and from there the whole sheet is folded.',
    example: `import { OpeningFolds } from '@/components/piktly/opening-folds';

export function Example() {
  return (
    <OpeningFolds title="It fits in your pocket" text="One sheet, folded from the full stop.">
      <a className="pkm-pill" data-strong href="#more">
        Begin
      </a>
    </OpeningFolds>
  );
}`,
  },
  {
    name: 'opening-pins',
    title: 'Opening in pins',
    about:
      'The first screen of a page: one word, said by thousands of pins that come up for it. Put your hand under them.',
    example: `import { OpeningPins } from '@/components/piktly/opening-pins';

export function Example() {
  return (
    <OpeningPins title="Hello" text="Thousands of pins had to move so that you can read this.">
      <a className="pkm-pill" data-strong href="#more">
        Begin
      </a>
    </OpeningPins>
  );
}`,
  },
  {
    name: 'opening-clouds',
    title: 'Opening under clouds',
    about:
      'The first screen of a page: words in a printed sky. The full stop of the title falls, all dots come out of it, and then it goes up and is the sun.',
    example: `import { OpeningClouds } from '@/components/piktly/opening-clouds';

export function Example() {
  return (
    <OpeningClouds title="It looks like rain later" text="Two inks and nothing else.">
      <a className="pkm-pill" data-strong href="#more">
        Begin
      </a>
    </OpeningClouds>
  );
}`,
  },
  {
    name: 'opening-moon',
    title: 'Opening beside a moon',
    about:
      'The first screen of a page: words on one side, and a moon on the other. The full stop of the title goes around it as its light. On a phone, the moon rises under the words.',
    example: `import { OpeningMoon } from '@/components/piktly/opening-moon';

export function Example() {
  return (
    <OpeningMoon title="Up all night" text="Take the light with your hand.">
      <a className="pkm-pill" data-strong href="#more">
        Begin
      </a>
    </OpeningMoon>
  );
}`,
  },
  {
    name: 'opening-whale',
    title: 'Opening over a whale',
    about:
      'The first screen of a page that is written all over with your own story. A whale swims through what is written, and goes after the full stop of the title.',
    example: `import { OpeningWhale } from '@/components/piktly/opening-whale';

export function Example() {
  return (
    <OpeningWhale
      title="There is something under the words"
      story="Somewhere below all this there is an animal as long as a street."
    >
      <a className="pkm-pill" data-strong href="#more">
        Begin
      </a>
    </OpeningWhale>
  );
}`,
  },
  {
    name: 'opening-glass',
    title: 'Words beside glass',
    about:
      'The first screen of a page: words on one side, and a pane of ribbed glass on the other. The full stop of the title falls, goes behind the glass, and lights up what grows there. On a phone the pane stands under the words.',
    example: `import { OpeningGlass } from '@/components/piktly/opening-glass';

export function Example() {
  return (
    <OpeningGlass title="Something grows in here" text="There is a greenhouse behind the glass.">
      <a className="pkm-pill" data-strong href="/start">
        Begin
      </a>
    </OpeningGlass>
  );
}`,
  },
  {
    name: 'opening-mist',
    title: 'Words in the mist',
    about:
      'The first screen of a page: your title at the foot of it, as large as it can be, and all the room above it is for its shadow. The full stop falls behind the letters and is the light. By night it comes out of every one of them.',
    example: `import { OpeningMist } from '@/components/piktly/opening-mist';

export function Example() {
  return (
    <OpeningMist title="Be seen" text="The light is behind the words, and your hand has it.">
      <a className="pkm-pill" data-strong href="/start">
        Begin
      </a>
    </OpeningMist>
  );
}`,
  },
  {
    name: 'opening-pool',
    title: 'Words in a pool',
    about:
      'The first screen of a page: the title in one corner of a pool, and what comes after it in the other. The full stop falls into the water between them, and floats there.',
    example: `import { OpeningPool } from '@/components/piktly/opening-pool';

export function Example() {
  return (
    <OpeningPool title="Jump in" text="Draw through the water with your hand.">
      <a className="pkm-pill" data-strong href="/start">
        Begin
      </a>
    </OpeningPool>
  );
}`,
  },
  {
    name: 'opening-marble',
    title: 'Words on marbled paper',
    about:
      'The first screen of a page: a title on a label, as on the cover of an old book, and around it paper that is being marbled. The full stop is the first drop of ink. Give it a comb from one of your buttons.',
    example: `import { OpeningMarble } from '@/components/piktly/opening-marble';

export function Example() {
  return (
    <OpeningMarble above="A press for four books a year" title="Read slowly" text="Each one is set, printed and sewn in one room.">
      <a className="pkm-pill" data-strong href="/books">
        See the books
      </a>
    </OpeningMarble>
  );
}`,
  },
  {
    name: 'journal',
    title: 'Journal',
    about:
      'What there is to read, on a shelf: articles, books, papers or chapters. The longest one is the thickest. Press a spine, and it comes out and says what it is about.',
    example: `import { Journal } from '@/components/piktly/journal';

export function Example() {
  return (
    <Journal
      title="What we wrote"
      text="The thick ones take an evening."
      books={[
        { title: 'Why we wait', by: 'March', long: 12, text: 'And what happens in the meantime.', action: <a href="/why-we-wait">Read it</a> },
        { title: 'On glue', by: 'May', long: 4, text: 'It holds.', action: <a href="/on-glue">Read it</a> },
        { title: 'Ten years', by: 'June', long: 25, text: 'All of them.', action: <a href="/ten-years">Read it</a> },
      ]}
    >
      <a className="pkm-pill" href="/journal">
        All of them
      </a>
    </Journal>
  );
}`,
  },
  {
    name: 'article',
    title: 'Article',
    about:
      'A page for a long text. Its first letter is cut out of marbled paper, a ribbon hangs beside it as long as you have read, and there is a pen for what you want to keep. At the end it says what to read next.',
    example: `import { Article } from '@/components/piktly/article';

export function Example() {
  return (
    <Article
      title="Four hundred covers, and no two alike"
      text="How a sheet of marbled paper is made."
      by="Written by Tomas Brandt"
      minutes={6}
      parts={[{ id: 'water', title: 'First, the water', text: <p>It has to be thicker than water.</p> }]}
      next={{ title: 'Who sews the books', href: '/sewing' }}
    >
      <p>There is a room behind the press where nobody wears anything they like.</p>
    </Article>
  );
}`,
  },
  {
    name: 'whats-on',
    title: 'What’s on',
    about:
      'What happens, and when. Press an evening in the list, and the calendar beside it tears its leaves off until it is there. Or tear them off yourself.',
    example: `import { WhatsOn } from '@/components/piktly/whats-on';

export function Example() {
  return (
    <WhatsOn
      title="Come and sit with us"
      events={[
        { date: '2027-01-14', title: 'Ines Duarte reads, slowly', time: '19:30', place: 'in the workshop', text: 'There is soup.', action: <a href="/tickets">Keep a chair</a> },
        { date: '2027-01-23', title: 'Marble your own paper', time: '10:00', place: 'at the trays' },
      ]}
    />
  );
}`,
  },
  {
    name: 'call-cover',
    title: 'Make your own cover',
    about:
      'A call to action that people make themselves. Let ink fall on the water, draw through it, comb it, and lift the paper: the sheet goes around your book. You get it as a picture, to send with the order.',
    example: `import { CallCover } from '@/components/piktly/call-cover';

export function Example({ order }: { order: (cover: HTMLCanvasElement) => void }) {
  return (
    <CallCover
      title="Make the cover yourself"
      text="Let the ink fall, comb it, and lift the paper."
      book={{ title: 'The Slow Ferry', by: 'Ines Duarte' }}
      note="38, with the post"
      onCover={order}
      action={
        <a className="pkm-pill" data-strong href="/order">
          Sew mine
        </a>
      }
    />
  );
}`,
  },
  {
    name: 'opening-knit',
    title: 'Words on wool',
    about:
      'The first screen of a page: a title on a jumper. The full stop falls on the chart, and from there it is knitted. Press it and it gets a hole, and the full stop comes and mends it.',
    example: `import { OpeningKnit } from '@/components/piktly/opening-knit';

export function Example() {
  return (
    <OpeningKnit title="Things that last are mended" text="Send us the jumper with the hole.">
      <a className="pkm-pill" data-strong href="/start">
        Send us one
      </a>
    </OpeningKnit>
  );
}`,
  },
  {
    name: 'logo-row',
    title: 'Logo row',
    about:
      'The logos of your customers on one line. A point rolls along it. Where it stops, the logo goes into it and the next one comes out, so there is room for all of them and nothing slides past. Point at one, and the line says something about them. The point is also the button that stops it.',
    example: `import { LogoRow } from '@/components/piktly/logo-row';

export function Example() {
  return (
    <LogoRow
      title="They build on it"
      items={[
        { name: 'Halden', mark: <b>Halden</b>, text: 'Halden moved in one afternoon.' },
        { name: 'Oru', mark: <b>oru</b>, text: 'Oru uses it for every call.' },
        { name: 'Tessel', mark: <b>TESSEL</b> },
      ]}
    />
  );
}

// mark takes anything: <img src="/halden.svg" alt="" />, or a drawing in currentColor
// href makes it a link, show={5} is how many stand there at most, every={1900} how long the point stays`,
  },
  {
    name: 'bento-grid',
    title: 'Bento grid',
    about:
      'Four tiles that meet in one point. Take the point and pull it: the tile that you pull it away from gets the room, and the others make it. Or press a tile. What you put into it can read how much room it has, and grow with it.',
    example: `import { BentoGrid } from '@/components/piktly/bento-grid';

export function Example() {
  return (
    <BentoGrid
      items={[
        { title: 'It grows', text: 'The more room it has, the more it shows.' },
        { title: 'It turns', text: 'Press a tile, and the point goes there.' },
        { title: 'It fills', text: 'Or take the point yourself.' },
        { title: 'It fits', text: 'On a phone they stand on top of each other.' },
      ]}
    />
  );
}

// children is what a tile shows. In its CSS, var(--open) goes from 0 to 1 with the room it has:
// .plant { scale: calc(0.4 + var(--open) * 0.6); }`,
  },
  {
    name: 'hero',
    title: 'Hero',
    about:
      'The top of a page. The full stop falls out of the title and into the water, and where it falls in, a landscape made only of lines is drawn. Then it comes up as the sun, or as the moon at night.',
    example: `import { Hero } from '@/components/piktly/hero';

export function Example() {
  return (
    <Hero title="Small things that feel made by hand" text="One or two sentences about what it is." note="Free. No account.">
      <a className="pkm-pill" data-strong href="/start">Start</a>
    </Hero>
  );
}

// Search engines and screen readers get the title with the last word`,
  },
  {
    name: 'feature-grid',
    title: 'Feature grid',
    about:
      'Every feature is one line. Folded up it is an icon; press it, and the same line runs out into a drawing, while the tile grows and the others make room. One point flies from drawing to drawing, and the line can be plucked. Six drawings come with it, or bring your own.',
    example: `import { FeatureGrid } from '@/components/piktly/feature-grid';

export function Example() {
  return <FeatureGrid items={[{ picture: 'calendar', title: 'One calendar', text: 'Every booking on one page.' }, { picture: 'plane', title: 'Kind reminders', text: 'One message the day before.' }, { picture: 'cup', title: 'Home by six', text: 'The day adds itself up.' }, { picture: 'pencil', title: 'Your own', text: 'One of our signs, which grows.' }]} />;
}

// Drawings: shop, calendar, people, plane, parcel, cup. Your own: picture={{ icon: 'M4 18L10 11…', line: 'M6 178H90…' }}, one stroke each: the icon on a 24 px grid, the line on 320 by 200, from the left edge at 178 to where the point should sit.`,
  },
  {
    name: 'how-it-works',
    title: 'How it works',
    about:
      'Your steps, drawn with one line that runs through all of them and into the button. It goes on at the pace of somebody who reads. Take the pen and go back, or press a step.',
    example: `import { HowItWorks } from '@/components/piktly/how-it-works';

export function Example() {
  return (
    <HowItWorks
      title="Mended in three stitches"
      steps={[
        { picture: 'parcel', title: 'You send it', text: 'We send you a bag for it.' },
        { picture: 'needle', title: 'We mend it', text: 'By hand, in a colour that you choose.' },
        { picture: 'jumper', title: 'You wear it', text: 'For as long as it takes.' },
      ]}
    >
      <a href="/start">Send us one</a>
    </HowItWorks>
  );
}`,
  },
  {
    name: 'numbers-row',
    title: 'Numbers',
    about:
      'All the numbers of a row are one wire, bent into figures. Press a number, and the wire lets go and runs through every value it has had; slide along it to read them. It never counts up: a number that was never true is never shown.',
    example: `import { NumbersRow } from '@/components/piktly/numbers-row';

export function Example() {
  return (
    <NumbersRow
      items={[
        // With a history, a number can be pressed. The oldest value comes first.
        { value: 412, suffix: 'k', label: 'letters carried this year', history: [80, 151, 268, 412], times: ['March', 'June', 'September', 'December'] },
        { value: 99.9, decimals: 1, suffix: '%', label: 'of the time online' },
      ]}
    />
  );
}`,
  },
  {
    name: 'testimonials',
    title: 'Testimonials',
    about:
      'What people say. They stand behind a line, drawn with a pen: press one, and they stand up, the others look at them, and one point writes down what they say. Photos work too.',
    example: `import { Testimonials } from '@/components/piktly/testimonials';

export function Example() {
  return <Testimonials label="What people say" items={[{ text: 'It does what I expect, and it does it beautifully.', name: 'Aldo Ferri', role: 'Printer' }, { text: 'We changed one line and the page felt calmer.', name: 'Mara Lind', role: 'Designer' }]} />;
}`,
  },
  {
    name: 'before-after',
    title: 'Before and after',
    about:
      'The first picture is a sheet of paper that lies on the second one. Roll it up, and the roll gets thicker; pull one end, and it goes ahead of the other. Throw it, press beside it, or use the arrow keys.',
    example: `import { BeforeAfter } from '@/components/piktly/before-after';

export function Example() {
  return <BeforeAfter label="The old and the new page" before={<img src="/old.png" alt="The old page" />} after={<img src="/new.png" alt="The new page" />} />;
}`,
  },

  /* Whole parts of a page, made of the components above. Installing one brings all it needs. */
  {
    name: 'ai-chat',
    title: 'AI chat',
    about:
      'A whole conversation with an AI. It rains until somebody asks something. Then the full stop of the title falls into the water, and the rings go out while it thinks. Steps and sources are shown, and every answer can be stopped, written again and rated.',
    example: `import { AIChat } from '@/components/piktly/ai-chat';

export function Example() {
  return (
    <div style={{ height: '100dvh' }}>
      <AIChat
        ideas={['Is one Sunday in Lisbon enough?', 'What should I cook tonight?']}
        ask={async function* (text, { signal, step, next }) {
          step('Thinking about it', 'Thought about it');
          const answer = await fetch('/api/chat', { method: 'POST', body: JSON.stringify({ text }), signal }); // your own server
          if (!answer.ok || !answer.body) throw new Error('The server did not answer.');
          const reader = answer.body.pipeThrough(new TextDecoderStream()).getReader();
          for (let r = await reader.read(); !r.done; r = await reader.read()) yield r.value;
          next(['Tell me more']); // what could be asked after this
        }}
      />
    </div>
  );
}`,
  },
  {
    name: 'sign-in',
    title: 'Sign in',
    about:
      'A whole page to sign in with a code from an email, on one surface, with birds behind it that sit on its edge. The full stop of the title is one of them: it flies off when the code is sent, and comes back when the code is right. Room for a heading beside it.',
    example: `import { SignIn } from '@/components/piktly/sign-in';

export function Example({ send, check }: { send: (email: string) => Promise<void>; check: (code: string, email: string) => Promise<void> }) {
  return <SignIn onEmail={send} onCode={check} onDone={() => location.assign('/')} note={<>By going on you agree to our <a href="/terms">terms</a>.</>} />;
}

// Throw an Error in onCode if the code is wrong: its message is shown. Always check the code on your server.
// Children stand beside the card: <SignIn …><h1>Letters people wait for</h1><p>…</p></SignIn>
// flock={false} gives the card alone, for a dialog or a page of your own.`,
  },
  {
    name: 'checkout',
    title: 'Checkout',
    about:
      'The form and the receipt are one sheet of paper. Every letter that you type runs along one line of ink and is written on the receipt. To pay, that line becomes your signature, and the receipt is torn off along the perforation. With amounts, a code, delivery or collection, times, card checks that never leave the page, and a place for your payment provider’s own card field.',
    example: `import { Checkout, CheckoutError } from '@/components/piktly/checkout';

export function Example() {
  return (
    <Checkout
      shop="Crumb & Son"
      items={[
        { id: 'rye', name: 'Dark rye', note: 'Baked on Tuesday', price: 7.5 },
        { id: 'bun', name: 'Cardamom bun', price: 3.2, count: 3 },
      ]}
      ways={[
        { id: 'collect', name: 'I’ll collect it', note: 'Miller’s Lane 4', place: 'Miller’s Lane 4' },
        { id: 'bring', name: 'Bring it to me', note: 'By bike', price: 3.5, address: true },
      ]}
      times={['Tomorrow, 8:00', 'Tomorrow, 10:00']}
      onPay={async (order) => {
        // Give the order to your payment provider here, and wait for it.
        await new Promise((r) => setTimeout(r, 1200));
        if (order.card?.number.endsWith('0002')) throw new CheckoutError('Your bank said no', 'number');
        return { number: '1042', title: 'See you at the counter' };
      }}
    />
  );
}
`,
  },
  {
    name: 'settings-page',
    title: 'Settings',
    about:
      'Settings that you read like a letter. The words you can change are underlined: press one, the line opens under it, and what you choose goes up into the sentence. Type in the middle of a sentence, pull a number, or press a word that has two sides. One press puts the same words into a list.',
    example: `import { SettingsPage } from '@/components/piktly/settings-page';

export function Example() {
  return (
    <SettingsPage
      sections={[
        { id: 'you', label: 'You', says: ['My name is ', { kind: 'text', id: 'name', label: 'Name', value: 'Mara' }, '. Write to me in ', { kind: 'pick', id: 'lang', label: 'Language', value: 'English', options: ['Deutsch', 'English', 'Français'] }, '.'] },
        { id: 'mail', label: 'Mail', says: [{ kind: 'flip', id: 'week', label: 'Weekly summary', value: true, on: 'Send me', off: 'Don’t send me' }, ' a summary on Mondays, and tell me about ', { kind: 'some', id: 'news', label: 'News', value: ['tips'], options: ['new features', 'tips', 'offers'] }, '. Sign me out after ', { kind: 'amount', id: 'out', label: 'Sign out after', value: 30, min: 1, max: 90, unit: 'days' }, '.'] },
      ]}
    />
  );
}

// Every setting takes onChange. Return a promise: it waits for it, and if that fails the old words come back and yours say why. { kind: 'open', says, panel } opens anything else.`,
  },
  {
    name: 'changelog',
    title: 'Changelog',
    about:
      'What has changed, as the rings of a tree. Every release is a ring as wide as there is in it, and the tree is as old as the one that you are reading. One line goes from the ring to its words. Look only at what is new, better or fixed, and the rings change with it. With an address for every release, and a mark where somebody stopped reading.',
    example: `import { Changelog } from '@/components/piktly/changelog';

export function Example() {
  return (
    <Changelog
      title="What has grown"
      read="v1"
      releases={[
        { id: 'v2', version: '2.0', date: '2026-05-01', big: true, title: 'Nobody talks any more', new: ['Episodes without a word.'], better: ['Half as long.'] },
        { id: 'v1', version: '1.0', date: '2025-08-03', new: ['The first episode.'], fixed: ['A zip.'] },
      ]}
    />
  );
}`,
  },
  {
    name: 'team-page',
    title: 'Team',
    about:
      'Everybody who works with you, drawn with a pen and standing on a line. Each role has its own: carry somebody to another line, and that is what they can do. Press them for the rest, find them, invite others, and take somebody out with a way back.',
    example: `import { useState } from 'react';
import { Notifications } from '@/components/piktly/notifications';
import { TeamPage, type Member } from '@/components/piktly/team-page';

export function Example() {
  const [members, set] = useState<Member[]>([{ id: 'a', name: 'Mara Lind', email: 'mara@example.com', role: 'Owner', me: true, since: 'May 2024' }, { id: 'b', name: 'Aldo Ferri', email: 'aldo@example.com', role: 'Can edit', since: 'Jan 2025' }]);
  return (
    <>
      <Notifications />
      <TeamPage
        members={members}
        roles={['Owner', 'Can edit', 'Can view']}
        onInvite={async (emails, role) => set([...members, ...emails.map((email) => ({ id: email, name: email, email, role, waiting: true }))])}
        onRole={async (id, role) => set(members.map((m) => (m.id === id ? { ...m, role } : m)))}
        onRemove={async (ids) => set(members.filter((m) => !ids.includes(m.id)))}
        onUndo={(gone) => set((now) => [...now, ...gone])}
      />
    </>
  );
}`,
  },
  {
    name: 'onboarding',
    title: 'Onboarding',
    about:
      'The first questions, one at a time. Each answer becomes a picture on one line, and at the end that line is a small story about whoever answered. Go back to any picture and choose again.',
    example: `'use client';

import { Onboarding } from '@/components/piktly/onboarding';
import { save } from '@/lib/people'; // yours

export function Example() {
  return (
    <Onboarding
      questions={[
        { id: 'name', kind: 'text', title: 'What shall we call you' },
        {
          id: 'work',
          kind: 'one',
          title: 'What do you do all day',
          options: [
            { value: 'write', label: 'I write', picture: 'pencil' },
            { value: 'build', label: 'I build things', picture: 'laptop' },
          ],
        },
      ]}
      onDone={save}
      done={{ title: 'So this is you', text: 'We have put a desk by the window.' }}
    />
  );
}`,
  },
  {
    name: 'error-page',
    title: 'Error page',
    about:
      'A page for when something has gone wrong. The plug is out, the cable says so, and putting it back is trying again. With a number that people can copy and send you.',
    example: `'use client'; // app/error.tsx

import { ErrorPage } from '@/components/piktly/error-page';

export function Example({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorPage
      title="Something has come loose"
      text="It is on our side, and we are looking for it."
      code={error.digest}
      onTry={reset}
    />
  );
}`,
  },
  {
    name: 'not-found',
    title: 'Not found',
    about:
      'A page for an address that is not there. The 404 is a maze, and every way out of it is a real page. It reads the address that was typed, and the ways out are the pages that may have been meant.',
    example: `'use client'; // app/not-found.tsx

import { NotFound } from '@/components/piktly/not-found';

export function Example() {
  return (
    <NotFound
      title="You have lost the thread"
      pages={[
        { label: 'Home', href: '/', note: 'Where it all begins' },
        { label: 'Prices', href: '/prices', words: 'plans pricing cost' },
        { label: 'Contact', href: '/contact' },
      ]}
    />
  );
}`,
  },
  {
    name: 'dashboard',
    title: 'Dashboard',
    about:
      'All your numbers at one moment, one of them large. Press another and they change places, and the point goes from line to line. Move along the line, and everything goes to that day, even the stars behind it. Put tables and anything else underneath.',
    example: `import { Dashboard } from '@/components/piktly/dashboard';

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const week = (values: number[]) => [{ id: 'week', label: 'Week', points: days.map((label, i) => ({ label, value: values[i] })) }];

export function Example() {
  return (
    <Dashboard
      title="Good morning"
      text="Everything is where you left it."
      numbers={[
        { id: 'sales', label: 'Sales', sign: '$', ranges: week([520, 610, 480, 700, 640, 720, 540]) },
        { id: 'wait', label: 'Time to answer', unit: 'min', less: true, mean: true, ranges: week([7, 6, 6, 5, 4, 5, 4]) },
      ]}
    />
  );
}`,
  },
  {
    name: 'call-full-stop',
    title: 'Full stop to press',
    about:
      'A call to action with one sentence, and its full stop is all there is to do. It falls out of the sentence and is a button. Press it, and it opens for an email. When that is sent, it goes back up and is a full stop again.',
    example: `import { CallFullStop } from '@/components/piktly/call-full-stop';
import { subscribe } from '@/lib/letters'; // yours: returns a promise

export function Example() {
  return (
    <CallFullStop
      title="That is all there is to say"
      text="Leave your email, and we write once a month."
      label="Write to me"
      onEmail={subscribe}
    />
  );
}`,
  },
  {
    name: 'call-lamp',
    title: 'Under a lamp',
    about:
      'A call to action under a lamp that hangs on one line. It goes on when you come to it. Pull its cord, or give it a push: it swings like a real one, and the light goes over the words as it does. They can be read in the dark, too.',
    example: `import { CallLamp } from '@/components/piktly/call-lamp';

export function Example() {
  return (
    <CallLamp title="We leave the light on" text="Somebody is here until late.">
      <a className="pkm-pill" data-strong href="/visit">
        Come in
      </a>
    </CallLamp>
  );
}`,
  },
  {
    name: 'call-ticket',
    title: 'Ticket to tear',
    about:
      'A call to action that you tear off. A row of points holds the ticket together. Pull its end, and one after another they let go and roll into one, which is the button for the code. Press it instead, and it tears by itself.',
    example: `import { CallTicket } from '@/components/piktly/call-ticket';

export function Example() {
  return (
    <CallTicket
      title="The first ones are on us"
      text="Tear off the end, and use it whenever you like."
      kind="Free"
      worth="3 cards"
      code="PIGEON-3"
    />
  );
}`,
  },
  {
    name: 'closing',
    title: 'Closing',
    about:
      'The end of a page: the last sentence, a button, a meadow, and the links under the ground. The grass grows when you get there, one flower lets go of its light, and that light becomes the full stop.',
    example: `import { Closing } from '@/components/piktly/closing';

export function Example() {
  return (
    <Closing title="Your first booking could be today" text="Set it up in an afternoon." name="Otter" note="Made by the sea." links={[{ title: 'Help', items: [{ label: 'First steps', href: '/help' }, { label: 'Write to us', href: '/contact' }] }]}>
      <a className="pkm-pill" data-strong href="/start">Start free</a>
    </Closing>
  );
}`,
  },
  {
    name: 'footer-written',
    title: 'Written footer',
    about:
      'The end of a page, written with one pen. The line writes your name in letters that can be read, turns around, and lies down over the links. Go to one of them, and the end of the line runs there and under it.',
    example: `import { FooterWritten } from '@/components/piktly/footer-written';

export function Example() {
  return (
    <FooterWritten
      name="Pigeon"
      note="Made by the sea."
      links={[{ title: 'Help', items: [{ label: 'First steps', href: '/help' }, { label: 'Write to us', href: '/contact' }] }]}
    />
  );
}`,
  },
  {
    name: 'footer-dots',
    title: 'Footer in dots',
    about:
      'The end of a page, with your name over the whole width, made of dots in your own font. All of them come out of its full stop. Go through them with your hand, or press, and they find their way back.',
    example: `import { FooterDots } from '@/components/piktly/footer-dots';

export function Example() {
  return (
    <FooterDots
      name="Pigeon"
      note="Made by the sea."
      links={[{ title: 'Help', items: [{ label: 'First steps', href: '/help' }, { label: 'Write to us', href: '/contact' }] }]}
    />
  );
}`,
  },
  {
    name: 'footer-line',
    title: 'Footer in one line',
    about:
      'The end of a page in one line. The point lies on a string and rolls to where your hand is. Press the way up, and it draws a line to the top of the page and takes you along.',
    example: `import { FooterLine } from '@/components/piktly/footer-line';

export function Example() {
  return (
    <FooterLine
      name="Pigeon"
      note="2026"
      links={[{ label: 'Prices', href: '/prices' }, { label: 'Write to us', href: '/contact' }]}
    />
  );
}`,
  },
  {
    name: 'landing-page',
    title: 'Page frame',
    about:
      'The frame of a landing page: navigation, a first screen, your sections, and the last word. You hand it the parts that you want, and nothing else is loaded.',
    example: `import { Closing } from '@/components/piktly/closing';
import { LandingPage, LandingSection } from '@/components/piktly/landing-page';
import { OpeningMap } from '@/components/piktly/opening-map';
import { Questions } from '@/components/piktly/questions';

export default function Page() {
  return (
    <LandingPage
      nav={{ logo: <a href="/">Otter</a>, items: [{ label: 'Questions', href: '#ask' }] }}
      opening={<OpeningMap title="The calm way to run a small shop" text="Bookings, orders and people in one place." />}
      closing={<Closing title="Your first booking could be today" name="Otter" />}
    >
      <LandingSection id="ask" title="Good to know" layout="slim">
        <Questions items={[{ q: 'Who owns the data?', a: 'You do. Take it with you whenever you like.' }]} />
      </LandingSection>
    </LandingPage>
  );
}`,
  },
  {
    name: 'landing-sunrise',
    title: 'Otter',
    about: 'A landing page that begins with a sunrise. With features and prices.',
    example: `'use client';

import { LandingSunrise } from '@/components/piktly/landing-sunrise';
import { subscribe } from '@/lib/billing'; // yours

export default function Page() {
  return <LandingSunrise onChoose={subscribe} />;
}`,
  },
  {
    name: 'landing-birds',
    title: 'Wren',
    about:
      'A landing page that begins with a sign-in, and birds that sit down on it. With numbers and features.',
    example: `'use client';

import { LandingBirds } from '@/components/piktly/landing-birds';
import { checkCode, sendCode } from '@/lib/auth'; // yours

export default function Page() {
  return <LandingBirds onEmail={sendCode} onCode={checkCode} />;
}`,
  },
  {
    name: 'landing-rain',
    title: 'Brolly',
    about: 'A landing page that begins with your own AI chat, in the rain. With features and voices.',
    example: `'use client';

import { LandingRain } from '@/components/piktly/landing-rain';
import { ask } from '@/lib/assistant'; // yours

export default function Page() {
  return <LandingRain ask={ask} />;
}`,
  },
  {
    name: 'landing-night',
    title: 'Nightjar',
    about:
      'A landing page that begins with your dashboard under the stars. Move along its line, and the sky turns. With features and questions.',
    example: `'use client';

import { LandingNight } from '@/components/piktly/landing-night';
import { numbers } from '@/lib/numbers'; // yours

export default function Page() {
  return <LandingNight numbers={numbers} />;
}`,
  },
  {
    name: 'landing-map',
    title: 'Hillock',
    about:
      'A landing page that begins with a map that stands up. With a comparison, and everybody on the team.',
    example: `'use client';

import { LandingMap } from '@/components/piktly/landing-map';
import { invite, members, remove, setRole } from '@/lib/team'; // yours

export default function Page() {
  return <LandingMap members={members} onInvite={invite} onRole={setRole} onRemove={remove} />;
}`,
  },
  {
    name: 'landing-sea',
    title: 'Skerry',
    about:
      'A landing page that begins at the sea, with settings that read like a letter. The wind in the letter is the wind on the water.',
    example: `'use client';

import { LandingSea } from '@/components/piktly/landing-sea';
import { save } from '@/lib/settings'; // yours

export default function Page() {
  return <LandingSea onSave={save} />;
}`,
  },
  {
    name: 'landing-town',
    title: 'Crumb & Son',
    about:
      'A landing page that begins in a town in the evening, with a checkout made of paper. When somebody has paid, one more house lights up.',
    example: `'use client';

import { LandingTown } from '@/components/piktly/landing-town';
import { CardField } from '@/components/card-field'; // from your payment provider
import { pay } from '@/lib/payments'; // yours

export default function Page() {
  return <LandingTown onPay={pay} card={<CardField />} />;
}`,
  },
  {
    name: 'landing-wood',
    title: 'Hush',
    about:
      'A landing page that begins in a wood at night, with something to listen to. The fireflies hear it. With everything that has changed.',
    example: `'use client';

import { LandingWood } from '@/components/piktly/landing-wood';
import peaks from '@/lib/episode-12.json'; // made once with peaksOf()

export default function Page() {
  return <LandingWood src="/episode-12.mp3" peaks={peaks} />;
}`,
  },
  {
    name: 'landing-sand',
    title: 'Linger',
    about:
      'A landing page that lies in one bed of sand from top to bottom. The full stop rakes around every section when you come to it.',
    example: `import { LandingSand } from '@/components/piktly/landing-sand';

export default function Page() {
  return <LandingSand />;
}`,
  },
  {
    name: 'landing-clouds',
    title: 'Pigeon',
    about:
      'A landing page that is printed. It begins under a sky of dots in two inks, has a ticket to tear off, and ends in its own name, made of the same dots.',
    example: `import { LandingClouds } from '@/components/piktly/landing-clouds';

export default function Page() {
  return <LandingClouds />;
}`,
  },
  {
    name: 'landing-glass',
    title: 'Fern',
    about:
      'A landing page around one light, for a company that brings plants to offices. It is behind ribbed glass at the top, rolls along a line of logos, holds four tiles together, hangs from the ceiling, and ends as a point on the last line.',
    example: `import { LandingGlass } from '@/components/piktly/landing-glass';

export default function Page() {
  return <LandingGlass />;
}`,
  },
  {
    name: 'landing-knit',
    title: 'Ravel',
    about:
      'A landing page on wool, for a company that mends jumpers. It begins with a hole that mends itself, shows how that goes with one line, compares the plans thread by thread, and ends with a letter that flies away.',
    example: `'use client';

import { LandingKnit } from '@/components/piktly/landing-knit';
import { send } from '@/lib/letters'; // yours

export default function Page() {
  return <LandingKnit onSend={send} />;
}`,
  },
  {
    name: 'landing-marble',
    title: 'Quire',
    about:
      'A landing page on marbled paper, for a press that makes four books a year. There is a shelf to take them from, a book to turn the pages of, a calendar to tear, prints on a line, and a cover that you make yourself.',
    example: `'use client';

import { LandingMarble } from '@/components/piktly/landing-marble';
import { order } from '@/lib/orders'; // yours

export default function Page() {
  return <LandingMarble onOrder={order} />;
}`,
  },
  {
    name: 'soft-links',
    title: 'Soft links',
    about:
      'Links that change the page without loading it anew. Put it once into your layout: every plain link goes through your router, and its page is on the way as soon as you point at it.',
    example: `'use client';

import { useRouter } from 'next/navigation';
import { SoftLinks } from '@/components/piktly/soft-links';

/** Put <Links /> into your layout, next to the children. */
export function Links() {
  const router = useRouter();
  return <SoftLinks go={router.push} ready={router.prefetch} />;
}`,
  },
  ...paper,
  ...work,
];
