import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useInsertionEffect,
  useRef,
  useState,
  type Ref,
} from 'react';
import { AnimatePresence, MotionConfig, animate, motion, useReducedMotion } from 'motion/react';
import { useIsoLayoutEffect } from '../../foundation/clock';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { placeIn } from '../../foundation/point';
import { glide, snap } from '../../foundation/springs';
import { Written } from '../../foundation/written';
import { useChange, without } from '../../foundation/base';
import { endOf, filesIn, fits, sizeOf, type SendOptions } from './files';
import { createNet, type Net, type Place } from './net';
import { RowLine, type LineState } from './row-line';
import './file-upload.css';

export type UploadStatus = 'waiting' | 'sending' | 'done' | 'failed' | 'refused' | 'added';

export type UploadItem = {
  id: string;
  name: string;
  size: number;
  /** Not there for files that came with `defaultFiles`. */
  file?: File;
  status: UploadStatus;
  /** From 0 to 1, and `null` as long as nobody can say. */
  progress: number | null;
  /** What your `upload` gave back. */
  result?: unknown;
  error?: string;
  /** A small picture of it. */
  image?: string;
};

const WORDS = {
  drop: 'Drop it here',
  letGo: (count: number) => (count > 1 ? `Let go to add ${count} files` : 'Let go to add it'),
  wrong: 'That kind of file can’t be added',
  waiting: 'Waiting',
  sending: 'Sending',
  finishing: 'Finishing',
  of: (done: number, all: number) => `${done} of ${all}`,
  files: (count: number) => (count === 1 ? '1 file' : `${count} files`),
  failed: (count: number) => (count === 1 ? '1 didn’t arrive' : `${count} didn’t arrive`),
  badKind: 'This kind of file can’t be added',
  tooBig: (most: string) => `Too big, ${most} at most`,
  tooMany: (count: number) => (count === 1 ? 'Only one file fits' : `Only ${count} files fit`),
  trouble: 'It didn’t arrive',
  remove: (name: string) => `Remove ${name}`,
  stop: (name: string) => `Stop ${name}`,
  again: (name: string) => `Try ${name} again`,
  there: (name: string) => `${name} is there`,
  added: (count: number) => (count === 1 ? '1 file added' : `${count} files added`),
  twice: (name: string) => `${name} is already here`,
  gone: (name: string) => `${name} removed`,
};

export type UploadWords = typeof WORDS;

export type FileUploadHandle = {
  /** Adds files from anywhere. `from`: where they come from on the screen. */
  add: (files: File[], from?: { clientX: number; clientY: number }) => void;
  /** Opens the computer's own window for files. */
  choose: () => void;
};

export type FileUploadProps = {
  /** Sends one file. Leave it out to only collect files for a form, together with `name`. */
  upload?: (file: File, options: SendOptions) => unknown;
  /** Like the attribute: "image/*,.pdf". */
  accept?: string;
  /** In bytes. */
  maxSize?: number;
  maxFiles?: number;
  multiple?: boolean;
  /** How many are sent at the same time. */
  atOnce?: number;
  label?: string;
  /** What fits, in a few words: "Pictures and PDFs, up to 10 MB". */
  hint?: string;
  /** Files dropped anywhere on the page count. */
  anywhere?: boolean;
  /** Files that are pasted count, unless someone is writing in a field. */
  paste?: boolean;
  /** Files that are there already. */
  defaultFiles?: { id?: string; name: string; size: number; image?: string; result?: unknown }[];
  onChange?: (items: UploadItem[]) => void;
  /** Taken out by hand. Delete it on your side too, if it was sent. */
  onRemove?: (item: UploadItem) => void;
  /** Puts the files into the form around it. */
  name?: string;
  disabled?: boolean;
  locale?: string;
  words?: Partial<UploadWords>;
  className?: string;
  ref?: Ref<FileUploadHandle>;
};

type Row = UploadItem & { landed: boolean; own?: boolean };
const ROW = 72;
const HEAD = 56;
const ZONE = 132;
const MOST = 5;
let ids = 0;

/** What we know for ourselves is not told. */
const bare = (row: Row): UploadItem => without(row, 'landed', 'own');

/**
 * Hands over files on a line: it gives way under them, throws them into a list, and is coloured as far as
 * they are really sent.
 */
