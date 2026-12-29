import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useSize } from '~/foundation/base';
import { useIsoLayoutEffect } from '~/foundation/clock';
import { FEEL } from '@/content/knobs';
import { PLAIN, setFeel, useFeel, type Feel, type Hand as Kept } from '@/lib/feel';
import { HANDS, keep, lineOf, path, place, read, write, type Dot } from '@/lib/hand';
import { Say } from '@/lib/say';

type Spot = [number, number];
/** Each hand, small, as it writes. Ours is the one everything begins with. */
const SMALL = [
  { id: 'ours', name: 'Ours', d: path(lineOf(PLAIN, 60, 26)) },
  ...HANDS.map((h) => ({
    id: h.id,
    name: h.name,
    d: path(
      write(h.id, 60, 26)
        .filter((_, i) => i % (h.id === 'strict' || h.id === 'wild' ? 1 : 4) === 0)
        .map((q): Spot => [q.x, q.y]),
    ),
  })),
];
/** Round the paper, from where the pen stopped: through the nearest edge, as tight or as wide as the corners,, and back to there. */
function round([x, y]: Spot, w: number, h: number, r: number) {
  const c = Math.min(r, h / 2 - 1);
  const i = 1.5;
  const low = y > h / 2;
  const g = Math.min(70, c * 1.6);
  const x1 = Math.max(c + 2, Math.min(w - c - g - 3, x));
  const X = x1 + g;
  const Y0 = low ? h - i : i;
  const Y1 = low ? i : h - i;
  const s = low ? 1 : 0;
  const v = low ? -1 : 1;
  const e = w - i;
  const k = Math.max(0, c - i);
  return `M${x} ${y}C${x} ${(y + Y0) / 2} ${x1} ${Y0} ${X} ${Y0}H${e - k}A${k} ${k} 0 0 ${1 - s} ${e} ${Y0 + v * k}V${Y1 - v * k}A${k} ${k} 0 0 ${1 - s} ${e - k} ${Y1}H${i + k}A${k} ${k} 0 0 ${1 - s} ${i} ${Y1 - v * k}V${Y0 + v * k}A${k} ${k} 0 0 ${1 - s} ${i + k} ${Y0}H${X}`;
}

