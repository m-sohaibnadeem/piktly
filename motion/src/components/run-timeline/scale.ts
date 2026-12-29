export type Span = { start: number; end: number; wait?: boolean };

/**
 * From a time to a place between 0 and 1. A long wait for a person is folded, so that the work around it
 * can still be seen.
 */
export function scaleOf(spans: Span[], total: number) {
  const waits = spans.filter((span) => span.wait).sort((a, b) => a.start - b.start);
  const waited = waits.reduce((sum, one) => sum + one.end - one.start, 0);
  const most = Math.max(1, total - waited) * 0.22;
  const cuts = waits.map((one) => {
    const long = one.end - one.start;
    return { ...one, long, shown: Math.min(long, most), folded: long > most * 1.5 };
  });

  const to = (time: number) =>
    cuts.reduce((at, one) => {
      const inside = Math.max(0, Math.min(one.long, time - one.start));
      return at - inside + (one.long ? (inside / one.long) * one.shown : 0);
    }, time);

  const all = to(total) || 1;
  return {
    at: (time: number) => to(time) / all,
    folded: (start: number) => cuts.some((one) => one.folded && one.start === start),
  };
}

/** 420 ms, 3.2 s, 14 min, 2 h 5 min */
export function timeText(ms: number) {
  if (ms < 950) return `${Math.max(1, Math.round(ms / 10) * 10)} ms`;
  if (ms < 59500) return `${(ms / 1000).toFixed(1)} s`;
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ''}`;
}
