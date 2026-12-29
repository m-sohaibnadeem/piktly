import { useMemo, useState } from 'react';
import { CodeBlock } from '~/components/code-block/code-block';
import { KNOBS, type Word } from '@/content/knobs';
import { setKnobs, type Values } from '@/lib/knobs';
import { rewrite } from '@/lib/rewrite';
import { Say } from '@/lib/say';

/** The same thing in two languages. You change a word on the left, and on the right stands what you would have written. */
export default function Tune({ name, code }: { name: string; code: string }) {
  const [tag, sentence, words] = KNOBS[name] ?? ['', '', []];
  const [v, set] = useState<Values>({});
  const written = useMemo(() => (tag ? rewrite(code, tag, v) : code), [code, tag, v]);
  /* Only what is not as it was. */
  const change = (w: Word, to: string | number | boolean) => {
    const { [w.prop]: _, ...rest } = v;
    const next = to === w.from ? rest : { ...rest, [w.prop]: to };
    set(next);
    setKnobs(next);
  };
  return (
    <div className="tune" data-alone={!tag || undefined}>
      {tag && <Say sentence={sentence} words={words} values={v} onChange={change} label="How you want it" />}
      <CodeBlock label="Example" files={[{ name: 'example.tsx', lang: 'tsx', code: written }]} />
    </div>
  );
}