/** Paper for one line. What the line says becomes the corners, the pace and the bounce of everything. */
export default function Hand() {
  const f = useFeel();
  const paper = useRef<HTMLDivElement>(null);
  const ink = useRef<SVGPathElement>(null);
  const edge = useRef<SVGPathElement>(null);
  const tip = useRef<SVGCircleElement>(null);
  const { w, h } = useSize(paper);
  const [writing, setWriting] = useState(false);
  const s = useRef({
    now: [] as Spot[],
    v: [] as Spot[],
    goal: null as Spot[] | null,
    dots: [] as Dot[],
    id: -1,
    raf: 0,
    run: 0,
    w: 0,
    by: '',
  });
  const size = useRef({ w, h });
  useIsoLayoutEffect(() => {
    size.current = { w, h };
  });
  const show = (p: Spot[], pen: Spot | null) => {
    ink.current?.setAttribute('d', path(p));
    const t = tip.current;
    if (!t) return;
    t.style.opacity = pen ? '1' : '0';
    if (pen) {
      t.setAttribute('cx', String(pen[0]));
      t.setAttribute('cy', String(pen[1]));
    }
  };
  const stop = () => {
    cancelAnimationFrame(s.current.raf);
    s.current.raf = 0;
  };
  /** One line bends into the next. */
  const bend = (to: Spot[]) => {
    const m = s.current;
    stop();
    if (m.now.length !== to.length || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      m.now = to;
      show(to, null);
      return;
    }
    m.v = to.map(() => [0, 0]);
    let last = 0;
    const frame = (ms: number) => {
      let dt = Math.min(0.04, last ? (ms - last) / 1000 : 0.016);
      last = ms;
      let busy = false;
      for (; dt > 0; dt -= 0.005) {
        const k = Math.min(dt, 0.005);
        for (let i = 0; i < to.length; i++)
          for (const a of [0, 1] as const) {
            m.v[i][a] += ((to[i][a] - m.now[i][a]) * 260 - m.v[i][a] * 26) * k;
            m.now[i][a] += m.v[i][a] * k;
          }
      }
      for (let i = 0; i < to.length; i += 5)
        if (
          Math.abs(to[i][1] - m.now[i][1]) + Math.abs(to[i][0] - m.now[i][0]) > 0.15 ||
          Math.abs(m.v[i][1]) > 2
        )
          busy = true;
      if (!busy) m.now = to.map((q): Spot => [...q]);
      show(m.now, null);
      m.raf = busy ? requestAnimationFrame(frame) : 0;
    };
    m.now = m.now.map((q): Spot => [...q]);
    m.raf = requestAnimationFrame(frame);
  };
  /** The pen goes on from where it stopped and draws the edge of the paper, with the corners, the pace and the swing it has just been given. */
  const answer = (from: Spot, feel: Feel) => {
    const el = edge.current;
    const m = s.current;
    cancelAnimationFrame(m.run);
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.setAttribute('d', round(from, size.current.w, size.current.h, 32 * feel.round));
    el.style.opacity = '1';
    let t = 0;
    let last = 0;
    const time = 1.15 / feel.pace;
    const ease = (u: number) => u * u * (3 - 2 * u);
    const frame = (ms: number) => {
      t += Math.min(0.05, last ? (ms - last) / 1000 : 0.016) / time;
      last = ms;
      const a = ease(Math.min(1, t));
      const z = ease(Math.max(0, Math.min(1, t - 0.62)));
      el.style.strokeDasharray = `${Math.max(0, a - z).toFixed(4)} 2`;
      el.style.strokeDashoffset = String(-z.toFixed(4));
      if (t < 1.62) m.run = requestAnimationFrame(frame);
      else el.style.opacity = '0';
    };
    m.run = requestAnimationFrame(frame);
  };
  const done = (dots: Dot[], by: string) => {
    const { w, h } = size.current;
    const said = read(dots, w, h);
    const m = s.current;
    m.dots = [];
    setWriting(false);
    if (!said) {
      bend(home(f));
      return;
    }
    const line = keep(dots, w, h);
    m.now = place(line, w, h);
    m.by = JSON.stringify(line);
    show(m.now, null);
    const e = dots[dots.length - 1];
    setFeel({ ...said, line, by });
    answer([e.x, e.y], said);
  };
  const home = (k: Kept) =>
    k.line ? place(k.line, size.current.w, size.current.h) : lineOf(k, size.current.w, size.current.h);

  /* The line is always what is set now: yours, or the one somebody would have written to say it. */
  useIsoLayoutEffect(() => {
    const m = s.current;
    if (!w || !h || m.id >= 0 || m.dots.length) return;
    const to = home(f);
    if (m.w !== w) {
      m.w = w;
      stop();
      m.now = to;
      show(to, null);
      return;
    }
    if (f.line && JSON.stringify(f.line) === m.by) return;
    m.by = '';
    bend(to);
  }, [w, h, f]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(
    () => () => {
      cancelAnimationFrame(s.current.raf);
      cancelAnimationFrame(s.current.run);
      cancelAnimationFrame(past.current.raf);
    },
    [],
  );

  /** The line that was there goes into the point where the pen comes down. */
  const begin = (at: Dot) => {
    const m = s.current;
    stop();
    m.dots = [at];
    setWriting(true);
    const old = m.now;
    let k = 0;
    let last = 0;
    const frame = (ms: number) => {
      k = Math.min(1, k + Math.min(0.05, last ? (ms - last) / 1000 : 0.016) / 0.2);
      last = ms;
      const d = m.dots;
      if (!d.length) return;
      const e = 1 - (1 - k) ** 3;
      const pen = d[d.length - 1];
      const rest = k < 1 ? old.map(([x, y]): Spot => [x + (at.x - x) * e, y + (at.y - y) * e]) : [];
      const mine = d.map((q): Spot => [q.x, q.y]);
      if (ink.current) ink.current.setAttribute('d', (rest.length ? path(rest) : '') + path(mine));
      const t = tip.current!;
      t.style.opacity = '1';
      t.setAttribute('cx', String(pen.x));
      t.setAttribute('cy', String(pen.y));
      m.raf = requestAnimationFrame(frame);
    };
    m.raf = requestAnimationFrame(frame);
  };
  const spot = (e: { clientX: number; clientY: number; timeStamp: number }): Dot => {
    const b = paper.current!.getBoundingClientRect();
    return {
      x: Math.max(3, Math.min(b.width - 3, e.clientX - b.left)),
      y: Math.max(3, Math.min(b.height - 3, e.clientY - b.top)),
      t: e.timeStamp,
    };
  };
  /* The paper takes every line, however it begins. */
  const past = useRef({ on: false, from: 0, y: 0, v: 0, t: 0, raf: 0 });
  const glideOn = () => {
    const p = past.current;
    let last = performance.now();
    const go = (ms: number) => {
      const dt = Math.min(40, ms - last);
      last = ms;
      scrollBy(0, p.v * dt);
      p.v *= Math.exp(-dt / 320);
      if (Math.abs(p.v) > 0.03) p.raf = requestAnimationFrame(go);
    };
    p.raf = requestAnimationFrame(go);
  };
  const down = (e: PointerEvent) => {
    const m = s.current;
    cancelAnimationFrame(past.current.raf);
    if (e.button || m.id >= 0 || m.dots.length) return;
    past.current = { on: false, from: e.clientY, y: e.clientY, v: 0, t: e.timeStamp, raf: 0 };
    m.id = e.pointerId;
    paper.current!.setPointerCapture(e.pointerId);
    begin(spot(e));
  };
  const move = (e: PointerEvent) => {
    const m = s.current;
    if (e.pointerId !== m.id) return;
    const p = past.current;
    if (p.on) {
      const by = p.y - e.clientY;
      scrollBy(0, by);
      p.v = p.v * 0.4 + (by / Math.max(4, e.timeStamp - p.t)) * 0.6;
      p.y = e.clientY;
      p.t = e.timeStamp;
      return;
    }
    if (e.pointerType === 'touch') {
      const a = m.dots[0];
      const q = spot(e);
      const far = Math.abs(e.clientY - p.from);
      if (
        m.dots.length < 40 &&
        far > 24 &&
        far < 60 &&
        Math.max(...m.dots.map((d) => Math.abs(d.x - a.x)), Math.abs(q.x - a.x)) < far * 0.16
      ) {
        p.on = true;
        p.y = e.clientY;
        p.t = e.timeStamp;
        stop();
        m.dots = [];
        setWriting(false);
        m.now = home(f);
        show(m.now, null);
        return;
      }
    }
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const q of all.length ? all : [e.nativeEvent]) m.dots.push(spot(q));
  };
  const up = (e: PointerEvent) => {
    const m = s.current;
    if (e.pointerId !== m.id) return;
    m.id = -1;
    if (past.current.on) {
      past.current.on = false;
      if (e.timeStamp - past.current.t < 60) glideOn();
      return;
    }
    stop();
    if (e.type === 'pointercancel') {
      m.dots = [];
      setWriting(false);
      m.now = home(f);
      show(m.now, null);
    } else done(m.dots, 'you');
  };

  const borrow = (id: string) => {
    const m = s.current;
    if (m.id >= 0) return;
    if (id === 'ours') {
      m.dots = [];
      stop();
      setWriting(false);
      setFeel(PLAIN);
      return;
    }
    const { w, h } = size.current;
    const all = write(id, w, h);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      done(all, id);
      return;
    }
    /* It is written with the time it takes, and that time is what is read. */
    begin(all[0]);
    m.dots = [all[0]];
    let t = -120;
    let last = 0;
    const mine = m.dots;
    const frame = (ms: number) => {
      if (m.dots !== mine) return;
      t += Math.min(50, last ? ms - last : 16);
      last = ms;
      while (mine.length < all.length && all[mine.length].t <= t) mine.push(all[mine.length]);
      if (mine.length < all.length) requestAnimationFrame(frame);
      else {
        stop();
        done(mine, id);
      }
    };
    requestAnimationFrame(frame);
  };
  const who = f.by ?? (f.round === 1 && f.pace === 1 && f.bounce === 0 ? 'ours' : '');
  return (
    <div className="pkm-base hand">
      <div
        ref={paper}
        className="hand-paper"
        data-writing={writing || undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <p aria-hidden="true">Write one line here</p>
        <svg aria-hidden="true">
          <path ref={edge} className="hand-edge" pathLength={1} />
          <path ref={ink} />
          <circle ref={tip} r="5" />
        </svg>
      </div>
      <div className="hand-row">
        <Say
          sentence={FEEL[0]}
          words={FEEL[1]}
          label="How everything feels"
          values={f as unknown as Record<string, number>}
          onChange={(k, v) => setFeel({ round: f.round, pace: f.pace, bounce: f.bounce, [k.prop]: v })}
        />
        <div className="hand-lend" role="group" aria-label="Borrow a hand">
          {SMALL.map((x) => (
            <button key={x.id} type="button" aria-pressed={who === x.id} onClick={() => borrow(x.id)}>
              <svg aria-hidden="true" viewBox="0 0 60 26">
                <path d={x.d} />
              </svg>
              {x.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
