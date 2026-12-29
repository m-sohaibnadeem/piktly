import { useState, type CSSProperties, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { cx, useCalm, useChange } from '../../foundation/base';
import { settle } from '../../foundation/springs';
import { PaperFriend, type FriendShape } from '../paper-friend/paper-friend';
import './waiting-line.css';

export type Waiter = {
  id: string;
  shape: FriendShape;
  color: string;
  /** What it is about, held up while it is their turn. */
  holds?: ReactNode;
  /** Where they stand, from 0 to 100, and how large they are: 1 is as wide as `size`. */
  at: number;
  size?: number;
};

export type WaitingLineProps = {
  people: Waiter[];
  /** Whose turn it is: that one comes up, and holds up what it is about. */
  now?: string;
  /** Who has an answer. They are happy, and go. */
  gone: string[];
  /** Somebody was pressed. */
  onPick?: (id: string) => void;
  /** What they stand behind. */
  children: ReactNode;
  className?: string;
};

/**
 * People who wait behind something, and look over its edge. When one has what they came for, they are glad
 * and leave; taken back, they are there again.
 */
export function WaitingLine({ people, now, gone, onPick, children, className }: WaitingLineProps) {
  return (
    <div className={cx('pkm-base pkm-waitline', className)} data-clear>
      <div className="pkm-waitline-back" aria-hidden="true">
        {people.map((one) => (
          <Person
            key={one.id}
            one={one}
            turn={one.id === now}
            gone={gone.includes(one.id)}
            onPick={onPick && (() => onPick(one.id))}
          />
        ))}
      </div>
      <div className="pkm-waitline-front">{children}</div>
      <div className="pkm-waitline-hands" aria-hidden="true">
        {people.map((one) => (
          <span
            key={one.id}
            data-gone={gone.includes(one.id) || undefined}
            data-turn={one.id === now || undefined}
            style={place(one)}
          >
            <i />
            <i />
          </span>
        ))}
      </div>
    </div>
  );
}

const place = ({ at, size = 1, color }: Waiter) =>
  ({ '--_at': at, '--_size': size, '--_paper': color }) as CSSProperties;

type PersonProps = { one: Waiter; turn: boolean; gone: boolean; onPick?: () => void };

function Person({ one, turn, gone, onPick }: PersonProps) {
  const calm = useCalm();
  /* Glad first, and then away. Who was away at the beginning was never here. */
  const [glad, setGlad] = useState(false);
  useChange(gone, (before) => setGlad(!before));

  return (
    <motion.div
      style={place(one)}
      initial={false}
      animate={{ y: gone ? (calm || !glad ? '104%' : ['26%', '4%', '4%', '104%']) : turn ? '12%' : '34%' }}
      transition={
        calm
          ? { duration: 0 }
          : gone && glad
            ? { duration: 1.15, times: [0, 0.22, 0.6, 1], ease: ['easeOut', 'linear', 'easeIn'] }
            : settle
      }
      onClick={gone ? undefined : onPick}
    >
      <PaperFriend
        shape={one.shape}
        color={one.color}
        mood={gone ? 'happy' : turn ? 'asks' : 'waits'}
        size="100%"
        holds={
          one.holds && (
            <motion.g
              initial={false}
              animate={{
                scale: turn || gone ? 1 : 0.86,
                rotate: turn || gone ? 0 : 14,
                y: turn || gone ? 0 : 26,
              }}
              transition={calm ? { duration: 0 } : settle}
            >
              {one.holds}
            </motion.g>
          )
        }
      />
    </motion.div>
  );
}
