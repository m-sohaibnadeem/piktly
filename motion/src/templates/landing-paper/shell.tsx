/** What every page has: the bar, the last part, the footer and the chat. */
import { createRef, type ReactNode } from 'react';
import { ChatButton, type ChatButtonHandle } from '../../components/chat-button/chat-button';
import { ClosingStart } from '../../sections/closing-start/closing-start';
import { DaySwitch } from '../../components/day-switch/day-switch';
import { EmailSignUp } from '../../components/email-sign-up/email-sign-up';
import { Folds } from '../../backgrounds/folds/folds';
import { FooterPaper } from '../../sections/footer-paper/footer-paper';
import { NavigationBar } from '../../sections/navigation-bar/navigation-bar';
import { PaperFriend } from '../../components/paper-friend/paper-friend';
import { WaitingLine, type Waiter } from '../../components/waiting-line/waiting-line';
import { TO } from './addresses';
import { findPerson, join, reply } from './server';
import { setNight, useNight } from './theme';
import { BRAND, CAST, CHAT, CLOSING, FOOT, PAPER } from './words';
import './landing-paper.css';

/** The paper that the first and the last part are printed on. Any other of the backgrounds can stand here. */
export const paper = (part: ReactNode) => (
  <Folds one={false} fade={0} part={0} fold={0.5}>
    {part}
  </Folds>
);

/** The chat in the corner, for buttons that open it. */
export const chat = createRef<ChatButtonHandle>();

export function Logo() {
  return (
    <span className="pkm-lpaper-logo">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path
          d="M12 2.5A9.5 9.5 0 1 1 7.2 20.2L2.5 21.5L3.8 16.8A9.5 9.5 0 0 1 12 2.5ZM12 8.3A3.7 3.7 0 1 0 12 15.7A3.7 3.7 0 1 0 12 8.3Z"
          fill="currentColor"
          fillRule="evenodd"
        />
      </svg>
      {BRAND.name}
    </span>
  );
}

/** Signs for the made-up customers, each a few plain shapes. */
export const SIGNS = [
  'M3 15L12 4L21 15H3ZM5 18H19V20H5Z',
  'M12 3A9 9 0 0 1 12 21ZM10 3A9 9 0 0 0 10 21Z',
  'M12 3A9 9 0 1 0 21 12A7 7 0 0 1 12 3Z',
  'M4 20V10A4 4 0 0 1 12 10A4 4 0 0 1 20 10V20H15V11H14V20H10V11H9V20Z',
  'M12 3C17 7 17 17 12 21C7 17 7 7 12 3ZM4 9C7 9 8 12 8 16C5 15 4 12 4 9ZM20 9C17 9 16 12 16 16C19 15 20 12 20 9Z',
  'M3 5H21V9H3ZM3 11H15V15H3ZM3 17H21V19H3Z',
];

const findLena = async () => ({
  ...(await findPerson()),
  friend: <PaperFriend {...CAST.lena} size={74} />,
  tone: PAPER.grape,
});

const BYE: Waiter[] = [
  { id: 'ines', at: 24, size: 1.9 },
  { id: 'lena', at: 50, size: 1.75 },
  { id: 'tom', at: 75, size: 1.8 },
].map((one) => ({ ...one, ...CAST[one.id] }));

export function Closing({ id, title, text }: { id: string; title: string; text: string }) {
  return (
    <ClosingStart id={id} title={title} text={text} on={paper}>
      <WaitingLine className="pkm-lpaper-bye" people={BYE} gone={[]}>
        <EmailSignUp {...CLOSING.form} onJoin={join} inbox={false} />
      </WaitingLine>
    </ClosingStart>
  );
}

/** At night the letters are sleepy too. */
function Foot() {
  const night = useNight();

  return (
    <FooterPaper
      name={BRAND.name}
      logo={<Logo />}
      text={FOOT.text}
      links={FOOT.links}
      note={FOOT.note}
      colors={[PAPER.sun, PAPER.coral, '#a9d3ff', PAPER.rose, PAPER.leaf]}
      mood={night ? 'rests' : 'waits'}
    >
      <DaySwitch night={night} onChange={setNight} />
    </FooterPaper>
  );
}

type PageProps = {
  /** The address of this page, so that the bar says where you are. */
  here?: string;
  /** Which paper it is printed on. */
  look?: 'story' | 'help';
  children: ReactNode;
};

/** A page: what is on it, between what all of them have. */
export function Page({ here, look, children }: PageProps) {
  return (
    <div className="pkm-lpaper" data-look={look}>
      <div className="pkm-lpaper-bar" id="top">
        <NavigationBar
          logo={
            <a href={TO.home}>
              <Logo />
            </a>
          }
          items={BRAND.nav.map((one) => ({ ...one, here: one.href === here }))}
          shrink={false}
          actions={
            <>
              <a className="pkm-pill pkm-lpaper-in" data-quiet href={TO.signIn}>
                {BRAND.signIn}
              </a>
              <a className="pkm-pill" data-strong href={TO.signUp}>
                {BRAND.start}
              </a>
            </>
          }
        />
      </div>
      <main>{children}</main>
      <Foot />
      <ChatButton
        ref={chat}
        name={BRAND.name}
        text={CHAT.text}
        hello={CHAT.hello}
        ideas={CHAT.ideas}
        note={CHAT.note}
        onAsk={reply}
        onPerson={findLena}
        above=".pkm-word-letter:last-of-type"
      />
    </div>
  );
}
