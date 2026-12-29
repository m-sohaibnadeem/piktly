import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { ChatLine } from '../chat-line/chat-line';
import { cx, say as fill, useValue } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import { useFollow } from '../../foundation/follow';
import { safeLink } from '../../foundation/link';
import type { Look, Mood } from '../paper-eyes/paper-eyes';
import { PaperMouth } from '../paper-mouth/paper-mouth';
import { ReceiptButton } from '../receipt-button/receipt-button';
import { ReplyLine } from '../reply-line/reply-line';
import { useTalk, type Ask, type ChatLineData, type FindPerson, type Line } from './talk';
import './chat-button.css';

export type { ChatHelp, ChatLineData, ChatLink, ChatPerson, ChatReply } from './talk';

const WORDS = {
  open: 'Ask {name}',
  write: 'Write to {name}',
  hint: 'Your question',
  talk: 'Conversation',
  ideas: 'Things you could ask',
  you: 'You',
  close: 'Close the conversation',
  news: '{n} new',
  wait: 'One moment',
  failed: 'That didn’t get through.',
  again: 'Try again',
  helped: 'That helped',
  glad: 'Glad to hear it',
  person: 'Ask a person',
  ask: 'I’d like to talk to a person.',
  find: 'Asking the team',
  here: '{name} is here, and has read what we wrote.',
  nobody: 'Nobody is free right now.',
};

export type ChatButtonHandle = {
  open: () => void;
  close: () => void;
  /** Opens it, and asks this. */
  ask: (text: string) => void;
  /** Something that comes from outside, such as a person of your team who writes. */
  say: (text: string, who?: 'agent' | 'person') => void;
};

export type ChatButtonProps = {
  /** Who answers. */
  name: string;
  /** Under the name: "Answers at once". */
  text?: string;
  /** The first line. */
  hello: string;
  /** Things that people can ask with one press, while nothing was said yet. */
  ideas?: string[];
  /**
   * Give back the answer, or the words as they come, from your server or an AI SDK. Throw an Error to say
   * what went wrong.
   */
  onAsk: Ask;
  /** Finds somebody of your team. Without it, there is no button for it. */
  onPerson?: FindPerson;
  /** They said that an answer helped. */
  onHelped?: (line: ChatLineData) => void;
  /** Under the line where you write. */
  note?: ReactNode;
  /** What was said before, on another page or another day. */
  defaultLines?: ChatLineData[];
  /** Keep these for the next page. */
  onLines?: (lines: ChatLineData[]) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  place?: 'corner' | 'here';
  /** A selector for something at the end of the page that it should not cover. */
  above?: string;
  words?: Partial<typeof WORDS>;
  ref?: Ref<ChatButtonHandle>;
  className?: string;
};

const NONE: ChatLineData[] = [];
const PHONE = '(max-width: 560px)';

