import type { ReactNode } from 'react';
import {
  AccountForm,
  type AccountFormProps,
  type AccountPage,
} from '../../components/account-form/account-form';
import { cx } from '../../foundation/base';
import { PaperDoor } from '../../components/paper-door/paper-door';
import type { Look, Mood } from '../../components/paper-eyes/paper-eyes';
import './door-sign-in.css';

export type DoorPage = AccountPage;
export type DoorPerson = { mood: Mood; look: Look; page: DoorPage };

export type DoorSignInProps = Omit<AccountFormProps, 'children'> & {
  /** What is written on the door, until somebody writes their own name. */
  home: string;
  /** Who is at home. */
  friend: (now: DoorPerson) => ReactNode;
  logo?: ReactNode;
  /** At the bottom, such as the terms. */
  note?: ReactNode;
  /** The colour of the door. */
  color?: string;
};

/** Three pages that are one: sign in, sign up, and a new password. You stand in front of a door. */
export function DoorSignIn({
  home,
  friend,
  logo,
  note,
  color,
  words,
  className,
  ...account
}: DoorSignInProps) {
  return (
    <AccountForm {...account} words={{ done: 'Come in, it’s open', ...words }}>
      {(form, { page, done, sent, problem, secret, reads, name, rattle }) => {
        const mood: Mood = done ? 'happy' : secret ? 'rests' : problem ? 'asks' : 'waits';
        /* They read along: their eyes go with the words. */
        const look: Look = reads === null ? 'pointer' : [Math.min(0.2, -1 + reads.length / 28), 0.45];

        return (
          <div className={cx('pkm-base pkm-dooron', className)}>
            <div className="pkm-dooron-side">
              {logo && <div className="pkm-dooron-logo">{logo}</div>}
              {form}
              {note && <div className="pkm-dooron-note">{note}</div>}
            </div>
            <div className="pkm-dooron-wall">
              <PaperDoor
                size="var(--_wide)"
                color={color}
                name={page === 'up' && name ? name : home}
                open={done}
                blind={secret}
                letter={sent}
                rattle={rattle}
              >
                {friend({ mood, look, page })}
              </PaperDoor>
            </div>
          </div>
        );
      }}
    </AccountForm>
  );
}
