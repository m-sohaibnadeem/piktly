import type { InkShape } from '../../foundation/ink';

/** What there is to tell. Call `notify` from anywhere, also from outside React. */
export type Tone = 'info' | 'done' | 'warn' | 'trouble' | 'busy';

export type NoteOptions = {
  /** Give the same one again to change what is there instead of adding another. */
  id?: string;
  title: string;
  text?: string;
  tone?: Tone;
  icon?: InkShape;
  /** A small picture, like a face. */
  image?: string;
  /** One thing to do about it, like "Undo". It goes away afterwards, unless you return `false`. */
  action?: { label: string; onClick: () => unknown };
  /** What happens when the note itself is pressed. */
  onOpen?: () => void;
  href?: string;
  /**
   * Milliseconds until it goes back into the bell by itself. `Infinity` to wait for a hand. Without it: 5 s,
   * 8 s with an action, and trouble waits.
   */
  duration?: number;
  /**
   * Keep it in the bell afterwards. By default everything, except answers to something that was just done
   * (`done` and `busy`).
   */
  keep?: boolean;
};

export type Note = NoteOptions & {
  id: string;
  tone: Tone;
  at: number;
  /** Outside the bell right now. */
  live: boolean;
  read: boolean;
  /** How often it was told. */
  times: number;
  /** Goes up with every change, so that the time starts again. */
  turn: number;
};

export const iconOf = (item: Pick<Note, 'tone' | 'icon'>): InkShape =>
  item.icon ??
  ({ info: 'dot', done: 'check', warn: 'warn', trouble: 'warn', busy: 'loop' } as const)[item.tone];

export const lastsOf = (note: Note) =>
  note.duration ?? (note.tone === 'busy' || note.tone === 'trouble' ? Infinity : note.action ? 8000 : 5000);

export const keepsOf = (note: Note) => note.keep ?? !(note.tone === 'done' || note.tone === 'busy');

