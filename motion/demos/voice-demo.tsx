import { useCallback, useEffect, useRef, useState } from 'react';
import { VoiceMode, type VoiceState } from '../src/components/voice-mode/voice-mode';
import { useMicrophone } from '../src/components/voice-mode/use-loudness';

const TALK = [
  [
    'Can you move my Friday call with Mia to the afternoon?',
    'Of course. Mia is free at three on Friday, so I moved the call to then and told her why.',
  ],
  [
    'And what else is on that day?',
    'Only lunch with Tom at half past twelve. You have an hour and a half before Mia.',
  ],
  ['Perfect, thank you.', 'You are welcome. Enjoy your Friday.'],
];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** What a voice does: loud in the middle of every syllable, quiet between the words. */
const sound = (since: number) =>
  Math.max(0, Math.sin(Math.min(1, since / 330) * Math.PI)) ** 0.7 *
  (0.58 + 0.3 * Math.sin(since * 0.045 + Math.sin(since * 0.013) * 3));

export function VoiceDemo() {
  const [state, setState] = useState<VoiceState>('off');
  const [heard, setHeard] = useState('');
  const [sure, setSure] = useState(0);
  const [said, setSaid] = useState('');
  const [spoken, setSpoken] = useState(0);
  const [muted, setMuted] = useState(false);
  const [real, setReal] = useState(false);
  const [fail, setFail] = useState(false);
  const [error, setError] = useState('');
  const run = useRef(0);
  const word = useRef(-1e4);
  const quiet = useRef(false);
  quiet.current = muted;
  const cut = useRef<(() => void) | null>(null);
  const mic = useMicrophone();
  const isReal = useRef(false);
  const level = useCallback(
    () => (isReal.current ? mic.level() : sound(performance.now() - word.current)),
    [mic.level],
  );
  const voice = useCallback(() => sound(performance.now() - word.current), []);

  const answer = async (me: number, text: string) => {
    setState('thinking');
    await wait(1900);
    if (me !== run.current) return false;
    setSaid(text);
    setSpoken(0);
    setState('speaking');
    let stop = false;
    cut.current = () => {
      stop = true;
    };
    await wait(650);
    let at = 0;
    for (const w of text.split(' ')) {
      if (stop || me !== run.current) break;
      word.current = performance.now();
      at += w.length + 1;
      setSpoken(at);
      await wait(150 + w.length * 34 + (/[.,?]$/.test(w) ? 280 : 0));
    }
    if (me !== run.current) return false;
    if (!stop) await wait(500);
    return me === run.current;
  };
  const sample = async (me: number) => {
    for (const [you, it] of TALK) {
      setHeard('');
      setSure(0);
      setState('listening');
      await wait(1300);
      const words = you.split(' ');
      let text = '';
      for (let i = 0; i < words.length; i++) {
        while (quiet.current && me === run.current) await wait(120);
        if (me !== run.current) return;
        word.current = performance.now();
        text += (i ? ' ' : '') + words[i];
        setHeard(text);
        setSure(text.length - words[i].length - (words[i - 1]?.length ?? 0) - 1);
        await wait(170 + words[i].length * 32);
      }
      setSure(text.length);
      await wait(750);
      if (me !== run.current || !(await answer(me, it))) return;
    }
    setHeard('');
    setState('listening');
  };
  const own = async (me: number) => {
    for (;;) {
      setHeard('');
      setState('listening');
      let loud = 0;
      let still = 0;
      while (me === run.current && !(loud > 350 && still > 1100)) {
        await wait(50);
        if (mic.level() > 0.3 && !quiet.current) {
          loud += 50;
          still = 0;
        } else still += 50;
      }
      if (
        me !== run.current ||
        !(await answer(
          me,
          `I heard you talk for ${Math.max(1, Math.round(loud / 1000))} ${Math.round(loud / 1000) > 1 ? 'seconds' : 'second'}. This is only a sample, so I don’t understand the words yet.`,
        ))
      )
        return;
    }
  };
  const start = async (useOwn = real, bad = fail) => {
    const me = ++run.current;
    isReal.current = useOwn;
    setMuted(false);
    setState('connecting');
    try {
      if (useOwn) await mic.start();
      else await wait(1200);
      if (bad) {
        await wait(300);
        throw new Error('The microphone is blocked. Allow it in your browser to talk.');
      }
      if (me !== run.current) return;
      void (useOwn ? own(me) : sample(me));
    } catch (e) {
      if (me === run.current) {
        setFail(false);
        setError((e as Error).message);
        setState('failed');
      }
    }
  };
  const end = () => {
    run.current++;
    mic.stop();
    setState('off');
  };
  useEffect(
    () => () => {
      run.current++;
    },
    [],
  );
  return (
    <main className="steps voices">
      <VoiceMode
        state={state}
        level={level}
        voice={voice}
        heard={heard}
        sure={sure}
        said={said}
        spoken={spoken}
        muted={muted}
        onMute={(m) => {
          setMuted(m);
          mic.mute(m);
        }}
        onStart={() => void start()}
        onEnd={end}
        onInterrupt={() => cut.current?.()}
        error={error}
        onRetry={() => void start()}
        voices={[
          { id: 'reed', name: 'Reed', note: 'Calm and low' },
          { id: 'wren', name: 'Wren', note: 'Bright and quick' },
          { id: 'ash', name: 'Ash', note: 'Warm and slow' },
        ]}
      />
      <nav aria-label="Things to try">
        <button
          type="button"
          aria-pressed={real}
          onClick={() => {
            const next = !real;
            setReal(next);
            if (state !== 'off') {
              end();
              setTimeout(() => void start(next), 450);
            }
          }}
        >
          {real ? 'Using your microphone' : 'Use my microphone'}
        </button>
        <button
          type="button"
          aria-pressed={fail}
          onClick={() => {
            if (state === 'off') {
              setFail(!fail);
              return;
            }
            end();
            setTimeout(() => void start(real, true), 450);
          }}
        >
          {fail ? 'It will fail' : 'Make it fail'}
        </button>
      </nav>
      <small className="fine">
        {real
          ? 'Your voice stays on this page. Nothing is recorded or sent.'
          : 'A sample conversation, without sound.'}
      </small>
    </main>
  );
}