/** Your agent in the corner of your website. It opens its mouth, and that is the conversation. */
export function ChatButton({
  name,
  text,
  hello,
  ideas = [],
  onAsk,
  onPerson,
  onHelped,
  note,
  defaultLines = NONE,
  onLines,
  open: given,
  defaultOpen = false,
  onOpenChange,
  place,
  above,
  words,
  ref,
  className,
}: ChatButtonProps) {
  const labels = { ...WORDS, ...words };
  const [open, setOpen] = useValue(given, defaultOpen, onOpenChange);
  const [news, setNews] = useState(0);
  const [draft, setDraft] = useState('');
  const [glad, setGlad] = useState(false);
  const [written, setWritten] = useState<Set<number>>(() => new Set(defaultLines.map((line) => line.id)));
  const scroll = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const isOpen = useRef(open);
  useEffect(() => {
    isOpen.current = open;
  }, [open]);

  const talk = useTalk({
    first: defaultLines,
    onAsk,
    onPerson,
    onLines,
    onNew: () => !isOpen.current && setNews((n) => n + 1),
    words: labels,
  });
  const { lines, person, busy } = talk;
  const last = lines[lines.length - 1] as Line | undefined;
  const writing = busy || (!!last && last.who !== 'you' && !written.has(last.id));
  const { resume } = useFollow(writing && open, scroll);

  if (open && news) setNews(0);

  /* It opens at the newest line. */
  useEffect(() => {
    if (open) scroll.current!.scrollTop = scroll.current!.scrollHeight;
  }, [open]);

  useEffect(() => {
    if (!glad) return;
    const timer = setTimeout(() => setGlad(false), 2600);
    return () => clearTimeout(timer);
  }, [glad]);

  const send = (value: string, origin?: DOMRect) => {
    resume();
    setGlad(false);
    talk.send(value, origin);
  };

  useImperativeHandle(ref, () => ({
    open: () => setOpen(true),
    close: () => setOpen(false),
    ask: (value) => {
      setOpen(true);
      send(value);
    },
    say: talk.say,
  }));

  /** Where a pressed button stands. It goes, so the keyboard moves on: to the line, or on a phone to the conversation. */
  const boxOf = (event: MouseEvent) => {
    const line = matchMedia('(pointer: fine)').matches && foot.current!.querySelector('textarea');
    (line || scroll.current!).focus({ preventScroll: true });
    return event.currentTarget.getBoundingClientRect();
  };
  const fresh = !lines.some((line) => line.who === 'you');

  /* It reads along while you write, and looks at its own words while it answers. */
  const column = Math.min(1, (draft.length % 34) / 34);
  const look: Look = open && draft ? [column * 1.7 - 0.9, 0.95] : writing && open ? [-0.45, 0.8] : 'pointer';
  const mood: Mood = glad ? 'happy' : busy ? 'asks' : person && open ? 'rests' : news ? 'happy' : 'waits';

  /* On a phone it lies over the page that you want to see. */
  const follow = (href: string) => {
    if (href.startsWith('#') && matchMedia(PHONE).matches) setOpen(false);
  };

  const after = (line: Line) => {
    if (line.state === 'failed')
      return (
        line.again && (
          <div className="pkm-chat-after">
            <button type="button" className="pkm-pill" data-small onClick={line.again}>
              {labels.again}
            </button>
          </div>
        )
      );
    if (line.who === 'you' || !written.has(line.id)) return null;
    const links = (line.links ?? []).filter((link) => safeLink(link.href));
    const asks = line === last && !person && !busy;

    return (
      <>
        {links.length > 0 && (
          <div className="pkm-chat-after">
            {links.map((link) => (
              <a
                key={link.href}
                className="pkm-pill"
                data-small
                href={safeLink(link.href)}
                onClick={() => follow(link.href)}
              >
                {link.label}
              </a>
            ))}
          </div>
        )}
        <Fold open={asks || !!line.helped}>
          <div className="pkm-chat-after">
            {!line.person && (
              <ReceiptButton
                label={line.helped ? labels.glad : labels.helped}
                shape={line.helped ? 'check' : null}
                over={line.helped ? 'good' : undefined}
                onPress={() => {
                  talk.change(line.id, { helped: true });
                  setGlad(true);
                  onHelped?.(line);
                }}
              />
            )}
            {onPerson && asks && !line.helped && (
              <button
                type="button"
                className="pkm-pill"
                data-strong={line.person || undefined}
                onClick={(event) => {
                  resume();
                  talk.findPerson(boxOf(event));
                }}
              >
                {labels.person}
              </button>
            )}
          </div>
        </Fold>
      </>
    );
  };

  const offers = fresh ? ideas : (!busy && !person && last && written.has(last.id) && last.next) || [];

  return (
    <PaperMouth
      className={cx('pkm-chat', className)}
      label={fill(labels.open, { name })}
      title={person?.name ?? name}
      text={person ? person.text : text}
      open={open}
      onOpenChange={setOpen}
      mood={mood}
      look={look}
      news={news}
      behind={person?.friend}
      place={place}
      above={above}
      words={{ close: labels.close, news: labels.news }}
    >
      <div ref={scroll} className="pkm-chat-scroll" tabIndex={0} role="region" aria-label={labels.talk}>
        <div role="log" className="pkm-chat-lines">
          <ChatLine old text={hello} name={name} />
          {lines.map((line) => (
            <ChatLine
              key={line.id}
              mine={line.who === 'you'}
              name={line.who === 'you' ? labels.you : line.who === 'person' ? (person?.name ?? '') : name}
              tone={line.who === 'person' ? person?.tone : undefined}
              text={line.text}
              wait={line.wait}
              live={line.state === 'live'}
              failed={line.state === 'failed'}
              old={line.old}
              from={line.from}
              href={safeLink(line.href)}
              onFollow={follow}
              origin={line.origin}
              onWritten={() => setWritten((all) => (all.has(line.id) ? all : new Set(all).add(line.id)))}
            >
              {after(line)}
            </ChatLine>
          ))}
        </div>
        <Fold open={offers.length > 0} className="pkm-chat-offers">
          <div role="group" aria-label={labels.ideas}>
            {offers.map((idea) => (
              <button
                key={idea}
                type="button"
                className="pkm-pill"
                onClick={(event) => send(idea, boxOf(event))}
              >
                {idea}
              </button>
            ))}
          </div>
        </Fold>
      </div>
      <div ref={foot} className="pkm-chat-foot">
        <ReplyLine
          label={fill(labels.write, { name: person?.name ?? name })}
          hint={person ? undefined : labels.hint}
          value={draft}
          onChange={setDraft}
          onSend={send}
          busy={busy}
          onStop={talk.stop}
        />
        {note && <p>{note}</p>}
      </div>
    </PaperMouth>
  );
}
