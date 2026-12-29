/** Where everybody stands. Every role has a line of its own, and a second one when it gets full. */
export const TALL = 84;

export const WIDE = 75;
const NAME = 44;
const OVER = 14;

export type Spot = {
  id: string;
  role: string;
  /** Which line, over all roles. */
  row: number;
  /** The middle of their feet. */
  x: number;
  y: number;
};

export type Row = { key: string; role: string; y: number; x: number; w: number };

export type Shelf = {
  role: string;
  y: number;
  /** What belongs to it, for somebody who is carried there. */
  top: number;
  end: number;
  n: number;
};

export type Plan = {
  cell: number;
  spots: Map<string, Spot>;
  rows: Row[];
  shelves: Shelf[];
  /** Below the names of the row in which somebody is open. */
  panel: number | null;
  h: number;
  side: boolean;
};

export function plan(
  w: number,
  roles: string[],
  people: { id: string; role: string }[],
  open: string | null,
  panel: number,
  searching: boolean,
): Plan {
  const side = w >= 620;
  const left = side ? 148 : 0;
  const room = w - left;
  const many = Math.max(3, Math.floor(room / (side ? 98 : 84)));
  const cell = side ? Math.min(104, room / many) : room / many;
  const spots = new Map<string, Spot>();
  const rows: Row[] = [];
  const shelves: Shelf[] = [];
  let y = 0;
  let at: number | null = null;

  for (const role of roles) {
    const all = people.filter((item) => item.role === role);
    if (searching && !all.length) continue;
    const top = y;
    if (!side) y += 26;
    const first = y;

    if (!all.length) {
      y += side ? 44 : 20;
      rows.push({ key: role, role, y, x: 0, w });
      y += 22;
    }

    for (let i = 0; i < all.length; i += many) {
      y += OVER + TALL;
      const row = rows.length;
      rows.push({ key: `${role}${i}`, role, y, x: 0, w });

      all
        .slice(i, i + many)
        .forEach((item, index) =>
          spots.set(item.id, { id: item.id, role, row, x: left + (index + 0.5) * cell, y }),
        );

      y += NAME;

      if (open && all.slice(i, i + many).some((item) => item.id === open)) {
        at = y + 6;
        y += panel + 12;
      }
    }

    shelves.push({
      role,
      y: side ? (all.length ? first + OVER + TALL : first + 44) : top,
      top,
      end: y + 8,
      n: all.length,
    });

    y += 16;
  }

  return { cell, spots, rows, shelves, panel: at, h: Math.max(0, y - 16), side };
}
