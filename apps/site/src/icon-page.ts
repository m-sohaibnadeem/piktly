// The little that an icon page does by itself: change style, copy, save.
import { toSvg, type IconData } from '@piktly/core/runtime';
import { codeFor, type Tab } from '@/code';
import type { Variant } from '@/icons';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);
const all = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];

export default function iconPage() {
  const root = $('[data-plain-icon]');
  const data = $('#icon-data');
  if (root && data) {
    const icon = JSON.parse(data.textContent!) as IconData;
    const name = root.dataset.name!;
    let v: Variant = 'line';
    const svg = (size = 24) =>
      toSvg(icon, { variant: v, size, optical: false, plain: true, uid: 'pk-' + name });
    const code = () => codeFor(name, icon.a, v, svg());

    const said = new WeakMap<HTMLElement, number>();
    const say = (el: HTMLElement, text: string) => {
      const t = el.querySelector<HTMLElement>('span:last-child')!;
      t.dataset.was ??= t.textContent!;
      t.textContent = text;
      t.setAttribute('role', 'status');
      clearTimeout(said.get(el));
      said.set(
        el,
        window.setTimeout(() => {
          t.textContent = t.dataset.was!;
        }, 1500),
      );
    };
    const save = (file: string, href: string) =>
      Object.assign(document.createElement('a'), { href, download: file }).click();

    for (const b of all('[data-style]'))
      b.addEventListener('click', () => {
        v = b.dataset.style as Variant;
        for (const o of all('[data-style]')) o.setAttribute('aria-pressed', String(o === b));
        $('#preview > div')!.innerHTML = svg(24)
          .replace('width="24" height="24"', 'width="100%" height="100%"')
          .replace('aria-hidden="true"', `role="img" aria-label="${name} icon"`);
        const c = code();
        for (const k of Object.keys(c) as Tab[]) $(`#c-${k} code`)!.textContent = c[k];
      });
    for (const b of all('[data-copy]'))
      b.addEventListener('click', () =>
        navigator.clipboard.writeText(code()[b.dataset.copy as Tab]).then(
          () => say(b, 'Copied'),
          () => say(b, 'Blocked'),
        ),
      );
    $('[data-save=svg]')!.addEventListener('click', (e) => {
      e.preventDefault();
      const u = URL.createObjectURL(new Blob([svg()], { type: 'image/svg+xml' }));
      save(`${name}.svg`, u);
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    });
    $('[data-save=png]')!.addEventListener('click', async () => {
      const px = 1024;
      const img = new Image();
      img.src = 'data:image/svg+xml,' + encodeURIComponent(svg(px));
      await img.decode();
      const c = Object.assign(document.createElement('canvas'), { width: px, height: px });
      c.getContext('2d')!.drawImage(img, 0, 0, px, px);
      save(`${name}.png`, c.toDataURL('image/png'));
    });

    const tabs = all('[role=tab]');
    const choose = (t: HTMLElement) => {
      for (const o of tabs) {
        const on = o === t;
        o.setAttribute('aria-selected', String(on));
        o.tabIndex = on ? 0 : -1;
        $('#' + o.getAttribute('aria-controls'))!.hidden = !on;
      }
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => choose(t));
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) {
          const n = tabs[(i + d + tabs.length) % tabs.length];
          choose(n);
          n.focus();
        }
      });
    });
  }
}
