/**
 * Turns a path into many short straight pieces, to measure it here and not with getPointAtLength, which
 * takes seconds for a page of drawings on a slow computer.
 */
export function flatten(d: string) {
  const out: number[] = [];
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  let handleX = 0;
  let handleY = 0;

  const to = (nx: number, ny: number) => {
    x = nx;
    y = ny;
    out.push(x, y);
  };

  for (const [, letter, rest] of d.matchAll(/([MLHVCSQAZ])([^A-Z]*)/gi)) {
    const value = letter.toUpperCase();
    const near = value !== letter;
    const values = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    const size = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7, Z: 0 }[value]!;

    for (let i = 0; i < Math.max(1, size ? values.length : 1); i += size || 1) {
      const list = values.slice(i, i + size);
      let curved = false;

      if (near) {
        if (value === 'H') list[0] += x;
        else if (value === 'V') list[0] += y;
        else
          for (let j = value === 'A' ? 5 : 0; j < list.length; j++)
            list[j] += (value === 'A' ? j - 5 : j) % 2 ? y : x;
      }

      if (value === 'M') {
        to(list[0], list[1]);
        startX = x;
        startY = y;
      } else if (value === 'L') to(list[0], list[1]);
      else if (value === 'H') to(list[0], y);
      else if (value === 'V') to(x, list[0]);
      else if (value === 'Z') to(startX, startY);
      else if (value === 'A') {
        /* An oval is a circle that is seen from the side. */
        const [rx, ry, , large, sweep, endX, end] = list;

        const squash = rx / ry;
        const endY = end * squash;
        const y0 = y * squash;
        const dx = (x - endX) / 2;
        const dy = (y0 - endY) / 2;
        const radius = Math.max(rx, Math.hypot(dx, dy));

        const k =
          (large !== sweep ? 1 : -1) * Math.sqrt(Math.max(0, (radius * radius) / (dx * dx + dy * dy) - 1));

        const cx = (x + endX) / 2 + k * dy;
        const cy = (y0 + endY) / 2 - k * dx;
        const angle = Math.atan2(y0 - cy, x - cx);
        let turn = Math.atan2(endY - cy, endX - cx) - angle;
        if (sweep && turn < 0) turn += 2 * Math.PI;
        if (!sweep && turn > 0) turn -= 2 * Math.PI;
        const steps = Math.ceil(Math.abs(turn) * 10);

        for (let j = 1; j <= steps; j++)
          to(
            cx + radius * Math.cos(angle + (turn * j) / steps),
            (cy + radius * Math.sin(angle + (turn * j) / steps)) / squash,
          );
      } else {
        const [x1, y1, x2, y2, endX, endY] =
          value === 'C'
            ? list
            : value === 'Q'
              ? [
                  x + ((list[0] - x) * 2) / 3,
                  y + ((list[1] - y) * 2) / 3,
                  list[2] + ((list[0] - list[2]) * 2) / 3,
                  list[3] + ((list[1] - list[3]) * 2) / 3,
                  list[2],
                  list[3],
                ]
              : [2 * x - handleX, 2 * y - handleY, ...list];

        const x0 = x;
        const y0 = y;
        curved = true;

        for (let j = 1; j <= 24; j++) {
          const t = j / 24;
          const u = 1 - t;
          const p = u * u * u;
          const q = 3 * u * u * t;
          const w = 3 * u * t * t;
          const z = t * t * t;
          to(p * x0 + q * x1 + w * x2 + z * endX, p * y0 + q * y1 + w * y2 + z * endY);
        }

        handleX = x2;
        handleY = y2;
      }

      if (!curved) {
        handleX = x;
        handleY = y;
      }
    }
  }

  return out;
}

/**
 * `n` points along it, all as far from the next. Where the pen was lifted, before the points in `lifts`,
 * there is no way to go.
 */
export function spread(track: number[], count: number, lifts?: Set<number>) {
  const values = [0];

  for (let i = 2; i < track.length; i += 2)
    values.push(
      values[values.length - 1] +
        (lifts?.has(i) ? 0 : Math.hypot(track[i] - track[i - 2], track[i + 1] - track[i - 1])),
    );

  const out: number[] = [];
  const len = values[values.length - 1];
  let j = 0;

  for (let i = 0; i < count; i++) {
    const at = (len * i) / (count - 1);
    while (j < values.length - 2 && values[j + 1] < at) j++;
    const share = values[j + 1] > values[j] ? (at - values[j]) / (values[j + 1] - values[j]) : 0;

    for (const axis of [0, 1])
      out.push(
        track[j * 2 + axis] +
          ((track[j * 2 + 2 + axis] ?? track[j * 2 + axis]) - track[j * 2 + axis]) * Math.min(1, share),
      );
  }

  return out;
}

/** The same for a path, however often the pen is lifted. */
export function along(d: string, count: number) {
  const all: number[] = [];
  const lifts = new Set<number>();

  for (const part of d.split(/(?=M)/)) {
    lifts.add(all.length);
    all.push(...flatten(part));
  }

  return spread(all, count, lifts);
}

export const lengthOf = (values: number[]) => {
  let total = 0;

  for (let i = 2; i < values.length; i += 2)
    total += Math.hypot(values[i] - values[i - 2], values[i + 1] - values[i - 1]);

  return total;
};