export function FileUpload({
  upload,
  accept,
  maxSize,
  maxFiles,
  multiple = true,
  atOnce = 3,
  label = 'Add files',
  hint,
  anywhere,
  paste,
  defaultFiles,
  onChange,
  onRemove,
  name,
  disabled,
  locale = 'en-US',
  words,
  className,
  ref,
}: FileUploadProps) {
  const labels = { ...WORDS, ...words };
  const uid = useId();
  const calm = !!useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const path = useRef<SVGPathElement>(null);
  const plus = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLDivElement>(null);

  const [rows, setRows] = useState<Row[]>(() =>
    (defaultFiles ?? []).map((item, i) => ({
      id: item.id ?? `there-${i}`,
      name: item.name,
      size: item.size,
      image: item.image,
      result: item.result,
      status: 'done',
      progress: 1,
      landed: true,
    })),
  );

  const all = useRef(rows);
  const [flying, setFlying] = useState<{ row: Row; back: boolean }[]>([]);
  const [held, setHeld] = useState<{ n: number; takes: boolean; over: boolean } | null>(null);
  const [caught, setCaught] = useState(false);
  const [wide, setWide] = useState(0);
  const [pill, setPill] = useState(0);
  const [said, setSaid] = useState('');
  const net = useRef<Net>(null);
  const runs = useRef(new Map<string, AbortController>());
  const alive = useRef(true);
  const ready = useRef<{ ids: string[]; from: Place; falls: boolean } | null>(null);
  const [fewer, setFewer] = useState(false);
  const leaving = useRef(new Map<string, Place>());
  const count = rows.length;
  const zone = !!held || caught;
  const open = count > 0 || zone;
  const seen = Math.min(count, MOST) * ROW + (count > MOST ? ROW / 2 : 0);
  const height = HEAD + (zone ? ZONE : 0) + (count ? seen + 8 : 0);

  const set = (next: Row[]) => {
    all.current = next;
    setRows(next);
    onChange?.(next.map(bare));
  };

  const patch = (id: string, item: Partial<Row>) => {
    if (alive.current && all.current.some((row) => row.id === id))
      set(all.current.map((row) => (row.id === id ? { ...row, ...item } : row)));
  };

  const land = (id: string) => {
    if (all.current.some((row) => row.id === id && !row.landed)) {
      all.current = all.current.map((row) => (row.id === id ? { ...row, landed: true } : row));
      setRows(all.current);
    }
  };

  /* The queue: so many at once, the others wait. */
  const pump = () => {
    if (!upload) return;
    const free = atOnce - all.current.filter((row) => row.status === 'sending').length;

    for (const row of all.current
      .filter((candidate) => candidate.status === 'waiting')
      .slice(0, Math.max(0, free))) {
      const stop = new AbortController();
      runs.current.set(row.id, stop);
      const mine = () => alive.current && runs.current.get(row.id) === stop;
      patch(row.id, { status: 'sending', progress: null, error: undefined });
      let most = 0;

      void (async () =>
        upload(row.file!, {
          signal: stop.signal,
          onProgress: (d) => {
            if (!mine() || !Number.isFinite(d)) return;
            most = Math.max(most, Math.min(1, d));
            patch(row.id, { progress: most });
          },
        }))()
        .then(
          (result) => {
            if (!mine()) return;
            runs.current.delete(row.id);
            patch(row.id, { status: 'done', progress: 1, result });
            setSaid(labels.there(row.name));
          },
          (reason) => {
            if (!mine()) return;
            runs.current.delete(row.id);
            const error = reason instanceof Error && reason.message ? reason.message : labels.trouble;
            patch(row.id, { status: 'failed', progress: null, error });
            setSaid(`${row.name}: ${error}`);
          },
        )
        .then(() => {
          if (alive.current) next.current();
        });
    }
  };

  const next = useRef(pump);

  useInsertionEffect(() => {
    next.current = pump;
  });

  const pointOf = useCallback((): Place => {
    const element = plus.current;
    const target = root.current;

    return element && target
      ? { x: placeIn(element, target).x + element.offsetWidth / 2, y: HEAD / 2 }
      : { x: 28, y: 28 };
  }, []);

  const slotOf = useCallback((id: string): Place | null => {
    const element = list.current?.querySelector<HTMLElement>(`[data-slot="${CSS.escape(id)}"]`);
    const target = list.current;
    if (!element || !target) return null;
    const place = placeIn(element, root.current!);
    const spot = placeIn(target, root.current!);

    return {
      x: place.x + element.offsetWidth / 2,
      y: Math.max(
        spot.y + 10,
        Math.min(spot.y + target.clientHeight, place.y - target.scrollTop + element.offsetHeight / 2),
      ),
    };
  }, []);

  const add = (files: File[], at?: { clientX: number; clientY: number }, falls = false) => {
    if (disabled || !files.length) return;
    const now = multiple ? all.current : [];
    const fresh: Row[] = [];
    let room = (multiple ? (maxFiles ?? Infinity) : 1) - now.filter((row) => row.status !== 'refused').length;
    let again = '';

    for (const file of multiple ? files : files.slice(0, 1)) {
      const twin = all.current.find(
        (row) =>
          row.file &&
          row.status !== 'refused' &&
          row.name === file.name &&
          row.size === file.size &&
          row.file.lastModified === file.lastModified,
      );

      if (twin) {
        again = twin.name;
        const element = list.current?.querySelector(`[data-slot="${CSS.escape(twin.id)}"]`);
        if (element && !calm) animate(element, { y: [0, -9, 0] }, { duration: 0.34, ease: 'easeOut' });
        continue;
      }

      const error =
        fits(accept, file.type, file.name) === false
          ? labels.badKind
          : maxSize && file.size > maxSize
            ? labels.tooBig(sizeOf(maxSize, locale))
            : room < 1
              ? labels.tooMany(maxFiles ?? 1)
              : undefined;

      if (!error) room--;
      const pic = /^image\/(png|jpe?g|gif|webp|avif|svg\+xml|bmp)$/.test(file.type) && file.size < 40e6;

      fresh.push({
        id: `${uid}${++ids}`,
        name: file.name,
        size: file.size,
        file,
        status: error ? 'refused' : upload ? 'waiting' : 'added',
        progress: null,
        error,
        image: pic ? URL.createObjectURL(file) : undefined,
        own: pic,
        landed: false,
      });
    }

    if (!fresh.length) {
      if (again) setSaid(labels.twice(again));
      return;
    }

    if (!multiple) for (const row of all.current) drop(row);
    const box = root.current!.getBoundingClientRect();
    const from = at ? { x: at.clientX - box.left, y: at.clientY - box.top } : pointOf();
    const some = calm ? [] : fresh.slice(-6);
    const few = new Set(some.map((row) => row.id));
    setFewer(false);
    set([...now, ...fresh.map((row) => (few.has(row.id) ? row : { ...row, landed: true }))]);

    setSaid(
      fresh.some((row) => row.error)
        ? fresh
            .filter((row) => row.error)
            .map((row) => `${row.name}: ${row.error}`)
            .join('. ')
        : labels.added(fresh.length),
    );

    if (some.length) {
      ready.current = { ids: some.map((row) => row.id), from, falls };
      if (falls) setCaught(true);
      setFlying((previous) => [...previous, ...some.map((row) => ({ row, back: false }))]);
    }

    next.current();
  };

  const drop = (row: Row) => {
    runs.current.get(row.id)?.abort();
    runs.current.delete(row.id);
    if (row.own && row.image) setTimeout(() => URL.revokeObjectURL(row.image!), 1200);
  };

  const remove = (row: Row) => {
    const i = all.current.findIndex((candidate) => candidate.id === row.id);
    if (i < 0) return;
    const at = slotOf(row.id);
    drop(row);

    if (at && row.landed && !calm) {
      leaving.current.set(row.id, at);

      setFlying((previous) => [
        ...previous.filter((item) => item.row.id !== row.id),
        { row: row, back: true },
      ]);
    } else setFlying((previous) => previous.filter((item) => item.row.id !== row.id));

    const left = all.current.filter((candidate) => candidate.id !== row.id);
    setFewer(true);
    set(left);
    setSaid(labels.gone(row.name));
    onRemove?.(bare(row));
    next.current();
    const to = left[Math.min(i, left.length - 1)];

    requestAnimationFrame(() =>
      (
        (to && root.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(to.id)}"] [data-end]`)) ||
        button.current
      )?.focus({ preventScroll: true }),
    );
  };

  const retry = (row: Row) => {
    patch(row.id, { status: 'waiting', error: undefined, progress: null });
    next.current();

    root.current
      ?.querySelector<HTMLElement>(`[data-row="${CSS.escape(row.id)}"] [data-end]`)
      ?.focus({ preventScroll: true });
  };

  useImperativeHandle(ref, () => ({
    add: (files, from) => add(files, from, !!from),
    choose: () => picker.current?.click(),
  }));

  useIsoLayoutEffect(() => {
    alive.current = true;
    const element = root.current!;
    const read = () => setWide(element.offsetWidth);
    read();
    const resizeObserver = new ResizeObserver(read);
    resizeObserver.observe(element);

    const item = createNet({
      box: element,
      path: path.current!,
      point: pointOf,
      home: (id, back) => (back ? pointOf() : slotOf(id)),
      calm: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
      landed: (id, back) => {
        if (!alive.current) return;
        if (!back) land(id);
        setFlying((previous) => previous.filter((entry) => entry.row.id !== id || entry.back !== back));

        if (back && plus.current)
          animate(plus.current, { scale: [1, 1.28, 1] }, { duration: 0.32, ease: 'easeOut' });
      },
    });

    net.current = item;

    return () => {
      alive.current = false;
      resizeObserver.disconnect();
      item.stop();
    };
  }, []);

  useEffect(() => {
    const map = runs.current;

    return () => {
      queueMicrotask(() => {
        if (!alive.current) {
          map.forEach((controller) => controller.abort());
          map.clear();

          all.current.forEach((row) => {
            if (row.own && row.image) URL.revokeObjectURL(row.image);
          });
        }
      });
    };
  }, []);

  useIsoLayoutEffect(() => {
    let on = true; /* The hint gives way when there is no room, so what it holds back counts too. */

    const measure = () => {
      const element = button.current;
      if (!on || !element) return;
      const more = element.querySelector<HTMLElement>('.pkm-up-hint');
      setPill(Math.ceil(element.scrollWidth + (more && !open ? more.scrollWidth - more.clientWidth : 0)) + 1);
    };

    measure();
    void document.fonts?.ready.then(measure);

    return () => {
      on = false;
    };
  }, [label, hint, open, wide]);

  useIsoLayoutEffect(() => {
    net.current?.open(zone);
  }, [zone, wide]);

  useIsoLayoutEffect(() => {
    // the sheets are on the page now, and can be let go
    const el = (id: string) => layer.current!.querySelector<HTMLElement>(`[data-fly="${CSS.escape(id)}"]`);

    const currentReady = ready.current;

    if (currentReady) {
      const found = currentReady.ids.map((id) => ({ id, el: el(id)! })).filter((item) => item.el);

      if (found.length) {
        ready.current = null;
        if (list.current) list.current.scrollTop = 1e6;
        net.current!.throw(found, currentReady.from, currentReady.falls, () => setCaught(false));
      }
    }

    for (const [id, at] of leaving.current) {
      const element = el(id);

      if (element) {
        leaving.current.delete(id);
        net.current!.back(id, element, at);
      }
    }
  }, [flying]);

  /* Files in the air, over any part of the window. */
  const act = useRef({ add, disabled, anywhere, paste, accept, multiple });

  useInsertionEffect(() => {
    act.current = { add, disabled, anywhere, paste, accept, multiple };
  });

  useEffect(() => {
    let timer = 0;
    let key = '';
    const has = (event: DragEvent) => !!event.dataTransfer && [...event.dataTransfer.types].includes('Files');

    const end = () => {
      clearTimeout(timer);
      key = '';
      net.current?.press(null, true);
      setHeld(null);
    };

    const over = (event: DragEvent) => {
      if (act.current.disabled || !has(event)) return;
      const inside = root.current?.contains(event.target as Node);
      const mine = inside || !!act.current.anywhere;

      if (!mine && event.defaultPrevented) {
        if (key) end();
        return;
      }

      event.preventDefault();
      event.dataTransfer!.dropEffect = mine ? 'copy' : 'none';
      clearTimeout(timer);
      timer = window.setTimeout(end, 900);

      const items = [...(event.dataTransfer!.items ?? [])].filter(
        (dataTransferItem) => dataTransferItem.kind === 'file',
      );

      const takes = !items.length || items.some((item) => fits(act.current.accept, item.type) !== false);
      const n = act.current.multiple ? items.length : Math.min(1, items.length);
      const value = [n, takes, mine].join();

      if (value !== key) {
        key = value;
        setHeld({ n, takes, over: mine });
      }

      const rect = root.current!.getBoundingClientRect();

      net.current?.press(
        inside ? { x: event.clientX - rect.left, y: event.clientY - rect.top } : null,
        takes,
      );
    };

    const leave = (event: DragEvent) => {
      if (!event.relatedTarget && key) end();
    };

    const off = () => {
      if (key) end();
    };

    const drop = (event: DragEvent) => {
      if (act.current.disabled || !has(event)) return;
      const inside = root.current?.contains(event.target as Node);

      if (!inside && event.defaultPrevented) {
        end();
        return;
      }

      event.preventDefault();

      if (!inside && !act.current.anywhere) {
        end();
        return;
      }

      const at = { clientX: event.clientX, clientY: event.clientY };

      const quick = [...(event.dataTransfer!.items ?? [])].every(
        (dataTransferItem) =>
          !(
            dataTransferItem as unknown as { webkitGetAsEntry?: () => { isDirectory: boolean } | null }
          ).webkitGetAsEntry?.()?.isDirectory,
      );

      if (quick) {
        act.current.add([...event.dataTransfer!.files], at, inside);
        end();
      } else {
        void filesIn(event.dataTransfer!).then((files) => {
          if (alive.current) act.current.add(files, at, false);
        });

        end();
      }
    };

    const pasted = (event: ClipboardEvent) => {
      const files = [...(event.clipboardData?.files ?? [])];
      const element = event.target as HTMLElement;

      if (
        !files.length ||
        event.defaultPrevented ||
        act.current.disabled ||
        !(act.current.paste || root.current?.contains(element)) ||
        (element.closest?.('input, textarea, [contenteditable]') && !root.current?.contains(element))
      )
        return;

      event.preventDefault();
      act.current.add(files);
    };

    addEventListener('dragenter', over);
    addEventListener('dragover', over);
    addEventListener('dragleave', leave);
    addEventListener('drop', drop);
    addEventListener('dragend', off);
    addEventListener('paste', pasted);

    return () => {
      clearTimeout(timer);
      removeEventListener('dragenter', over);
      removeEventListener('dragover', over);
      removeEventListener('dragleave', leave);
      removeEventListener('drop', drop);
      removeEventListener('dragend', off);
      removeEventListener('paste', pasted);
    };
  }, []);

  /* For a plain form: the field really holds what the list shows. */
  const holds = rows
    .filter((row) => row.status === 'added')
    .map((row) => row.id)
    .join();

  useEffect(() => {
    if (!name || upload || !picker.current) return;
    const dataTransfer = new DataTransfer();

    all.current.forEach((row) => {
      if (row.status === 'added' && row.file) dataTransfer.items.add(row.file);
    });

    picker.current.files = dataTransfer.files;
  }, [holds, name, upload]);

  const real = rows.filter((row) => row.status !== 'refused');
  const sum = real.reduce((total, row) => total + row.size, 0);
  const busy = real.some((row) => row.status === 'sending' || row.status === 'waiting');
  const done = real.filter((row) => row.status === 'done').length;
  const bad = real.filter((row) => row.status === 'failed').length;
  const known = busy && !real.some((row) => row.status === 'sending' && row.progress === null) && sum > 0;

  const part = known
    ? Math.floor((real.reduce((total, row) => total + row.size * (row.progress ?? 0), 0) / sum) * 100)
    : 0;

  const flow = calm ? { duration: 0 } : glide;
  const late = calm ? flow : { ...glide, delay: fewer && !zone ? 0.13 : 0 };

  /* first the words go back into the sheet, then the others move up */

  /* When only the room around it changes, it is there at once. It glides when something happens in it. */
  const [byRoom, setByRoom] = useState(false);

  useChange(`${open} ${height}`, () => setByRoom(false));
  useChange(wide, () => setByRoom(true));
  const jump = byRoom && open && !zone;

  const first = !wide;

  const size = first
    ? { width: open ? '100%' : 'fit-content', height, '--_c': 28 }
    : { width: open ? wide : Math.min(wide, pill || wide), height, '--_c': 28 };

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={root}
        className={'pkm-up' + (className ? ' ' + className : '')}
        data-open={open || undefined}
        data-off={disabled || undefined}
        role="group"
        aria-label={label}
      >
        <motion.div
          className="pkm-up-card"
          initial={false}
          animate={size}
          transition={jump || first ? { duration: 0 } : late}
        >
          <div className="pkm-up-head">
            <button
              ref={button}
              type="button"
              className="pkm-up-add"
              disabled={disabled}
              aria-label={label}
              aria-describedby={hint ? uid + 'h' : undefined}
              onClick={() => picker.current?.click()}
            >
              <span ref={plus} className="pkm-up-plus">
                <Ink shape="plus" size={20} weight={1.7} />
              </span>
              <b>{label}</b>
              {hint && (
                <span id={uid + 'h'} className="pkm-up-hint">
                  {hint}
                </span>
              )}
            </button>
            <span className="pkm-up-sum" aria-hidden="true" data-on={count > 0 || undefined}>
              {real.length > 0 && (
                <Written text={busy ? 'b' : bad ? 'f' + bad : 'd' + real.length + sizeOf(sum, locale)}>
                  {busy ? (
                    <>
                      {labels.of(done, real.length)}
                      {known && (
                        <i>
                          <Figures value={part} size={17} weight={1.35} live />%
                        </i>
                      )}
                    </>
                  ) : bad ? (
                    <em>{labels.failed(bad)}</em>
                  ) : (
                    <>
                      {labels.files(real.length)}, {sizeOf(sum, locale)}
                    </>
                  )}
                </Written>
              )}
            </span>
          </div>
          <motion.div
            className="pkm-up-zone"
            initial={false}
            animate={{ height: zone ? ZONE : 0 }}
            transition={flow}
          >
            <span
              className="pkm-up-say"
              data-on={(held && !caught) || undefined}
              data-bad={(held && !held.takes) || undefined}
            >
              <Written
                text={
                  held
                    ? !held.takes
                      ? labels.wrong
                      : held.over
                        ? labels.letGo(held.n || 1)
                        : labels.drop
                    : labels.drop
                }
              />
            </span>
          </motion.div>
          <motion.ul
            ref={list}
            className="pkm-up-list"
            initial={false}
            animate={{ height: seen }}
            transition={jump || first ? { duration: 0 } : late}
            data-long={count > MOST || undefined}
          >
            <li role="presentation" style={{ height: count * ROW }} />
            <AnimatePresence initial={false}>
              {rows.map((row, i) => (
                <FileRow
                  key={row.id}
                  {...{ r: row, W: labels, locale, calm }}
                  top={i * ROW}
                  onEnd={() => remove(row)}
                  onAgain={() => retry(row)}
                />
              ))}
            </AnimatePresence>
          </motion.ul>
        </motion.div>
        <div ref={layer} className="pkm-up-layer" aria-hidden="true">
          <svg>
            <path ref={path} data-tight={(held && !held.takes) || undefined} />
          </svg>
          {flying.map(({ row, back }) => (
            <span key={row.id + back} data-fly={row.id} className="pkm-up-fly">
              <Sheet r={row} />
            </span>
          ))}
        </div>
        <input
          ref={picker}
          type="file"
          hidden
          tabIndex={-1}
          name={upload ? undefined : name}
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            if (upload || !name) event.target.value = '';
            add(files);
          }}
        />
        <span className="pkm-sr" role="status">
          {said}
        </span>
      </div>
    </MotionConfig>
  );
}

