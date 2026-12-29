import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { useMemo } from 'react';
import { Say } from '@/lib/say';
import type { Word } from '@/content/knobs';
/** A part on a stage of its own. Say how wide, and the stage goes there. */
export default function Frame({
  id,
  title,
  h,
  tall,
}: {
  id: string;
  title: string;
  /** Its height at full width, measured. */
  h: number;
  /** It fills whatever window it gets, and scrolls inside. */
  tall?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [room, setRoom] = useState(0);
  const [w, setW] = useState<number>();
  const [high, setHigh] = useState(h);
  const [on, setOn] = useState(false);
  const calm = useReducedMotion();
  useEffect(() => {
    const o = new ResizeObserver(() => setRoom(box.current!.offsetWidth));
    o.observe(box.current!);
    const size = (n: number) => {
      setOn(true);
      if (!tall) setHigh(Math.min(2400, n));
    };
    const f = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && e.origin === location.origin) {
        if (typeof e.data?.stage === 'number') size(e.data.stage);
        else setOn(true);
      }
    };
    addEventListener('message', f);
    /* It may have been ready before anybody was listening. */
    const there = frame.current?.contentDocument?.getElementById('root')?.firstElementChild;
    if (there) size(Math.ceil(there.getBoundingClientRect().height));
    return () => {
      o.disconnect();
      removeEventListener('message', f);
    };
  }, [tall]);
  const now = Math.min(w ?? room, room);
  const wide = Math.floor(room / 10) * 10;
  const words = useMemo(
    (): Word[] => [
      { kind: 'amount', prop: 'w', label: 'Width in pixels', from: wide, min: 320, max: wide, step: 10 },
      {
        kind: 'pick',
        prop: 'on',
        label: 'Where you see it',
        from: wide,
        options: [
          [wide, 'a desk'],
          ...(wide > 900 ? [[820, 'a tablet'] as [number, string]] : []),
          [390, 'a phone'],
        ],
      },
    ],
    [wide],
  );
  const say = Math.round(now / 10) * 10;
  return (
    <>
      <div ref={box} className="stage-box">
        <iframe
          ref={frame}
          src={`/stage/${id}`}
          title={title}
          data-on={on || undefined}
          onLoad={() => setOn(true)}
          style={{
            height: high,
            width: now || '100%',
            transition: calm
              ? 'none'
              : 'width .5s cubic-bezier(.3, .1, .2, 1), height .35s cubic-bezier(.3, 1.1, .4, 1), opacity .3s',
          }}
        />
      </div>
      {room > 560 && (
        <div className="stage-width">
          <Say
            label="How wide you see it"
            sentence="You see it {w} pixels wide, as on {on}."
            words={words}
            values={{ w: Math.min(say, wide), on: now }}
            onChange={(_, v) => setW(v === wide ? undefined : Number(v))}
          />
        </div>
      )}
    </>
  );
}
