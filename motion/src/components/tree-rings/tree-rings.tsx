import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { cx, useSeen, useServed, useValue } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { createRings, type Ring } from './rings';
import './tree-rings.css';

export type { Ring } from './rings';

export type TreeRingsHandle = {
  /** Say that the words have moved, and the line follows them. */
  moved: () => void;
};

export type TreeRingsProps = {
  /** The oldest first. `size` says how wide a ring is next to the others, `big` gives it a knot. */
  rings: Ring[];
  /** How old the tree is: the ring where the bark is. */
  value?: number;
  defaultValue?: number;
  onChange?: (index: number) => void;
  /** What it is, for the slider that goes with it. Without a label it is only a picture. */
  label?: string;
  /** What a ring is called: at the pointer, and for people who hear the page. */
  name?: (index: number) => string;
  /** The words that belong to the ring. One line goes from it to them. */
  words?: () => Element | null;
  /** Only the top of the tree, as a strip. */
  strip?: boolean;
  /** Stands on the wood. */
  children?: ReactNode;
  ref?: Ref<TreeRingsHandle>;
  className?: string;
};

/** A tree, cut through and drawn with one pen. Go through the years, and it grows and gets younger again. */
export function TreeRings({
  rings,
  value,
  defaultValue = rings.length - 1,
  onChange,
  label,
  name,
  words,
  strip = false,
  children,
  ref,
  className,
}: TreeRingsProps) {
  const [at, set] = useValue(value, defaultValue, onChange);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const work = useRef<ReturnType<typeof createRings>>(null);
  const [over, setOver] = useState(-1);
  const [plain, setPlain] = useState(false);
  const served = useServed();
  const seen = useSeen(box, 0.4);
  const now = useRef({ words, strip });
  const picks = !!onChange || !!label;

  useIsoLayoutEffect(() => {
    now.current = { words, strip };
  });

  useIsoLayoutEffect(() => {
    const element = canvas.current!;

    const make = createRings({
      canvas: element,
      look: () => {
        const style = getComputedStyle(element);

        return {
          ink: style.color,
          pen: style.borderTopColor,
          glow: style.borderLeftColor,
          paper: style.backgroundColor,
        };
      },

      goal: () => {
        const target = now.current.strip ? null : now.current.words?.();
        if (!target) return null;
        const rect = target.getBoundingClientRect();
        const bounds = element.getBoundingClientRect();
        const left = rect.left + rect.width / 2 < bounds.left + bounds.width / 2;

        return {
          x: (left ? rect.right + 12 : rect.left - 12) - bounds.left,
          y: rect.top - bounds.top + rect.height / 2,
        };
      },
    });

    work.current = make;

    if (!make.ok) {
      setPlain(true);
      return;
    }

    const size = () => make.size(element.clientWidth, element.clientHeight, now.current.strip);
    size();
    const resizeObserver = new ResizeObserver(size);
    resizeObserver.observe(element);
    const tint = () => make.colours();
    element.addEventListener('transitionend', tint);

    return () => {
      resizeObserver.disconnect();
      element.removeEventListener('transitionend', tint);
      make.end();
    };
  }, []);

  useIsoLayoutEffect(() => {
    const element = canvas.current!;
    work.current?.size(element.clientWidth, element.clientHeight, strip);
  }, [strip]);

  const key = JSON.stringify(rings);

  useIsoLayoutEffect(() => {
    work.current?.rings(rings);
  }, [key]);

  useIsoLayoutEffect(() => {
    work.current?.read(at);
  }, [at]);

  useEffect(() => {
    if (seen) work.current?.begin(served);
  }, [seen, served]);

  useImperativeHandle(ref, () => ({ moved: () => work.current?.moved() }), []);

  const point = (item: { clientX: number; clientY: number }) => {
    const rect = canvas.current!.getBoundingClientRect();
    const x = item.clientX - rect.left;
    const y = item.clientY - rect.top;
    tag.current!.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    return work.current?.find(x, y) ?? -1;
  };

  const show = (i: number) => {
    work.current?.over(i);
    setOver(i);
  };

  return (
    <div
      ref={box}
      className={cx('pkm-base pkm-rings', className)}
      data-strip={strip || undefined}
      data-plain={plain || undefined}
    >
      <canvas
        ref={canvas}
        aria-hidden="true"
        data-over={(picks && over >= 0) || undefined}
        onPointerMove={(event) => {
          if (event.pointerType !== 'touch') show(point(event));
        }}
        onPointerLeave={() => show(-1)}
        onClick={(event) => {
          const i = point(event);
          if (picks && i >= 0) set(i);
        }}
      />
      {label && (
        <input
          type="range"
          min={0}
          max={Math.max(0, rings.length - 1)}
          value={at}
          aria-label={label}
          aria-valuetext={name?.(at)}
          onChange={(event) => set(+event.target.value)}
        />
      )}
      {children}
      <span ref={tag} className="pkm-rings-tag" aria-hidden="true" data-on={(name && over >= 0) || undefined}>
        <span>{over >= 0 && name?.(over)}</span>
      </span>
    </div>
  );
}
