import { useState, type ReactNode } from 'react';
import { ActionButton } from '../action-button/action-button';
import { cx, say } from '../../foundation/base';
import { Fold } from '../../foundation/fold';
import './connection-list.css';

export type Connection = {
  id: string;
  name: string;
  /** Drawn at 24px. */
  mark: ReactNode;
  /** `lost`: it was connected, and somebody has to sign in there again. */
  state: 'on' | 'off' | 'lost';
  /** The account that it is connected with. */
  as?: string;
  /** What uses it, by name. This is what stops without it. */
  used: string[];
};

const WORDS = {
  connect: 'Connect',
  busy: 'Connecting',
  again: 'Sign in again',
  cut: 'Disconnect',
  cutOf: 'Disconnect {name}',
  keep: 'Keep it',
  off: 'Not connected',
  lost: 'It wants you to sign in again.',
  used: '{names} {use} it.',
  one: 'uses',
  more: 'use',
  and: 'and',
  unused: 'Nothing uses it yet.',
  stops: '{names} will stop at the step that needs it.',
  safe: 'Nothing uses it, so nothing stops.',
};

export type ConnectionListProps = {
  label: string;
  tools: Connection[];
  /** Return a promise. Throw an Error to say what went wrong. */
  onConnect: (id: string) => unknown;
  onCut: (id: string) => void;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** What is connected, with whose account, and what uses it. Before you cut one off, it says what will stop. */
export function ConnectionList({ label, tools, onConnect, onCut, words, className }: ConnectionListProps) {
  const text = { ...WORDS, ...words };
  const [asks, setAsks] = useState<string | null>(null);
  const names = (all: string[]) =>
    all.length < 2 ? (all[0] ?? '') : `${all.slice(0, -1).join(', ')} ${text.and} ${all[all.length - 1]}`;

  return (
    <ul role="list" aria-label={label} className={cx('pkm-base pkm-conn', className)}>
      {tools.map((tool) => {
        const { id, name, state, used } = tool;
        const uses = used.length
          ? say(text.used, { names: names(used), use: used.length > 1 ? text.more : text.one })
          : text.unused;

        return (
          <li key={id} data-state={state}>
            <div>
              <span aria-hidden="true">{tool.mark}</span>
              <div>
                <b>{name}</b>
                <small>
                  {state === 'lost' ? <em>{text.lost} </em> : state === 'off' ? `${text.off}. ` : ''}
                  {state === 'on' && tool.as && `${tool.as}. `}
                  {(state !== 'off' || used.length > 0) && uses}
                </small>
              </div>
              {state === 'on' ? (
                <button
                  type="button"
                  className="pkm-pill"
                  data-small
                  data-quiet
                  aria-label={say(text.cutOf, { name })}
                  aria-expanded={asks === id}
                  onClick={() => setAsks(asks === id ? null : id)}
                >
                  {text.cut}
                </button>
              ) : (
                <ActionButton
                  size="small"
                  tone={state === 'lost' ? 'ink' : 'soft'}
                  busy={text.busy}
                  onPress={() => onConnect(id)}
                >
                  {state === 'lost' ? text.again : text.connect}
                </ActionButton>
              )}
            </div>
            <Fold open={asks === id && state === 'on'}>
              <div className="pkm-conn-cut">
                <p>{used.length ? say(text.stops, { names: names(used) }) : text.safe}</p>
                <button
                  type="button"
                  className="pkm-pill"
                  data-small
                  data-strong
                  onClick={() => {
                    setAsks(null);
                    onCut(id);
                  }}
                >
                  {text.cut}
                </button>
                <button type="button" className="pkm-pill" data-small onClick={() => setAsks(null)}>
                  {text.keep}
                </button>
              </div>
            </Fold>
          </li>
        );
      })}
    </ul>
  );
}
