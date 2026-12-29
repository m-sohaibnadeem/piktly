import { useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ActionButton } from '../action-button/action-button';
import { cx, messageOf, say, useCalm } from '../../foundation/base';
import { Face } from '../../foundation/face';
import { Fold } from '../../foundation/fold';
import { Ink } from '../../foundation/ink';
import { safeLink } from '../../foundation/link';
import { glide } from '../../foundation/springs';
import { Select } from '../select/select';
import { TextField } from '../text-field/text-field';
import './member-list.css';

export type Member = {
  id: string;
  /** Somebody who is invited may not have one yet. */
  name?: string;
  email: string;
  role: string;
  /** Invited, but not here yet. Or without access, and still in the list, so that it can be taken back. */
  state?: 'asked' | 'out';
  /** The link of their invitation. */
  href?: string;
};

export type MemberRole = { id: string; label: string; text: string };

const WORDS = {
  you: 'you',
  email: 'Email of a new person',
  role: 'What they may do',
  roleOf: 'What {name} may do',
  invite: 'Invite',
  inviting: 'Sending',
  invited: 'Invited',
  asked: 'Invited, not here yet',
  see: 'See the invitation',
  out: 'No access any more',
  remove: 'Take away the access of {name}',
  back: 'Give it back',
  wrong: 'That doesn’t look like an address',
  known: 'They are in the list already',
  failed: 'That didn’t work. Try again.',
  last: 'At least one person has to keep this.',
};

export type MemberListProps = {
  label: string;
  members: Member[];
  /** The id of whoever is looking. They can’t lock themselves out. */
  me: string;
  /** What somebody may be. The first has all the rights, and one person has to keep it. */
  roles: [MemberRole, ...MemberRole[]];
  onRole: (id: string, role: string) => void;
  onRemove: (id: string) => void;
  onBack: (id: string) => void;
  /** Sends the invitation. Return a promise, and throw an Error to say what went wrong. */
  onInvite: (email: string, role: string) => unknown;
  /** Whoever is looking may only look. Your server has to check that as well. */
  fixed?: boolean;
  words?: Partial<typeof WORDS>;
  className?: string;
};

const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Who is in the team and what each of them may do, and one line to invite somebody else. */
export function MemberList({
  label,
  members,
  me,
  roles,
  onRole,
  onRemove,
  onBack,
  onInvite,
  fixed,
  words,
  className,
}: MemberListProps) {
  const text = { ...WORDS, ...words };
  const calm = useCalm();
  const field = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState(roles[Math.min(1, roles.length - 1)].id);
  const [wrong, setWrong] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const options = roles.map((one) => ({ value: one.id, label: one.label }));
  const heads = members.filter((one) => !one.state && one.role === roles[0].id).length;

  const invite = async (event: FormEvent) => {
    event.preventDefault();
    if (state === 'busy') return;
    const to = email.trim().toLowerCase();
    const known = members.some((one) => one.email.toLowerCase() === to && one.state !== 'out');
    if (!MAIL.test(to) || known) {
      setWrong(known ? text.known : text.wrong);
      field.current?.focus();
      return;
    }
    setState('busy');
    try {
      await onInvite(to, role);
      setEmail('');
      setState('done');
    } catch (reason) {
      setWrong(messageOf(reason, text.failed));
      setState('idle');
    }
  };

  return (
    <div className={cx('pkm-base pkm-memb', className)}>
      {!fixed && (
        <form onSubmit={invite} noValidate>
          <TextField
            ref={field}
            label={text.email}
            value={email}
            onChange={(value) => {
              setEmail(value);
              setWrong('');
              if (state === 'done') setState('idle');
            }}
            wrong={wrong}
            type="email"
            inputMode="email"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            readOnly={state === 'busy'}
          />
          <Select full label={text.role} options={options} value={role} onChange={setRole} />
          <ActionButton type="submit" size="large" state={state} busy={text.inviting} done={text.invited}>
            {text.invite}
          </ActionButton>
          <p>{roles.find((one) => one.id === role)?.text}</p>
        </form>
      )}
      <ul role="list" aria-label={label}>
        <AnimatePresence initial={false}>
          {members.map((one) => {
            const name = one.name ?? one.email;
            const last = one.role === roles[0].id && !one.state && heads === 1;
            return (
              <motion.li
                key={one.id}
                data-state={one.state}
                initial={calm ? false : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={glide}
              >
                <div>
                  <Face name={name} size={36} />
                  <div>
                    <b>
                      {name}
                      {one.id === me && <span> ({text.you})</span>}
                    </b>
                    <small>
                      {one.state === 'out' ? text.out : one.state === 'asked' ? text.asked : one.email}
                      {one.state === 'asked' && one.href && (
                        <>
                          {'. '}
                          <a href={safeLink(one.href)}>{text.see}</a>
                        </>
                      )}
                    </small>
                  </div>
                  {one.state === 'out' ? (
                    <button
                      type="button"
                      className="pkm-pill"
                      data-small
                      disabled={fixed}
                      onClick={() => onBack(one.id)}
                    >
                      {text.back}
                    </button>
                  ) : (
                    <>
                      <Select
                        full
                        label={say(text.roleOf, { name })}
                        options={options}
                        value={one.role}
                        disabled={last || fixed}
                        onChange={(next) => onRole(one.id, next)}
                      />
                      {one.id === me || last || fixed ? (
                        <i />
                      ) : (
                        <button
                          type="button"
                          className="pkm-tap"
                          aria-label={say(text.remove, { name })}
                          onClick={() => onRemove(one.id)}
                        >
                          <Ink shape="cross" size={18} weight={1.5} still />
                        </button>
                      )}
                    </>
                  )}
                </div>
                <Fold open={last && !fixed && members.length > 1}>
                  <p>{text.last}</p>
                </Fold>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}
