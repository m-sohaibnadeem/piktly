import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react';
import { animate, useMotionValue, useMotionValueEvent, type MotionValue } from 'motion/react';
import { clamp, cx, useCalm } from '../../foundation/base';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { settle } from '../../foundation/springs';
import './paper-bike.css';

export type PaperBikeProps = {
  /** The colour of the frame. */
  color?: string;
  /** The two halves of the wheels. */
  wheels?: [string, string];
  /** How far it is built: 0 is only the frame, then a wheel, another wheel, and at 3 it can be ridden. */
  built?: 0 | 1 | 2 | 3;
  /** How far it has gone, in lengths of itself. The wheels turn as much as that takes. */
  gone?: MotionValue<number>;
  /** Who sits on it. */
  rider?: ReactNode;
  /** The colour of the arm that holds on to it. Without it, nobody does. */
  arm?: string;
  /** In pixels, or any other width. */
  size?: number | string;
  className?: string;
};

const R = 44;
const REAR = [56, 106] as const;
const FRONT = [186, 106] as const;
const part = (at: number, from: number) => clamp(at - from, 0, 1);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where everything is while it is built. A wheel turns as far as it has rolled. */
const pose = (at: number, gone: number) => {
  const one = part(at, 0);
  const two = part(at, 1);
  const three = part(at, 2);
  const angle = (gone * 240 * 180) / (Math.PI * R);
  const frontX = mix(FRONT[0] + 50, FRONT[0], two);
  return {
    /* It lies on the ground, then stands on one wheel, then on two. */
    frame: `translate(0 ${mix(33, 0, one)}) rotate(${mix(0, 17.5, one) * (1 - two)} ${REAR[0]} ${REAR[1]})`,
    rear: `translate(${mix(84, REAR[0], one)} ${mix(142, REAR[1], one)}) scale(1 ${mix(0.2, 1, one)}) rotate(${angle})`,
    front: `translate(${frontX} ${FRONT[1]}) rotate(${angle + ((frontX - FRONT[0]) * 180) / (Math.PI * R)})`,
    seat: `translate(${mix(20, 0, three)} ${mix(101, 0, three)}) rotate(${mix(-6, 0, three)} 96 46)`,
    bar: `translate(${mix(74, 0, three)} ${mix(100, 0, three)}) rotate(${mix(-64, 0, three)} 166 44)`,
    crank: `translate(112 108) rotate(${angle * 0.4})`,
  };
};
type Pose = ReturnType<typeof pose>;

/** A bicycle made of paper. It can be built from its parts, and when it goes somewhere, its wheels turn exactly that far. */
export function PaperBike({
  color = '#3f6cf6',
  wheels = ['#fffaf0', '#ff6a4d'],
  built = 3,
  gone,
  rider,
  arm,
  size = 240,
  className,
}: PaperBikeProps) {
  const id = useId();
  const calm = useCalm();
  const svg = useRef<SVGSVGElement>(null);
  const at = useMotionValue<number>(built);
  const still = useMotionValue(0);
  const way = gone ?? still;

  const paint = () => {
    const now = pose(at.get(), way.get());
    for (const name of Object.keys(now) as (keyof Pose)[])
      for (const one of svg.current?.querySelectorAll(`[data-part=${name}]`) ?? [])
        one.setAttribute('transform', now[name]);
  };
  useMotionValueEvent(at, 'change', paint);
  useMotionValueEvent(way, 'change', paint);
  useIsoLayoutEffect(paint);

  useEffect(() => {
    const move = animate(at, built, calm ? { duration: 0 } : settle);
    return () => move.stop();
  }, [at, built, calm]);

  return (
    <div
      className={cx('pkm-bike', className)}
      aria-hidden="true"
      style={{ width: size, '--_frame': color, '--_light': wheels[0], '--_dark': wheels[1] } as CSSProperties}
    >
      {rider && <div className="pkm-bike-rider">{rider}</div>}
      <svg ref={svg} viewBox="0 0 240 152">
        <defs>
          <g id={id}>
            <circle r={R} className="pkm-bike-tyre" />
            <circle r="37" className="pkm-bike-light" />
            <path d="M-26 -26A37 37 0 0 0 26 26Z" className="pkm-bike-dark" />
            <path d="M-26 -26L26 26" className="pkm-bike-crease" />
            <circle r="5" className="pkm-bike-hub" />
          </g>
        </defs>
        <use href={`#${id}`} data-part="rear" />
        <use href={`#${id}`} data-part="front" />
        <g data-part="frame">
          <g data-part="crank">
            <path d="M0 -17V17" className="pkm-bike-metal" />
            <path d="M-7 -18H7M-7 18H7" className="pkm-bike-black" />
          </g>
          <path
            d="M56 106L112 108L98 56ZM100 62L168 58M112 108L170 66M165 50L186 106"
            className="pkm-bike-frame"
          />
          <path d="M58 103L98 58M102 60L166 56M114 104L168 64M167 52L186 103" className="pkm-bike-crease" />
          <circle cx="112" cy="108" r="8" className="pkm-bike-hub" />
        </g>
        <g data-part="seat">
          <path d="M98 57L95 46" className="pkm-bike-metal" />
          <path d="M80 42C88 38 104 40 114 44C106 50 90 51 80 47Z" className="pkm-bike-seat" />
        </g>
        <g data-part="bar">
          <path d="M165 50L161 34H177" className="pkm-bike-metal" />
          <path d="M170 34H179" className="pkm-bike-black" />
        </g>
        <path
          d="M108 20Q138 46 172 35"
          pathLength="1"
          className="pkm-bike-arm"
          data-on={!!arm || undefined}
          style={{ stroke: arm }}
        />
      </svg>
    </div>
  );
}
