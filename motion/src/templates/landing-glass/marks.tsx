import type { ReactNode } from 'react';
import type { Logo } from '../../sections/logo-row/logo-row';

/* Nine companies that do not exist, each with a sign and a name. Put your own customers here. */
const mark = (
  name: string,
  sign: ReactNode,
  face: { weight?: number; space?: string; style?: 'italic' } = {},
) => (
  <span className="pkm-fern-mark">
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="2.5">
      {sign}
    </svg>
    <b style={{ fontWeight: face.weight ?? 600, letterSpacing: face.space, fontStyle: face.style }}>{name}</b>
  </span>
);

export const logos: Logo[] = [
  {
    name: 'Halden',
    mark: mark('Halden', <path d="M4 23V3M22 23V3M4 13C10 7 16 19 22 13" />),
    text: 'Halden has forty of them on four floors, and nobody there has ever held a watering can.',
  },
  {
    name: 'Oru',
    mark: mark('oru', <path d="M13 3A10 10 0 1 0 23 13H13Z" />, { weight: 700, space: '-.04em' }),
    text: 'Oru keeps the calls in a room full of ferns. It is the quietest one in the house.',
  },
  {
    name: 'Mill & Son',
    mark: mark('Mill & Son', <path d="M13 13L4 4M13 13L22 4M13 13L4 22M13 13L22 22M13 8V18M8 13H18" />, {
      weight: 500,
      style: 'italic',
    }),
    text: 'Mill & Son began with one palm at the door. It has company now.',
  },
  {
    name: 'Tessel',
    mark: mark('TESSEL', <path d="M3 13L13 3L23 13L13 23ZM8 8L18 18M18 8L8 18" strokeLinejoin="round" />, {
      weight: 600,
      space: '.08em',
    }),
    text: 'Tessel moved in March, and all sixty plants moved with them.',
  },
  {
    name: 'Nordlys',
    mark: mark('Nordlys', <path d="M3 20C8 4 12 24 16 9C17.5 4 21 4 23 8" strokeLinecap="round" />, {
      weight: 500,
    }),
    text: 'Nordlys has no sun for two months. The plants there have a lamp, and a name each.',
  },
  {
    name: 'Bakkerij Noord',
    mark: mark(
      'Noord',
      <path
        d="M3 17C3 8 8 5 13 5S23 8 23 17C23 21 3 21 3 17ZM9 9L11 14M14 8.5L16 13.5"
        strokeLinecap="round"
      />,
      { weight: 700 },
    ),
    text: 'At Noord the basil on the counter is on the bread by noon. We bring a new one.',
  },
  {
    name: 'Atelier 9',
    mark: mark(
      'Atelier 9',
      <path d="M18 10A6 6 0 1 0 12 15.5C16 15.5 18 13 18 10C18 17 15 21 10 23" strokeLinecap="round" />,
      { weight: 500 },
    ),
    text: 'Atelier 9 draws them on Fridays, so they are not allowed to move.',
  },
  {
    name: 'Ferro',
    mark: mark('Ferro', <path d="M4 23V4H21M4 13H17M21 9V17" />, { weight: 700, space: '.01em' }),
    text: 'Ferro bends steel all day. The moss wall was the foreman’s idea.',
  },
  {
    name: 'Lumen',
    mark: mark(
      'lumen',
      <path d="M13 9A4 4 0 1 1 13 17A4 4 0 1 1 13 9M13 2V4M13 22V24M2 13H4M22 13H24" strokeLinecap="round" />,
      { weight: 500, space: '-.02em' },
    ),
    text: 'Lumen has windows to the north. We chose what likes that.',
  },
];
