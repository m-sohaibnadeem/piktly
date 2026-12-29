/** The parts of the Askerby template, and the template itself. Read by items.mjs. */
export default [
  {
    name: 'chat-button',
    title: 'Chat button',
    about:
      'Your agent in the corner of your website: a face whose mouth opens and is the conversation. It says what it is reading, where an answer is from, and when it doesn’t know. A person can take over.',
    example: `'use client';

import { ChatButton } from '@/components/piktly/chat-button';

export function Example() {
  return (
    <ChatButton
      name="Askerby"
      hello="Hi, I answer from our help pages."
      ideas={['How much is it?', 'Can I cancel?']}
      onAsk={async (question, { signal }) => {
        const answer = await fetch('/api/ask', { method: 'POST', body: question, signal }); // yours
        if (!answer.ok) throw new Error('That didn’t work. Try again?');
        return answer.text();
      }}
    />
  );
}`,
  },
  {
    name: 'chat-line',
    title: 'Chat line',
    about:
      'One thing that was said. What you write comes from where you wrote it. An answer first says what is being done, then writes itself at an even pace while its words come in gusts.',
    example: `import { ChatLine } from '@/components/piktly/chat-line';

export function Example({ answer, live }: { answer: string; live: boolean }) {
  return (
    <>
      <ChatLine mine text="Can I get my money back?" />
      <ChatLine name="Askerby" text={answer} live={live} wait="Reading our help pages" />
    </>
  );
}`,
  },
  {
    name: 'reply-line',
    title: 'Reply line',
    about:
      'A line to write in that grows with what you write, up to five lines. Enter sends it. While somebody answers, the button is the one that stops them.',
    example: `'use client';

import { ReplyLine } from '@/components/piktly/reply-line';

export function Example({ send }: { send: (text: string) => void }) {
  return <ReplyLine label="Write a message" onSend={send} />;
}`,
  },
  {
    name: 'agent-inbox',
    title: 'Agent inbox',
    about:
      'An inbox in which an agent does the work and asks before it does what counts. The button you press becomes the receipt, the one beside it takes it back, and the draft is the letter that was sent. At the side you decide what it may do alone.',
    example: `'use client';

import { AgentInbox, type Talk } from '@/components/piktly/agent-inbox';

const talks: Talk[] = [
  {
    id: 'maya',
    name: 'Maya Chen',
    topic: 'Charged twice',
    at: '9:41',
    text: 'My card was charged $48 twice. Can you send one of them back?',
    found: [{ text: 'Two payments of $48.00, four minutes apart', from: 'Stripe' }],
    draft: 'Hi Maya, you’re right, and I’m sorry. I’ve sent $48.00 back to your card.',
    ask: {
      rule: 'refund',
      amount: 48,
      answers: [
        { label: 'Refund $48 and reply', doing: 'Refunding $48', done: 'Refunded $48', to: 'solved' },
        { label: 'I’ll answer', doing: '', done: 'This one is yours', reply: false, to: 'yours' },
      ],
    },
  },
];

export function Example({ answer }: { answer: (id: string, yes: boolean, reply?: string) => Promise<void> }) {
  return (
    <AgentInbox
      agent="Askerby"
      talks={talks}
      rules={[
        {
          id: 'refund',
          label: 'Refunds',
          on: 'Pays back without asking',
          off: 'Always asks you',
          limit: { start: 20, step: 10, min: 10, max: 200 },
        },
      ]}
      onAnswer={(talk, which, reply) => answer(talk.id, which === 0, reply)}
    />
  );
}`,
  },
  {
    name: 'agent-rule',
    title: 'Agent rule',
    about:
      'One thing that an agent may do without asking you, and up to how much. The sentence says what will happen now, and is rewritten when you change it.',
    example: `'use client';

import { useState } from 'react';
import { AgentRule } from '@/components/piktly/agent-rule';

export function Example() {
  const [permit, setPermit] = useState({ on: false, limit: 20 });
  return (
    <AgentRule
      rule={{
        id: 'refund',
        label: 'Refunds',
        on: 'Pays back without asking',
        off: 'Always asks you',
        limit: { start: 20, step: 10, min: 10, max: 200 },
      }}
      permit={permit}
      onChange={(change) => setPermit((old) => ({ ...old, ...change }))}
    />
  );
}`,
  },
  {
    name: 'draft-letter',
    title: 'Draft letter',
    about:
      'A letter that somebody else wrote for you. Its edge is dashed while it is a draft and you can change it. When it is sent, the edge closes.',
    example: `'use client';

import { useState } from 'react';
import { DraftLetter } from '@/components/piktly/draft-letter';

export function Example({ sent }: { sent: boolean }) {
  const [text, setText] = useState('Hi Maya, I’ve sent $48.00 back to your card.');
  return <DraftLetter title={sent ? 'Sent' : 'Draft'} text={text} sent={sent} onSave={sent ? undefined : setText} />;
}`,
  },
  {
    name: 'found-list',
    title: 'Found list',
    about:
      'What an agent found out before it did anything, and where. What it looked for and did not find is in the list too.',
    example: `import { FoundList } from '@/components/piktly/found-list';

export function Example() {
  return (
    <FoundList
      title="What it found"
      items={[
        { text: 'Two payments of $48.00, four minutes apart', from: 'Stripe' },
        { text: 'No page about schools', missing: true },
      ]}
    />
  );
}`,
  },
  {
    name: 'answer-source',
    title: 'Answer and source',
    about:
      'An answer, and the page it is from beside it. Point at a sentence, and you see the line that it was made of.',
    example: `import { AnswerSource } from '@/components/piktly/answer-source';

export function Example() {
  return (
    <AnswerSource
      question="Do I get my money back?"
      parts={[
        { text: 'Yes, if you paid less than 30 days ago.', page: 0, line: 0 },
        { text: 'It takes three to five days.', page: 0, line: 1 },
      ]}
      pages={[
        {
          title: 'Refund policy',
          lines: ['We refund every payment within 30 days.', 'It goes back to your card in three to five days.'],
        },
      ]}
    />
  );
}`,
  },
  {
    name: 'page-gaps',
    title: 'Page gaps',
    about:
      'What people ask that your pages don’t say, the most asked first, with a draft for each. Add one, and it is a page; press again, and it is not.',
    example: `'use client';

import { PageGaps } from '@/components/piktly/page-gaps';

export function Example({ add }: { add: (title: string, draft: string) => void }) {
  return (
    <PageGaps
      gaps={[
        { id: 'schools', question: 'Is there a price for schools?', people: 12, draft: 'Schools pay half. Write to us.' },
        { id: 'invoice', question: 'Can we pay by invoice?', people: 9, draft: 'Yes, on the yearly plan.' },
      ]}
      onAdd={(gap) => add(gap.question, gap.draft)}
    />
  );
}`,
  },
  {
    name: 'week-report',
    title: 'Week report',
    about:
      'A week of an agent’s work in bars: what it did alone, and what it asked you about. Point at a day, and the numbers are those of that day.',
    example: `import { WeekReport } from '@/components/piktly/week-report';

const days = [
  { label: 'Mon', name: 'Monday', alone: 38, shared: 6, reply: 40 },
  { label: 'Tue', name: 'Tuesday', alone: 44, shared: 5, reply: 38 },
  { label: 'Wed', name: 'Wednesday', alone: 41, shared: 9, reply: 52 },
  { label: 'Thu', name: 'Thursday', alone: 47, shared: 4, reply: 35 },
  { label: 'Fri', name: 'Friday', alone: 36, shared: 3, reply: 33 },
];

export function Example() {
  return <WeekReport agent="Askerby" days={days} reply={40} />;
}`,
  },
  {
    name: 'text-field',
    title: 'Text field',
    about:
      'One line to write in. What it is for stands in it, and steps up when you begin to write. What is wrong is said under it.',
    example: `'use client';

import { useState } from 'react';
import { TextField } from '@/components/piktly/text-field';

export function Example() {
  const [name, setName] = useState('');
  return <TextField label="Your name" value={name} onChange={setName} autoComplete="name" />;
}`,
  },
  {
    name: 'search-field',
    title: 'Search field',
    about: 'A large field to look for something. Its glass becomes the cross that empties it.',
    example: `'use client';

import { useState } from 'react';
import { SearchField } from '@/components/piktly/search-field';

export function Example() {
  const [query, setQuery] = useState('');
  return <SearchField label="Look for a page" value={query} onChange={setQuery} />;
}`,
  },
  {
    name: 'secret-field',
    title: 'Secret field',
    about:
      'A field for a password. The eye shows it, it is hidden again before it is sent, and it says when Caps Lock is on.',
    example: `'use client';

import { useState } from 'react';
import { SecretField } from '@/components/piktly/secret-field';

export function Example() {
  const [secret, setSecret] = useState('');
  return (
    <SecretField
      label="Password"
      hint="At least 8 characters"
      value={secret}
      onChange={setSecret}
      autoComplete="new-password"
    />
  );
}`,
  },
  {
    name: 'amount-picker',
    title: 'Amount picker',
    about: 'A few amounts side by side, and one surface that goes to the one that you choose.',
    example: `import { AmountPicker } from '@/components/piktly/amount-picker';

export function Example() {
  return <AmountPicker label="How many a month?" amounts={[100, 500, 1000, 2500]} defaultValue={500} />;
}`,
  },
  {
    name: 'month-days',
    title: 'Month days',
    about: 'A month in which the free days are paper. Choose one, and the other weeks fold into its week.',
    example: `'use client';

import { useState } from 'react';
import { fromText } from '@/components/piktly/date-picker/days';
import { MonthDays } from '@/components/piktly/month-days';

const free = new Set([4, 5, 6, 11, 13, 19, 20].map((day) => fromText(\`2027-01-\${String(day).padStart(2, '0')}\`)!));

export function Example() {
  const [month, setMonth] = useState(fromText('2027-01-01')!);
  const [day, setDay] = useState<number | null>(null);
  return (
    <MonthDays
      month={month}
      onMonth={setMonth}
      free={free}
      value={day}
      onChange={setDay}
      folded={day !== null}
      onUnfold={() => setDay(null)}
    />
  );
}`,
  },
  {
    name: 'time-slips',
    title: 'Time slips',
    about:
      'Times on slips of paper, dealt from one pile. Take one, and the others go under it. Press it, and they come back.',
    example: `'use client';

import { useState } from 'react';
import { TimeSlips } from '@/components/piktly/time-slips';

const items = ['9:00', '10:30', '14:00', '15:30'].map((label) => ({ id: label, label }));

export function Example() {
  const [at, setAt] = useState<string | null>(null);
  const [folded, setFolded] = useState(false);
  return (
    <TimeSlips
      label="Times on Tuesday"
      items={items}
      value={at}
      onChange={(id) => {
        setAt(id);
        setFolded(true);
      }}
      folded={folded}
      onUnfold={() => setFolded(false)}
    />
  );
}`,
  },
  {
    name: 'receipt-button',
    title: 'Receipt button',
    about: 'A button that becomes what it did. It never leaves its place, so the keyboard does not lose it.',
    example: `'use client';

import { useState } from 'react';
import { ReceiptButton } from '@/components/piktly/receipt-button';

export function Example() {
  const [done, setDone] = useState(false);
  return (
    <ReceiptButton
      strong
      label={done ? 'Added to your calendar' : 'Add to calendar'}
      shape={done ? 'check' : 'calendar'}
      over={done ? 'good' : undefined}
      onPress={() => setDone(true)}
    />
  );
}`,
  },
  {
    name: 'day-switch',
    title: 'Day switch',
    about: 'Light or dark. The sun goes across, is the moon when it gets there, and falls asleep.',
    example: `'use client';

import { DaySwitch } from '@/components/piktly/day-switch';

export function Example() {
  return <DaySwitch onChange={(night) => document.documentElement.classList.toggle('dark', night)} />;
}`,
  },
  {
    name: 'open-book',
    title: 'Open book',
    about:
      'Two pages, and a pen that marks the line that is meant. On a phone there is one page at a time, and the other is turned to.',
    example: `import { OpenBook } from '@/components/piktly/open-book';

export function Example({ page, line }: { page: number; line: number }) {
  return (
    <OpenBook
      pages={[
        {
          title: 'Refund policy',
          lines: ['We refund every payment within 30 days.', 'It goes back to your card in three to five days.'],
        },
        { title: 'Closing your account', lines: ['You can cancel at any time.', 'We keep your files for 90 days.'] },
      ]}
      page={page}
      line={line}
    />
  );
}`,
  },
  {
    name: 'book-spine',
    title: 'Book spine',
    about: 'The back of a book, with its title. Put a few of them beside each other, and it is a shelf.',
    example: `import { BookSpine } from '@/components/piktly/book-spine';

export function Example() {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 240 }}>
      <BookSpine title="Refunds" color="#ffc83a" tall={0.74} />
      <BookSpine title="Signing in" color="#ff8a70" tall={0.9} />
    </div>
  );
}`,
  },
  {
    name: 'source-book',
    title: 'Source book',
    about:
      'An answer, and the open book that it is from. A string goes from each sentence to its line, and under the page to the other side.',
    example: `import { SourceBook } from '@/components/piktly/source-book';

export function Example() {
  return (
    <SourceBook
      question="Do I get my money back?"
      parts={[
        { text: 'Yes, if you paid less than 30 days ago.', page: 0, line: 0 },
        { text: 'It takes three to five days.', page: 0, line: 1 },
      ]}
      pages={[
        {
          title: 'Refund policy',
          lines: ['We refund every payment within 30 days.', 'It goes back to your card in three to five days.'],
        },
        { title: 'Closing your account', lines: ['You can cancel at any time.', 'We keep your files for 90 days.'] },
      ]}
    />
  );
}`,
  },
  {
    name: 'page-shelf',
    title: 'Page shelf',
    about:
      'Your help pages as books, and an empty place for everything that people ask and no page says. Write it, and the book is put in.',
    example: `import { PageShelf } from '@/components/piktly/page-shelf';

export function Example() {
  return (
    <PageShelf
      books={[
        { title: 'Inviting people', color: '#6f8ffb', tall: 0.86 },
        { title: 'Refunds', color: '#ffc83a', tall: 0.74 },
        { title: 'Signing in', color: '#ff8a70', tall: 0.8 },
      ]}
      between={[1]}
      gaps={[
        {
          id: 'schools',
          question: 'Is there a price for schools?',
          title: 'For schools',
          color: '#fff3d6',
          people: 12,
          draft: 'Schools pay half. Write to us from your school address.',
        },
      ]}
    />
  );
}`,
  },
  {
    name: 'marked-text',
    title: 'Marked text',
    about: 'Words with some of them marked, like with a felt pen. Say from which letter to which one.',
    example: `import { MarkedText } from '@/components/piktly/marked-text';

export function Example() {
  return <MarkedText text="Refunds take three to five days." at={[[13, 31]]} />;
}`,
  },
  {
    name: 'paper-friend',
    title: 'Paper friend',
    about:
      'Somebody made of folded paper, in seven shapes and any colour. They look at what you do, hold things, and you see how they feel.',
    example: `import { PaperFriend } from '@/components/piktly/paper-friend';

export function Example({ sent }: { sent: boolean }) {
  return <PaperFriend shape="cat" color="#ff6a4d" mood={sent ? 'happy' : 'waits'} size={140} />;
}`,
  },
  {
    name: 'paper-eyes',
    title: 'Paper eyes',
    about:
      'A pair of eyes for anything: a button, a card, your logo. They follow the pointer, blink, and have four moods.',
    example: `import { PaperEyes } from '@/components/piktly/paper-eyes';

export function Example() {
  return <PaperEyes mood="waits" mouth size={120} />;
}`,
  },
  {
    name: 'paper-mouth',
    title: 'Paper mouth',
    about: 'A face in the corner. Its mouth opens, and is the room for whatever you put in.',
    example: `import { PaperMouth } from '@/components/piktly/paper-mouth';

export function Example() {
  return (
    <PaperMouth label="Tell us what you think" title="Feedback">
      <p>Anything can stand here: a form, a list, a conversation.</p>
    </PaperMouth>
  );
}`,
  },
  {
    name: 'paper-letters',
    title: 'Paper letters',
    about:
      'A name folded from strips of paper, as wide as there is room. Pull a letter up, or press one, and all of them jump.',
    example: `import { PaperWord } from '@/components/piktly/paper-letters';

export function Example() {
  return <PaperWord text="Piktly" colors={['#ffc83a', '#ff6a4d', '#a9d3ff', '#ff9ec4', '#14a06a']} />;
}`,
  },
  {
    name: 'paper-things',
    title: 'Paper things',
    about: 'A slip with your own words, a calendar and a pencil: alone, or in the hand of a paper friend.',
    example: `import { PaperFriend } from '@/components/piktly/paper-friend';
import { PaperSlip, PaperThing } from '@/components/piktly/paper-things';

export function Example() {
  return (
    <>
      <PaperThing size={96}>
        <PaperSlip text="$48" />
      </PaperThing>
      <PaperFriend shape="hill" color="#3f6cf6" holds={<PaperSlip text="$48" />} />
    </>
  );
}`,
  },
  {
    name: 'waiting-line',
    title: 'Waiting line',
    about:
      'People who wait behind something and look over its edge. When one has what they came for, they are glad and leave; taken back, they are there again.',
    example: `import { WaitingLine } from '@/components/piktly/waiting-line';

export function Example({ open, done }: { open: string; done: string[] }) {
  return (
    <WaitingLine
      people={[
        { id: 'maya', shape: 'hill', color: '#3f6cf6', at: 20 },
        { id: 'tom', shape: 'cat', color: '#ff6a4d', at: 70 },
      ]}
      now={open}
      gone={done}
    >
      <section>What they wait for</section>
    </WaitingLine>
  );
}`,
  },
  {
    name: 'speech-bubble',
    title: 'Speech bubble',
    about:
      'A bubble with two sides. Point at it or press it, and the other side grows from where you touched it.',
    example: `import { SpeechBubble } from '@/components/piktly/speech-bubble';

export function Example() {
  return (
    <SpeechBubble
      text="Bonjour, où est mon colis ?"
      lang="fr"
      back="Hi, where is my parcel?"
      backLang="en"
      label="French"
    />
  );
}`,
  },
  {
    name: 'language-bubbles',
    title: 'Language bubbles',
    about: 'The same question in every language, as large as it was said. Point at one, and it is in yours.',
    example: `import { LanguageBubbles } from '@/components/piktly/language-bubbles';

export function Example() {
  return (
    <LanguageBubbles
      yours="Where is my parcel?"
      items={[
        { lang: 'fr', label: 'French', text: 'Où est mon colis ?', color: '#ffc83a' },
        { lang: 'de', label: 'German', text: 'Wo ist mein Paket?', color: '#fffdf8' },
        { lang: 'es', label: 'Spanish', text: '¿Dónde está mi paquete?', color: '#ff9ec4' },
      ]}
    />
  );
}`,
  },
  {
    name: 'paper-pile',
    title: 'Paper pile',
    about:
      'A number that you can see: one sheet of paper for each. The marked ones on top can be lifted off.',
    example: `import { PaperPile } from '@/components/piktly/paper-pile';

export function Example({ up }: { up: boolean }) {
  return <PaperPile count={24} marked={6} lifted={up} size={130} />;
}`,
  },
  {
    name: 'week-stacks',
    title: 'Week stacks',
    about:
      'A week as piles of paper, with one sheet for everything that was done. Choose a day, and the ones you were asked about are lifted off.',
    example: `import { WeekStacks } from '@/components/piktly/week-stacks';

const days = [
  { label: 'Mon', name: 'Monday', alone: 38, shared: 6, reply: 40 },
  { label: 'Tue', name: 'Tuesday', alone: 44, shared: 5, reply: 38 },
  { label: 'Wed', name: 'Wednesday', alone: 41, shared: 9, reply: 52 },
  { label: 'Thu', name: 'Thursday', alone: 47, shared: 4, reply: 35 },
  { label: 'Fri', name: 'Friday', alone: 36, shared: 3, reply: 33 },
];

export function Example() {
  return <WeekStacks agent="Askerby" days={days} reply={40} />;
}`,
  },
  {
    name: 'cut-strip',
    title: 'Cut strip',
    about:
      'One number before and now, as a strip of paper. It is as long as it was, and then the rest is cut off. Hold on to it, and the pieces go together again.',
    example: `import { CutStrip } from '@/components/piktly/cut-strip';

export function Example() {
  return (
    <CutStrip
      label="Until the first reply"
      before={{ value: 540, text: '9 hours' }}
      now={{ value: 20, text: '20 minutes' }}
      piece="8 hours 40 minutes less to wait"
      rule={9}
    />
  );
}`,
  },
  {
    name: 'plug-cord',
    title: 'Plug cord',
    about:
      'A cord with a plug, for inside an `<svg>`. Give it a socket, and it goes there; take that away, and it hangs again.',
    example: `'use client';

import { useState } from 'react';
import { PlugCord } from '@/components/piktly/plug-cord';

export function Example() {
  const [on, setOn] = useState(false);
  return (
    <>
      <svg viewBox="0 0 300 200" aria-hidden="true">
        <PlugCord from={[60, 40]} to={on ? [220, 120] : undefined} />
      </svg>
      <button type="button" aria-pressed={on} onClick={() => setOn(!on)}>
        Stripe
      </button>
    </>
  );
}`,
  },
  {
    name: 'paper-tag',
    title: 'Paper tag',
    about: 'A label on a string, with a few facts on it. Brush against it, and it swings.',
    example: `import { PaperTag } from '@/components/piktly/paper-tag';

export function Example() {
  return (
    <PaperTag
      title="Halfmoon Bikes"
      items={[
        { label: 'Makes', text: 'Bikes to order' },
        { label: 'Team', text: '6 people' },
      ]}
    />
  );
}`,
  },
  {
    name: 'paper-sky',
    title: 'Paper sky',
    about:
      'A sky of paper over hills. The sun goes to the time that you give it, and everything has the light of that hour.',
    example: `import { PaperSky } from '@/components/piktly/paper-sky';

export function Example({ hour }: { hour: number }) {
  return (
    <div style={{ height: 260 }}>
      <PaperSky hour={hour} />
    </div>
  );
}`,
  },
  {
    name: 'paper-bike',
    title: 'Paper bike',
    about:
      'A bicycle made of paper. It can be built from its parts, in your colours, and when it goes somewhere its wheels turn exactly that far.',
    example: `import { PaperBike } from '@/components/piktly/paper-bike';

export function Example() {
  return <PaperBike built={3} color="#ff6a4d" size={280} />;
}`,
  },
  {
    name: 'bike-road',
    title: 'Bike road',
    about:
      'A road over a hill of paper. Somebody rides in once and stops. Press them, and they ride a round.',
    example: `'use client';

import { BikeRoad } from '@/components/piktly/bike-road';
import { PaperBike } from '@/components/piktly/paper-bike';
import { PaperFriend } from '@/components/piktly/paper-friend';

export function Example() {
  return (
    <BikeRoad label="Ride a round" size={220}>
      {(gone) => (
        <PaperBike gone={gone} size="100%" rider={<PaperFriend shape="block" color="#ff6a4d" size="100%" />} />
      )}
    </BikeRoad>
  );
}`,
  },
  {
    name: 'work-day',
    title: 'Work day',
    about:
      'The end of a day at work: how much is left, when somebody goes home, and what there was time for besides.',
    example: `import { PaperFriend } from '@/components/piktly/paper-friend';
import { WorkDay } from '@/components/piktly/work-day';

export function Example() {
  return (
    <div style={{ height: 520 }}>
      <WorkDay
        when="March"
        left={9}
        home={18.25}
        built={2}
        friend={<PaperFriend shape="block" color="#ff6a4d" size="100%" />}
      />
    </div>
  );
}`,
  },
  {
    name: 'paper-door',
    title: 'Paper door',
    about:
      'A front door with a round window. Somebody looks out, closes the blind while a password is written, and opens when it is right.',
    example: `import { PaperDoor } from '@/components/piktly/paper-door';
import { PaperFriend } from '@/components/piktly/paper-friend';

export function Example({ open, secret }: { open: boolean; secret: boolean }) {
  return (
    <PaperDoor name="Askerby" open={open} blind={secret}>
      <PaperFriend shape="hill" color="#ffc83a" size="88%" mood={open ? 'happy' : 'waits'} />
    </PaperDoor>
  );
}`,
  },
  {
    name: 'opening-product',
    title: 'Opening with a product',
    about:
      'A first screen for a product that can speak for itself. What it is, what to press and the product are there at once. Put all of it on any background.',
    example: `'use client';

import { Folds } from '@/components/piktly/folds';
import { OpeningProduct } from '@/components/piktly/opening-product';

export function Example() {
  return (
    <OpeningProduct
      title="Support that asks before it acts"
      text="It answers from your own help pages, and asks you first about anything that costs money."
      note="No card needed."
      product={<img src="/product.png" alt="The inbox, with a refund that waits for your answer" />}
      on={(page) => (
        <Folds one={false} fade={0} part={0} fold={0.5}>
          {page}
        </Folds>
      )}
    >
      <a className="pkm-pill" data-strong href="/sign-up">
        Start free
      </a>
    </OpeningProduct>
  );
}`,
  },
  {
    name: 'story-opening',
    title: 'Story opening',
    about:
      'How a customer’s story begins: whose it is, what happened in one line, the facts beside it, and a picture they can walk into.',
    example: `import { PaperTag } from '@/components/piktly/paper-tag';
import { StoryOpening } from '@/components/piktly/story-opening';

export function Example() {
  return (
    <StoryOpening
      back={{ label: 'All stories', href: '/customers' }}
      whose="Halfmoon Bikes"
      title="One person, 9,000 customers, and home by five"
      text="Owen Farrell answers every customer, and for a year that left him no time to build a bike."
    >
      <PaperTag title="Halfmoon Bikes" items={[{ label: 'Team', text: '6 people, 1 in support' }]} />
    </StoryOpening>
  );
}`,
  },
  {
    name: 'story-steps',
    title: 'Story steps',
    about:
      'A text in steps, and one picture that stays beside it while you read. The picture changes with what you read, and never jumps ahead.',
    example: `'use client';

import { StorySteps } from '@/components/piktly/story-steps';

export function Example() {
  return (
    <StorySteps
      label="Halfmoon Bikes, from January to June"
      items={[
        { id: 'january', when: 'January', title: 'Sixty questions a day', text: <p>One person answered them.</p> },
        { id: 'june', when: 'June', title: 'Home at five', text: <p>Two in three are solved already.</p> },
      ]}
      picture={(now) => <img src={\`/story-\${now + 1}.webp\`} alt="" />}
    />
  );
}`,
  },
  {
    name: 'customer-names',
    title: 'Customer names',
    about:
      'Who uses it, in one quiet row. It does not move. A name can have its sign, be a logo, or lead to a story.',
    example: `import { CustomerNames } from '@/components/piktly/customer-names';

export function Example() {
  return (
    <CustomerNames
      title="Teams that let it answer"
      items={[{ name: 'Paper Harbour' }, { name: 'Halfmoon Bikes', href: '/customers/halfmoon' }, { name: 'Oatwell' }]}
    />
  );
}`,
  },
  {
    name: 'agent-start',
    title: 'Agent start',
    about:
      'How to begin with an agent, in three steps that can be done right here: let it read your pages, ask it what your customers ask, and decide where it answers.',
    example: `import { AgentStart } from '@/components/piktly/agent-start';

export function Example() {
  return (
    <AgentStart
      steps={[
        { title: 'Let it read your help pages', text: 'Give it the address.' },
        { title: 'Ask it what your customers ask', text: 'Every answer names its page.' },
        { title: 'Choose where it answers', text: 'Begin with one place.' },
      ]}
      address="help.yourcompany.com"
      pages={['Inviting people', 'Refund policy', 'Signing in']}
      trials={[
        { question: 'Can I get my money back?', answer: 'Yes, within 30 days of paying.', from: 'Refund policy' },
        { question: 'Do schools pay less?' },
      ]}
      places={[
        { id: 'chat', label: 'Chat on your website', text: 'Day and night', on: true },
        { id: 'email', label: 'Email', text: 'In the inbox that you have' },
      ]}
      careful={{ label: 'Show me every reply first', text: 'It writes, and you send', on: true }}
      result={(places, careful) =>
        \`It \${careful ? 'writes' : 'sends'} replies for \${places.map((one) => one.label).join(' and ') || 'nobody yet'}.\`
      }
    />
  );
}`,
  },
  {
    name: 'works-with',
    title: 'Works with',
    about:
      'Press the tools that you have, and see what can be done with them, and what each of the others would add. The plugs go into their sockets.',
    example: `import { WorksWith } from '@/components/piktly/works-with';

export function Example() {
  return (
    <WorksWith
      agent="Askerby"
      groups={[
        { title: 'Where people write', tools: [{ id: 'gmail', name: 'Gmail', on: true }, { id: 'slack', name: 'Slack' }] },
        { title: 'What it can look up', tools: [{ id: 'stripe', name: 'Stripe', on: true }] },
      ]}
      abilities={[
        { text: 'Answers emails', with: ['gmail'] },
        { text: 'Pays money back', with: ['stripe'] },
        { text: 'Asks you in Slack', with: ['slack'] },
      ]}
    />
  );
}`,
  },
  {
    name: 'quote-picker',
    title: 'Quote picker',
    about:
      'What customers say, one at a time and large enough to be read, with everybody who said something beside it.',
    example: `import { QuotePicker } from '@/components/piktly/quote-picker';

export function Example() {
  return (
    <QuotePicker
      label="What customers say"
      items={[
        { text: 'I get my evenings.', name: 'Owen Farrell', role: 'Halfmoon Bikes', fact: 'Replies in two minutes' },
        { text: 'It says when it doesn’t know. That’s why I trust it.', name: 'Ines Duarte', role: 'Paper Harbour' },
      ]}
    />
  );
}`,
  },
  {
    name: 'show-tile',
    title: 'Show tiles',
    about:
      'Large tiles, each with one thing that works in it. A wide one has a row for itself, with its words above or beside. Any colour, any picture.',
    example: `import { ShowTile, ShowTiles } from '@/components/piktly/show-tile';
import { SpeechBubble } from '@/components/piktly/speech-bubble';

export function Example() {
  return (
    <ShowTiles>
      <ShowTile color="#6b4bea" ink="#fff" title="Every language" text="It answers in theirs, and shows you yours.">
        <SpeechBubble text="Où est mon colis ?" back="Where is my parcel?" lang="fr" backLang="en" />
      </ShowTile>
      <ShowTile title="Your own words" text="It writes the way you do.">
        <p>Something that can be pressed.</p>
      </ShowTile>
    </ShowTiles>
  );
}`,
  },
  {
    name: 'page-part',
    title: 'Page part',
    about:
      'One part of a page: what it is called, one sentence about it, and the thing itself, with the same room around every one of them.',
    example: `import { PagePart } from '@/components/piktly/page-part';

export function Example() {
  return (
    <PagePart id="pricing" title="Pay for what it solves" text="Change or cancel at any time.">
      <p>The thing itself.</p>
    </PagePart>
  );
}`,
  },
  {
    name: 'plan-fit',
    title: 'Plan fit',
    about:
      'Say how much you need, and every plan says what it would cost you. The one that costs least is marked, whichever that is.',
    example: `import { PlanFit } from '@/components/piktly/plan-fit';

export function Example() {
  return (
    <PlanFit
      amounts={[100, 500, 1000, 5000]}
      defaultAmount={500}
      plans={[
        { id: 'free', name: 'Free', text: 'To try it', price: 0, included: 100, features: ['One place'] },
        { id: 'team', name: 'Team', text: 'For most', price: 48, included: 1000, extra: 0.05, features: ['Every place'] },
      ]}
      action={(plan, { best }) => (
        <a className="pkm-pill" data-strong={best || undefined} href={\`/sign-up?plan=\${plan.id}\`}>
          Start with {plan.name}
        </a>
      )}
    />
  );
}`,
  },
  {
    name: 'demo-booking',
    title: 'Demo booking',
    about:
      'A day, a time and a name. What you choose stays, and the rest folds into it. The sky shows what time of the day it will be, for you and for them.',
    example: `'use client';

import { DemoBooking } from '@/components/piktly/demo-booking';
import { book, freeTimes } from '@/lib/calendar'; // yours

export function Example() {
  return (
    <DemoBooking
      text="30 minutes with Lena, by video"
      host={{ name: 'Lena', zone: 'Europe/Lisbon' }}
      free={freeTimes} // (from, to) => dates as ISO strings
      onBook={book} // give back 'taken' if somebody was faster
      after={({ email }) => \`The invitation is on its way to \${email}.\`}
    />
  );
}`,
  },
  {
    name: 'help-shelf',
    title: 'Help shelf',
    about:
      'Your help pages as books on a shelf. Write a word, and the pages that say something about it come up out of their books, also when it was written wrong.',
    modules: ['help-shelf', 'find'],
    example: `import { HelpShelf, type HelpBook } from '@/components/piktly/help-shelf';
const books: HelpBook[] = [
  {
    id: 'money',
    title: 'Money',
    color: '#ffc83a',
    pages: [
      {
        id: 'refunds',
        title: 'Refunds',
        href: '/help/refunds',
        text: ['We refund every payment within 30 days.', ['Open Settings, then Billing.', 'Press Refund.']],
      },
    ],
  },
];

export function Example() {
  return <HelpShelf title="What would you like to know?" books={books} most={['refunds']} />;
}`,
  },
  {
    name: 'help-book',
    title: 'Help book',
    about:
      'One help page, in its book. What else is in it stands on the left, and another page is turned to. What you looked for is marked.',
    example: `import { HelpBook } from '@/components/piktly/help-book';
import type { HelpBook as Book } from '@/components/piktly/help-shelf';

const book: Book = {
  id: 'money',
  title: 'Money',
  color: '#ffc83a',
  pages: [
    {
      id: 'refunds',
      title: 'Refunds',
      href: '/help/refunds',
      text: ['We refund every payment within 30 days.', ['Open Settings, then Billing.', 'Press Refund.']],
    },
  ],
};

export function Example({ page }: { page: string }) {
  return <HelpBook book={book} page={page} back={{ label: 'All help pages', href: '/help' }} />;
}`,
  },
  {
    name: 'account-form',
    title: 'Account form',
    about:
      'Signing in, signing up and a new password: three pages in one form. What two of them share stays where it is, and a code from the mail takes the place of the fields.',
    example: `'use client';

import { AccountForm, type AccountPage } from '@/components/piktly/account-form';
import { checkCode, sendCode, setPassword, signIn, signUp } from '@/lib/auth'; // yours

export function Example({ page }: { page: AccountPage }) {
  return (
    <AccountForm
      page={page}
      links={{ in: '/sign-in', up: '/sign-up', forgot: '/new-password' }}
      onSignIn={signIn} // throw an Error to say what is wrong
      onSignUp={signUp}
      onForgot={sendCode}
      onCode={checkCode}
      onPassword={setPassword}
      after={<a href="/app">Open the app</a>}
    />
  );
}`,
  },
  {
    name: 'door-sign-in',
    title: 'Door sign-in',
    about:
      'Signing in, signing up and a new password: three pages in front of one door. Somebody looks out of its window, closes the blind while you write your password, and opens when it is right.',
    example: `'use client';

import { DoorSignIn, type DoorPage } from '@/components/piktly/door-sign-in';
import { PaperFriend } from '@/components/piktly/paper-friend';
import { checkCode, sendCode, setPassword, signIn, signUp } from '@/lib/auth'; // yours

export function Example({ page }: { page: DoorPage }) {
  return (
    <DoorSignIn
      page={page}
      links={{ in: '/sign-in', up: '/sign-up', forgot: '/new-password' }}
      onSignIn={signIn} // throw an Error, and the door stays shut and says why
      onSignUp={signUp}
      onForgot={sendCode}
      onCode={checkCode}
      onPassword={setPassword}
      home="Askerby"
      friend={({ mood, look }) => <PaperFriend shape="hill" color="#ffc83a" size="88%" mood={mood} look={look} />}
      after={<a href="/app">Come in</a>}
    />
  );
}`,
  },
  {
    name: 'closing-start',
    title: 'Closing with a start',
    about: 'The last thing on a page: what to do now, and the form for it. Put it on any background.',
    example: `'use client';

import { ClosingStart } from '@/components/piktly/closing-start';
import { EmailSignUp } from '@/components/piktly/email-sign-up';
import { join } from '@/lib/people'; // yours

export function Example() {
  return (
    <ClosingStart title="Let it answer the next one" text="Nothing goes out without you until you say so.">
      <EmailSignUp title="Start free" text="For 100 conversations a month." button="Start" onJoin={join} />
    </ClosingStart>
  );
}`,
  },
  {
    name: 'footer-paper',
    title: 'Paper footer',
    about:
      'The end of a page: every link that people come for, and your name in paper, whose letters look at the link you point at.',
    example: `import { FooterPaper } from '@/components/piktly/footer-paper';

export function Example() {
  return (
    <FooterPaper
      name="Askerby"
      logo={<strong>Askerby</strong>}
      text="Support that asks before it acts."
      colors={['#ffc83a', '#ff6a4d', '#a9d3ff', '#ff9ec4', '#14a06a']}
      links={[{ title: 'Product', items: [{ label: 'Pricing', href: '/pricing' }] }]}
      note="© 2027 Askerby"
    />
  );
}`,
  },
  {
    name: 'landing-paper',
    title: 'Askerby',
    about:
      'A whole website on folded paper, for software in which an agent answers customers: the first page with the product at work, a customer’s story, a help centre to search, and signing in, signing up and a new password. All words are in one file, all addresses in another, and everything that needs your server in a third.',
    modules: ['landing-paper', 'customer-story', 'help-centre', 'front-door'],
    example: `// app/page.tsx
import { LandingPaper, LandingPaperDoor, LandingPaperHelp, LandingPaperStory } from '@/components/piktly/landing-paper';

export default function Page() {
  return <LandingPaper />;
}

// The other pages, at the addresses in landing-paper/addresses.ts
export const Story = () => <LandingPaperStory />; // app/customers/halfmoon/page.tsx
export const Help = () => <LandingPaperHelp />; // app/help/page.tsx
export const HelpPage = ({ page }: { page: string }) => <LandingPaperHelp page={page} />; // app/help/[page]/page.tsx
export const SignIn = () => <LandingPaperDoor page="in" />; // app/sign-in/page.tsx, and 'up' and 'forgot'`,
  },
];
