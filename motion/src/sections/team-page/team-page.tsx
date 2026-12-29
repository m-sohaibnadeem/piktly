import {
  useCallback,
  useEffect,
  useId,
  useInsertionEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Dialog } from '../../components/dialog/dialog';
import { cx, isPromise, messageOf, say, useChange, useSeen, useSize, without } from '../../foundation/base';
import { FullStop } from '../../foundation/full-stop';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { glide, settle } from '../../foundation/springs';
import { notify } from '../../components/notifications/notifications';
import { Select } from '../../components/select/select';
import { TagInput } from '../../components/tag-input/tag-input';
import type { Person } from '../../components/portrait/person';
import { plan, type Shelf } from './line';
import { ShelfLine, type LineHandle } from './shelf-line';
import { Stand } from './stand';
import './team-page.css';

const WORDS = {
  title: 'People',
  text: ['{n} person can work here', '{n} people can work here'],
  find: 'Find somebody',
  clear: 'Clear',
  invite: 'Invite',
  inviteTitle: 'Who should be here?',
  inviteText: 'Write one or more addresses. Everybody gets a mail with a link.',
  emails: 'Addresses',
  as: 'What they can do',
  send: 'Send',
  sent: 'Invited',
  role: 'Role',
  joined: 'Here since {when}',
  here: 'Here now',
  remove: 'Remove',
  removed: ['{n} person was removed', '{n} people were removed'],
  undo: 'Undo',
  waiting: 'Invited',
  notYet: 'Has not said yes yet',
  again: 'Send again',
  close: 'Close',
  me: 'You',
  nobody: 'Nobody has that name',
  empty: 'Nobody yet',
  none: 'Write at least one address',
  notMail: '{tag} is not an address',
  failed: 'That didn’t work',
};

export type Member = {
  id: string;
  name: string;
  email: string;
  role: string;
  /** A photo, in place of the drawing. */
  src?: string;
  /**
   * What they look like in the drawing. Without it their hair and clothes come from the name, and that says
   * nothing about the person.
   */
  look?: Person;
  here?: boolean;
  /** They have not said yes yet. */
  waiting?: boolean;
  /** This is you: can't be moved or removed. */
  me?: boolean;
  /** As it should be read: "May 2024". */
  since?: string;
};

export type TeamPageProps = {
  members: Member[];
  /** From the most to the least that somebody can do. Each one is a line. */
  roles: string[];
  /** Send the mails. */
  onInvite: (emails: string[], role: string) => unknown;
  onRole: (id: string, role: string) => unknown;
  onRemove: (ids: string[]) => unknown;
  /** Brings them back. Without it there is no "Undo". */
  onUndo?: (members: Member[]) => unknown;
  /** Send the mail once more. Without it there is no button for it. */
  onAgain?: (member: Member) => unknown;
  /** On a page that has a title already. */
  heading?: 'h1' | 'h2' | 'h3';
  words?: Partial<typeof WORDS>;
  className?: string;
};

const many = (texts: string[], count: number) => say(texts[count === 1 ? 0 : 1], { n: count });

/**
 * Everybody who works here, standing on a line. Each role has its own: carry somebody to another line, and
 * that is what they can do. Put `Notifications` somewhere on the page.
 */
