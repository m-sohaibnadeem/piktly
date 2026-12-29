// A sentence that you set. Press a word and the next one is written over it. Pull it, and you go through all of them.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { clamp } from '~/foundation/base';
import { useIsoLayoutEffect } from '~/foundation/clock';
import { Figures } from '~/foundation/numeral';
import { feel } from '~/foundation/springs';
import { Fit } from '~/foundation/written';
import { createWords } from '~/sections/settings-page/words';
import type { Word } from '@/content/knobs';

type Any = string | number | boolean;
type Values = Record<string, Any>;
const count = (w: Word) => (w.kind === 'pick' ? w.options.length : Math.round((w.max - w.min) / w.step) + 1);
const valueAt = (w: Word, i: number): Any =>
  w.kind === 'pick' ? w.options[i][0] : Math.round((w.min + w.step * i) * 1e4) / 1e4;
/** Where a value stands. What a hand has written may stand between two words: then it is the nearer one. */
const indexOf = (w: Word, v: Any) => {
  if (w.kind === 'amount') return clamp(Math.round((Number(v) - w.min) / w.step), 0, count(w) - 1);
  const same = w.options.findIndex(([o]) => o === v);
  if (same >= 0 || typeof v !== 'number') return Math.max(0, same);
  let best = 0;
  w.options.forEach(([o], i) => {
    if (Math.abs(Number(o) - v) < Math.abs(Number(w.options[best][0]) - v)) best = i;
  });
  return best;
};
const told = (w: Word, i: number) =>
  w.kind === 'pick' ? w.options[i][1] : (Number(valueAt(w, i)) / (w.by ?? 1)).toFixed(w.decimals ?? 0);

