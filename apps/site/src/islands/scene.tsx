import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type RefObject } from 'react';
/* The scenes come one by one, when their part of the page is near. */
const DotGround = lazy(() =>
  import('~/backgrounds/dot-ground/dot-ground').then((m) => ({ default: m.DotGround })),
);
const ALL: Record<
  string,
  ComponentType<{
    className?: string;
    level?: number;
    around?: RefObject<HTMLElement | null>[];
    cast?: RefObject<HTMLElement | null>;
  }>
> = {
  horizon: lazy(() => import('~/backgrounds/horizon/horizon').then((m) => ({ default: m.Horizon }))),
  meadow: lazy(() => import('~/backgrounds/meadow/meadow').then((m) => ({ default: m.Meadow }))),
  flock: lazy(() => import('~/backgrounds/flock/flock').then((m) => ({ default: m.Flock }))),
  contours: lazy(() => import('~/backgrounds/contours/contours').then((m) => ({ default: m.Contours }))),
  rooftops: lazy(() => import('~/backgrounds/rooftops/rooftops').then((m) => ({ default: m.Rooftops }))),
  'open-sea': lazy(() => import('~/backgrounds/open-sea/open-sea').then((m) => ({ default: m.OpenSea }))),
  'night-sky': lazy(() => import('~/backgrounds/night-sky/night-sky').then((m) => ({ default: m.NightSky }))),
  rain: lazy(() => import('~/backgrounds/rain/rain').then((m) => ({ default: m.Rain }))),
  sand: lazy(() => import('~/backgrounds/sand/sand').then((m) => ({ default: m.Sand }))),
  folds: lazy(() => import('~/backgrounds/folds/folds').then((m) => ({ default: m.Folds }))),
  pins: lazy(() => import('~/backgrounds/pins/pins').then((m) => ({ default: m.Pins }))),
  clouds: lazy(() => import('~/backgrounds/clouds/clouds').then((m) => ({ default: m.Clouds }))),
  moon: lazy(() => import('~/backgrounds/moon/moon').then((m) => ({ default: m.Moon }))),
  whale: lazy(() => import('~/backgrounds/whale/whale').then((m) => ({ default: m.Whale }))),
  glass: lazy(() => import('~/backgrounds/glass/glass').then((m) => ({ default: m.Glass }))),
  mist: lazy(() => import('~/backgrounds/mist/mist').then((m) => ({ default: m.Mist }))),
  pool: lazy(() => import('~/backgrounds/pool/pool').then((m) => ({ default: m.Pool }))),
  'dot-ground': Dots,
  marble: lazy(() => import('~/backgrounds/marble/marble').then((m) => ({ default: m.Marble }))),
  knit: lazy(() => import('~/backgrounds/knit/knit').then((m) => ({ default: m.Knit }))),
  forest: lazy(() => import('~/backgrounds/forest/forest').then((m) => ({ default: m.Forest }))),
};
/** In these, the words of its card are what lies there. */
const LIES = new Set(['marble', 'knit', 'sand', 'folds', 'pins', 'clouds', 'moon', 'whale', 'glass', 'pool']);
/** The dots lie still until something happens on them. Here, that is your hand. */
function Dots({ className }: { className?: string }) {
  const [n, set] = useState<{ n: number; x: number; y: number }>();
  return (
    <div
      className={className}
      onPointerDown={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        set({ n: (n?.n ?? 0) + 1, x: e.clientX - b.left, y: e.clientY - b.top });
      }}
    >
      <DotGround className="fill" from={n ? `#dots-${n.n}` : null}>
        {n && <i id={`dots-${n.n}`} style={{ position: 'absolute', left: n.x, top: n.y }} />}
      </DotGround>
    </div>
  );
}
export default function Scene({ name }: { name: string }) {
  const [here, set] = useState(false);
  const words = useRef<HTMLElement>(null);
  useEffect(() => {
    words.current = document.getElementById(name + '-words');
    set(true);
  }, [name]);
  const S = ALL[name];
  return here ? (
    <Suspense fallback={null}>
      <S
        className="fill"
        {...(LIES.has(name) ? { around: [words] } : name === 'mist' ? { cast: words } : {})}
      />
    </Suspense>
  ) : null;
}
