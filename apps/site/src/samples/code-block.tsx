import { useKnobs } from '@/lib/knobs';
import { CodeBlock } from '~/components/code-block/code-block';
const A = '<Rating label="How was it?" />';
const B = '// Halves too\n<Rating label="How was it?" half onChange={save} />';
export default () => {
  const k = useKnobs();
  return (
    <div className="gap">
      <CodeBlock
        label="Install"
        files={['npm', 'pnpm', 'yarn', 'bun'].map((name) => ({
          name,
          lang: 'sh',
          code: {
            npm: 'npm install motion',
            pnpm: 'pnpm add motion',
            yarn: 'yarn add motion',
            bun: 'bun add motion',
          }[name]!,
        }))}
        {...k}
      />
      <CodeBlock
        label="Example"
        files={[
          { name: 'Before', lang: 'tsx', code: A },
          { name: 'After', lang: 'tsx', code: B },
        ]}
        {...k}
      />
    </div>
  );
};