function Spoken({
  word: w,
  value,
  set,
  hold,
}: {
  word: Word;
  value: Any;
  set: (v: Any) => void;
  hold: (on: boolean) => void;
}) {
  const i = indexOf(w, value);
  const n = count(w);
  const [held, setHeld] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const cord = useRef<SVGPathElement>(null);
  const reel = useRef<HTMLSpanElement>(null);
  const keys = useRef({ text: '', at: 0 });
  const pickable = w.kind === 'pick';
  const live = useRef({ i, set, hold });
  useIsoLayoutEffect(() => {
    live.current = { i, set, hold };
  });
  const m = useRef({
    id: -1,
    x: 0,
    y: 0,
    axis: '',
    from: 0,
    pos: i,
    v: 0,
    bx: 0,
    by: 0,
    vx: 0,
    vy: 0,
    raf: 0,
    last: 0,
    open: false,
  });
  const go = (j: number) => {
    if (j !== live.current.i) {
      live.current.i = j;
      live.current.set(valueAt(w, j));
    }
  };
  const paint = () => {
    const s = m.current;
    const wide = box.current?.offsetWidth ?? 0;
    if (!cord.current) return;
    cord.current.setAttribute(
      'd',
      `M0 2Q${(wide / 2 + s.bx).toFixed(1)} ${(2 + s.by * 2).toFixed(1)} ${wide} 2`,
    );
    if (reel.current && pickable)
      for (let k = 0; k < reel.current.children.length; k++) {
        const el = reel.current.children[k] as HTMLElement;
        const far = k - s.pos;
        el.style.transform = `translateY(${(far * 100).toFixed(1)}%)`;
        el.style.opacity = String(clamp(1 - Math.abs(far) * 0.42, 0, 1).toFixed(2));
        el.toggleAttribute('data-now', Math.abs(far) < 0.5);
      }
  };
  const frame = (ms: number) => {
    const s = m.current;
    let dt = Math.min(0.05, s.last ? (ms - s.last) / 1000 : 0.016);
    s.last = ms;
    const { pace, bounce } = feel();
    const down = s.id >= 0 && s.axis;
    if (!down)
      for (; dt > 0; dt -= 0.004) {
        const h = Math.min(dt, 0.004);
        const K = 520 * pace ** 2;
        const D = pace * (1 - 0.62 * bounce);
        s.v += ((live.current.i - s.pos) * K - s.v * 38 * D) * h;
        s.pos += s.v * h;
        s.vx += (-s.bx * 620 - s.vx * 15) * h;
        s.vy += (-s.by * 620 - s.vy * 15) * h;
        s.bx += s.vx * h;
        s.by += s.vy * h;
      }
    paint();
    const still = !down && Math.abs(s.bx) + Math.abs(s.by) < 0.15 && Math.abs(s.vx) + Math.abs(s.vy) < 6;
    if (!down && s.open && Math.abs(live.current.i - s.pos) < 0.02 && Math.abs(s.v) < 0.3) {
      s.open = false;
      s.pos = live.current.i;
      setHeld(false);
    }
    if (still && !s.open && s.id < 0) {
      s.raf = 0;
      s.last = 0;
      s.bx = s.by = 0;
      box.current?.removeAttribute('data-live');
      return;
    }
    s.raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    box.current?.setAttribute('data-live', '');
    if (!m.current.raf) {
      m.current.last = 0;
      m.current.raf = requestAnimationFrame(frame);
    }
  };
  useEffect(() => () => cancelAnimationFrame(m.current.raf), []);
  useIsoLayoutEffect(() => {
    if (held) paint();
  });
  const pluck = (by: number) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    m.current.vy = by;
    wake();
  };
  const press = () => {
    m.current.pos = pickable ? (i + 1) % n : i;
    if (pickable) go((i + 1) % n);
    else {
      const far = Math.max(1, Math.round((n - 1) / 6));
      go(i === n - 1 ? 0 : Math.min(n - 1, i + far));
    }
    pluck(150);
  };
  const down = (e: PointerEvent) => {
    if (e.button) return;
    const s = m.current;
    s.id = e.pointerId;
    s.x = e.clientX;
    s.y = e.clientY;
    s.axis = '';
    s.from = i;
    box.current!.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const s = m.current;
    if (e.pointerId !== s.id) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.axis) {
      if (Math.hypot(dx, dy) < 5) return;
      s.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      s.pos = s.from;
      s.open = true;
      setHeld(true);
      live.current.hold(true);
    }
    /* Words lie under each other, and your finger takes them along. A number goes up when you pull it up. */
    const line = box.current!.offsetHeight;
    const per = pickable ? (s.axis === 'x' ? 56 : line) : clamp(300 / (n - 1), 7, 34);
    let p = s.from + (s.axis === 'x' ? dx : -dy) / per;
    const over = p < 0 ? p : p > n - 1 ? p - n + 1 : 0;
    p -= over * 0.8;
    s.pos = clamp(p, -0.4, n - 0.6);
    go(clamp(Math.round(p), 0, n - 1));
    const soft = (v: number, most: number) => most * Math.tanh(v / 90);
    s.bx = soft(dx, 26);
    s.by = soft(dy, 11);
    s.vx = s.vy = 0;
    wake();
  };
  const up = (e: PointerEvent) => {
    const s = m.current;
    if (e.pointerId !== s.id) return;
    s.id = -1;
    if (s.axis) {
      live.current.hold(false);
      wake();
    } else if (e.type === 'pointerup') press();
    s.axis = '';
  };
  const key = (e: KeyboardEvent) => {
    const step = {
      ArrowUp: pickable ? -1 : 1,
      ArrowRight: 1,
      ArrowDown: pickable ? 1 : -1,
      ArrowLeft: -1,
      PageUp: pickable ? -1 : 5,
      PageDown: pickable ? 1 : -5,
    }[e.key];
    const to =
      step !== undefined ? clamp(i + step, 0, n - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
    if (to !== null) {
      e.preventDefault();
      m.current.pos = to;
      go(to);
      pluck(to > i ? -110 : 110);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      press();
      return;
    }
    if (e.key.length > 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    /* A number can be typed, and a word begun. */
    if (pickable) {
      const c = e.key.toLowerCase();
      for (let k = 1; k <= n; k++) {
        const j = (i + k) % n;
        if (
          w.options[j][1]
            .toLowerCase()
            .split(' ')
            .some((x) => x.startsWith(c))
        ) {
          m.current.pos = j;
          go(j);
          pluck(110);
          return;
        }
      }
    } else if (/[\d.]/.test(e.key)) {
      const k = keys.current;
      k.text = (e.timeStamp - k.at < 1200 ? k.text : '') + e.key;
      k.at = e.timeStamp;
      const v = Number(k.text) * (w.by ?? 1);
      if (v >= w.min && v <= w.max) go(indexOf(w, v));
    }
  };
  return (
    <span
      ref={box}
      className="said-word"
      role="spinbutton"
      tabIndex={0}
      aria-label={w.label}
      aria-valuenow={pickable ? i + 1 : Number(told(w, i))}
      aria-valuemin={pickable ? 1 : Number(told(w, 0))}
      aria-valuemax={pickable ? n : Number(told(w, n - 1))}
      aria-valuetext={told(w, i)}
      data-prop={w.prop}
      data-held={held || undefined}
      data-kind={w.kind}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
      onClick={(e) => {
        if (e.detail === 0) press();
      }}
    >
      <span className="said-now" aria-hidden="true">
        {pickable ? (
          <Fit text={told(w, i)} />
        ) : (
          <Figures
            className="said-digits"
            value={Number(told(w, i))}
            decimals={w.decimals}
            size={30}
            weight={2.6}
            live={held}
          />
        )}
      </span>
      {held &&
        (pickable ? (
          <span ref={reel} className="said-reel" aria-hidden="true">
            {w.options.map(([, t]) => (
              <span key={t}>{t}</span>
            ))}
          </span>
        ) : (
          <>
            <span className="said-end" data-most="" aria-hidden="true">
              {told(w, n - 1)}
            </span>
            <span className="said-end" aria-hidden="true">
              {told(w, 0)}
            </span>
          </>
        ))}
      <svg aria-hidden="true">
        <path ref={cord} />
      </svg>
    </span>
  );
}

type Piece = { k: string; text?: string; word?: Word; after?: string };
/** The sentence, one piece per word. What stands right behind a word that can be changed never leaves it. */
const cut = (sentence: string, words: Word[]): Piece[] =>
  sentence.split(' ').map((t, i) => {
    const m = /^\{(\w+)\}(.*)$/.exec(t);
    return m ? { k: m[1], word: words.find((w) => w.prop === m[1])!, after: m[2] } : { k: 't' + i, text: t };
  });

export function Say({
  sentence,
  words,
  values,
  onChange,
  label,
}: {
  sentence: string;
  words: Word[];
  values: Values;
  onChange: (w: Word, v: Any) => void;
  label: string;
}) {
  const parts = useMemo(() => cut(sentence, words), [sentence, words]);
  const root = useRef<HTMLParagraphElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const move = useRef<ReturnType<typeof createWords> | null>(null);
  const [held, hold] = useState<string | null>(null);
  const valueOf = (w: Word) => values[w.prop] ?? w.from;
  useIsoLayoutEffect(() => {
    const c = createWords(root.current!, layer.current!);
    move.current = c;
    c.read(true);
    const o = new ResizeObserver(() => c.read(false));
    o.observe(root.current!);
    void document.fonts?.ready.then(() => c.read(true));
    return () => {
      o.disconnect();
      c.end();
    };
  }, []);
  const said = words.map((w) => indexOf(w, valueOf(w))).join();
  const before = useRef(said);
  useIsoLayoutEffect(() => {
    if (before.current !== said) {
      before.current = said;
      move.current?.read(matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
  }, [said]);
  /* Room for the longest thing it can say, so that nothing below ever moves. */
  const longest = (w: Word) =>
    Array.from({ length: count(w) }, (_, i) => told(w, i)).reduce((a, b) => (b.length > a.length ? b : a));
  return (
    <div className="pkm-base said" role="group" aria-label={label} data-held={held ? '' : undefined}>
      <p className="said-room" aria-hidden="true">
        {parts.map((p, i) => (
          <span key={p.k}>
            {i > 0 && ' '}
            <span className="said-piece">{p.word ? longest(p.word) + p.after : p.text}</span>
          </span>
        ))}
      </p>
      <p ref={root} className="said-line">
        {parts.map((p, i) => (
          <span key={p.k}>
            {i > 0 && ' '}
            <span className="said-piece" data-k={p.k} data-is={held === p.k ? '' : undefined}>
              {p.word ? (
                <>
                  <Spoken
                    word={p.word}
                    value={valueOf(p.word)}
                    set={(v) => onChange(p.word!, v)}
                    hold={(on) => hold(on ? p.k : null)}
                  />
                  {p.after}
                </>
              ) : (
                p.text
              )}
            </span>
          </span>
        ))}
        <span ref={layer} className="said-gone" aria-hidden="true" />
      </p>
    </div>
  );
}