function FileRow({
  r: row,
  W,
  locale,
  calm,
  top,
  onEnd,
  onAgain,
}: {
  r: Row;
  W: UploadWords;
  locale: string;
  calm: boolean;
  top: number;
  onEnd: () => void;
  onAgain: () => void;
}) {
  const progress = row.progress;
  const busy = row.status === 'sending';
  const size = sizeOf(row.size, locale);

  const line: LineState = !row.landed
    ? 'none'
    : busy
      ? progress === null
        ? 'unknown'
        : 'going'
      : row.status === 'done'
        ? 'done'
        : row.status === 'failed'
          ? 'failed'
          : 'wait';

  const bad = row.status === 'failed' || row.status === 'refused';
  const end = endOf(row.name);
  const stem = end ? row.name.slice(0, -end.length - 1) : row.name;

  const kind = bad
    ? 'x' + row.error
    : row.status === 'waiting'
      ? 'w'
      : busy
        ? progress === null
          ? 's'
          : progress >= 1
            ? 'f'
            : 'p'
        : 'd';

  const flow = calm ? { duration: 0 } : glide;

  return (
    <motion.li
      className="pkm-up-row"
      data-row={row.id}
      data-landed={row.landed || undefined}
      initial={{ top }}
      animate={{ top }}
      exit={{ '--_out': 1, transition: { duration: calm ? 0 : 0.17 } } as never}
      transition={calm ? flow : { ...glide, delay: 0.13 }}
    >
      <span className="pkm-up-slot" data-slot={row.id} style={{ opacity: row.landed ? 1 : 0 }}>
        <Sheet r={row} />
      </span>
      <span className="pkm-up-words">
        <span className="pkm-up-name" title={row.name}>
          <span>{stem}</span>
          {end && <span>.{end}</span>}
        </span>
        <span className="pkm-up-note" data-bad={bad || undefined}>
          <Written text={kind}>
            {bad ? (
              row.error
            ) : row.status === 'waiting' ? (
              W.waiting
            ) : busy ? (
              progress === null ? (
                <>
                  {W.sending}, {size}
                </>
              ) : progress >= 1 ? (
                W.finishing
              ) : (
                <span className="pkm-up-part">
                  <Figures value={Math.floor(progress * 100)} size={15} weight={1.2} live />%
                  <span>{size}</span>
                </span>
              )
            ) : (
              size
            )}
          </Written>
        </span>
      </span>
      <span className="pkm-up-tools">
        <motion.span
          className="pkm-up-tick"
          initial={false}
          animate={
            row.status === 'done' && row.landed
              ? { scale: 1, opacity: 1, y: 0 }
              : { scale: 0.2, opacity: 0, y: 24 }
          }
          transition={calm ? { duration: 0 } : { ...snap, delay: row.status === 'done' ? 0.42 : 0 }}
          aria-hidden="true"
        >
          <Ink
            shape={row.status === 'done' && row.landed ? 'check' : null}
            size={20}
            weight={1.8}
            delay={calm ? 0 : 0.42}
          />
        </motion.span>
        <motion.button
          type="button"
          className="pkm-up-again"
          aria-label={W.again(row.name)}
          inert={row.status !== 'failed'}
          initial={false}
          animate={
            row.status === 'failed' ? { scale: 1, opacity: 1, y: 0 } : { scale: 0.2, opacity: 0, y: 24 }
          }
          transition={calm ? { duration: 0 } : snap}
          onClick={onAgain}
        >
          <Ink shape="again" size={18} weight={1.6} />
        </motion.button>
        <motion.button
          type="button"
          data-end
          aria-label={busy ? W.stop(row.name) : W.remove(row.name)}
          initial={false}
          animate={row.landed ? { scale: 1, opacity: 1 } : { scale: 0.2, opacity: 0 }}
          transition={calm ? { duration: 0 } : snap}
          onClick={onEnd}
        >
          <Ink shape="cross" size={18} weight={1.5} />
        </motion.button>
      </span>
      <RowLine state={line} value={progress ?? 0} label={row.name} />
    </motion.li>
  );
}

/** A sheet of paper with a folded corner, or the picture itself. */
function Sheet({ r: row }: { r: Row }) {
  const [broken, setBroken] = useState(false);
  const end = endOf(row.name).slice(0, 4);

  if (row.image && !broken)
    return (
      <span className="pkm-up-sheet" data-pic>
        <img src={row.image} alt="" draggable={false} decoding="async" onError={() => setBroken(true)} />
      </span>
    );

  return (
    <span className="pkm-up-sheet">
      <svg
        viewBox="0 0 36 44"
        width="36"
        height="44"
        fill="none"
        strokeWidth="1.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          data-paper
          d="M25.500 .7H6A5.300 5.300 0 0 0 .7 6V38A5.300 5.300 0 0 0 6 43.300H30A5.300 5.300 0 0 0 35.300 38V10.500Z"
        />
        <path d="M25.500 .7V7.500A3 3 0 0 0 28.500 10.500H35.300" />
        {!end && <path d="M9 21H27M9 27H27M9 33H19" />}
      </svg>
      {end && <b data-long={end.length > 3 || undefined}>{end}</b>}
    </span>
  );
}

export { sendTo, type SendOptions } from './files';
