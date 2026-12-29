import { useEffect, useRef, useState } from 'react';
import { VoiceMode, type VoiceState } from '~/components/voice-mode/voice-mode';
import { wait } from '@/lib/wait';

/* No microphone here: a made-up conversation, so that you can watch the string. */
export default () => {
  const [state, set] = useState<VoiceState>('off');
  const run = useRef(0);
  const now = useRef<VoiceState>('off');
  now.current = state;
  const level = () => {
    const t = performance.now() / 1000;
    return now.current === 'listening' || now.current === 'speaking'
      ? Math.max(0, 0.35 + 0.3 * Math.sin(t * 7) * Math.sin(t * 2.3) + 0.22 * Math.sin(t * 17))
      : 0;
  };
  useEffect(
    () => () => {
      run.current++;
    },
    [],
  );
  const start = async () => {
    const me = ++run.current;
    const go = async (s: VoiceState, ms: number) => {
      if (me !== run.current) return;
      set(s);
      await wait(ms);
    };
    await go('connecting', 1100);
    while (me === run.current) {
      await go('listening', 3200);
      await go('thinking', 1900);
      await go('speaking', 3600);
    }
  };
  return (
    <VoiceMode
      state={state}
      level={level}
      onStart={() => void start()}
      onRetry={() => void start()}
      onEnd={() => {
        run.current++;
        set('off');
      }}
    />
  );
};
