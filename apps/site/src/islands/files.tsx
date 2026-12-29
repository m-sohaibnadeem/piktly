// The code of a part, to read before you take it. It is the same file that the shadcn command copies.
import { useEffect, useId, useRef, useState } from 'react';
import { CodeBlock } from '~/components/code-block/code-block';

type File = { target: string; content: string };
const short = (f: File) => f.target.replace('components/piktly/', '');
const lang = (name: string) => name.split('.').pop()!;

export default function Files({ name, count }: { name: string; count: number }) {
  const [files, setFiles] = useState<File[]>();
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const load = async () => {
    setFailed(false);
    try {
      const got = await fetch(`/r/${name}.json`);
      if (!got.ok) throw new Error(String(got.status));
      const all = ((await got.json()) as { files: File[] }).files;
      const own = (f: File) =>
        short(f).startsWith(name + '/') ? 0 : short(f).startsWith('foundation/') ? 2 : 1;
      const first = (f: File) => (short(f) === `${name}/${name}.tsx` ? 0 : 1);
      setFiles(
        all.sort((a, b) => own(a) - own(b) || first(a) - first(b) || short(a).localeCompare(short(b))),
      );
    } catch {
      setFailed(true);
    }
  };
  const press = () => {
    setOpen(!open);
    if (!files && !open) load();
  };
  useEffect(() => {
    if (files) list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, [files, at]);
  const file = files?.[at];
  let folder = '';
  return (
    <>
      <div className="reading-head">
        <h2>Read the code</h2>
        <button type="button" className="again" aria-expanded={open} aria-controls={id} onClick={press}>
          {open ? 'Close' : `Open ${count} files`}
        </button>
      </div>
      <div id={id} hidden={!open} className="reading-room">
        {failed ? (
          <p role="alert">
            The files did not come.{' '}
            <button type="button" className="again" onClick={load}>
              Try again
            </button>
          </p>
        ) : !files ? (
          <p role="status">The files are on their way.</p>
        ) : (
          <>
            <ul ref={list}>
              {files.map((f, i) => {
                const [dir, ...rest] = short(f).split('/');
                const top = dir !== folder && dir;
                folder = dir;
                return (
                  <li key={f.target}>
                    {top && <b>{top}</b>}
                    <button type="button" aria-current={i === at || undefined} onClick={() => setAt(i)}>
                      {rest.join('/')}
                    </button>
                  </li>
                );
              })}
            </ul>
            {file && (
              <CodeBlock
                key={file.target}
                label={short(file)}
                files={[{ name: short(file), lang: lang(file.target), code: file.content }]}
              />
            )}
          </>
        )}
      </div>
    </>
  );
}