export function TeamPage({
  members,
  roles,
  onInvite,
  onRole,
  onRemove,
  onUndo,
  onAgain,
  heading: Heading = 'h1',
  words,
  className,
}: TeamPageProps) {
  const labels = { ...WORDS, ...words };
  const id = useId();
  const calm = !!useReducedMotion();
  const [query, setQ] = useState('');
  const [emails, setEmails] = useState<string[]>([]);
  const [role, setRole] = useState(roles[roles.length - 1]);
  const [open, setOpen] = useState<string | null>(null);
  const [tab, setTab] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const size = useSize(stage);
  const w = size.w || 720;
  const up = useSeen(stage, 0.12);
  const [panelHeight, setPh] = useState(0);

  const box = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    const read = () => setPh(element.offsetHeight);
    read();
    const resizeObserver = new ResizeObserver(read);
    resizeObserver.observe(element);
    return () => resizeObserver.disconnect();
  }, []);

  const lines = useRef<(LineHandle | null)[]>([]);
  const now = useRef(members);

  useEffect(() => {
    now.current = members;
  });

  /** What was asked for and has not come back yet, so that nobody runs home in between. */
  const [moved, setMoved] = useState<Record<string, string>>({});

  const list = useMemo(
    () =>
      members.map((member) =>
        moved[member.id] && moved[member.id] !== member.role ? { ...member, role: moved[member.id] } : member,
      ),
    [members, moved],
  );

  const word = query.trim().toLowerCase();

  const shown = useMemo(
    () =>
      word
        ? list.filter((member) =>
            `${member.name} ${member.email} ${member.role}`.toLowerCase().includes(word),
          )
        : list,
    [list, word],
  );

  const all = useMemo(
    () => [...roles, ...new Set(list.map((member) => member.role).filter((text) => !roles.includes(text)))],
    [roles, list],
  );

  const at = shown.find((member) => member.id === open);
  const openId = at?.id ?? null;

  const otherPlan = useMemo(
    () => plan(w, all, shown, openId, panelHeight || 76, !!word),
    [w, all, shown, openId, panelHeight, word],
  );

  const order = useMemo(
    () => all.flatMap((text) => shown.filter((member) => member.role === text)),
    [all, shown],
  );

  const here = order.some((member) => member.id === tab) ? tab : order[0]?.id;

  /* What opens below the edge of the window is brought into it. */
  useEffect(() => {
    if (!openId || !stage.current || otherPlan.panel === null) return;
    const rect = stage.current.getBoundingClientRect();
    const low = rect.top + otherPlan.panel + (panelHeight || 76) + 16;
    const by = Math.min(low - innerHeight, rect.top + (otherPlan.spots.get(openId)?.y ?? 0) - 110);
    if (by > 0) scrollBy({ top: by, behavior: calm ? 'auto' : 'smooth' });
  }, [openId, panelHeight]); // eslint-disable-line react-hooks/exhaustive-deps

  const wrong = (reason: unknown) => {
    notify.trouble(messageOf(reason, labels.failed));
  };

  const during = (result: unknown) => {
    if (isPromise(result)) result.catch(wrong);
  };

  const give = (member: Member, text: string) => {
    if (text === member.role) return;
    setMoved((previous) => ({ ...previous, [member.id]: text }));
    const free = () => setMoved((previous) => without(previous, member.id));

    try {
      const reason = onRole(member.id, text);

      if (isPromise(reason)) reason.catch(wrong).finally(free);
      else requestAnimationFrame(free);
    } catch (reason) {
      wrong(reason);
      free();
    }
  };

  const remove = async (member: Member) => {
    const out = now.current.filter((candidate) => candidate.id === member.id && !candidate.me);
    if (!out.length) return;
    const i = order.findIndex((candidate) => candidate.id === member.id);
    const next = order[i + 1] ?? order[i - 1];
    setBusy(true);

    try {
      await onRemove(out.map((otherMember) => otherMember.id));
      setOpen(null);

      if (next) {
        setTab(next.id);
        one(next.id)?.focus({ preventScroll: true });
      }

      notify.done(
        many(labels.removed, out.length),
        onUndo ? { action: { label: labels.undo, onClick: () => during(onUndo(out)) } } : undefined,
      );
    } catch (reason) {
      wrong(reason);
    }

    setBusy(false);
  };

  const one = (key: string) =>
    [...(stage.current?.querySelectorAll<HTMLElement>('.pkm-staff-one') ?? [])].find(
      (element) => element.dataset.id === key,
    );

  /* Somebody who goes to another line also goes to another place in the page, and would lose the keyboard. */
  const last = useRef<HTMLElement | null>(null);

  useIsoLayoutEffect(() => {
    const element = last.current;

    if (element?.isConnected && document.activeElement === document.body)
      element.focus({ preventScroll: true });
  }, [otherPlan]);

  const shelves = useRef<Shelf[]>(otherPlan.shelves);

  useInsertionEffect(() => {
    shelves.current = otherPlan.shelves;
  });

  const rows = useRef(otherPlan.rows);

  useInsertionEffect(() => {
    rows.current = otherPlan.rows;
  });

  const [over, setOver] = useState<string | null>(null);

  const lift = (member: Member) => () => {
    if (member.me || busy) return null;
    setOpen(null);
    let on: string | null = null;
    let edge = 0;
    let raf = 0;
    stage.current!.dataset.carry = '';

    const roll = () => {
      if (edge) scrollBy(0, edge);
      raf = requestAnimationFrame(roll);
    };

    raf = requestAnimationFrame(roll);

    const done = () => {
      cancelAnimationFrame(raf);
      lines.current.forEach((line) => line?.pull(null));
      setOver(null);
      delete stage.current?.dataset.carry;
    };

    return {
      move(cx0: number, cy: number) {
        if (cy < -9e4) {
          on = null;
          done();
          return;
        }

        const rect = stage.current!.getBoundingClientRect();
        const y = cy - rect.top;
        const shelf = shelves.current.find((shelve) => y >= shelve.top - 8 && y < shelve.end + 8);
        on = shelf && cx0 > rect.left - 60 && cx0 < rect.right + 60 ? shelf.role : null;
        setOver(on);
        edge = cy < 70 ? -7 : cy > innerHeight - 70 ? 7 : 0;
        let x = cx0 - rect.left;
        if (size.rtl) x = rect.width - x;
        let best = -1;

        rows.current.forEach((row, i) => {
          if (row.role === on && (best < 0 || Math.abs(row.y - y) < Math.abs(rows.current[best].y - y)))
            best = i;
        });

        lines.current.forEach((line, i) => line?.pull(i === best ? x : null));
      },

      drop() {
        const to = on;
        done();
        if (to) give(member, to);
      },
    };
  };

  const keys = (member: Member) => (event: KeyboardEvent) => {
    if (event.key === 'Escape' && open) {
      event.stopPropagation();
      setOpen(null);
      return;
    }

    const i = order.findIndex((candidate) => candidate.id === member.id);
    const otherSpot = otherPlan.spots.get(member.id)!;
    const d = size.rtl ? -1 : 1;
    let to: Member | undefined;

    if (event.key === 'ArrowRight') to = order[i + d];
    else if (event.key === 'ArrowLeft') to = order[i - d];
    else if (event.key === 'Home') to = order[0];
    else if (event.key === 'End') to = order[order.length - 1];
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const up2 = event.key === 'ArrowUp';

      const items = order
        .map((otherMember) => ({ o: otherMember, s: otherPlan.spots.get(otherMember.id)! }))
        .filter((item) => (up2 ? item.s.y < otherSpot.y : item.s.y > otherSpot.y));

      const y = up2 ? Math.max(...items.map((item) => item.s.y)) : Math.min(...items.map((item) => item.s.y));

      to = items
        .filter((item) => item.s.y === y)
        .sort((a, b) => Math.abs(a.s.x - otherSpot.x) - Math.abs(b.s.x - otherSpot.x))[0]?.o;
    } else return;

    event.preventDefault();

    if (to) {
      setTab(to.id);
      one(to.id)?.focus();
    }
  };

  /* They look at your hand. */
  const eyesRef = useRef({ x: 0, y: 0, raf: 0 });

  const watch = (event: PointerEvent) => {
    const eyes = eyesRef.current;
    if (event.pointerType === 'touch' || calm) return;
    eyes.x = event.clientX;
    eyes.y = event.clientY;
    if (eyes.raf) return;

    eyes.raf = requestAnimationFrame(() => {
      eyes.raf = 0;

      stage.current?.querySelectorAll<HTMLElement>('.pkm-staff-one').forEach((element) => {
        const rect = element.getBoundingClientRect();
        const dx = eyes.x - rect.left - rect.width / 2;
        const dy = eyes.y - rect.top - 32;
        const distance = Math.hypot(dx, dy) || 1;
        const pull = Math.min(1, distance / 90);
        element.style.setProperty('--lx', `${((dx / distance) * 3.4 * pull).toFixed(2)}px`);
        element.style.setProperty('--ly', `${((dy / distance) * 2.4 * pull).toFixed(2)}px`);
      });
    });
  };

  const ahead = () =>
    stage.current?.querySelectorAll<HTMLElement>('.pkm-staff-one').forEach((element) => {
      element.style.removeProperty('--lx');
      element.style.removeProperty('--ly');
    });

  useEffect(() => () => cancelAnimationFrame(eyesRef.current.raf), []);
  const flow = calm ? { duration: 0 } : settle;
  const spot = openId ? otherPlan.spots.get(openId) : undefined;
  const sign = size.rtl ? -1 : 1;

  /* While the card closes, the line still goes to the one that was open. */
  const [lastId, setLastId] = useState(openId);

  useChange(openId, () => {
    if (openId) setLastId(openId);
  });

  const mark = spot ?? (lastId ? otherPlan.spots.get(lastId) : undefined);

  return (
    <div className={cx('pkm-base pkm-staff', className)} data-side={otherPlan.side || undefined}>
      <header>
        <div className="pkm-staff-title">
          <Heading>
            <FullStop>{labels.title}</FullStop>
          </Heading>
          <p>{many(labels.text, members.length)}</p>
        </div>
        <label className="pkm-staff-find">
          <Ink shape="search" size={18} weight={1.6} still />
          <input
            type="text"
            role="searchbox"
            aria-label={labels.find}
            placeholder={labels.find}
            value={query}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setQ(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && query) {
                event.stopPropagation();
                setQ('');
              }
            }}
          />
          {query && (
            <button
              type="button"
              className="pkm-tap"
              aria-label={labels.clear}
              onClick={(event) => {
                setQ('');
                (event.currentTarget.previousElementSibling as HTMLElement).focus();
              }}
            >
              <Ink shape="cross" size={16} weight={1.6} />
            </button>
          )}
        </label>
        <Dialog
          label={labels.invite}
          icon="plus"
          title={labels.inviteTitle}
          text={labels.inviteText}
          confirm={labels.send}
          done={labels.sent}
          onConfirm={async () => {
            if (!emails.length) throw new Error(labels.none);
            await onInvite(emails, role);
          }}
          onClosed={(ok) => {
            if (ok) {
              setEmails([]);
              setQ('');
            }
          }}
        >
          <div className="pkm-staff-form">
            <TagInput
              label={labels.emails}
              value={emails}
              onChange={setEmails}
              placeholder="name@example.com"
              check={(text) =>
                /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text) || say(labels.notMail, { tag: text })
              }
            />
            <Select label={labels.as} options={roles} value={role} onChange={setRole} full />
          </div>
        </Dialog>
      </header>
      <motion.div
        ref={stage}
        className="pkm-staff-stage"
        role="group"
        aria-label={labels.title}
        initial={false}
        animate={{ height: shown.length ? otherPlan.h : 64 }}
        transition={calm || !size.w ? { duration: 0 } : settle}
        onPointerMove={watch}
        onPointerLeave={ahead}
        onFocus={(event) => {
          last.current = event.target as HTMLElement;
        }}
        onBlur={(event) => {
          if (event.relatedTarget) last.current = null;
        }}
      >
        <AnimatePresence initial={false}>
          {otherPlan.shelves.map((shelve) => (
            <motion.div
              key={shelve.role}
              className="pkm-staff-role"
              data-over={over === shelve.role || undefined}
              data-side={otherPlan.side || undefined}
              initial={{ opacity: 0, y: shelve.y }}
              animate={{ opacity: 1, y: shelve.y }}
              exit={{ opacity: 0, transition: { duration: calm ? 0 : 0.12 } }}
              transition={{ ...flow, opacity: { duration: calm ? 0 : 0.2 } }}
            >
              <span>
                <b>{shelve.role}</b>
                <i>
                  <Figures value={shelve.n} size={14} weight={1.3} />
                </i>
              </span>
              {!shelve.n && <small>{labels.empty}</small>}
            </motion.div>
          ))}
        </AnimatePresence>
        <AnimatePresence initial={false}>
          {otherPlan.rows.map((row, i) => (
            <motion.div
              key={row.key}
              className="pkm-staff-line"
              data-over={over === row.role || undefined}
              initial={{ opacity: 0, y: row.y - 10 }}
              animate={{ opacity: 1, y: row.y - 10 }}
              exit={{ opacity: 0, transition: { duration: calm ? 0 : 0.12 } }}
              transition={{ ...flow, opacity: { duration: calm ? 0 : 0.2 } }}
            >
              <ShelfLine
                w={w}
                ref={(line) => {
                  lines.current[i] = line;
                }}
              />
            </motion.div>
          ))}
        </AnimatePresence>
        {mark && (
          <motion.i
            className="pkm-staff-dot"
            aria-hidden="true"
            initial={false}
            animate={{ x: sign * mark.x, y: mark.y, scale: spot ? 1 : 0 }}
            transition={calm ? { duration: 0 } : { ...glide, scale: { duration: spot ? 0.2 : 0.12 } }}
          />
        )}
        <AnimatePresence>
          {order.flatMap((member, i) => {
            const otherSpot = otherPlan.spots.get(member.id)!;
            const is = member.id === openId;

            const about = member.waiting
              ? labels.notYet
              : [member.here && labels.here, member.since && say(labels.joined, { when: member.since })]
                  .filter(Boolean)
                  .join(' · ');

            return [
              <Stand
                key={member.id}
                id={member.id}
                name={member.name}
                src={member.src}
                look={member.look}
                waiting={member.waiting}
                here={member.here}
                note={member.me ? labels.me : member.waiting ? labels.waiting : undefined}
                label={[
                  member.name,
                  member.me && labels.me,
                  member.role,
                  member.waiting ? labels.waiting : member.here && labels.here,
                ]
                  .filter(Boolean)
                  .join(', ')}
                spot={otherSpot}
                cell={otherPlan.cell}
                rtl={size.rtl ? 1 : 0}
                calm={calm}
                up={up}
                order={i}
                open={is}
                stays={member.me}
                tab={here === member.id}
                panel={`${id}p`}
                onOpen={() => {
                  setTab(member.id);
                  setOpen(is ? null : member.id);
                }}
                onLand={(row, x) => lines.current[row]?.land(x)}
                onLift={lift(member)}
                onKey={keys(member)}
              />,
              ...(is
                ? [
                    <motion.div
                      key="panel"
                      id={`${id}p`}
                      className="pkm-staff-panel"
                      role="group"
                      aria-label={member.name}
                      initial={calm ? false : { height: 0, y: (otherPlan.panel ?? 0) - 8 }}
                      animate={{ height: panelHeight || 76, y: otherPlan.panel ?? 0 }}
                      exit={{
                        height: 0,
                        opacity: 0,
                        transition: calm ? { duration: 0 } : { ...glide, opacity: { duration: 0.12 } },
                      }}
                      transition={flow}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape' && !event.defaultPrevented) {
                          setOpen(null);
                          one(member.id)?.focus({ preventScroll: true });
                        }
                      }}
                    >
                      <motion.span
                        className="pkm-staff-tip"
                        aria-hidden="true"
                        initial={false}
                        animate={{ x: sign * otherSpot.x }}
                        transition={calm ? { duration: 0 } : glide}
                      />
                      <motion.div
                        initial={calm ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.18, delay: 0.1 }}
                      >
                        <div ref={box} className="pkm-staff-card">
                          <motion.div
                            key={member.id}
                            className="pkm-staff-about"
                            initial={calm ? false : { opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.2, delay: 0.06 }}
                          >
                            <b>{member.name}</b>
                            <span>
                              <a href={`mailto:${encodeURIComponent(member.email).replace('%40', '@')}`}>
                                {member.email}
                              </a>
                            </span>
                            {about && <small>{about}</small>}
                          </motion.div>
                          {member.me ? (
                            <span className="pkm-staff-mine">{member.role}</span>
                          ) : (
                            <div className="pkm-staff-do">
                              <Select
                                key={member.id}
                                label={`${labels.role}: ${member.name}`}
                                options={all}
                                value={member.role}
                                onChange={(text) => give(member, text)}
                                full={!otherPlan.side}
                              />
                              {member.waiting && onAgain && (
                                <button
                                  type="button"
                                  className="pkm-pill"
                                  data-quiet
                                  onClick={() => during(onAgain(member))}
                                >
                                  {labels.again}
                                </button>
                              )}
                              <button
                                type="button"
                                className="pkm-pill"
                                data-quiet
                                disabled={busy}
                                onClick={() => void remove(member)}
                              >
                                {labels.remove}
                              </button>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    </motion.div>,
                  ]
                : []),
            ];
          })}
        </AnimatePresence>
        <AnimatePresence>
          {!shown.length && (
            <motion.p
              className="pkm-staff-nobody"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.08 } }}
              transition={{ duration: calm ? 0 : 0.2, delay: calm ? 0 : 0.2 }}
            >
              {word ? labels.nobody : labels.empty}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>
      <span className="pkm-sr" role="status">
        {word ? `${shown.length}` : ''}
      </span>
    </div>
  );
}
