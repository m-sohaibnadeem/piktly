import { CodeBlock } from '~/components/code-block/code-block';
import { useFeel } from '@/lib/feel';
/** The three lines, with what you have chosen. */
export default function FeelCss() {
  const f = useFeel();
  return (
    <CodeBlock
      label="The feel"
      files={[
        {
          name: 'styles.css',
          lang: 'css',
          code: [
            ':root {',
            `  --pk-round: ${f.round};`.padEnd(24) + '/* corners: 0 is square */',
            `  --pk-pace: ${f.pace};`.padEnd(24) + '/* 2 is twice as fast */',
            `  --pk-bounce: ${f.bounce};`.padEnd(24) + '/* 1 swings the most */',
            '}',
          ].join('\n'),
        },
      ]}
    />
  );
}
