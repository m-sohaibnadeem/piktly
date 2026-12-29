/** Sizes, kinds, folders and the request. Nothing here draws anything. */
export type SendOptions = {
  signal: AbortSignal;
  /** From 0 to 1, or nothing if your service can't tell. */
  onProgress: (sent: number) => void;
};

const UNITS = ['B', 'kB', 'MB', 'GB', 'TB'];

/** 3400000 becomes "3.4 MB". */
export function sizeOf(bytes: number, locale = 'en-US') {
  let i = 0;
  let n = Math.max(0, bytes);

  while (n >= 999.5 && i < 4) {
    n /= 1000;
    i++;
  }

  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: i && n < 99.5 ? 1 : 0 }).format(n)} ${UNITS[i]}`;
}

export const endOf = (name: string) => {
  const match = /[^.\s/]\.([a-z0-9]{1,8})$/i.exec(name);
  return match ? match[1] : '';
};

/**
 * Reads `accept` as the browser does. `name` may be missing while the file is still in the air: then the
 * answer can be "not known".
 */
export function fits(accept: string | undefined, type: string, name?: string): boolean | null {
  const rules = (accept ?? '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  if (!rules.length || rules.includes('*/*')) return true;
  let unsure = false;

  for (const rule of rules) {
    if (rule[0] === '.') {
      if (name === undefined) unsure = true;
      else if (name.toLowerCase().endsWith(rule)) return true;
    } else if (!type && name === undefined) unsure = true;
    else if (
      rule.endsWith('/*') ? type.toLowerCase().startsWith(rule.slice(0, -1)) : type.toLowerCase() === rule
    )
      return true;
  }

  return unsure ? null : false;
}

type Entry = {
  isFile: boolean;
  isDirectory: boolean;
  file: (yes: (f: File) => void, no: () => void) => void;
  createReader: () => { readEntries: (yes: (e: Entry[]) => void, no: () => void) => void };
};

/** Everything that was dropped, with what is inside the folders. */
export async function filesIn(data: DataTransfer, most = 1000): Promise<File[]> {
  const plain = [...data.files];

  const entries = [...(data.items ?? [])]
    .filter((dataTransferItem) => dataTransferItem.kind === 'file')
    .map(
      (dataTransferItem) =>
        (dataTransferItem as unknown as { webkitGetAsEntry?: () => Entry | null }).webkitGetAsEntry?.() ??
        null,
    );

  if (!entries.some((entry) => entry?.isDirectory)) return plain;
  const found: File[] = [];

  const walk = async (entry: Entry): Promise<void> => {
    if (found.length >= most) return;
    if (entry.isFile) {
      const result = await new Promise<File | null>((yes) => entry.file(yes, () => yes(null)));
      if (result && !/^(\.DS_Store|Thumbs\.db|desktop\.ini)$/i.test(result.name)) found.push(result);
      return;
    }

    const reader = entry.createReader();

    for (;;) {
      const some = await new Promise<Entry[]>((yes) => reader.readEntries(yes, () => yes([])));
      if (!some.length) return;
      for (const otherEntry of some) await walk(otherEntry);
    }
  };

  for (const entry of entries) if (entry) await walk(entry);
  return found;
}

/** Sends a file to an address of yours, and says how much of it has really left. `fetch` can't do that. */
export function sendTo(
  url: string,
  {
    field = 'file',
    method = 'POST',
    headers,
    withCredentials,
  }: { field?: string; method?: string; headers?: Record<string, string>; withCredentials?: boolean } = {},
) {
  return (file: File, { signal, onProgress }: SendOptions) =>
    new Promise<unknown>((yes, no) => {
      const xMLHttpRequest = new XMLHttpRequest();
      const stop = () => xMLHttpRequest.abort();
      const end = () => signal.removeEventListener('abort', stop);

      if (signal.aborted) {
        no(new DOMException('Stopped', 'AbortError'));
        return;
      }

      signal.addEventListener('abort', stop);
      xMLHttpRequest.open(method, url);
      xMLHttpRequest.withCredentials = !!withCredentials;
      for (const [key, value] of Object.entries(headers ?? {})) xMLHttpRequest.setRequestHeader(key, value);

      xMLHttpRequest.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(event.loaded / event.total);
      };

      xMLHttpRequest.onload = () => {
        end();

        if (xMLHttpRequest.status >= 200 && xMLHttpRequest.status < 300) {
          try {
            yes(JSON.parse(xMLHttpRequest.responseText));
          } catch {
            yes(xMLHttpRequest.responseText);
          }
        } else
          no(
            new Error(
              xMLHttpRequest.status === 413
                ? 'Too big for the server'
                : xMLHttpRequest.status === 401 || xMLHttpRequest.status === 403
                  ? 'You are not allowed to'
                  : `It didn’t arrive (${xMLHttpRequest.status})`,
            ),
          );
      };

      xMLHttpRequest.onerror = () => {
        end();
        no(new Error('No connection'));
      };

      xMLHttpRequest.onabort = () => {
        end();
        no(new DOMException('Stopped', 'AbortError'));
      };

      const body = new FormData();
      body.append(field, file);
      xMLHttpRequest.send(body);
    });
}
