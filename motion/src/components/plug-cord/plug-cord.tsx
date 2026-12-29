import { useId } from 'react';
import { motion } from 'motion/react';
import { useCalm } from '../../foundation/base';
import { settle } from '../../foundation/springs';
import { alongside, across, hanging, type Point } from './route';
import './plug-cord.css';

export type { Point } from './route';

export type PlugCordProps = {
  /** Where it comes out. */
  from: Point;
  /** The socket. Without it, the cord hangs down with its plug. */
  to?: Point;
  /** The side of the socket that it comes from, as a direction of length 1. */
  out?: Point;
  /** To what is below, it goes down along this line first, so that it is never over what is written there. */
  lane?: number;
  color?: string;
};

/** A cord with a plug, for inside an <svg>. Give it a socket, and it goes there; take it away, and it hangs again. */
export function PlugCord({ from, to, out = [-1, 0], lane, color = '#2f58de' }: PlugCordProps) {
  const id = useId();
  const calm = useCalm();
  const d = !to ? hanging(from) : lane === undefined ? across(from, to, out) : alongside(from, to, out, lane);

  return (
    <g className="pkm-cord" style={{ color }} data-in={!!to || undefined}>
      <marker
        id={id}
        markerWidth="24"
        markerHeight="16"
        refX="4"
        refY="8"
        orient="auto"
        markerUnits="userSpaceOnUse"
      >
        <path d="M2 2H10Q14 2 14 6V10Q14 14 10 14H2Q0 14 0 12V4Q0 2 2 2ZM14 4.5H20V6.5H14ZM14 9.5H20V11.5H14Z" />
      </marker>
      <motion.path
        initial={false}
        animate={{ d }}
        transition={calm ? { duration: 0 } : settle}
        markerEnd={`url(#${id})`}
      />
    </g>
  );
}
