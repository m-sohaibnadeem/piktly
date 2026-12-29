import { useRef, useState } from 'react';
import {
  FileUpload,
  type FileUploadHandle,
  type SendOptions,
} from '../src/components/file-upload/file-upload';

/* Nothing is sent. The files are made up on this page, and a clock plays the network. */
type Look = [sky: string, sun: string, hill: string, sea: string];
const LOOKS: Look[] = [
  ['#f3a07c', '#ffe2a8', '#a24a4e', '#46304f'],
  ['#9fcbe0', '#fff6d6', '#4f8671', '#2f5b63'],
  ['#2a3560', '#f4efdc', '#1b2444', '#0f1630'],
];
const picture = ([sky, sun, hill, sea]: Look) =>
  new Promise<Blob>((yes) => {
    const e = document.createElement('canvas');
    e.width = 360;
    e.height = 440;
    const c = e.getContext('2d')!;
    c.scale(5, 5);
    c.fillStyle = sky;
    c.fillRect(0, 0, 72, 88);
    for (const [f, d] of [
      [sun, 'M59 34A13 13 0 1 1 33 34A13 13 0 1 1 59 34'],
      [hill, 'M0 60Q18 40 38 56T72 50V88H0Z'],
      [sea, 'M0 70Q18 64 36 70T72 70V88H0Z'],
    ]) {
      c.fillStyle = f;
      c.fill(new Path2D(d));
    }
    e.toBlob((b) => yes(b!), 'image/jpeg', 0.9);
  });
const file = (name: string, type: string, size: number, front?: Blob) =>
  new File([...(front ? [front] : []), new Uint8Array(size)], name, { type, lastModified: 1 });
const SETS: ((p: Blob[]) => File[])[] = [
  (p) => [
    file('evening-in-lisbon.jpg', 'image/jpeg', 2.4e6, p[0]),
    file('contract-signed.pdf', 'application/pdf', 3.8e6),
    file('first-morning.jpg', 'image/jpeg', 1.6e6, p[1]),
  ],
  () => [file('all-the-drawings.zip', 'application/zip', 6.4e6), file('guest-list.csv', 'text/csv', 0.3e6)],
  (p) => [file('night-ferry.jpg', 'image/jpeg', 1.1e6, p[2])],
];
let round = 0;

export function UploadDemo() {
  const up = useRef<FileUploadHandle>(null);
  const box = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);
  const [bad, setBad] = useState(false);
  const fails = useRef(false);
  fails.current = bad;
  const upload = (f: File, { signal, onProgress }: SendOptions) =>
    new Promise<void>((yes, no) => {
      let sent = 0;
      const fail = fails.current;
      if (fail) {
        fails.current = false;
        setBad(false);
      }
      const rate = 1.1e6 + Math.random() * 0.7e6;
      const t = setInterval(() => {
        if (Math.random() < 0.2) return;
        sent += rate * 0.12 * (0.5 + Math.random());
        onProgress(Math.min(1, sent / f.size));
        if (fail && sent > f.size * 0.55) {
          clearInterval(t);
          no(new Error('The connection was lost'));
        } else if (sent >= f.size) {
          clearInterval(t);
          setTimeout(yes, 350);
        }
      }, 120);
      signal.addEventListener('abort', () => {
        clearInterval(t);
        no(new DOMException('Stopped', 'AbortError'));
      });
    });
  const drop = async () => {
    const p = await Promise.all(LOOKS.map(picture));
    if (!box.current) return;
    const b = box.current!.getBoundingClientRect();
    up.current?.add(SETS[round++ % SETS.length](p), { clientX: b.left + b.width * 0.5, clientY: b.top - 50 });
  };
  return (
    <main className="steps uploads">
      <div ref={box}>
        <FileUpload
          key={run}
          ref={up}
          upload={upload}
          accept="image/*,.pdf,.zip,.csv"
          maxSize={10e6}
          hint="Up to 10 MB each"
          paste
        />
      </div>
      <nav aria-label="Things to try">
        <button type="button" onClick={() => void drop()}>
          Drop some samples
        </button>
        <button type="button" aria-pressed={bad} onClick={() => setBad(!bad)}>
          {bad ? 'The next one fails' : 'Make one fail'}
        </button>
        <button
          type="button"
          onClick={() => {
            round = 0;
            setBad(false);
            setRun(run + 1);
          }}
        >
          Start again
        </button>
      </nav>
      <small className="fine">
        Or drag files over this page. Nothing leaves it: the sending is only played.
      </small>
    </main>
  );
}
