import { useKnobs } from '@/lib/knobs';
import { wait } from '@/lib/wait';
import { OneTimeCode } from '~/components/one-time-code/one-time-code';
export default () => {
  const k = useKnobs();
  const right = '48291375'.slice(0, Number(k.length ?? 6));
  return (
    <OneTimeCode
      key={right}
      hint={`Here it is ${right}`}
      onComplete={async (code) => {
        await wait(900);
        if (code !== right) throw new Error(`That code isn’t right. It is ${right}.`);
      }}
      {...k}
    />
  );
};
