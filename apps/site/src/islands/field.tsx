import { useEffect, useRef, useState } from 'react';
import { Tabs } from '~/components/tabs/tabs';
import { VARIANTS, META } from '@/data';
import { ensure, type Variant } from '@/icons';
import { drawn, ink } from '@/lib/paths';
import { go } from '@/lib/go';
import { iconHref } from '@/links';

const LIST = META.map((m) => m.name as string);
/** All the icons at once, and a lens. They make room for each other under it. The next style comes out of the word that you pressed. */
export default function Field() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const say = useRef<HTMLAnchorElement>(null);
  const [style, setStyle] = useState<Variant>('line');
  const turn = useRef<(v: Variant) => void>(null);
  const pressed = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const el = box.current!;
    const c = canvas.current!;
    const g = c.getContext('2d')!;
    const px = Math.min(2, devicePixelRatio || 1);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0;
    let H = 0;
    let cell = 20;
    let cols = 1;
    let left = 0;
    let base: HTMLCanvasElement;
    let old: HTMLCanvasElement | null = null;
    let wave = 1;
    let color = '';
    let pen = '';
    let v: Variant = 'line';
    let raf = 0;
    let on = false;
    let last = 0;
    let hand = false;
    let seen = 0;
    const lens = { x: 0, y: 0, r: 0, tx: 0, ty: 0, tr: 0 };
    let under = -1;
    let R = 150;
    const at = (i: number) =>
      [left + (i % cols) * cell + cell / 2, Math.floor(i / cols) * cell + cell / 2] as const;
    const paint = () => {
      const b = document.createElement('canvas');
      b.width = c.width;
      b.height = c.height;
      const q = b.getContext('2d')!;
      q.scale(px, px);
      q.strokeStyle = q.fillStyle = color;
      for (let i = 0; i < LIST.length; i++) {
        const [x, y] = at(i);
        ink(q, drawn(LIST[i], v), x, y, cell * 0.7, 0.62);
      }
      return b;
    };
    const look = () => {
      color = getComputedStyle(c).color;
      const was = c.style.color;
      c.style.color = 'var(--pen)';
      pen = getComputedStyle(c).color;
      c.style.color = was;
    };
    const size = () => {
      W = c.offsetWidth;
      H = c.offsetHeight;
      if (!W) return;
      cell = Math.sqrt((W * H) / LIST.length);
      while (Math.ceil(LIST.length / Math.floor(W / cell)) * cell > H) cell -= 0.05;
      cols = Math.floor(W / cell);
      left = (W - cols * cell) / 2;
      R = Math.min(190, Math.max(104, W * 0.13));
      c.width = W * px;
      c.height = H * px;
      base = paint();
      if (!hand) {
        lens.x = lens.tx = W * 0.34;
        lens.y = lens.ty = H * 0.45;
      }
    };
    /* Under the lens everything is pushed out from its middle, less and less towards the edge. */
    const draw = () => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      g.globalAlpha = 1;
      if (old && wave < 1) {
        const far = Math.hypot(Math.max(pressed.current.x, W - pressed.current.x), H + 80) * wave;
        g.drawImage(old, 0, 0);
        g.save();
        g.beginPath();
        g.arc(pressed.current.x * px, pressed.current.y * px, far * px, 0, 7);
        g.clip();
        g.clearRect(0, 0, c.width, c.height);
        g.drawImage(base, 0, 0);
        g.restore();
        g.setTransform(px, 0, 0, px, 0, 0);
        g.strokeStyle = pen;
        g.lineWidth = 1.5;
        g.globalAlpha = 1 - wave ** 3;
        g.beginPath();
        g.arc(pressed.current.x, pressed.current.y, far, 0, 7);
        g.stroke();
      } else g.drawImage(base, 0, 0);
      const r = lens.r * R;
      if (r < 2) return;
      g.setTransform(px, 0, 0, px, 0, 0);
      g.globalAlpha = 1;
      g.save();
      g.globalCompositeOperation = 'destination-out';
      g.beginPath();
      g.arc(lens.x, lens.y, r, 0, 7);
      g.fill();
      g.restore();
      const zoom = 1 + 1.45 * lens.r * Math.min(1.8, 22 / cell);
      under = -1;
      let best = 1e9;
      g.save();
      g.beginPath();
      g.arc(lens.x, lens.y, r, 0, 7);
      g.clip();
      const a = Math.max(0, Math.floor((lens.y - r) / cell));
      const b = Math.min(Math.ceil(LIST.length / cols) - 1, Math.floor((lens.y + r) / cell));
      const list: [number, number, number, number][] = [];
      for (let row = a; row <= b; row++)
        for (
          let col = Math.max(0, Math.floor((lens.x - r - left) / cell));
          col <= Math.min(cols - 1, Math.floor((lens.x + r - left) / cell));
          col++
        ) {
          const i = row * cols + col;
          if (i >= LIST.length) continue;
          const [x, y] = at(i);
          const dx = x - lens.x;
          const dy = y - lens.y;
          const d = Math.hypot(dx, dy);
          if (d >= r) continue;
          const u = d / r;
          const out = ((zoom * u) / (1 + (zoom - 1) * u)) * r;
          const grow = zoom / (1 + (zoom - 1) * u) ** 2;
          const f = d ? out / d : zoom;
          const X = lens.x + dx * f;
          const Y = lens.y + dy * f;
          if (d < best) {
            best = d;
            under = i;
          }
          list.push([i, X, Y, Math.max(0.55, grow * (d ? 1 : 1))]);
        }
      for (const [i, X, Y, s] of list) {
        const me = i === under;
        g.strokeStyle = g.fillStyle = me ? pen : color;
        ink(g, drawn(LIST[i], v), X, Y, cell * 0.7 * s, me ? 1 : Math.min(1, 0.5 + s * 0.22));
      }
      g.restore();
      g.globalAlpha = 0.22 * lens.r;
      g.strokeStyle = color;
      g.lineWidth = 1;
      g.beginPath();
      g.arc(lens.x, lens.y, r, 0, 7);
      g.stroke();
      g.globalAlpha = 1;
      const t = say.current!;
      if (under >= 0) {
        const n = LIST[under];
        if (t.dataset.n !== n) {
          t.dataset.n = n;
          t.href = iconHref(n);
          t.textContent = n.replaceAll('-', ' ');
        }
        t.style.opacity = String(Math.min(1, lens.r * 1.4));
        const w = t.offsetWidth;
        const below = lens.y + r + 44 < H;
        t.style.transform = `translate(${Math.round(Math.min(W - w - 8, Math.max(8, lens.x - w / 2)))}px, ${Math.round(below ? lens.y + r + 10 : lens.y - r - 42)}px)`;
      }
    };
    const step = (time: number) => {
      raf = 0;
      if (!on || !base) return;
      const dt = Math.max(1, Math.min(50, time - last || 16));
      last = time;
      if (!hand && !calm) {
        seen += dt;
        lens.tx = W * (0.5 + 0.34 * Math.sin(seen / 5200 + 4));
        lens.ty = H * (0.5 + 0.28 * Math.sin(seen / 3700));
        lens.tr = 1;
      }
      if (calm && !hand) lens.tr = 1;
      const k = 1 - Math.exp(-dt / (hand ? 38 : 420));
      const kr = 1 - Math.exp(-dt / 130);
      lens.x += (lens.tx - lens.x) * k;
      lens.y += (lens.ty - lens.y) * k;
      lens.r += (lens.tr - lens.r) * kr;
      if (old) {
        wave = Math.min(1, wave + dt / 900);
        if (wave >= 1) old = null;
      }
      draw();
      if (
        !calm ||
        old ||
        Math.hypot(lens.tx - lens.x, lens.ty - lens.y) > 0.3 ||
        Math.abs(lens.tr - lens.r) > 0.004
      )
        if (
          !hand ||
          old ||
          Math.hypot(lens.tx - lens.x, lens.ty - lens.y) > 0.1 ||
          Math.abs(lens.tr - lens.r) > 0.002
        )
          raf = requestAnimationFrame(step);
    };
    const kick = () => {
      if (!raf && on) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    };
    let away = 0;
    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      if (!hand && e.pointerType === 'mouse') {
        hand = true;
      }
      hand = true;
      clearTimeout(away);
      lens.tx = e.clientX - r.left;
      lens.ty = e.clientY - r.top;
      lens.tr = 1;
      kick();
    };
    const leave = () => {
      clearTimeout(away);
      away = window.setTimeout(() => {
        hand = false;
        seen = (Math.asin(Math.min(1, Math.max(-1, (lens.x / W - 0.5) / 0.34))) - 4) * 5200;
        kick();
      }, 1400);
    };
    const click = (e: MouseEvent) => {
      const r = c.getBoundingClientRect();
      if (under >= 0 && Math.hypot(e.clientX - r.left - lens.x, e.clientY - r.top - lens.y) < 40)
        go(iconHref(LIST[under]));
    };
    turn.current = (n) => {
      void ensure(n).then(() => {
        v = n;
        look();
        old = calm ? null : base;
        base = paint();
        wave = 0;
        kick();
      });
    };
    const theme = () => {
      look();
      base = paint();
      kick();
    };
    look();
    const io = new IntersectionObserver(
      ([e]) => {
        on = e.isIntersecting;
        kick();
      },
      { rootMargin: '80px' },
    );
    io.observe(el);
    const ro = new ResizeObserver(() => {
      size();
      draw();
      kick();
    });
    ro.observe(c);
    c.addEventListener('pointermove', move);
    c.addEventListener('pointerdown', move);
    c.addEventListener('pointerleave', leave);
    c.addEventListener('click', click);
    addEventListener('piktly:theme', theme);
    return () => {
      on = false;
      cancelAnimationFrame(raf);
      clearTimeout(away);
      io.disconnect();
      ro.disconnect();
      removeEventListener('piktly:theme', theme);
    };
  }, []);
  return (
    <div ref={box} className="field">
      <div
        className="pkm-base field-tabs"
        onPointerDownCapture={(e) => {
          const r = canvas.current!.getBoundingClientRect();
          pressed.current = { x: e.clientX - r.left, y: e.clientY - r.top };
        }}
      >
        <Tabs
          label="Style"
          value={style}
          onChange={(id) => {
            setStyle(id as Variant);
            turn.current?.(id as Variant);
          }}
          items={VARIANTS.map(([id, label]) => ({ id, label }))}
        />
      </div>
      <div className="field-view">
        <canvas
          ref={canvas}
          role="img"
          aria-label={`All ${LIST.length} icons, very small. One of them is under a lens.`}
        />
        <a ref={say} className="field-say" href="/icons" tabIndex={-1} style={{ opacity: 0 }}>
          icon
        </a>
      </div>
    </div>
  );
}