export function createNotifier({
  most = 3,
  limit = 60,
}: {
  /** How many are outside at the same time. */
  most?: number;
  /** How many the bell remembers. */
  limit?: number;
} = {}) {
  let list: Note[] = [];
  let count = 0;
  let watching = false;
  const ears = new Set<() => void>();
  const rings = new Set<(force: number) => void>();

  const set = (next: Note[]) => {
    list = next;
    ears.forEach((ear) => ear());
  };

  const ring = (f: number) => rings.forEach((run) => run(f));

  const away = (id: string, seen = false) =>
    set(
      list.flatMap((note) =>
        note.id !== id ? [note] : keepsOf(note) ? [{ ...note, live: false, read: note.read || seen }] : [],
      ),
    );

  const trim = (notes: Note[]) => {
    let out = 0;

    const kept = notes.flatMap((note) => {
      if (!note.live) return [note];
      out++;

      return out <= most
        ? [note]
        : keepsOf(note)
          ? [{ ...note, live: false }]
          : note.tone === 'busy'
            ? [note]
            : [];
    });

    return kept.slice(0, limit);
  };

  const put = (o: NoteOptions | string): string => {
    const given = typeof o === 'string' ? { title: o } : o;

    const old = list.find((note) =>
      given.id
        ? note.id === given.id
        : note.live &&
          note.title === given.title &&
          note.text === given.text &&
          note.tone === (given.tone ?? 'info'),
    );

    if (old) {
      set(
        trim(
          list.map((note) =>
            note === old
              ? ({
                  ...(given.id ? { id: note.id, times: 1 } : { ...note, times: note.times + 1 }),
                  ...given,
                  id: note.id,
                  tone: given.tone ?? 'info',
                  at: Date.now(),
                  live: !(watching && keepsOf({ tone: 'info', ...given } as Note)),
                  read: watching,
                  turn: note.turn + 1,
                } as Note)
              : note,
          ),
        ),
      );

      ring(0.7);
      return old.id;
    }

    const otherNote: Note = {
      ...given,
      id: given.id ?? `note-${++count}`,
      tone: given.tone ?? 'info',
      at: Date.now(),
      live: true,
      read: watching,
      times: 1,
      turn: 0,
    };

    if (watching && keepsOf(otherNote)) otherNote.live = false;
    set(trim([otherNote, ...list]));

    ring(
      otherNote.tone === 'trouble' ? 1.4 : otherNote.tone === 'done' || otherNote.tone === 'busy' ? 0.6 : 1,
    );

    return otherNote.id;
  };

  const tell = Object.assign((o: NoteOptions | string) => put(o), {
    done: (title: string, more?: Omit<NoteOptions, 'title' | 'tone'>) =>
      put({ ...more, title, tone: 'done' }),

    trouble: (title: string, more?: Omit<NoteOptions, 'title' | 'tone'>) =>
      put({ ...more, title, tone: 'trouble' }),

    /** Changes one that is there. The time starts again. */
    update: (id: string, more: Partial<NoteOptions>) => {
      const old = list.find((note) => note.id === id);

      if (old) {
        set(
          trim(
            list.map((note) =>
              note.id === id
                ? {
                    ...note,
                    ...more,
                    id,
                    live: !(watching && keepsOf({ ...note, ...more } as Note)),
                    turn: note.turn + 1,
                  }
                : note,
            ),
          ),
        );

        if (more.tone && more.tone !== old.tone) ring(more.tone === 'trouble' ? 1.4 : 0.6);
      }
    },

    /** One note for the whole way: working on it, and how it ended. Gives back what your promise gives. */
    during: async <T>(
      work: Promise<T> | (() => Promise<T>),
      says: {
        busy: string;
        done: string | ((value: T) => string | Omit<NoteOptions, 'id'>);
        failed?: string | ((error: unknown) => string | Omit<NoteOptions, 'id'>);
      },
    ): Promise<T> => {
      const id = put({ title: says.busy, tone: 'busy' });

      const end = (o: string | Omit<NoteOptions, 'id'>, tone: Tone) => {
        const item = typeof o === 'string' ? { title: o } : o;

        if (list.some((note) => note.id === id)) tell.update(id, { tone, ...item });
        else put({ tone, ...item, id });
      };

      try {
        const result = await (typeof work === 'function' ? work() : work);
        end(typeof says.done === 'function' ? says.done(result) : says.done, 'done');
        return result;
      } catch (reason) {
        end(
          typeof says.failed === 'function'
            ? says.failed(reason)
            : (says.failed ??
                (reason instanceof Error && reason.message ? reason.message : 'That didn’t work')),
          'trouble',
        );

        throw reason;
      }
    },

    /** Back into the bell. `seen` when somebody has read it. */
    away,

    /** Gone for good. */
    remove: (id: string) => set(list.filter((note) => note.id !== id)),

    /** Empties the bell, and gives you the function that puts it all back. */
    clear: () => {
      const gone = list.filter((note) => note.tone !== 'busy');
      set(list.filter((note) => note.tone === 'busy'));

      return () =>
        set(
          [...list, ...gone.filter((note) => !list.some((candidate) => candidate.id === note.id))].sort(
            (a, b) => b.at - a.at,
          ),
        );
    },

    /** Notes from before, the newest first. They don’t ring. */
    fill: (old: (NoteOptions & { at?: number; read?: boolean })[]) =>
      set(
        [
          ...list,
          ...old.map(
            (n) =>
              ({
                ...n,
                id: n.id ?? `note-${++count}`,
                tone: n.tone ?? 'info',
                at: n.at ?? Date.now(),
                live: false,
                read: n.read ?? false,
                times: 1,
                turn: 0,
              }) as Note,
          ),
        ].slice(0, limit),
      ),

    /** For the component. */
    watch: (on: boolean) => {
      watching = on;
      if (on) set(list.map((note) => ({ ...note, read: true, live: note.live && !keepsOf(note) })));
    },
    read: () => list,
    listen: (callback: () => void) => {
      ears.add(callback);

      return () => {
        ears.delete(callback);
      };
    },

    onRing: (callback: (force: number) => void) => {
      rings.add(callback);

      return () => {
        rings.delete(callback);
      };
    },
  });

  return tell;
}

export type Notifier = ReturnType<typeof createNotifier>;
export const notify = createNotifier();
