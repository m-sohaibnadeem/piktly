import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { useIsoLayoutEffect } from './clock';
import { isTired, whenTired } from './pace';

/**
 * What every drawn background has in common: it knows its colours, rests when nobody sees it, and stands
 * still for people who asked for less movement.
 */
export type Look = { ink: string; glow: string; night: boolean };

export type Scene<O> = {
  size: (w: number, h: number) => void;
  colours: () => void;
  options: (o: O) => void;
  calm: (on: boolean) => void;
  awake: (on: boolean) => void;
  begin: () => void;
  end: () => void;
  /** How much of it has been scrolled away, from 0 to 1. */
  sink?: (n: number) => void;
  /** The hand is here, in pixels from its corner. */
  move?: (x: number, y: number, ms: number) => void;
  leave?: () => void;
  press?: (x: number, y: number) => void;
  /**
   * It is a long way from the screen: it gives back the memory of its picture, and paints it again before
   * anybody sees it.
   */
  far?: (on: boolean) => void;
};

export type Maker<O, S extends Scene<O>> = (
  canvas: HTMLCanvasElement,
  look: () => Look,
  options: O,
) => S | null;

export const rgb = (letter: string) =>
  (letter.match(/[\d.]+/g) ?? ['0', '0', '0'])
    .slice(0, 3)
    .map((name) => +name / (letter.startsWith('color(') ? 1 : 255));

export function useScene<O, S extends Scene<O>>(
  make: Maker<O, S>,
  options: O,
  {
    wait = false,
    scroll = false,
    part = 0,
  }: {
    /** Does not begin by itself. */
    wait?: boolean;
    scroll?: boolean;
    /** How much has to be in view before it begins. */
    part?: number;
  } = {},
) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const work = useRef<S | null>(null);
  const now = useRef({ options, wait, scroll });

  useIsoLayoutEffect(() => {
    now.current = { options, wait, scroll };
  });

  const key = JSON.stringify(options);

  /* A place on the screen, seen from the corner of the picture. */
  const local = useCallback((x: number, y: number) => {
    const rect = canvas.current!.getBoundingClientRect();
    return { x: x - rect.left, y: y - rect.top };
  }, []);

  /* Where things of the page stand in the picture. */
  const boxes = useCallback(
    (of: RefObject<HTMLElement | null>[] = []) =>
      of.flatMap((refObject) => {
        if (!refObject.current) return [];
        const rect = refObject.current.getBoundingClientRect();
        return [{ ...local(rect.left, rect.top), w: rect.width, h: rect.height }];
      }),
    [local],
  );

  /* Tells the picture something about the page, such as where the words are. */
  const tell = useCallback((about: Partial<S>) => {
    if (work.current) Object.assign(work.current, about);
  }, []);

  useEffect(() => {
    const element = root.current!;
    const canvasElement = canvas.current!;

    const made = make(
      canvasElement,
      () => {
        const style = getComputedStyle(canvasElement);

        return {
          ink: style.color,
          glow: style.borderTopColor,
          night: rgb(style.color).reduce((sum, x) => sum + x, 0) > 1.5,
        };
      },
      now.current.options,
    );

    if (!made) {
      element.dataset.plain = '';
      return;
    }

    work.current = made;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const calm = () => made.calm(still.matches || isTired());
    const wake = whenTired(calm);
    made.colours();
    calm();
    still.addEventListener('change', calm);
    let started = false;
    let seen = false;

    const begin = () => {
      if (
        !started &&
        canvasElement.clientHeight &&
        (still.matches || isTired() || (seen && !now.current.wait))
      ) {
        started = true;
        made.begin();
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      made.size(canvasElement.clientWidth, canvasElement.clientHeight);
      begin();
    });

    resizeObserver.observe(canvasElement);

    const viewObserver = new IntersectionObserver(
      (list) => {
        const entry = list[list.length - 1];
        made.awake(entry.isIntersecting && !document.hidden);

        seen ||=
          entry.isIntersecting &&
          (entry.intersectionRatio >= part || entry.intersectionRect.height > innerHeight * 0.45);

        begin();
      },
      { threshold: [0, part, 0.5] },
    );

    viewObserver.observe(canvasElement);

    const away = new IntersectionObserver((list) => made.far?.(!list[list.length - 1].isIntersecting), {
      rootMargin: '120% 0px',
    });

    if (made.far) away.observe(canvasElement);

    const hid = () => {
      const rect = canvasElement.getBoundingClientRect();
      made.awake(!document.hidden && rect.bottom > 0 && rect.top < innerHeight);
    };

    document.addEventListener('visibilitychange', hid);

    /* The colours are transitions of almost no length: whoever changes them, and however, this is told. */
    const tint = () => made.colours();

    canvasElement.addEventListener('transitionend', tint);

    const sink = () => {
      if (!now.current.scroll) return;
      const rect = canvasElement.getBoundingClientRect();
      made.sink?.(Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height))));
    };

    if (made.sink) {
      addEventListener('scroll', sink, { passive: true, capture: true });
      sink();
    }

    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const point = local(event.clientX, event.clientY);
      made.move?.(point.x, point.y, event.timeStamp);
    };

    const down = (event: PointerEvent) => {
      const point = local(event.clientX, event.clientY);
      made.press?.(point.x, point.y);
    };

    const out = () => made.leave?.();
    element.addEventListener('pointermove', move, { passive: true });
    element.addEventListener('pointerdown', down, { passive: true });
    element.addEventListener('pointerleave', out);

    return () => {
      wake();
      made.end();
      work.current = null;
      resizeObserver.disconnect();
      viewObserver.disconnect();
      away.disconnect();
      still.removeEventListener('change', calm);
      document.removeEventListener('visibilitychange', hid);
      canvasElement.removeEventListener('transitionend', tint);
      removeEventListener('scroll', sink, { capture: true });
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointerleave', out);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    work.current?.options(now.current.options);
  }, [key]);

  return { root, canvas, work, local, boxes, tell } as {
    root: RefObject<HTMLDivElement>;
    canvas: RefObject<HTMLCanvasElement>;
    work: RefObject<S | null>;
    local: typeof local;
    boxes: typeof boxes;
    tell: typeof tell;
  };
}
